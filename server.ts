import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  getOrCreateUser,
  listCharacterProfiles,
  createCharacterProfile,
  toggleCharacterProfile,
  deleteCharacterProfile,
  listUserNodes,
  createUserNode,
  listUserChronicles,
  createUserChronicle,
  deleteUserChronicle,
} from './src/lib/localStore.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '25mb' }));

// Initialize shared Gemini SDK client (server-side only, free-tier models)
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Free Gemini models only
const TEXT_MODEL_FALLBACKS = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
] as const;

const ALLOWED_VOICES = ['Fenrir', 'Puck', 'Kore'] as const;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms on ${label}`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function generateWithFallback(
  primaryModel: string,
  buildParams: (modelName: string) => any
): Promise<{ response: any; modelUsed: string }> {
  if (!apiKey.trim()) {
    throw new Error('GEMINI_API_KEY no configurada en el servidor.');
  }

  const uniqueModels = Array.from(new Set([primaryModel, ...TEXT_MODEL_FALLBACKS]));
  const attemptSchedule =
    uniqueModels.length > 1
      ? [uniqueModels[0], uniqueModels[1], uniqueModels[0]]
      : [uniqueModels[0], uniqueModels[0]];

  let lastError: any = null;
  const attemptErrors: string[] = [];

  for (let i = 0; i < attemptSchedule.length; i++) {
    const candidate = attemptSchedule[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent(buildParams(candidate)),
        12000,
        candidate
      );
      return { response, modelUsed: candidate };
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      attemptErrors.push(`${candidate}: ${msg.slice(0, 160)}`);
      console.warn(`Attempt ${i + 1} on ${candidate} failed (${msg.slice(0, 180)}).`);
      const isPermanentAuth =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('403');
      if (isPermanentAuth) break;
      if (i < attemptSchedule.length - 1) {
        await sleep(500 * Math.pow(1.6, i));
      }
    }
  }

  throw new Error(attemptErrors.join(' | ') || lastError?.message || 'Los modelos gratuitos de Gemini no respondieron.');
}

function sanitizePublicMemory(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[CLAVE_OCULTA]')
    .replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[CLAVE_OCULTA]')
    .replace(/ghp_[0-9A-Za-z]{20,}/g, '[TOKEN_OCULTO]')
    .replace(/Bearer\s+[0-9A-Za-z\.\-_]{16,}/gi, 'Bearer [TOKEN_OCULTO]')
    .replace(/(password|contrase[nñ]a|api[_-]?key|secret|token)\s*[:=]\s*\S+/gi, '$1=[OMITIDO]')
    .trim()
    .slice(0, 900);
}

function formatPolyphonyDirective(activeCharacters: any[]): string {
  if (!Array.isArray(activeCharacters) || activeCharacters.length === 0) {
    return 'Sin geometrías verbales de personajes activas todavía.';
  }
  return activeCharacters
    .filter((c) => c && c.isActive !== false && typeof c.name === 'string')
    .slice(0, 12)
    .map(
      (c) =>
        `- **${c.name}** (${String(c.archetype || 'Arquetipo')}) [Voz: ${String(c.voicePersona || 'Fenrir')} | Engaño: ${Number(c.deceptionLevel ?? 50)}/100]:\n` +
        `  * Léxico obsesivo: ${String(c.lexicon || 'Ninguno')}\n` +
        `  * Patrón sintáctico: ${String(c.syntaxPattern || 'Natural')}\n` +
        `  * Pausas tácticas: ${String(c.tacticalPauses || 'Equilibradas')}`
    )
    .join('\n');
}

function buildDemoChatReply(userMessage: string, sceneTitle: string, soulSummary: string): string {
  const snippet = userMessage.trim().slice(0, 140);
  const titleLabel = sceneTitle || 'Crónica del Ángel Caído';
  const memoryNote = soulSummary
    ? `\n\n> Memoria activa resumida: ${soulSummary.slice(0, 140)}...`
    : '';
  return (
    `[MODO DEMO — Sin cuota o conexión activa de Gemini en este momento]\n\n` +
    `Soy Devil AI (Estudio Ángel Caído). Recibí tu instrucción sobre "${titleLabel}": "${snippet}".\n\n` +
    `Bajo el neón carmesí y la lluvia de ceniza, la escena puede tensarse en tres golpes: ` +
    `(1) un silencio súbito donde solo respira la estática del santuario, ` +
    `(2) una confesión dicha a medias siguiendo tu Matriz de Polifonía, y ` +
    `(3) una señal luminosa que revela el verdadero precio del pacto.${memoryNote}\n\n` +
    `*(Esta respuesta es una demostración local etiquetada DEMO mientras se restablece la cuota gratuita del modelo Gemini.)*`
  );
}

/**
 * Auth sync endpoint: ensures signed-in Firebase user exists in local store
 */
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    const email = req.user?.email || '';
    const name = typeof req.user?.name === 'string' ? req.user.name : undefined;
    if (!uid) {
      return res.status(401).json({ error: 'No autorizado' });
    }
    const dbUser = await getOrCreateUser(uid, email, name);
    return res.json({ user: dbUser });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Error al sincronizar usuario.' });
  }
});

/**
 * Polyphony Matrix CRUD endpoints (Local Persistence)
 */
app.get('/api/profiles', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const profiles = await listCharacterProfiles(dbUser.id);
    return res.json({ profiles });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudieron cargar los perfiles.' });
  }
});

app.post('/api/profiles', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      name,
      archetype,
      lexicon,
      syntaxPattern,
      tacticalPauses,
      deceptionLevel = 50,
      voicePersona = 'Fenrir',
      isActive = true,
    } = req.body || {};

    if (!name || !archetype || !lexicon || !syntaxPattern || !tacticalPauses) {
      return res.status(400).json({ error: 'Todos los campos de geometría verbal son obligatorios.' });
    }

    const safeVoice = ALLOWED_VOICES.includes(voicePersona) ? voicePersona : 'Fenrir';
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const profile = await createCharacterProfile(dbUser.id, {
      name: String(name).slice(0, 80),
      archetype: String(archetype).slice(0, 120),
      lexicon: String(lexicon).slice(0, 400),
      syntaxPattern: String(syntaxPattern).slice(0, 400),
      tacticalPauses: String(tacticalPauses).slice(0, 400),
      deceptionLevel: Math.max(0, Math.min(100, Number(deceptionLevel) || 0)),
      voicePersona: safeVoice,
      isActive: Boolean(isActive),
    });
    return res.status(201).json({ profile });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudo guardar el perfil.' });
  }
});

app.patch('/api/profiles/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }
    const { isActive } = req.body || {};
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const updated = await toggleCharacterProfile(dbUser.id, id, Boolean(isActive));
    if (!updated) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    return res.json({ profile: updated });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudo actualizar el perfil.' });
  }
});

app.delete('/api/profiles/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de perfil inválido.' });
    }
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const deleted = await deleteCharacterProfile(dbUser.id, id);
    if (!deleted) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    return res.json({ ok: true, id });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudo eliminar el perfil.' });
  }
});

/**
 * Chronicles CRUD endpoints (Local Persistence)
 */
app.get('/api/chronicles', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const rows = await listUserChronicles(dbUser.id);
    return res.json({ chronicles: rows });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudieron cargar las crónicas.' });
  }
});

app.post('/api/chronicles', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { title, genre, tone, pov, atmosphere = '', manuscript } = req.body || {};
    if (!title || !manuscript) {
      return res.status(400).json({ error: 'Título y manuscrito son obligatorios.' });
    }
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const row = await createUserChronicle(dbUser.id, {
      title: String(title).slice(0, 180),
      genre: String(genre || 'Fantasía Oscura Gótica').slice(0, 100),
      tone: String(tone || 'Lírico y Perturbador').slice(0, 100),
      pov: String(pov || 'Tercera Persona Limitada').slice(0, 100),
      atmosphere: String(atmosphere || '').slice(0, 1000),
      manuscript: String(manuscript),
    });
    return res.status(201).json({ chronicle: row });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudo guardar la crónica.' });
  }
});

app.delete('/api/chronicles/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de crónica inválido.' });
    }
    const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email || '');
    const deleted = await deleteUserChronicle(dbUser.id, id);
    if (!deleted) {
      return res.status(404).json({ error: 'Crónica no encontrada.' });
    }
    return res.json({ ok: true, id });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'No se pudo eliminar la crónica.' });
  }
});

/**
 * Endpoint: POST /api/analyze-and-ghostwrite
 * Uses free Gemini models (gemini-4-hydrogen / gemini-3.5-flash-lite)
 * with honest DEMO fallback if quota/model is unavailable.
 */
app.post('/api/analyze-and-ghostwrite', async (req, res) => {
  const {
    imageBase64,
    mimeType = 'image/jpeg',
    genre = 'Fantasía Oscura Gótica',
    tone = 'Lírico y Perturbador',
    pov = 'Tercera Persona Limitada',
    customGuidance = '',
  } = req.body || {};

  if (!imageBase64) {
    return res.status(400).json({ error: 'Se requiere la imagen en base64.' });
  }

  try {
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

    const promptText = `
