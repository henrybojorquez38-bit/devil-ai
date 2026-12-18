import React, { useState } from 'react';
import { Code2, Copy, Check, Download, X } from 'lucide-react';
import { CharacterProfile, ChatMessage } from '../types';

type CodeFormat = 'json' | 'txt' | 'js' | 'py';

interface CleanCodeExporterProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  sceneTitle: string;
  manuscript: string;
  profiles: CharacterProfile[];
}

export const CleanCodeExporter: React.FC<CleanCodeExporterProps> = ({
  isOpen,
  onClose,
  messages,
  sceneTitle,
  manuscript,
  profiles,
}) => {
  const [format, setFormat] = useState<CodeFormat>('json');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const cleanMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
    timestamp: new Date(m.timestamp).toISOString(),
    model: m.modelUsed || 'gemini-4-hydrogen',
  }));

  const latestUserPrompt =
    [...messages].reverse().find((m) => m.role === 'user')?.content ||
    'Continúa la escena con tensión de fuego neón.';

  const buildContent = (fmt: CodeFormat): string => {
    switch (fmt) {
      case 'json':
        return JSON.stringify(
          {
            app: 'Devil AI — Estudio Ángel Caído',
            language: 'es-MX',
            sceneTitle: sceneTitle || 'Sin título',
            manuscript,
            activeCharacters: profiles.filter((p) => p.isActive).map((p) => ({
              name: p.name,
              archetype: p.archetype,
              voicePersona: p.voicePersona,
            })),
            conversation: cleanMessages,
          },
          null,
          2
        );
      case 'txt':
        return [
          '=== DEVIL AI · ESTUDIO ÁNGEL CAÍDO ===',
          `Escena: ${sceneTitle || 'Sin título'}`,
          '',
          '--- MANUSCRITO ---',
          manuscript || '(Sin manuscrito todavía)',
          '',
          '--- CONVERSACIÓN ---',
          ...messages.map(
            (m) =>
              `[${m.role === 'user' ? 'AUTOR' : 'DEVIL AI'}] (${new Date(m.timestamp).toLocaleString('es-MX')}):\n${m.content}\n`
          ),
        ].join('\n');
      case 'js':
        return `// Plantilla limpia Devil AI (JavaScript / Fetch, sin secretos en cliente)
const payload = {
  model: 'gemini-4-hydrogen',
  messages: [
    { role: 'user', content: ${JSON.stringify(latestUserPrompt)} }
  ],
  context: {
    sceneTitle: ${JSON.stringify(sceneTitle || 'Crónica Ángel Caído')},
    lang: 'es-MX'
  }
};

async function consultarDevilAI() {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  console.log(data.text);
}

consultarDevilAI();
`;
      case 'py':
        return `# Plantilla limpia Devil AI (Python, sin secretos ni claves embebidas)
import json
import urllib.request

BASE_URL = "http://localhost:3000"  # Reemplaza por la URL de tu servidor Devil AI

payload = {
    "model": "gemini-4-hydrogen",
    "messages": [
        {"role": "user", "content": ${JSON.stringify(latestUserPrompt)}}
    ],
    "context": {
        "sceneTitle": ${JSON.stringify(sceneTitle || 'Crónica Ángel Caído')},
        "lang": "es-MX"
    },
}

req = urllib.request.Request(
    f"{BASE_URL}/api/chat",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST",
)

with urllib.request.urlopen(req) as resp:
    data = json.loads(resp.read().decode("utf-8"))
    print(data.get("text", ""))
`;
    }
  };

  const currentCode = buildContent(format);
  const extMap: Record<CodeFormat, string> = {
    json: 'json',
    txt: 'txt',
    js: 'js',
    py: 'py',
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleDownload = () => {
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devil-ai-export.${extMap[format]}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-orange-500/50 bg-[#0c0612] shadow-[0_0_50px_rgba(255,107,0,0.3)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-orange-950/60 pb-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-orange-100">
                Código Limpio y Exportación (Sin Secretos)
              </h3>
              <p className="text-[11px] text-stone-400">
                Visualiza, copia o descarga la sesión en JSON, TXT, JavaScript o Python.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-white border border-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format tabs + actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'json', label: 'JSON' },
                { id: 'txt', label: 'TXT' },
                { id: 'js', label: 'JavaScript' },
                { id: 'py', label: 'Python' },
              ] as { id: CodeFormat; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormat(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-colors ${
                  format === tab.id
                    ? 'bg-orange-950/90 border-orange-500 text-orange-100'
                    : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs text-stone-200 flex items-center gap-1.5"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-orange-400" />
                  <span>Copiar</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-rose-700 hover:from-orange-500 hover:to-rose-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar .{extMap[format]}</span>
            </button>
          </div>
        </div>

        {/* Code viewer */}
        <pre className="flex-1 overflow-auto rounded-xl bg-black/85 border border-stone-800 p-4 text-xs font-mono text-stone-200 leading-relaxed max-h-[55vh] whitespace-pre-wrap">
          {currentCode}
        </pre>
      </div>
    </div>
  );
};
