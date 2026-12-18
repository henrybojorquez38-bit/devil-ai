import React from 'react';
import { Wand2, Feather, Compass, Eye, Sparkles, Sliders, Flame } from 'lucide-react';
import { Language, translations } from '../i18n';

interface WritingControlsProps {
  genre: string;
  setGenre: (val: string) => void;
  tone: string;
  setTone: (val: string) => void;
  pov: string;
  setPov: (val: string) => void;
  customGuidance: string;
  setCustomGuidance: (val: string) => void;
  onGenerate: () => void;
  isLoading: boolean;
  hasImage: boolean;
  lang: Language;
}

export const GENRE_PRESETS = [
  'Fantasía Oscura Gótica',
  'Noir Neón Cyberpunk',
  'Mitología de Ángeles Caídos',
  'Horror Cósmico y Weird Fiction',
  'Misterio Victoriano Gaslamp',
  'Realismo Mítico Etéreo',
  'Dark Academia y Cenizas',
];

export const TONE_PRESETS = [
  'Lírico y Perturbador',
  'Siniestro y Tenso',
  'Sombrío y Melancólico',
  'Visceral y Urgente',
  'Neón Abrasador y Blasfemo',
  'Gélido y Desapegado',
];

export const POV_PRESETS = [
  'Tercera Persona Limitada',
  'Primera Persona (Confesional)',
  'Segunda Persona (Tú)',
  'Cronista Omnisciente',
];

export const WritingControls: React.FC<WritingControlsProps> = ({
  genre,
  setGenre,
  tone,
  setTone,
  pov,
  setPov,
  customGuidance,
  setCustomGuidance,
  onGenerate,
  isLoading,
  hasImage,
  lang,
}) => {
  const t = translations[lang];

  return (
    <div className="rounded-2xl border border-orange-950/70 bg-[#0c0915]/95 p-5 sm:p-6 shadow-[0_8px_35px_rgba(255,107,0,0.15)] backdrop-blur-md space-y-5">
      <div className="flex items-center justify-between border-b border-orange-950/60 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-orange-400" />
          <h2 className="font-display text-sm font-semibold tracking-wider uppercase text-stone-200">
            {t.step2}
          </h2>
        </div>
        <span className="text-[11px] text-orange-400 font-mono flex items-center gap-1">
          <Flame className="w-3 h-3 text-orange-400 animate-pulse" />
          Motor Fuego Neón · Devil AI
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5 font-sans-ui">
            <Compass className="w-3.5 h-3.5 text-orange-400" />
            {t.genreLabel}
          </label>
          <div className="relative">
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              disabled={isLoading}
              className="w-full appearance-none rounded-xl bg-stone-900/90 border border-stone-800 px-3.5 py-2.5 text-xs text-stone-200 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors"
            >
              {GENRE_PRESETS.map((g) => (
                <option key={g} value={g} className="bg-stone-900 text-stone-200">
                  {g}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-500 text-xs">
              ▼
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5 font-sans-ui">
            <Feather className="w-3.5 h-3.5 text-rose-400" />
            {t.toneLabel}
          </label>
          <div className="relative">
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              disabled={isLoading}
              className="w-full appearance-none rounded-xl bg-stone-900/90 border border-stone-800 px-3.5 py-2.5 text-xs text-stone-200 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors"
            >
              {TONE_PRESETS.map((tp) => (
                <option key={tp} value={tp} className="bg-stone-900 text-stone-200">
                  {tp}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-500 text-xs">
              ▼
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5 font-sans-ui">
            <Eye className="w-3.5 h-3.5 text-violet-400" />
            {t.povLabel}
          </label>
          <div className="relative">
            <select
              value={pov}
              onChange={(e) => setPov(e.target.value)}
              disabled={isLoading}
              className="w-full appearance-none rounded-xl bg-stone-900/90 border border-stone-800 px-3.5 py-2.5 text-xs text-stone-200 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors"
            >
              {POV_PRESETS.map((p) => (
                <option key={p} value={p} className="bg-stone-900 text-stone-200">
                  {p}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-500 text-xs">
              ▼
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-stone-300 flex items-center justify-between font-sans-ui">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            {t.authorWhisper}
          </span>
        </label>
        <input
          type="text"
          value={customGuidance}
          onChange={(e) => setCustomGuidance(e.target.value)}
          placeholder={t.authorWhisperPlaceholder}
          disabled={isLoading}
          className="w-full rounded-xl bg-stone-900/90 border border-stone-800 px-3.5 py-2.5 text-xs text-stone-200 placeholder-stone-600 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors"
        />
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading || !hasImage}
          className={`w-full relative group overflow-hidden py-4 px-6 rounded-xl font-display text-sm font-bold tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2.5 shadow-lg ${
            !hasImage
              ? 'bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700/50'
              : isLoading
              ? 'bg-orange-950 text-orange-200 cursor-wait border border-orange-600 animate-pulse'
              : 'bg-gradient-to-r from-orange-600 via-rose-700 to-violet-900 hover:from-orange-500 hover:to-violet-800 text-white border border-orange-400/60 shadow-[0_0_30px_rgba(255,107,0,0.4)] hover:shadow-[0_0_45px_rgba(255,107,0,0.6)] active:scale-[0.99]'
          }`}
        >
          {isLoading ? (
            <>
              <Wand2 className="w-4 h-4 animate-spin text-orange-300" />
              <span>{t.generatingBtn}</span>
            </>
          ) : (
            <>
              <Flame className="w-4 h-4 text-orange-300 transition-transform group-hover:scale-125 animate-pulse" />
              <span>{t.generateBtn}</span>
              <Sparkles className="w-4 h-4 text-amber-300 opacity-90 group-hover:opacity-100" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
