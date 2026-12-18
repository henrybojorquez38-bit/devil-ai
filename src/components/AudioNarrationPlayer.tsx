import React, { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  Play,
  Pause,
  RotateCcw,
  Download,
  Sliders,
  Music,
  Loader2,
  Square,
} from 'lucide-react';
import { VOICE_OPTIONS } from '../constants/starterScenes';
import { VoiceName } from '../types';
import { Language, translations } from '../i18n';
import { safeFetchJson } from '../utils/safeFetchJson';
import {
  getVoiceSampleText,
  speakDemoEsMx,
  stopDemoSpeech,
} from '../utils/voiceUtils';

interface AudioNarrationPlayerProps {
  manuscriptText: string;
  storyTitle: string;
  selectedVoice: VoiceName;
  onSelectVoice: (voice: VoiceName) => void;
  lang: Language;
}

const STYLE_PRESETS = [
  {
    id: 'fallen',
    label: 'Fallen Angel Epic Narrator (Original)',
    prompt: 'Expressive, gothic, angelic dark epic audiobook narrator with dramatic pauses and brooding resonance',
  },
  {
    id: 'cinematic',
    label: 'Voz Cinematográfica Neón',
    prompt: 'Epic, cinematic narrator with gravitas, emotional weight, and clear literary articulation in Spanish',
  },
  {
    id: 'whispered',
    label: 'Susurro Celestial',
    prompt: 'Intimate, low, mysterious whisper with delicate chilling inflection',
  },
  {
    id: 'solemn',
    label: 'Crónica Ardiente',
    prompt: 'Deep, slow, dignified chronicler reciting an ancient fallen manuscript with solemn reverence',
  },
];

