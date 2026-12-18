import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Film,
  Code2,
  Download,
  X,
  Sparkles,
  Play,
  Loader2,
  RefreshCw,
} from 'lucide-react';

const DEVIL_LOGO_URL = '/assets/aistudio/1000012525_1_kaf6_c0391410.png';

interface LocalCreativeStudioProps {
  isOpen: boolean;
  onClose: () => void;
  storyTitle: string;
  manuscript: string;
  atmosphere: string;
}

type StudioTab = 'png' | 'video' | 'html';
type CanvasTheme = 'hellfire' | 'angel' | 'sticker' | 'gothic';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const LocalCreativeStudio: React.FC<LocalCreativeStudioProps> = ({
  isOpen,
  onClose,
  storyTitle,
  manuscript,
  atmosphere,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('png');

  // PNG Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [headline, setHeadline] = useState(storyTitle || 'DEVIL AI · ESTUDIO ÁNGEL CAÍDO');
  const [subtitle, setSubtitle] = useState('Fuego Neón · Matriz de Polifonía');
  const [theme, setTheme] = useState<CanvasTheme>('hellfire');
  const [includeLogo, setIncludeLogo] = useState(true);

  // Video WebM state (max 15s)
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clipDuration, setClipDuration] = useState<number>(6);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [storyboardMode, setStoryboardMode] = useState(false);

  const logoImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (storyTitle && !headline) {
      setHeadline(storyTitle);
    }
  }, [storyTitle]);

  useEffect(() => {
    const img = new Image();
    img.src = DEVIL_LOGO_URL;
    img.onload = () => {
      logoImgRef.current = img;
      drawPosterCanvas();
    };
  }, []);

  useEffect(() => {
    if (isOpen && activeTab === 'png') {
      drawPosterCanvas();
    }
  }, [isOpen, activeTab, headline, subtitle, theme, includeLogo, manuscript]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const drawPosterCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background gradient per theme
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (theme === 'hellfire') {
      grad.addColorStop(0, '#120208');
      grad.addColorStop(0.5, '#2b0618');
      grad.addColorStop(1, '#080105');
    } else if (theme === 'angel') {
      grad.addColorStop(0, '#0c051c');
      grad.addColorStop(0.5, '#2b0c4e');
      grad.addColorStop(1, '#120312');
    } else if (theme === 'sticker') {
      grad.addColorStop(0, '#1f0730');
      grad.addColorStop(1, '#4c0519');
    } else {
      grad.addColorStop(0, '#050508');
      grad.addColorStop(1, '#1c0a0a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Neon ring & ember particles
    ctx.save();
    ctx.strokeStyle = theme === 'angel' ? '#d946ef' : '#ff5500';
    ctx.lineWidth = theme === 'sticker' ? 14 : 6;
    ctx.shadowColor = theme === 'angel' ? '#e879f9' : '#ff3b00';
    ctx.shadowBlur = 24;
    if (theme === 'sticker') {
      ctx.beginPath();
      ctx.roundRect(28, 28, w - 56, h - 56, 64);
      ctx.stroke();
    } else {
      ctx.strokeRect(24, 24, w - 48, h - 48);
    }
    ctx.restore();

    for (let i = 0; i < 48; i++) {
      const px = ((i * 173) % (w - 80)) + 40;
      const py = ((i * 97) % (h - 80)) + 40;
      const r = (i % 4) + 1.5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,107,0,0.45)' : 'rgba(232,121,249,0.4)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Logo
    if (includeLogo && logoImgRef.current) {
      const size = 250;
      ctx.save();
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = 26;
      ctx.drawImage(logoImgRef.current, (w - size) / 2, 60, size, size);
      ctx.restore();
    }

    // Headline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff1e6';
    ctx.shadowColor = '#ff5500';
    ctx.shadowBlur = 14;
    ctx.font = 'bold 34px Cinzel, Georgia, serif';
    const textY = includeLogo ? 360 : 220;
    ctx.fillText((headline || 'DEVIL AI').slice(0, 34), w / 2, textY);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f9a8d4';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((subtitle || 'Estudio Ángel Caído').slice(0, 52), w / 2, textY + 38);

    // Excerpt
    const excerpt = (manuscript || 'Prosa de fuego neón y sombra generada localmente en Canvas.')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 150);
    ctx.fillStyle = '#d6d3d1';
    ctx.font = 'italic 16px "EB Garamond", Georgia, serif';
    const words = excerpt.split(' ');
    let line = '';
    let y = textY + 86;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 130) {
        ctx.fillText(line, w / 2, y);
        line = word;
        y += 24;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, w / 2, y);

    // Honest local watermark
    ctx.fillStyle = 'rgba(255, 190, 150, 0.7)';
    ctx.font = '600 12px monospace';
    ctx.fillText('GENERADO LOCALMENTE CON CANVAS · DEVIL AI', w / 2, h - 46);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawPosterCanvas();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `devil-ai-local-${Date.now()}.png`;
    a.click();
  };

  const handleGenerateLocalClip = async () => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return;

    setVideoNotice(null);
    setStoryboardMode(false);
    const secs = Math.min(15, Math.max(3, clipDuration));

    const supportsRecorder =
      typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function';

    if (!supportsRecorder) {
      setStoryboardMode(true);
      setVideoNotice(
        'DEMO: Tu navegador no soporta MediaRecorder + captureStream. Mostrando storyboard animado DEMO.'
      );
      return;
    }

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';

    if (!mimeType) {
      setStoryboardMode(true);
      setVideoNotice('DEMO: Códec WebM no disponible en este navegador. Mostrando storyboard DEMO.');
      return;
    }

    setIsRecordingClip(true);
    setRecordProgress(0);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const ctx = canvas.getContext('2d')!;
    const startMs = performance.now();
    const durationMs = secs * 1000;
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - startMs;
      const t = Math.min(1, elapsed / durationMs);
      setRecordProgress(Math.round(t * 100));

      const w = canvas.width;
      const h = canvas.height;
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#07010b');
      bg.addColorStop(0.5, '#27051d');
      bg.addColorStop(1, '#120205');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Animated rising neon embers
      for (let i = 0; i < 36; i++) {
        const x = ((i * 79 + Math.sin(elapsed * 0.002 + i) * 28) % w + w) % w;
        const y = h - (((elapsed * 0.08 + i * 43) % (h + 40)) - 20);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,94,0,0.65)' : 'rgba(232,121,249,0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }

      // Pulsing Devil AI emblem
      if (logoImgRef.current) {
        const pulse = 1 + Math.sin(elapsed * 0.005) * 0.05;
        const sz = 160 * pulse;
        ctx.drawImage(logoImgRef.current, (w - sz) / 2, 34, sz, sz);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff1e6';
      ctx.font = 'bold 26px Cinzel, Georgia, serif';
      ctx.fillText((headline || 'DEVIL AI').slice(0, 32), w / 2, 232);

      const lineText = (
        manuscript ||
        atmosphere ||
        'Clip local generado con Canvas y MediaRecorder en Devil AI.'
      )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 90);
      ctx.fillStyle = '#fdba74';
      ctx.font = '15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(lineText.slice(0, 48), w / 2, 268);
      if (lineText.length > 48) {
        ctx.fillText(lineText.slice(48), w / 2, 290);
      }

      ctx.fillStyle = '#a8a29e';
      ctx.font = '12px monospace';
      ctx.fillText(
        `CLIP LOCAL CANVAS · ${(elapsed / 1000).toFixed(1)}s / ${secs}s`,
        w / 2,
        h - 20
      );

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        if (recorder.state === 'recording') recorder.stop();
      }
    };

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setIsRecordingClip(false);
      setRecordProgress(100);
    };

    recorder.start(200);
    rafId = requestAnimationFrame(renderFrame);
  };

  const generatedHtml = `<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headline || 'Devil AI — Crónica')}</title>
  <style>
    body {
      margin: 0;
      padding: 2.5rem 1.5rem;
      background: radial-gradient(circle at top, #290724, #060105 70%);
      color: #f3efe8;
      font-family: Georgia, serif;
      line-height: 1.75;
    }
    .card {
      max-width: 760px;
      margin: 0 auto;
      padding: 2rem;
      border-radius: 18px;
      border: 1px solid rgba(255, 95, 20, 0.45);
      background: rgba(12, 5, 16, 0.9);
      box-shadow: 0 0 40px rgba(255, 60, 20, 0.2);
    }
    h1 { color: #fed7aa; letter-spacing: 0.04em; margin-top: 0; }
    .meta { color: #f472b6; font-family: monospace; font-size: 0.8rem; margin-bottom: 1.5rem; }
    .atmosphere {
      padding: 0.9rem 1rem;
      border-left: 3px solid #f97316;
      background: rgba(255, 107, 0, 0.08);
      margin-bottom: 1.5rem;
      font-style: italic;
    }
  </style>
</head>
<body>
  <article class="card">
    <h1>${escapeHtml(headline || 'Crónica del Estudio Ángel Caído')}</h1>
    <div class="meta">DEVIL AI · EXPORTACIÓN HTML LOCAL</div>
    ${atmosphere ? `<div class="atmosphere">${escapeHtml(atmosphere)}</div>` : ''}
    <p>${escapeHtml(manuscript || 'Aún no hay manuscrito redactado en esta sesión.').replace(/\n/g, '<br/>')}</p>
  </article>
</body>
</html>`;

  const handleDownloadHtml = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devil-ai-cronica-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-orange-500/50 bg-[#0d0612] shadow-[0_0_55px_rgba(255,107,0,0.3)] p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-orange-950/70 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-orange-100">
                Estudio Creativo Local · Canvas, WebM y HTML
              </h3>
              <p className="text-[11px] text-stone-400">
                Todo se genera localmente en tu navegador (sin IA de imagen/video de pago).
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

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('png')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
              activeTab === 'png'
                ? 'bg-orange-950/90 border-orange-500 text-orange-100'
                : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-orange-400" />
            <span>Sticker / Logo PNG (Canvas)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
              activeTab === 'video'
                ? 'bg-red-950/90 border-red-500 text-red-100'
                : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5 text-red-400" />
            <span>Clip WebM hasta 15s</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('html')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
              activeTab === 'html'
                ? 'bg-purple-950/90 border-purple-500 text-purple-100'
                : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Vista Previa &amp; .HTML</span>
          </button>
        </div>

        {/* PNG Tab */}
        {activeTab === 'png' && (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-950/70 border border-orange-600/50 text-[11px] font-mono text-orange-200">
              <span>Etiqueta honesta: Generado localmente con HTML5 Canvas</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Título en la imagen"
                className="rounded-xl bg-stone-950 border border-stone-800 px-3 py-2 text-xs text-stone-200 focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Subtítulo o lema"
                className="rounded-xl bg-stone-950 border border-stone-800 px-3 py-2 text-xs text-stone-200 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as CanvasTheme)}
                className="rounded-xl bg-stone-950 border border-stone-800 px-3 py-1.5 text-xs text-stone-200"
              >
                <option value="hellfire">Tema: Fuego Neón</option>
                <option value="angel">Tema: Ángel Caído Púrpura</option>
                <option value="sticker">Tema: Sticker Borde Grueso</option>
                <option value="gothic">Tema: Obsidiana Gótica</option>
              </select>

              <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLogo}
                  onChange={(e) => setIncludeLogo(e.target.checked)}
                  className="accent-orange-500"
                />
                <span>Incluir emblema Devil AI</span>
              </label>

              <button
                type="button"
                onClick={drawPosterCanvas}
                className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-orange-400" />
                <span>Redibujar</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="ml-auto px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-rose-700 hover:from-orange-500 hover:to-rose-600 text-white font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(255,107,0,0.35)]"
              >
                <Download className="w-4 h-4" />
                <span>Descargar PNG</span>
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-stone-800 bg-black flex justify-center p-2">
              <canvas
                ref={canvasRef}
                width={720}
                height={560}
                className="max-w-full h-auto rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Video WebM Tab */}
        {activeTab === 'video' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-red-950/70 border border-red-600/50 text-[11px] font-mono text-red-200">
                {storyboardMode
                  ? 'DEMO: Storyboard animado local'
                  : 'Generado localmente con Canvas + MediaRecorder (.webm, máx. 15 s)'}
              </span>

              <div className="flex items-center gap-2 text-xs">
                <label className="text-stone-300">Duración:</label>
                <select
                  value={clipDuration}
                  onChange={(e) => setClipDuration(Number(e.target.value))}
                  disabled={isRecordingClip}
                  className="rounded-xl bg-stone-950 border border-stone-800 px-2.5 py-1 text-xs text-stone-200"
                >
                  <option value={3}>3 segundos</option>
                  <option value={6}>6 segundos</option>
                  <option value={10}>10 segundos</option>
                  <option value={15}>15 segundos (máx.)</option>
                </select>

                <button
                  type="button"
                  onClick={() => void handleGenerateLocalClip()}
                  disabled={isRecordingClip}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-red-700 to-orange-600 text-white font-semibold flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isRecordingClip ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Grabando {recordProgress}%</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Grabar Clip Local</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {videoNotice && (
              <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-600/50 text-xs text-amber-200">
                {videoNotice}
              </div>
            )}

            <div className="rounded-2xl overflow-hidden border border-stone-800 bg-black p-2 flex flex-col items-center gap-3">
              <canvas
                ref={videoCanvasRef}
                width={640}
                height={360}
                className={`max-w-full h-auto rounded-xl ${videoUrl ? 'hidden' : 'block'}`}
              />
              {videoUrl && (
                <>
                  <video src={videoUrl} controls className="max-w-full rounded-xl" />
                  <a
                    href={videoUrl}
                    download={`devil-ai-clip-${clipDuration}s.webm`}
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar Clip .webm</span>
                  </a>
                </>
              )}
              {storyboardMode && (
                <div className="grid grid-cols-3 gap-2 w-full p-2">
                  {[
                    'Cuadro 1 · Ascuas Neón',
                    'Cuadro 2 · Sello Devil AI',
                    'Cuadro 3 · Ecos del Manuscrito',
                  ].map((label) => (
                    <div
                      key={label}
                      className="rounded-xl border border-amber-600/40 bg-stone-950 p-3 text-center text-[11px] text-amber-200 animate-pulse"
                    >
                      <div className="font-mono text-[10px] text-orange-400">DEMO</div>
                      <div className="mt-1 font-semibold">{label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* HTML Preview & Download Tab */}
        {activeTab === 'html' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-300">
                Vista previa aislada del documento HTML5 listo para descargar:
              </span>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Descargar .html</span>
              </button>
            </div>
            <iframe
              title="Vista previa HTML de Devil AI"
              srcDoc={generatedHtml}
              sandbox=""
              className="w-full h-[360px] rounded-2xl border border-purple-900/60 bg-black"
            />
          </div>
        )}
      </div>
    </div>
  );
};