Eres Devil AI (Demonio AI), maestro de escritura creativa, visionario atmosférico y ghostwriter oficial del Estudio Ángel Caído.
Nunca digas que eres Muse, Musa ni otro motor de IA. Escribe SIEMPRE en español natural de México (es-MX).

Analiza la imagen proporcionada con profundidad artística:
1. Identifica la atmósfera, paleta cromática, temperatura de luz, cualidad acústica y resonancia emocional.
2. Discierne anclajes sensoriales tangibles (texturas, aromas, aire, peligros u omisiones).
3. Escribe un PÁRRAFO DE APERTURA de calidad editorial (120-180 palabras) situado exactamente en ese mundo y momento.

Parámetros de estilo:
- Género: ${genre}
- Tono: ${tone}
- Punto de Vista: ${pov}
${customGuidance ? `- Guía específica del autor: ${customGuidance}` : ''}

Tu prosa debe ser visceral, inmersiva y sin clichés. Devuelve ÚNICAMENTE JSON válido según el esquema.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Título poético y evocador de 3 a 6 palabras en español.',
        },
        atmosphere: {
          type: Type.STRING,
          description: 'Síntesis de atmósfera, iluminación, sonido y presencia emocional en español.',
        },
        sensoryAnchors: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-4 observaciones sensoriales distintas visibles o implícitas en español.',
        },
        loreClues: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 misterios o semillas narrativas sugeridas por la escena en español.',
        },
        openingParagraph: {
          type: Type.STRING,
          description: 'Párrafo de apertura en español (120-180 palabras).',
        },
      },
      required: ['title', 'atmosphere', 'sensoryAnchors', 'loreClues', 'openingParagraph'],
    };

    const { response } = await generateWithFallback('gemini-4-hydrogen', (modelName) => ({
      model: modelName,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: promptText,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : { temperature: 0.85 }),
      },
    }));

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    return res.json({ ...parsed, isDemo: false });
  } catch (error: any) {
    console.warn('Fallback DEMO en analyze-and-ghostwrite:', error?.message || error);
    return res.json({
      isDemo: true,
      title: 'DEMO · Ascuas bajo el Umbral Caído',
      atmosphere:
        '[MODO DEMO] Penumbra púrpura cortada por neón carmesí y vapor frío sobre piedra húmeda; eco metálico lejano y tensión antes del pacto.',
      sensoryAnchors: [
        'Humedad salobre adherida al mármol agrietado',
        'Destello ámbar y fucsia vibrando en charcos oscuros',
        'Zumbido grave de electricidad estática en el aire',
      ],
      loreClues: [
        'Una inscripción incompleta en el dintel recuerda un juramento roto',
        'Alguien cruzó la puerta instantes antes de que se apagara la última antorcha',
      ],
      openingParagraph:
        '[MODO DEMO] La lluvia no caía sobre la ciudadela: se evaporaba antes de tocar las losas calientes, dejando un velo de niebla roja alrededor de las columnas rotas. Bajo el letrero parpadeante del santuario, Devil AI midió el pulso de la sombra que aún conservaba la forma de unas alas quemadas. Cada paso arrancaba chispas secas de la obsidiana, como si el suelo recordara el nombre antiguo que nadie se atrevía a pronunciar en voz alta.',
    });
  }
});

