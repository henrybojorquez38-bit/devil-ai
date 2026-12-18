import React from 'react';
import { BookOpen, Sparkles, Brain, Palette, Code2 } from 'lucide-react';
import { Language, translations } from '../i18n';

const DEVIL_LOGO_ASSET = '/assets/aistudio/1000012525_1_kaf6_c0391410.png';

interface HeaderProps {
  onOpenChronicles: () => void;
  savedCount: number;
  onNewStory: () => void;
  onOpenSoulMemory: () => void;
  onOpenLocalStudio: () => void;
  onOpenCodeExporter: () => void;
  lang: Language;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenChronicles,
  savedCount,
  onNewStory,
  onOpenSoulMemory,
  onOpenLocalStudio,
  onOpenCodeExporter,
  lang,
}) => {
  const t = translations[lang];

  return (
    <header className="border-b border-orange-950/50 bg-[#07050b]/95 backdrop-blur-md sticky top-0 z-40 transition-all shadow-[0_4px_30px_rgba(255,107,0,0.15)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Brand & Devil AI Logo (Encabezado) */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl overflow-hidden border-2 border-fuchsia-500/75 shadow-[0_0_24px_rgba(232,121,249,0.45)] bg-[#0b0212] shrink-0 p-0.5">
            <img
              src={DEVIL_LOGO_ASSET}
              alt="Devil AI Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="font-display font-extrabold text-xl sm:text-2xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-300 via-orange-200 to-rose-300 drop-shadow-[0_0_15px_rgba(255,107,0,0.4)] truncate">
                {t.brandTitle}
              </h1>
              <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-widest uppercase bg-gradient-to-r from-orange-950/90 to-purple-950/90 border border-orange-600/50 text-orange-300 shadow-[0_0_10px_rgba(255,107,0,0.2)]">
                <Sparkles className="w-2.5 h-2.5 text-orange-400" /> {t.headerBadge}
              </span>
            </div>
            <p className="text-xs text-stone-400 font-sans-ui hidden md:block truncate">
              {t.studioSubtitle}
            </p>
          </div>
        </div>

        {/* Actions (Todo en es-MX, sin integración de cuentas) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSoulMemory}
            className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-purple-950/80 hover:bg-purple-900/90 border border-fuchsia-600/50 text-fuchsia-200 transition-all flex items-center gap-1.5"
            title="Memoria / Alma local de Devil AI"
          >
            <Brain className="w-3.5 h-3.5 text-fuchsia-400" />
            <span className="hidden md:inline">Memoria / Alma</span>
          </button>

          <button
            type="button"
            onClick={onOpenLocalStudio}
            className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-stone-900/90 hover:bg-stone-800 border border-orange-500/40 text-orange-200 transition-all flex items-center gap-1.5"
            title="Estudio local Canvas PNG, WebM 15s y HTML"
          >
            <Palette className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden lg:inline">Estudio Local</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodeExporter}
            className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-stone-900/90 hover:bg-stone-800 border border-stone-700/80 text-stone-200 transition-all flex items-center gap-1.5"
            title="Ver, copiar y descargar código limpio"
          >
            <Code2 className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">Código</span>
          </button>

          <button
            type="button"
            onClick={onNewStory}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium tracking-wide bg-stone-900/90 hover:bg-stone-800 border border-stone-700/80 text-stone-200 hover:text-white transition-colors flex items-center gap-1.5"
            title="Iniciar una nueva escena"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden sm:inline">{t.newScene}</span>
          </button>

          <button
            type="button"
            onClick={onOpenChronicles}
            className="relative px-3 py-1.5 rounded-xl text-xs font-medium tracking-wide bg-gradient-to-r from-orange-950/70 to-rose-950/70 hover:from-orange-900/70 hover:to-rose-900/70 border border-orange-700/50 text-orange-200 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(255,107,0,0.2)]"
          >
            <BookOpen className="w-3.5 h-3.5 text-orange-300" />
            <span className="hidden sm:inline">{t.chronicles}</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-orange-600 text-white font-bold">
                {savedCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
