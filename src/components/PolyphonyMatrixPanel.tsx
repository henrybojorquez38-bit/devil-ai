import React, { useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Circle,
  MessageSquarePlus,
  Sliders,
  X
} from 'lucide-react';
import { CharacterProfile, VoiceName } from '../types';
import { Language } from '../i18n';

const VOICE_LIST: { id: VoiceName; label: string }[] = [
  { id: 'Fenrir', label: 'Hombre grave (Fenrir)' },
  { id: 'Puck', label: 'Hombre natural (Puck)' },
  { id: 'Kore', label: 'Mujer (Kore)' },
];

interface PolyphonyMatrixPanelProps {
  profiles: CharacterProfile[];
  onAddProfile: (profile: Omit<CharacterProfile, 'id'>) => Promise<void>;
  onToggleProfile: (id: number | string, nextActive: boolean) => Promise<void>;
  onDeleteProfile: (id: number | string) => Promise<void>;
  onInvokeCharacter: (characterName: string) => void;
  onClose: () => void;
  lang: Language;
}

export const PolyphonyMatrixPanel: React.FC<PolyphonyMatrixPanelProps> = ({
  profiles,
  onAddProfile,
  onToggleProfile,
  onDeleteProfile,
  onInvokeCharacter,
  onClose,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState('');
  const [archetype, setArchetype] = useState('');
  const [lexicon, setLexicon] = useState('');
  const [syntaxPattern, setSyntaxPattern] = useState('');
  const [tacticalPauses, setTacticalPauses] = useState('');
  const [deceptionLevel, setDeceptionLevel] = useState(55);
  const [voicePersona, setVoicePersona] = useState<VoiceName>('Fenrir');

  const PRESETS: Omit<CharacterProfile, 'id'>[] = [
    {
      name: 'Padre Malachi',
      archetype: 'Sacerdote Desquiciado',
      lexicon: 'incienso quemado, culpa antigua, ceniza sacramental, óxido, absolución',
      syntaxPattern: 'Oraciones litúrgicas largas quebradas por imperativos febriles y preguntas retóricas',
      tacticalPauses: 'Silencios densos (...) antes de pronunciar nombres o pecados',
      deceptionLevel: 75,
      voicePersona: 'Fenrir',
      isActive: true,
    },
    {
      name: 'Vesper Kael',
      archetype: 'Buza Pragmática',
      lexicon: 'presión, lastre, válvula, salobre, sellado, oxígeno residual',
      syntaxPattern: 'Frases cortas, secas y técnicas; cero adornos poéticos',
      tacticalPauses: 'Cortes abruptos tras cifras exactas o advertencias de peligro',
      deceptionLevel: 25,
      voicePersona: 'Kore',
      isActive: true,
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !archetype.trim() || !lexicon.trim() || !syntaxPattern.trim() || !tacticalPauses.trim()) {
      return;
    }
    setIsSaving(true);
    try {
      await onAddProfile({
        name: name.trim(),
        archetype: archetype.trim(),
        lexicon: lexicon.trim(),
        syntaxPattern: syntaxPattern.trim(),
        tacticalPauses: tacticalPauses.trim(),
        deceptionLevel,
        voicePersona,
        isActive: true,
      });
      setName('');
      setArchetype('');
      setLexicon('');
      setSyntaxPattern('');
      setTacticalPauses('');
      setDeceptionLevel(55);
      setIsAdding(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="border-b border-red-900/60 bg-[#0d050a]/95 p-3.5 space-y-3 max-h-[320px] overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-red-400" />
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-red-200">
              Matriz de Polifonía (Geometría Verbal)
            </h4>
            <p className="text-[10px] text-stone-400">
              Restricciones activas de léxico, sintaxis y pausas tácticas aplicadas por Devil AI
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-600/60 text-[11px] font-semibold flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Nuevo Perfil</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-white border border-stone-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Archetype Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-mono text-orange-400 uppercase flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" />
          Arquetipos Base:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            disabled={isSaving}
            onClick={async () => {
              setIsSaving(true);
              try {
                await onAddProfile(preset);
              } finally {
                setIsSaving(false);
              }
            }}
            className="px-2 py-0.5 rounded-lg bg-stone-900/90 hover:bg-orange-950/70 border border-stone-700 hover:border-orange-500/60 text-[10px] text-stone-300 hover:text-orange-200 transition-colors"
          >
            + {preset.name} ({preset.archetype})
          </button>
        ))}
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-red-800/50 bg-black/60 p-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del personaje"
              required
              className="rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1.5 text-xs text-stone-200 focus:border-red-500 focus:outline-none"
            />
            <input
              type="text"
              value={archetype}
              onChange={(e) => setArchetype(e.target.value)}
              placeholder="Arquetipo (ej. Sacerdote Caído)"
              required
              className="rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1.5 text-xs text-stone-200 focus:border-red-500 focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={lexicon}
            onChange={(e) => setLexicon(e.target.value)}
            placeholder="Léxico obsesivo (palabras clave, metáforas)"
            required
            className="w-full rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1.5 text-xs text-stone-200 focus:border-red-500 focus:outline-none"
          />

          <input
            type="text"
            value={syntaxPattern}
            onChange={(e) => setSyntaxPattern(e.target.value)}
            placeholder="Patrón sintáctico (ej. seco y cortante / barroco)"
            required
            className="w-full rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1.5 text-xs text-stone-200 focus:border-red-500 focus:outline-none"
          />

          <input
            type="text"
            value={tacticalPauses}
            onChange={(e) => setTacticalPauses(e.target.value)}
            placeholder="Pausas tácticas (ej. silencios antes de mentir)"
            required
            className="w-full rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1.5 text-xs text-stone-200 focus:border-red-500 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-[11px] text-stone-300">
              <Sliders className="w-3 h-3 text-red-400" />
              <span>{`Engaño: ${deceptionLevel}%`}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={deceptionLevel}
                onChange={(e) => setDeceptionLevel(Number(e.target.value))}
                className="w-24 accent-red-500"
              />
            </label>

            <select
              value={voicePersona}
              onChange={(e) => setVoicePersona(e.target.value as VoiceName)}
              className="rounded-lg bg-stone-950 border border-stone-800 px-2 py-1 text-[11px] font-mono text-stone-200"
            >
              {VOICE_LIST.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isSaving}
              className="px-3 py-1 rounded-lg bg-gradient-to-r from-red-700 to-orange-600 text-white text-[11px] font-semibold"
            >
              {isSaving ? 'Guardando...' : 'Fijar Geometría'}
            </button>
          </div>
        </form>
      )}

      {/* Character Profile Cards */}
      {profiles.length === 0 ? (
        <p className="text-[11px] text-stone-500 italic py-2">
          Aún no hay personajes activos en la Matriz de Polifonía. Añade un arquetipo base o crea uno propio.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {profiles.map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border p-2.5 transition-all ${
                p.isActive
                  ? 'bg-red-950/35 border-red-700/60 shadow-[0_0_12px_rgba(255,30,50,0.12)]'
                  : 'bg-stone-950/60 border-stone-800/80 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => void onToggleProfile(p.id, !p.isActive)}
                    className="shrink-0 text-red-400 hover:text-red-300"
                    title={p.isActive ? 'Desactivar en diálogo' : 'Activar en diálogo'}
                  >
                    {p.isActive ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4 text-stone-600" />}
                  </button>
                  <div className="truncate">
                    <span className="font-display text-xs font-bold text-stone-100">{p.name}</span>
                    <span className="ml-2 text-[10px] font-mono text-orange-300">[{p.archetype}]</span>
                    <span className="ml-2 text-[10px] font-mono text-stone-400">
                      {`Engaño ${p.deceptionLevel}%`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInvokeCharacter(p.name)}
                    className="px-2 py-0.5 rounded-lg bg-orange-950/80 hover:bg-orange-900 text-orange-200 border border-orange-600/50 text-[10px] flex items-center gap-1"
                    title="Generar diálogo respetando su geometría verbal"
                  >
                    <MessageSquarePlus className="w-3 h-3" />
                    <span>Invocar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteProfile(p.id)}
                    className="p-1 rounded-lg text-stone-500 hover:text-red-400 hover:bg-stone-900"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="mt-1.5 grid grid-cols-1 gap-0.5 text-[10px] text-stone-300 pl-6">
                <div><span className="text-red-400 font-semibold">Léxico:</span> {p.lexicon}</div>
                <div><span className="text-red-400 font-semibold">Sintaxis:</span> {p.syntaxPattern}</div>
                <div><span className="text-red-400 font-semibold">Pausas:</span> {p.tacticalPauses}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