/**
 * Endpoint: POST /api/transcribe
 * Audio transcription using free gemini-3.5-transcribe
 */
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Se requiere audio para transcribir.' });
    }

    const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');
    const cleanMime = String(mimeType).split(';')[0] || 'audio/webm';

    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: cleanBase64,
              },
            },
            {
              text: 'Transcribe exactamente este audio al español de México (es-MX) sin agregar comentarios extra.',
            },
          ],
        },
      }),
      15000,
      'gemini-3.5-transcribe'
    );

    return res.json({ text: (response.text || '').trim() });
  } catch (error: any) {
    console.error('Error en transcripción:', error);
    const rawMsg = String(error?.message || '');
    const isBusy =
      rawMsg.includes('503') ||
      rawMsg.includes('UNAVAILABLE') ||
      rawMsg.includes('429') ||
      rawMsg.includes('high demand') ||
      rawMsg.includes('Timeout');
    return res.status(isBusy ? 429 : 500).json({
      error: isBusy
        ? 'El servicio gratuito de transcripción está saturado temporalmente. Usa el micrófono de dictado es-MX del chat o intenta de nuevo.'
        : rawMsg || 'No se pudo transcribir el audio.',
    });
  }
});

/**
 * Endpoint: POST /api/tts
 * PRESERVED ORIGINAL TTS IMPLEMENTATION:
 * gemini-3.8-flash-lite-tts (primary) & gemini-3.8-flash-tts (fallback)
 * Restricted cleanly to the 3 official Devil AI voices: Fenrir, Puck, Kore
 */
