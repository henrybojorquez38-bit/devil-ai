import React from 'react';
import { Eye, Wind, Key, Flame } from 'lucide-react';
import { MoodAnalysis } from '../types';
import { Language, translations } from '../i18n';

interface SceneAnalysisProps {
  analysis: MoodAnalysis;
  lang: Language;
}

export const SceneAnalysis: React.FC<SceneAnalysisProps> = ({ analysis, lang }) => {
  const t = translations[lang];

  return (
    <div className="rounded-2xl border border-orange-950/70 bg-[#0d0915]/95 p-5 sm:p-6 shadow-[0_8px_35px_rgba(255,107,0,0.15)] backdrop-blur-md space-y-4">
      <div className="flex items-center justify-between border-b border-orange-950/60 pb-3">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-orange-400" />
          <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-stone-200">
            {t.step3}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {analysis.isDemo && (
            <span className="text-[10px] tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-amber-950/90 border border-amber-500/60 text-amber-200 font-mono font-bold">
              DEMO
            </span>
          )}
          <span className="text-[10px] tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-orange-950/60 border border-orange-700/40 text-orange-300 font-mono shadow-[0_0_10px_rgba(255,107,0,0.2)]">
            Síntesis Visual
          </span>
        </div>
      </div>

      <div className="relative rounded-xl bg-stone-900/70 border border-orange-950/50 p-4 shadow-[inset_0_0_20px_rgba(255,107,0,0.05)]">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-orange-950/60 text-orange-400 border border-orange-700/40 shrink-0 mt-0.5 shadow-[0_0_10px_rgba(255,107,0,0.3)]">
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-orange-300 mb-1 font-display">
              {t.resonance}
            </h4>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-sans-ui">
              {analysis.atmosphere}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-stone-400 font-sans-ui">
          <Wind className="w-3.5 h-3.5 text-rose-400" />
          <span>{t.sensoryAnchors}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {analysis.sensoryAnchors.map((anchor, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-stone-900/50 border border-stone-800/80 text-xs text-stone-300 hover:border-orange-500/40 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(255,107,0,0.8)] shrink-0" />
              <span className="leading-snug">{anchor}</span>
            </div>
          ))}
        </div>
      </div>

      {analysis.loreClues && analysis.loreClues.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-400 font-sans-ui">
            <Key className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.loreSeeds}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {analysis.loreClues.map((clue, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-orange-950/20 border border-orange-900/30 text-xs text-orange-200/90 leading-snug"
              >
                <span className="font-mono text-orange-500 font-bold text-[10px] mt-0.5">
                  #{idx + 1}
                </span>
                <span>{clue}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