export const AudioNarrationPlayer: React.FC<AudioNarrationPlayerProps> = ({
  manuscriptText,
  storyTitle,
  selectedVoice,
  onSelectVoice,
  lang,
}) => {
  const t = translations[lang];
  const [selectedStyleId, setSelectedStyleId] = useState('fallen');
  const [isLoading, setIsLoading] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSynthesizedTextRef = useRef<string>('');
  const lastVoiceRef = useRef<VoiceName>('Fenrir');
  const lastStyleRef = useRef<string>('');

  useEffect(() => {
    return () => {
      stopDemoSpeech();
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const stopAll = () => {
    stopDemoSpeech();
    setIsDemoPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  };

  const synthesizeAndPlayText = async (
    textToRead: string,
    isSampleTest = false
  ) => {
    if (!textToRead.trim()) return;
    setStatusNote(null);
    stopDemoSpeech();
    setIsDemoPlaying(false);

    const styleObj = STYLE_PRESETS.find((s) => s.id === selectedStyleId) || STYLE_PRESETS[0];

    if (
      !isSampleTest &&
      audioUrl &&
      audioRef.current &&
      lastSynthesizedTextRef.current === textToRead &&
      lastVoiceRef.current === selectedVoice &&
      lastStyleRef.current === styleObj.prompt
    ) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    if (isSampleTest) {
      setIsTestingVoice(true);
    } else {
      setIsLoading(true);
    }
    setIsPlaying(false);

    try {
      const result = await safeFetchJson<{ audioBase64?: string }>('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToRead,
          voice: selectedVoice,
          style: styleObj.prompt,
        }),
      });
      const base64Audio = result.audioBase64;
      if (!base64Audio) {
        throw new Error('El servidor devolvió audio vacío.');
      }

      const byteCharacters = atob(base64Audio);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/wav' });

      const newUrl = URL.createObjectURL(blob);
      if (!isSampleTest) {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(newUrl);
        lastSynthesizedTextRef.current = textToRead;
        lastVoiceRef.current = selectedVoice;
        lastStyleRef.current = styleObj.prompt;
      }

      if (!audioRef.current) {
        audioRef.current = new Audio(newUrl);
      } else {
        audioRef.current.src = newUrl;
      }

      audioRef.current.playbackRate = playbackRate;
      audioRef.current.onloadedmetadata = () => {
        if (audioRef.current) setDuration(audioRef.current.duration || 0);
      };
      audioRef.current.ontimeupdate = () => {
        if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
      };
      audioRef.current.onended = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        if (isSampleTest) URL.revokeObjectURL(newUrl);
      };
      audioRef.current.onerror = () => {
        setIsPlaying(false);
        setStatusNote('Error al reproducir el audio WAV.');
      };

      await audioRef.current.play();
      setIsPlaying(true);
    } catch {
      // Fallback honesto etiquetado DEMO usando speechSynthesis es-MX
      setStatusNote(
        'DEMO (speechSynthesis es-MX): TTS de Gemini sin cuota o no disponible; usando síntesis local del navegador.'
      );
      speakDemoEsMx(
        textToRead,
        selectedVoice,
        () => {
          setIsDemoPlaying(true);
          setIsPlaying(true);
        },
        () => {
          setIsDemoPlaying(false);
          setIsPlaying(false);
        },
        (msg) => {
          setIsDemoPlaying(false);
          setIsPlaying(false);
          setStatusNote(`DEMO: ${msg}`);
        }
      );
    } finally {
      setIsLoading(false);
      setIsTestingVoice(false);
    }
  };

  const handleTestVoice = () => {
    const sample = getVoiceSampleText(selectedVoice);
    void synthesizeAndPlayText(sample, true);
  };

  const handleRestart = () => {
    if (audioRef.current && audioUrl) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      void audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const activeVoiceObj = VOICE_OPTIONS.find((v) => v.id === selectedVoice) || VOICE_OPTIONS[0];

  return (
    <div className="rounded-2xl border border-orange-500/50 bg-[#120a1c]/95 p-5 sm:p-6 shadow-[0_8px_40px_rgba(255,107,0,0.2)] backdrop-blur-md space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-orange-950/70 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-orange-600/80 to-purple-950 text-orange-200 border border-orange-500/50 shadow-[0_0_15px_rgba(255,107,0,0.4)]">
            <Volume2 className="w-5 h-5 text-orange-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-bold tracking-wider uppercase text-stone-200">
                {t.step5}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-orange-950/90 border border-orange-600/50 text-orange-300 font-semibold">
                gemini-3.8-flash-tts (Gratis)
              </span>
            </div>
            <p className="text-xs text-stone-400 font-sans-ui">
              Escucha tu manuscrito con la voz original de Devil AI u otro estilo TTS (estilo de voz, no clonación).
            </p>
          </div>
        </div>

        {audioUrl && (
          <a
            href={audioUrl}
            download={`${storyTitle || 'cronica'}-narracion-${selectedVoice.toLowerCase()}.wav`}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-orange-500/40 text-xs text-orange-300 hover:text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-orange-400" />
            <span>{t.downloadWav}</span>
          </a>
        )}
      </div>

      {/* EXACTAMENTE 3 voces + Probar voz */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 pt-1">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-stone-300 flex items-center justify-between font-sans-ui gap-2">
            <span className="flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-orange-400" />
              {t.voicePersona}
            </span>
            <button
              type="button"
              onClick={handleTestVoice}
              disabled={isLoading || isTestingVoice}
              className="px-2.5 py-1 rounded-lg bg-orange-950/80 hover:bg-orange-900 border border-orange-500/60 text-[11px] font-semibold text-orange-200 flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {isTestingVoice ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Play className="w-3 h-3 fill-orange-300 text-orange-300" />
              )}
              <span>Probar voz</span>
            </button>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {VOICE_OPTIONS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVoice(v.id)}
                disabled={isLoading}
                title={v.description}
                className={`py-2 px-2 text-left rounded-xl border text-xs transition-all ${
                  selectedVoice === v.id
                    ? 'bg-orange-950/90 border-orange-500 text-orange-100 shadow-[0_0_15px_rgba(255,107,0,0.4)]'
                    : 'bg-stone-900/70 border-stone-800 text-stone-400 hover:text-stone-200 hover:bg-stone-800/70'
                }`}
              >
                <div className="font-semibold text-[11px] truncate">{v.label}</div>
                <div className="text-[10px] font-mono text-orange-300/80 truncate">{v.id}</div>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-stone-400 font-mono">{activeVoiceObj.vibe}</p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5 font-sans-ui">
            <Sliders className="w-3.5 h-3.5 text-rose-400" />
            {t.speechStyling}
          </label>
          <div className="relative">
            <select
              value={selectedStyleId}
              onChange={(e) => setSelectedStyleId(e.target.value)}
              disabled={isLoading}
              className="w-full appearance-none rounded-xl bg-stone-900/90 border border-stone-800 px-3 py-2.5 text-xs text-stone-200 focus:border-orange-500 focus:outline-none transition-colors"
            >
              {STYLE_PRESETS.map((s) => (
                <option key={s.id} value={s.id} className="bg-stone-900 text-stone-200">
                  {s.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-500 text-xs">
              ▼
            </div>
          </div>
        </div>
      </div>

      {statusNote && (
        <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-600/60 text-xs text-amber-200 flex items-center justify-between gap-2">
          <span>{statusNote}</span>
          {isDemoPlaying && (
            <button
              type="button"
              onClick={stopAll}
              className="px-2 py-1 rounded bg-amber-900/80 text-amber-100 text-[11px] font-semibold flex items-center gap-1 shrink-0"
            >
              <Square className="w-3 h-3" />
              <span>Detener DEMO</span>
            </button>
          )}
        </div>
      )}

      <div className="rounded-xl bg-black/75 border border-orange-950/80 p-4 space-y-3.5 shadow-inner">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (isDemoPlaying) {
                  stopAll();
                } else {
                  void synthesizeAndPlayText(manuscriptText, false);
                }
              }}
              disabled={isLoading || !manuscriptText.trim()}
              className={`px-5 py-2.5 rounded-xl font-display text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 shadow-lg ${
                isLoading
                  ? 'bg-orange-950 text-orange-300 border border-orange-700 cursor-wait animate-pulse'
                  : 'bg-gradient-to-r from-orange-600 to-rose-700 hover:from-orange-500 hover:to-rose-600 text-white border border-orange-400 shadow-[0_0_20px_rgba(255,107,0,0.5)] active:scale-95'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-orange-300" />
                  <span>{t.synthesizingVoice}</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  <span>{t.pauseStory}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>{t.readAloud}</span>
                </>
              )}
            </button>

            {audioUrl && (
              <button
                type="button"
                onClick={handleRestart}
                disabled={isLoading}
                className="p-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-white transition-colors"
                title="Reiniciar audio"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 h-8 px-3 py-1 rounded-xl bg-stone-950/80 border border-orange-950/60">
            {Array.from({ length: 24 }).map((_, i) => {
              const dynamicHeight = isPlaying
                ? Math.min(28, Math.max(6, Math.sin(currentTime * 9 + i * 0.7) * 15 + 15))
                : 4;
              return (
                <div
                  key={i}
                  style={{ height: `${dynamicHeight}px` }}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    isPlaying
                      ? i % 2 === 0
                        ? 'bg-orange-500 shadow-[0_0_8px_rgba(255,107,0,0.8)]'
                        : 'bg-rose-500 shadow-[0_0_8px_rgba(225,29,72,0.8)]'
                      : 'bg-stone-700/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 bg-stone-900/80 p-1 rounded-xl border border-stone-800 text-xs">
            {[0.8, 1.0, 1.25].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleSpeedChange(rate)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-mono transition-colors ${
                  playbackRate === rate
                    ? 'bg-orange-950 text-orange-300 font-bold border border-orange-700/60'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            disabled={!audioUrl || isLoading}
            className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
          <div className="flex justify-between text-[11px] font-mono text-stone-500">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