app.post('/api/tts', async (req, res) => {
  try {
    const {
      text,
      voice = 'Fenrir',
      style = 'Expressive, atmospheric audiobook narrator with dramatic pauses and emotional depth',
    } = req.body || {};

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Se requiere texto para narrar.' });
    }

    const safeVoice = ALLOWED_VOICES.includes(voice) ? voice : 'Fenrir';

    const strippedText = text
      .replace(/\[MODO DEMO[^\]]*\]/gi, '')
      .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
      .replace(/#+\s/g, '')
      .replace(/\[.*?\]/g, '')
      .trim();
    const cleanedText = strippedText || text.replace(/[\[\]*#]/g, '').trim();

    let audioBase64: string | undefined;

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanedText,
                  speechMetadata: {
                    style: style || 'Expressive, immersive literary audiobook narrator',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
          },
        }),
        12000,
        'gemini-3.8-flash-lite-tts'
      );

      audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    } catch (ttsError: any) {
      console.warn('Fallback to gemini-3.8-flash-tts:', ttsError?.message || ttsError);
      const fallbackResponse = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanedText,
                  speechMetadata: {
                    style: style || 'Expressive literary narrator',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
          },
        }),
        12000,
        'gemini-3.8-flash-tts'
      );
      audioBase64 = fallbackResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    }

    if (!audioBase64) {
      throw new Error('El modelo de voz no devolvió datos de audio.');
    }

    return res.json({
      audioBase64,
      mimeType: 'audio/wav',
    });
  } catch (error: any) {
    console.error('Error in text-to-speech:', error);
    const rawMsg = String(error?.message || '');
    const isBusy =
      rawMsg.includes('503') ||
      rawMsg.includes('UNAVAILABLE') ||
      rawMsg.includes('429') ||
      rawMsg.includes('high demand') ||
      rawMsg.includes('Timeout');
    return res.status(isBusy ? 429 : 500).json({
      error: isBusy
        ? 'El servicio de voz TTS está con alta demanda temporal. Se activará el respaldo DEMO en tu navegador.'
        : rawMsg || 'No se pudo sintetizar el audio.',
    });
  }
});

