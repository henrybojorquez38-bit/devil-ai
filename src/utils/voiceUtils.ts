import { VoiceName } from '../types';

export const VOICE_STORAGE_KEY = 'devil_ai_voice_id';

const VALID_VOICES: VoiceName[] = ['Fenrir', 'Puck', 'Kore'];

export function getSavedVoice(): VoiceName {
  try {
    const raw = localStorage.getItem(VOICE_STORAGE_KEY);
    if (raw && VALID_VOICES.includes(raw as VoiceName)) {
      return raw as VoiceName;
    }
  } catch {
    // ignore storage errors
  }
  return 'Fenrir'; // Voz original preseleccionada
}

export function saveVoicePreference(voice: VoiceName): void {
  try {
    localStorage.setItem(VOICE_STORAGE_KEY, voice);
  } catch {
    // ignore storage errors
  }
}

export function getVoiceSampleText(voice: VoiceName): string {
  switch (voice) {
    case 'Fenrir':
      return 'Soy Devil AI. Entre las ascuas de neón y las ruinas del cielo, tu historia arde con mi voz original.';
    case 'Puck':
      return 'Aquí Devil AI con timbre masculino natural. Listo para dar ritmo, filo y suspenso a cada escena.';
    case 'Kore':
      return 'Soy Devil AI en registro femenino. Cada susurro entre sombras guarda una verdad por narrar.';
  }
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/\[MODO DEMO[^\]]*\]/gi, '')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/#+\s/g, '')
    .replace(/\[.*?\]/g, '')
    .trim();
}

/**
 * Fallback honesto etiquetado DEMO usando Web Speech API (speechSynthesis es-MX)
 * cuando el servidor TTS no tiene cuota o falla.
 */
export function speakDemoEsMx(
  text: string,
  voice: VoiceName,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (msg: string) => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Tu navegador no soporta speechSynthesis es-MX para el modo DEMO.');
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const cleaned = cleanTextForSpeech(text).slice(0, 1200);
    if (!cleaned) {
      onError?.('No hay texto para narrar.');
      return false;
    }

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'es-MX';

    const voices = window.speechSynthesis.getVoices();
    const esMxVoices = voices.filter(
      (v) => v.lang.toLowerCase().startsWith('es-mx') || v.lang.toLowerCase().startsWith('es')
    );

    if (esMxVoices.length > 0) {
      if (voice === 'Kore') {
        const female = esMxVoices.find((v) =>
          /female|mujer|paulina|sabina|monica|laura|sofia|elena|helena|maria/i.test(v.name)
        );
        if (female) utterance.voice = female;
      } else {
        const male = esMxVoices.find((v) =>
          /male|hombre|jorge|juan|diego|raul|carlos|pablo|enrique/i.test(v.name)
        );
        if (male) utterance.voice = male;
      }
      if (!utterance.voice) {
        utterance.voice = esMxVoices[0];
      }
    }

    // Ajuste de estilo (no clonación) para diferenciar las 3 voces en DEMO
    if (voice === 'Fenrir') {
      utterance.pitch = 0.72;
      utterance.rate = 0.92;
    } else if (voice === 'Puck') {
      utterance.pitch = 0.96;
      utterance.rate = 1.02;
    } else {
      utterance.pitch = 1.15;
      utterance.rate = 0.98;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onError?.('Error en la reproducción DEMO speechSynthesis es-MX.');

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onError?.('No se pudo iniciar la narración DEMO con speechSynthesis es-MX.');
    return false;
  }
}

export function stopDemoSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
