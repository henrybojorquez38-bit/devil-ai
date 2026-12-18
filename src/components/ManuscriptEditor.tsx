import React, { useState } from 'react';
import {
  BookText,
  Copy,
  Check,
  Bookmark,
  FileDown,
  Edit3,
  Eye,
  Clock,
  Type,
  Sparkles,
  Flame
} from 'lucide-react';
import { Language, translations } from '../i18n';

interface ManuscriptEditorProps {
  title: string;
  setTitle: (t: string) => void;
  manuscript: string;
  setManuscript: (m: string) => void;
  onSaveChronicle: () => void;
  isSaved: boolean;
  lang: Language;
}

export const ManuscriptEditor: React.FC<ManuscriptEditorProps> = ({
  title,
  setTitle,
  manuscript,
  setManuscript,
  onSaveChronicle,
  isSaved,
  lang,
}) => {
  const t = translations[lang];
  const [copied, setCopied] = useState(false);
  const [isEditingMode, setIsEditingMode] = useState(false);

  const wordCount = manuscript.trim() ? manuscript.trim().split(/\s+/).length : 0;
  const charCount = manuscript.length;
  const readingTimeMinutes = Math.ceil(wordCount / 180);

  const handleCopy = () => {
    navigator.clipboard.writeText(`${title ? title + '\n\n' : ''}${manuscript}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportMarkdown = () => {
    const content = `# ${title || 'Untitled Scene'}\n\n${manuscript}\n\n*Ghostwritten with Demonio AI - Fallen Angel Studio*`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(title || 'story').toLowerCase().replace(/\s+/g, '-')}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const firstLetter = manuscript.trim().charAt(0);
  const restOfStory = manuscript.trim().slice(1);

  return (
    <div className="rounded-2xl border border-orange-950/70 bg-[#0d0916]/95 shadow-[0_10px_40px_rgba(255,107,0,0.15)] backdrop-blur-md overflow-hidden">
      {/* Editor Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-b border-orange-950/60 bg-[#120c1f]">
        <div className="flex items-center gap-2">
          <BookText className="w-4 h-4 text-orange-400" />
          <span className="font-display text-xs font-bold uppercase tracking-wider text-stone-200">
            {t.step4}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono text-orange-300 bg-orange-950/60 border border-orange-700/40">
            <Flame className="w-2.5 h-2.5 text-orange-400 animate-pulse" /> Apertura de Capítulo
          </span>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setIsEditingMode(!isEditingMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 border ${
              isEditingMode
                ? 'bg-orange-950/90 text-orange-200 border-orange-600/60'
                : 'bg-stone-900 text-stone-300 hover:text-white border-stone-800'
            }`}
          >
            {isEditingMode ? (
              <>
                <Eye className="w-3.5 h-3.5 text-orange-400" />
                <span>{t.parchmentMode}</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5 text-stone-400" />
                <span>{t.editMode}</span>
              </>
            )}
          </button>

          <button
            onClick={handleCopy}
            className="p-1.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-white text-xs transition-colors flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-stone-400" />
                <span className="hidden sm:inline">{t.copy}</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportMarkdown}
            className="p-1.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-white text-xs transition-colors flex items-center gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5 text-stone-400" />
            <span className="hidden sm:inline">{t.export}</span>
          </button>

          <button
            onClick={onSaveChronicle}
            className={`p-1.5 px-3.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 border shadow-[0_0_15px_rgba(255,107,0,0.15)] ${
              isSaved
                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
                : 'bg-gradient-to-r from-orange-950/80 to-rose-950/80 hover:from-orange-900/80 hover:to-rose-900/80 text-orange-200 border-orange-700/50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 text-orange-300" />
            <span>{isSaved ? t.saved : t.saveDraft}</span>
          </button>
        </div>
      </div>

      {/* Title Input */}
      <div className="px-6 pt-5 pb-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Crónica Caída sin título..."
          className="w-full bg-transparent font-display text-xl sm:text-2xl font-bold tracking-wide text-orange-100 placeholder-stone-600 focus:outline-none border-b border-transparent focus:border-orange-600/60 transition-colors pb-1 drop-shadow-[0_0_10px_rgba(255,107,0,0.3)]"
        />
      </div>

      {/* Manuscript Body */}
      <div className="px-6 py-4">
        {isEditingMode ? (
          <textarea
            value={manuscript}
            onChange={(e) => setManuscript(e.target.value)}
            rows={10}
            className="w-full rounded-xl bg-stone-950/90 border border-stone-800 p-4 font-serif-story text-base sm:text-lg text-stone-200 leading-relaxed focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors resize-y"
          />
        ) : (
          <div className="relative rounded-2xl bg-gradient-to-b from-[#140e1f] via-[#100a18] to-[#0a0711] border border-orange-950/60 p-6 sm:p-8 shadow-inner">
            {manuscript.trim() ? (
              <p className="font-serif-story text-lg sm:text-xl text-[#e8e4dc] leading-relaxed tracking-wide selection:bg-orange-900/80">
                <span className="float-left font-display text-5xl sm:text-6xl leading-none pr-3 pt-1 text-transparent bg-clip-text bg-gradient-to-br from-orange-400 via-rose-300 to-amber-200 font-bold drop-shadow-[0_0_15px_rgba(255,107,0,0.5)]">
                  {firstLetter}
                </span>
                {restOfStory}
              </p>
            ) : (
              <p className="font-serif-story text-stone-500 italic text-base">
                El pergamino de neón espera la tinta caída de Devil AI...
              </p>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-orange-950/50 pt-4 text-[11px] text-stone-500 font-sans-ui">
              <span className="italic text-stone-400 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-orange-400" />
                Haz clic en &ldquo;{t.editMode}&rdquo; para pulir la prosa directamente.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Meta Stats */}
      <div className="flex items-center justify-between px-6 py-3 border-t border-orange-950/50 bg-[#07050d] text-[11px] font-mono text-stone-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <Type className="w-3 h-3 text-stone-500" />
            <span>{wordCount} palabras</span>
          </span>
          <span className="hidden sm:inline text-stone-600">&bull;</span>
          <span className="hidden sm:inline">{charCount} caracteres</span>
        </div>
        <div className="flex items-center gap-1.5 text-stone-400">
          <Clock className="w-3 h-3 text-orange-400" />
          <span>~{readingTimeMinutes} min de lectura</span>
        </div>
      </div>
    </div>
  );
};
