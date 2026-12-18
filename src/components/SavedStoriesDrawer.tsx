import React from 'react';
import { X, BookOpen, Trash2, ArrowRight, Calendar, BookmarkCheck } from 'lucide-react';
import { SavedStory } from '../types';
import { Language, translations } from '../i18n';

interface SavedStoriesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  stories: SavedStory[];
  onLoadStory: (story: SavedStory) => void;
  onDeleteStory: (id: string) => void;
  lang: Language;
}

export const SavedStoriesDrawer: React.FC<SavedStoriesDrawerProps> = ({
  isOpen,
  onClose,
  stories,
  onLoadStory,
  onDeleteStory,
  lang,
}) => {
  const t = translations[lang];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-md bg-[#0d0917] border-l border-orange-950/70 h-full flex flex-col shadow-[0_0_50px_rgba(255,107,0,0.25)]">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-orange-950/60 bg-[#120c1f]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-orange-400" />
            <h2 className="font-display text-base font-bold tracking-wider uppercase text-stone-200">
              {t.vaultTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-900/80 hover:bg-stone-800 text-stone-400 hover:text-white border border-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Story List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {stories.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-950/50 border border-orange-600/40 flex items-center justify-center text-orange-400 shadow-[0_0_15px_rgba(255,107,0,0.3)]">
                <BookmarkCheck className="w-6 h-6" />
              </div>
              <h3 className="font-display text-stone-300 font-semibold text-sm">
                {t.noStories}
              </h3>
              <p className="text-xs text-stone-500 max-w-xs mx-auto font-sans-ui">
                {t.noStoriesDesc}
              </p>
            </div>
          ) : (
            stories.map((story) => (
              <div
                key={story.id}
                className="group relative rounded-2xl border border-stone-800 hover:border-orange-500/70 bg-stone-900/70 p-4 transition-all hover:shadow-[0_0_25px_rgba(255,107,0,0.2)] flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  {story.imageThumbnail && (
                    <img
                      src={story.imageThumbnail}
                      alt={story.title}
                      className="w-16 h-16 rounded-xl object-cover border border-orange-950 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-display text-sm font-bold text-orange-200 truncate group-hover:text-orange-100">
                      {story.title || 'Escena Caída sin título'}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-stone-400 mt-0.5">
                      <span className="text-orange-400 font-medium">{story.genre}</span>
                      <span>&bull;</span>
                      <span>{story.tone}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-stone-500 mt-1">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-stone-400 font-serif-story line-clamp-2 italic leading-relaxed">
                  &ldquo;{story.manuscript}&rdquo;
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-stone-800/80">
                  <button
                    onClick={() => onDeleteStory(story.id)}
                    className="p-1.5 rounded-xl text-stone-500 hover:text-orange-400 hover:bg-stone-800 transition-colors text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.delete}</span>
                  </button>

                  <button
                    onClick={() => {
                      onLoadStory(story);
                      onClose();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-950/80 to-rose-950/80 hover:from-orange-900/90 hover:to-rose-900/90 border border-orange-600/50 text-orange-200 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-[0_0_15px_rgba(255,107,0,0.2)]"
                  >
                    <span>{t.loadStory}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