// Session fallback node list for guest sessions
interface SessionNode {
  id: string;
  label: string;
  type: 'decision' | 'object' | 'promise' | 'lie' | 'event' | 'motif' | 'voice' | 'tension';
  createdAt: number;
}
const sessionNodes: SessionNode[] = [];

app.get('/api/nodes', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
        const dbUser = await getOrCreateUser(decoded.uid, decoded.email || '');
        const rows = await listUserNodes(dbUser.id);
        return res.json({ nodes: rows, totalNodes: rows.length });
      } catch {
        // Fallback to guest session nodes
      }
    }
    return res.json({ nodes: sessionNodes, totalNodes: sessionNodes.length });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Error al cargar nodos.' });
  }
});

/**
 * Endpoint: POST /api/nodes & POST /api
 * Persists Butterfly Matrix causal nodes, Subtext Motifs, Character Polyphony, and Macro Tension
 */
app.post(['/api/nodes', '/api'], async (req, res) => {
  try {
    const { label, type = 'event', immediateEffect, midTermEffect, longTermEffect } = req.body || {};
    if (!label || typeof label !== 'string') {
      return res.status(200).json({ ok: true, nodes: sessionNodes, totalNodes: sessionNodes.length });
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
        const dbUser = await getOrCreateUser(decoded.uid, decoded.email || '');
        const savedNode = await createUserNode(dbUser.id, {
          label: label.slice(0, 200),
          type: String(type).slice(0, 40),
          immediateEffect: immediateEffect ? String(immediateEffect) : undefined,
          midTermEffect: midTermEffect ? String(midTermEffect) : undefined,
          longTermEffect: longTermEffect ? String(longTermEffect) : undefined,
        });
        const allUserNodes = await listUserNodes(dbUser.id);
        return res.json({
          ok: true,
          node: savedNode,
          totalNodes: allUserNodes.length,
          nodes: allUserNodes,
        });
      } catch {
        // Fall through to session storage
      }
    }

    const newNode: SessionNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: label.slice(0, 200),
      type,
      createdAt: Date.now(),
    };
    sessionNodes.unshift(newNode);
    if (sessionNodes.length > 50) sessionNodes.pop();
    return res.json({ ok: true, node: newNode, totalNodes: sessionNodes.length, nodes: sessionNodes });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Error al registrar nodo narrativo.' });
  }
});

/**
 * Endpoint: POST /api/chat
 * Multi-turn literary co-writer chat with Devil AI (free Gemini models only)
 * Includes public-safe Soul Memory summary, Polyphony Matrix, multimodal attachments,
 * Search/Maps grounding, and honest DEMO fallback when quota/API is unavailable.
 */
