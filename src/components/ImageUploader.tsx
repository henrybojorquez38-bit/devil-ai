import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, Sparkles, Maximize2, X, RefreshCw, Flame } from 'lucide-react';
import { STARTER_SCENES, StarterScene } from '../constants/starterScenes';
import { Language, translations } from '../i18n';

interface ImageUploaderProps {
  currentImage: string | null;
  onImageSelected: (base64: string, starterScene?: StarterScene) => void;
  isLoading: boolean;
  lang: Language;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  currentImage,
  onImageSelected,
  isLoading,
  lang,
}) => {
  const t = translations[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        onImageSelected(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleSelectStarterScene = async (scene: StarterScene) => {
    setIsConverting(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = scene.imageUrl;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Image failed to load'));
      });

      const canvas = document.createElement('canvas');
      const maxDim = 1200;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onImageSelected(dataUrl, scene);
      }
    } catch (err) {
      console.warn('Canvas conversion fallback:', err);
      try {
        const res = await fetch(scene.imageUrl);
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          onImageSelected(base64, scene);
        };
        reader.readAsDataURL(blob);
      } catch (fallbackErr) {
        console.error('Failed to convert starter scene:', fallbackErr);
      }
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {currentImage ? (
        <div className="relative group rounded-2xl overflow-hidden border border-orange-500/40 bg-stone-950/90 shadow-[0_4px_35px_rgba(255,107,0,0.25)]">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-black flex items-center justify-center">
            <img
              src={currentImage}
              alt="Escena de Ángel Caído"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a10] via-transparent to-orange-950/20 pointer-events-none" />

            <div className="absolute top-3 right-3 flex items-center gap-2 opacity-90 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setShowZoom(true)}
                className="p-2 rounded-xl bg-black/80 hover:bg-black text-stone-200 border border-orange-500/40 transition-colors backdrop-blur-sm"
                title="Ampliar vista"
              >
                <Maximize2 className="w-4 h-4 text-orange-400" />
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || isConverting}
                className="px-3 py-1.5 rounded-xl bg-stone-900/90 hover:bg-stone-900 text-stone-200 border border-orange-500/40 text-xs font-medium transition-colors backdrop-blur-sm flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-orange-400" />
                <span>Cambiar</span>
              </button>
            </div>

            <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md border border-orange-500/40 text-xs text-orange-200 shadow-[0_0_15px_rgba(255,107,0,0.3)]">
              <Flame className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
              <span>Ancla de fuego neón lista</span>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all ${
            isDragging
              ? 'border-orange-500 bg-orange-950/30 scale-[1.01]'
              : 'border-stone-800 hover:border-orange-500/60 bg-stone-950/50 hover:bg-stone-900/50 shadow-[inset_0_0_30px_rgba(255,107,0,0.05)]'
          }`}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-orange-950/80 to-rose-950/80 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-[0_0_25px_rgba(255,107,0,0.3)]">
            <UploadCloud className="w-8 h-8 animate-bounce text-orange-400" />
          </div>
          <h3 className="font-display text-lg font-semibold text-stone-200 tracking-wide mb-1">
            {t.uploadPrompt}
          </h3>
          <p className="text-sm text-stone-400 max-w-md mx-auto mb-4 font-sans-ui">
            {t.uploadDesc}
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-950/90 to-rose-950/90 border border-orange-600/60 text-orange-200 text-xs font-semibold hover:border-orange-500 transition-colors shadow-[0_0_15px_rgba(255,107,0,0.2)]">
            <ImageIcon className="w-3.5 h-3.5 text-orange-400" />
            <span>{t.browseLocal}</span>
          </div>
        </div>
      )}

      {/* Curated Fallen Scenes Shelf */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold tracking-wider uppercase text-stone-400 flex items-center gap-1.5 font-sans-ui">
            <Flame className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
            {t.curatedScenes}
          </span>
          {isConverting && (
            <span className="text-xs text-orange-400 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Invocando...
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {STARTER_SCENES.map((scene) => (
            <button
              key={scene.id}
              onClick={() => handleSelectStarterScene(scene)}
              disabled={isLoading || isConverting}
              className="group relative rounded-xl overflow-hidden border border-stone-800 hover:border-orange-500/70 bg-stone-900/70 p-1 text-left transition-all hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(255,107,0,0.3)] disabled:opacity-50"
            >
              <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-black mb-1.5">
                <img
                  src={scene.imageUrl}
                  alt={scene.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute bottom-1 left-1.5 text-[10px] font-mono text-orange-300 font-medium">
                  {scene.genre.split(' ')[0]}
                </span>
              </div>
              <div className="px-1 pb-1">
                <p className="text-xs font-medium text-stone-200 group-hover:text-orange-200 truncate font-display">
                  {scene.title}
                </p>
                <p className="text-[10px] text-stone-400 truncate font-sans-ui">
                  {scene.tone}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {showZoom && currentImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setShowZoom(false)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] rounded-2xl overflow-hidden border border-orange-500/60 bg-stone-950 shadow-[0_0_50px_rgba(255,107,0,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowZoom(false)}
              className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-black/80 text-stone-300 hover:text-white border border-orange-500/50"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={currentImage}
              alt="Escena ampliada"
              className="max-h-[85vh] w-auto object-contain mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};
