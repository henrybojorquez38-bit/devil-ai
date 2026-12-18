import React from 'react';
import { ExternalLink, BookOpen, Compass, Mail, Search } from 'lucide-react';

const SXCANER_DOORS = [
  {
    name: 'WWBookscaner',
    url: 'https://wwbookscaner-search.ai.studio',
    highlight: true,
  },
  {
    name: 'GAMETA',
    url: 'https://gameta.ai.studio',
    highlight: false,
  },
  {
    name: 'Taller-SIM dev',
    url: 'https://taller-sim-dev.ai.studio',
    highlight: false,
  },
  {
    name: 'Sistemobile',
    url: 'https://sistemobile.ai.studio',
    highlight: false,
  },
  {
    name: 'WWsmobile',
    url: 'https://wwsmobile.ai.studio',
    highlight: false,
  },
];

const OFFICIAL_DOORS = [
  {
    name: 'Gmail',
    url: 'https://mail.google.com',
    icon: Mail,
  },
  {
    name: 'Google',
    url: 'https://www.google.com',
    icon: Search,
  },
];

export const EcosystemBar: React.FC = () => {
  return (
    <section
      aria-label="Puertas del Ecosistema SXcaner y Puertas Oficiales"
      className="rounded-2xl border border-purple-900/50 bg-[#0b0412]/90 px-4 py-3 shadow-[0_4px_25px_rgba(147,51,234,0.16)] backdrop-blur-md"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5 mr-1">
            <Compass className="w-3.5 h-3.5 text-fuchsia-400" />
            Ecosistema SXcaner:
          </span>
          {SXCANER_DOORS.map((door) => (
            <a
              key={door.name}
              href={door.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium border transition-all ${
                door.highlight
                  ? 'bg-gradient-to-r from-orange-950/90 to-rose-950/90 border-orange-500/70 text-orange-200 hover:border-orange-400 shadow-[0_0_14px_rgba(255,107,0,0.28)]'
                  : 'bg-stone-900/80 hover:bg-purple-950/70 border-stone-800 hover:border-purple-500/60 text-stone-200 hover:text-purple-100'
              }`}
            >
              {door.highlight && <BookOpen className="w-3 h-3 text-orange-400" />}
              <span>{door.name}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t lg:border-t-0 lg:border-l border-purple-950/70 pt-2 lg:pt-0 lg:pl-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
            Puertas Oficiales (solo enlaces):
          </span>
          {OFFICIAL_DOORS.map((door) => {
            const Icon = door.icon;
            return (
              <a
                key={door.name}
                href={door.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-900/80 hover:bg-stone-800 border border-stone-700/80 text-xs text-stone-200 hover:text-white transition-colors"
              >
                <Icon className="w-3 h-3 text-orange-400" />
                <span>{door.name}</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
