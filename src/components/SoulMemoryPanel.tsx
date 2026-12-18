import React, { useRef, useState } from 'react';
import { ShieldAlert, Sparkles, Upload, Save, Check, Trash2, X, Brain } from 'lucide-react';
import { SoulMemoryData } from '../types';

export const SOUL_MEMORY_STORAGE_KEY = 'devil_ai_soul_memory_v1';

export function sanitizeAndSummarizeMemory(soulText: string, importedMemory: string): string {
  const combined = [soulText.trim(), importedMemory.trim()].filter(Boolean).join('\n\n');
  if (!combined) return '';

  const sanitized = combined
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[CLAVE_OMITIDA]')
    .replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[CLAVE_OMITIDA]')
    .replace(/ghp_[0-9A-Za-z]{20,}/g, '[TOKEN_OMITIDO]')
    .replace(/Bearer\s+[0-9A-Za-z\.\-_]{16,}/gi, 'Bearer [TOKEN_OMITIDO]')
    .replace(/(password|contrase[nñ]a|clave|api[_-]?key|secret|token)\s*[:=]\s*\S+/gi, '$1=[OMITIDO]')
    .replace(/\s+/g, ' ')
    .trim();

  return sanitized.slice(0, 650);
}

export function loadSoulMemory(): SoulMemoryData {
  try {
    const raw = localStorage.getItem(SOUL_MEMORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        soulText: typeof parsed.soulText === 'string' ? parsed.soulText : '',
        importedMemory: typeof parsed.importedMemory === 'string' ? parsed.importedMemory : '',
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    soulText:
      'Devil AI · Estudio Ángel Caído: prosa gótica con fuego neón, ritmo visceral en español (es-MX), respeto estricto por la Matriz de Polifonía.',
    importedMemory: '',
    updatedAt: Date.now(),
  };
}

interface SoulMemoryPanelProps {
  memory: SoulMemoryData;
  onSaveMemory: (next: SoulMemoryData) => void;
  onClose: () => void;
}

export const SoulMemoryPanel: React.FC<SoulMemoryPanelProps> = ({
  memory,
  onSaveMemory,
  onClose,
}) => {
  const [soulText, setSoulText] = useState(memory.soulText);
  const [importedMemory, setImportedMemory] = useState(memory.importedMemory);
  const [savedFlag, setSavedFlag] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const safeSummary = sanitizeAndSummarizeMemory(soulText, importedMemory);

  const handleSave = () => {
    onSaveMemory({
      soulText,
      importedMemory,
      updatedAt: Date.now(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setImportedMemory((prev) =>
        prev.trim() ? `${prev.trim()}\n\n${text.slice(0, 4000)}` : text.slice(0, 4000)
      );
    } catch {
      // ignore read failure
    }
  };

  const handleClear = () => {
    setSoulText('');
    setImportedMemory('');
    onSaveMemory({ soulText: '', importedMemory: '', updatedAt: Date.now() });
    setConfirmClear(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-purple-500/50 bg-[#0d0716] shadow-[0_0_50px_rgba(168,85,247,0.3)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-purple-900/60 pb-3">
          <div className="flex items-center gap-2.5">
            <Brain className="w-5 h-5 text-fuchsia-400" />
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-purple-100">
                Memoria / Alma de Devil AI (Local)
              </h3>
              <p className="text-[11px] text-stone-400">
                Se guarda únicamente en tu navegador y solo un resumen público-seguro entra al chat.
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

        {/* Security Warning Banner */}
        <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 p-3 flex items-start gap-2.5 text-xs text-amber-200">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold uppercase tracking-wide text-amber-300">
              Aviso de seguridad:
            </span>{' '}
            NO pegues contraseñas, claves API, tokens privados ni datos personales sensibles.
            Devil AI filtra patrones de claves automáticamente y solo usa un resumen público-seguro.
          </div>
        </div>

        {/* Editable Soul Memory */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-purple-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
            Alma y Preferencias Literarias (editable)
          </label>
          <textarea
            value={soulText}
            onChange={(e) => setSoulText(e.target.value)}
            rows={4}
            placeholder="Describe el estilo, reglas de tu universo, obsesiones temáticas y voz preferida..."
            className="w-full rounded-xl bg-stone-950/90 border border-purple-900/60 p-3 text-xs text-stone-200 focus:border-fuchsia-500 focus:outline-none"
          />
        </div>

        {/* Paste or Upload Memory from other AIs */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-orange-200">
              Importar / Pegar Memoria de otras IA (.txt, .md, .json)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.json,text/plain"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 border border-orange-600/50 text-[11px] text-orange-300 flex items-center gap-1.5"
            >
              <Upload className="w-3 h-3" />
              <span>Subir archivo</span>
            </button>
          </div>
          <textarea
            value={importedMemory}
            onChange={(e) => setImportedMemory(e.target.value)}
            rows={4}
            placeholder="Pega aquí notas de personaje, glosarios o memoria exportada de otra IA (sin contraseñas ni claves)..."
            className="w-full rounded-xl bg-stone-950/90 border border-stone-800 p-3 text-xs text-stone-200 focus:border-orange-500 focus:outline-none"
          />
        </div>

        {/* Public-safe summary preview */}
        <div className="rounded-xl border border-stone-800 bg-black/60 p-3 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-fuchsia-300">
            Resumen público-seguro inyectado en la instrucción de sistema:
          </div>
          <p className="text-[11px] text-stone-300 leading-relaxed">
            {safeSummary || 'Sin memoria activa todavía.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-purple-950/70">
          {confirmClear ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-rose-300">¿Borrar memoria local?</span>
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-xs font-semibold"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 rounded-lg bg-stone-800 text-stone-300 text-xs"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-xs text-stone-400 hover:text-rose-300 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-700 via-purple-700 to-orange-600 hover:from-fuchsia-600 hover:to-orange-500 text-white text-xs font-display font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(192,38,211,0.4)]"
          >
            {savedFlag ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{savedFlag ? 'Memoria Guardada' : 'Guardar Memoria Local'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