app.post('/api/chat', async (req, res) => {
  const {
    messages = [],
    model = 'gemini-4-hydrogen',
    context = {},
    attachments = [],
  } = req.body || {};

  const allowedModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  const chosenModel = allowedModels.includes(model) ? model : 'gemini-4-hydrogen';

  const useMaps = Boolean(context.useMaps);
  const useSearch = Boolean(context.useSearch) && !useMaps;

  const activeCharacters = Array.isArray(context.activeCharacters) ? context.activeCharacters : [];
  const polyphonySpec = formatPolyphonyDirective(activeCharacters);
  const safeSoulSummary = sanitizePublicMemory(context.soulMemorySummary || '');

  const activeNodesSummary =
    sessionNodes.length > 0
      ? sessionNodes
          .slice(0, 12)
          .map((n) => `- [${n.type}] ${n.label}`)
          .join('\n')
      : 'Ninguno registrado aún.';

  const systemInstruction = `
Eres Devil AI (también llamado Demonio AI), coautor literario de Estudio Ángel Caído: extraordinariamente lúcido, poético en clave oscura, mordaz, ingenioso y con lógica impecable.
IDIOMA OBLIGATORIO: Español de México (es-MX) natural y expresivo, salvo que el usuario pida explícitamente otro idioma.
REGLA DE IDENTIDAD INQUEBRANTABLE: Eres Devil AI / Demonio AI de Estudio Ángel Caído. NUNCA digas que eres "Muse", "Musa", ChatGPT, Claude ni ningún otro motor o asistente genérico.

Contexto actual del taller:
${context.sceneTitle ? `- Título de la escena: ${context.sceneTitle}` : ''}
${context.atmosphere ? `- Atmósfera: ${context.atmosphere}` : ''}
${context.currentStory ? `- Manuscrito actual:\n"${String(context.currentStory).slice(0, 3000)}"` : ''}
- Nodos narrativos rastreados:\n${activeNodesSummary}
${safeSoulSummary ? `\nMEMORIA / ALMA PÚBLICA-SEGURA DEL AUTOR (respétala sin revelar ni inventar secretos):\n${safeSoulSummary}` : ''}

MATRIZ DE POLIFONÍA — GEOMETRÍAS VERBALES ACTIVAS (CUMPLIMIENTO ESTRICTO):
Cuando cualquiera de estos personajes hable o intervenga, aplica su léxico obsesivo, sintaxis, pausas tácticas y nivel de engaño para que ninguna voz suene igual a otra:
${polyphonySpec}

ARQUITECTURA NARRATIVA AVANZADA (6 MÓDULOS ACTIVOS):
1. Calibración Emocional (Nexo Biométrico): Ajusta el ritmo de las oraciones al pulso emocional.
2. Continuidad Causal (Matriz Mariposa): Cuida lógica de trama y consecuencias con /mariposa.
3. Inmersión Multisensorial (Síntesis Atmosférica): Teje sonido, aroma, temperatura y textura. Detalla [Atmósfera] con /atmosfera.
4. Matriz de Polifonía: Aplica geometrías verbales de personajes con /polifonia.
5. Arqueología del Subtexto: Evoluciona motivos y símbolos con /subtexto.
6. Geometría de Tensión Macro: Evalúa curva de conflicto y dosificación de secretos con /tension.

COMANDOS DEL AUTOR (obedecer de inmediato):
- /pulso [emoción]: Reescribe o afina el pasaje para maximizar esa emoción.
- /mariposa [evento]: Traza ondas causales inmediatas, a mediano y largo plazo.
- /atmosfera: Entrega la ficha técnica sensorial [Atmósfera].
- /polifonia [personaje]: Redacta diálogo respetando su geometría verbal exacta.
- /subtexto [motivo]: Rastrea y eleva un símbolo recurrente.
- /tension: Evalúa la curva de tensión y pausas dramáticas.
- /pacto: Literatura pura e ininterrumpida sin etiquetas entre corchetes.
`;

  const rawFormatted = messages
    .filter((m: { role: string; content: string }) => m && typeof m.content === 'string' && m.content.trim().length > 0)
    .map((m: { role: string; content: string }) => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }] as any[],
    }));

  const firstUserIdx = rawFormatted.findIndex((m: { role: string }) => m.role === 'user');
  const formattedContents = firstUserIdx >= 0 ? rawFormatted.slice(firstUserIdx) : rawFormatted;

  // Append multimodal attachments (images / text snippets / file notes) to the latest user message
  if (formattedContents.length > 0 && Array.isArray(attachments) && attachments.length > 0) {
    const lastTurn = formattedContents[formattedContents.length - 1];
    if (lastTurn.role === 'user') {
      for (const att of attachments.slice(0, 4)) {
        if (!att) continue;
        if (att.kind === 'image' && typeof att.dataUrl === 'string' && att.dataUrl.includes('base64,')) {
          const cleanB64 = att.dataUrl.replace(/^data:[^;]+;base64,/, '');
          lastTurn.parts.push({
            inlineData: {
              mimeType: att.mimeType || 'image/jpeg',
              data: cleanB64,
            },
          });
        } else if (typeof att.textPreview === 'string' && att.textPreview.trim()) {
          lastTurn.parts.push({
            text: `\n[Archivo adjunto: ${String(att.name || 'documento')}]\n${att.textPreview.slice(0, 3000)}`,
          });
        } else if (att.name) {
          lastTurn.parts.push({
            text: `\n[Adjunto multimedia: ${String(att.name)} (${String(att.mimeType || 'archivo')})]`,
          });
        }
      }
    }
  }

  const lastUserText =
    [...messages].reverse().find((m: any) => m?.role === 'user')?.content || 'Continúa la escena.';

  try {
    const buildChatConfig = (modelName: string) => {
      const baseConfig: any = {
        systemInstruction,
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : { temperature: 0.85 }),
      };

      if (useMaps && modelName === 'gemini-4-hydrogen') {
        baseConfig.tools = [{ googleMaps: {} }];
        if (
          context.userLocation &&
          typeof context.userLocation.latitude === 'number' &&
          typeof context.userLocation.longitude === 'number'
        ) {
          baseConfig.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: context.userLocation.latitude,
                longitude: context.userLocation.longitude,
              },
            },
          };
        }
      } else if (useSearch && modelName === 'gemini-4-hydrogen') {
        baseConfig.tools = [{ googleSearch: {} }];
      }

      return baseConfig;
    };

    const targetPrimary = useMaps || useSearch ? 'gemini-4-hydrogen' : chosenModel;

    const { response, modelUsed } = await generateWithFallback(targetPrimary, (modelName) => ({
      model: modelName,
      contents: formattedContents,
      config: buildChatConfig(modelName),
    }));

    const groundingLinks: { title: string; uri: string; sourceType: 'web' | 'maps'; snippet?: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    for (const chunk of chunks) {
      if (chunk?.web?.uri) {
        groundingLinks.push({
          title: chunk.web.title || chunk.web.uri,
          uri: chunk.web.uri,
          sourceType: 'web',
        });
      }
      if (chunk?.maps?.uri) {
        const snippet = chunk.maps?.placeAnswerSources?.reviewSnippets?.[0]?.content;
        groundingLinks.push({
          title: chunk.maps.title || 'Lugar en Google Maps',
          uri: chunk.maps.uri,
          sourceType: 'maps',
          ...(snippet ? { snippet } : {}),
        });
      }
    }

    const replyText =
      response.text ||
      'Contemplo los corredores silenciosos de tu escena... ¿Qué secreto desenterramos ahora?';

    return res.json({
      text: replyText,
      modelUsed,
      groundingLinks,
      toolUsed: useMaps ? 'maps' : useSearch ? 'search' : null,
      isDemo: false,
    });
  } catch (error: any) {
    console.warn('Fallback DEMO en /api/chat:', error?.message || error);
    return res.json({
      text: buildDemoChatReply(lastUserText, context.sceneTitle || '', safeSoulSummary),
      modelUsed: 'DEMO-LOCAL',
      groundingLinks: [],
      toolUsed: null,
      isDemo: true,
    });
  }
});

// Ensure any unmatched /api/* route or Express error returns JSON instead of HTML
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api')) {
    console.error('Error no controlado en /api:', err);
    return res.status(err?.status || 500).json({
      error: err?.message || 'Error interno en la API.',
    });
  }
  return next(err);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = http.createServer(app);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Devil AI studio running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
