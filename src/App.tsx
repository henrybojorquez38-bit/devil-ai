import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { WritingControls } from './components/WritingControls';
import { SceneAnalysis } from './components/SceneAnalysis';
import { ManuscriptEditor } from './components/ManuscriptEditor';
import { AudioNarrationPlayer } from './components/AudioNarrationPlayer';
import { DemonioChat } from './components/DemonioChat';
import { SavedStoriesDrawer } from './components/SavedStoriesDrawer';
import { HellfireMatrixBackground } from './components/HellfireMatrixBackground';
import { EcosystemBar } from './components/EcosystemBar';
import { SoulMemoryPanel, loadSoulMemory, sanitizeAndSummarizeMemory, SOUL_MEMORY_STORAGE_KEY } from './components/SoulMemoryPanel';
import { LocalCreativeStudio } from './components/LocalCreativeStudio';
import { CleanCodeExporter } from './components/CleanCodeExporter';
import {
  CharacterProfile,
  ChatMessage,
  MoodAnalysis,
  SavedStory,
  SoulMemoryData,
  VoiceName,
} from './types';
import { STARTER_SCENES } from './constants/starterScenes';
import { MessageSquare, Feather, Flame, AlertCircle } from 'lucide-react';
import { Language, translations } from './i18n';
import { safeFetchJson } from './utils/safeFetchJson';
import { getSavedVoice, saveVoicePreference } from './utils/voiceUtils';

const DEVIL_LOGO_ASSET = '/assets/aistudio/1000012525_1_kaf6_c0391410.png';

export default function App() {
  const lang: Language = 'es';
  const t = translations[lang];

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [genre, setGenre] = useState('Fantasía Oscura Gótica');
  const [tone, setTone] = useState('Lírico y Perturbador');
  const [pov, setPov] = useState('Tercera Persona Limitada');
  const [customGuidance, setCustomGuidance] = useState('');

  const [analysis, setAnalysis] = useState<MoodAnalysis | null>(null);
  const [title, setTitle] = useState('');
  const [manuscript, setManuscript] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [savedStories, setSavedStories] = useState<SavedStory[]>([]);
  const [isChroniclesOpen, setIsChroniclesOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const [activeTab, setActiveTab] = useState<'workspace' | 'chat'>('workspace');

  // Shared 3-voice preference persisted in localStorage
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>(() => getSavedVoice());

  const handleSelectVoice = (voice: VoiceName) => {
    setSelectedVoice(voice);
    saveVoicePreference(voice);
  };

  // Soul Memory state
  const [soulMemory, setSoulMemory] = useState<SoulMemoryData>(() => loadSoulMemory());
  const [isSoulMemoryOpen, setIsSoulMemoryOpen] = useState(false);

  // Local Studio & Clean Code modals
  const [isLocalStudioOpen, setIsLocalStudioOpen] = useState(false);
  const [isCodeExporterOpen, setIsCodeExporterOpen] = useState(false);

  // Shared chat messages & polyphony profiles for export/code tools
  const [profiles, setProfiles] = useState<CharacterProfile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'model',
      content:
        'Soy Devil AI (Demonio AI), tu coautor literario del Estudio Ángel Caído. Yo pongo el fuego neón y el acero; tú pones la sangre. Configura tus personajes en la Matriz de Polifonía, dicta por micrófono o adjunta archivos para forjar la escena.',
      timestamp: Date.now(),
      modelUsed: 'gemini-4-hydrogen',
    },
  ]);

  const soulMemorySummary = sanitizeAndSummarizeMemory(
    soulMemory.soulText,
    soulMemory.importedMemory
  );

  const handleSaveSoulMemory = (next: SoulMemoryData) => {
    setSoulMemory(next);
    try {
      localStorage.setItem(SOUL_MEMORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem('demonio_stories_fallen');
      if (stored) {
        setSavedStories(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('No se pudieron cargar las crónicas guardadas', e);
    }
  }, []);

  useEffect(() => {
    if (!currentImage) {
      const defaultScene = STARTER_SCENES[0];
      setGenre(defaultScene.genre);
      setTone(defaultScene.tone);
      setPov(defaultScene.pov);
      setTitle(defaultScene.title);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = defaultScene.imageUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(img.width, 1000);
        canvas.height = (canvas.width / img.width) * img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setCurrentImage(dataUrl);
        }
      };
    }
  }, []);

  const handleImageSelected = (base64: string, starterScene?: typeof STARTER_SCENES[0]) => {
    setCurrentImage(base64);
    if (starterScene) {
      setGenre(starterScene.genre);
      setTone(starterScene.tone);
      setPov(starterScene.pov);
      setTitle(starterScene.title);
    }
    setErrorBanner(null);
  };

  const handleGenerateStory = async () => {
    if (!currentImage) {
      setErrorBanner('Por favor sube o selecciona primero una imagen de escena.');
      return;
    }

    setIsAnalyzing(true);
    setErrorBanner(null);

    try {
      const data = await safeFetchJson<MoodAnalysis>('/api/analyze-and-ghostwrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: currentImage,
          mimeType: 'image/jpeg',
          genre,
          tone,
          pov,
          customGuidance: `${customGuidance} [Idioma: Español es-MX]`,
        }),
      });
      setAnalysis(data);
      if (data.title) setTitle(data.title);
      if (data.openingParagraph) setManuscript(data.openingParagraph);
      setIsSaved(false);

      setTimeout(() => {
        const elem = document.getElementById('manuscript-section');
        elem?.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    } catch (err: any) {
      setErrorBanner(err.message || 'Devil AI encontró una ruptura en el conducto neón.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveChronicle = () => {
    if (!manuscript.trim()) return;

    const newChronicle: SavedStory = {
      id: `story-${Date.now()}`,
      title: title || 'Crónica Caída sin título',
      genre,
      tone,
      pov,
      imageThumbnail: currentImage || '',
      fullImage: currentImage || '',
      atmosphere: analysis?.atmosphere || '',
      sensoryAnchors: analysis?.sensoryAnchors || [],
      loreClues: analysis?.loreClues || [],
      manuscript,
      createdAt: Date.now(),
    };

    const updated = [newChronicle, ...savedStories];
    setSavedStories(updated);
    setIsSaved(true);

    try {
      localStorage.setItem('demonio_stories_fallen', JSON.stringify(updated));
    } catch (e) {
      console.warn('No se pudo guardar localmente', e);
    }
  };

  const handleLoadStory = (story: SavedStory) => {
    setTitle(story.title);
    setGenre(story.genre);
    setTone(story.tone);
    setPov(story.pov);
    setManuscript(story.manuscript);
    if (story.fullImage) setCurrentImage(story.fullImage);
    if (story.atmosphere) {
      setAnalysis({
        title: story.title,
        atmosphere: story.atmosphere,
        sensoryAnchors: story.sensoryAnchors,
        loreClues: story.loreClues,
        openingParagraph: story.manuscript,
      });
    }
    setIsSaved(true);
  };

  const handleDeleteStory = (id: string) => {
    const updated = savedStories.filter((s) => s.id !== id);
    setSavedStories(updated);
    try {
      localStorage.setItem('demonio_stories_fallen', JSON.stringify(updated));
    } catch (e) {
      console.warn('No se pudo eliminar', e);
    }
  };

  const handleAppendToStory = (text: string) => {
    setManuscript((prev) => {
      const cleanPrev = prev.trim();
      return cleanPrev ? `${cleanPrev}\n\n${text.trim()}` : text.trim();
    });
    setIsSaved(false);
    setActiveTab('workspace');
  };

  const handleNarrateSnippet = () => {
    const playerElem = document.getElementById('narration-player');
    playerElem?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewStory = () => {
    setManuscript('');
    setTitle('');
    setAnalysis(null);
    setCustomGuidance('');
    setIsSaved(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-transparent text-[#e2dfd8] flex flex-col font-sans-ui selection:bg-red-900/70 selection:text-red-100 relative">
      <HellfireMatrixBackground />

      <Header
        onOpenChronicles={() => setIsChroniclesOpen(true)}
        savedCount={savedStories.length}
        onNewStory={handleNewStory}
        onOpenSoulMemory={() => setIsSoulMemoryOpen(true)}
        onOpenLocalStudio={() => setIsLocalStudioOpen(true)}
        onOpenCodeExporter={() => setIsCodeExporterOpen(true)}
        lang={lang}
      />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {errorBanner && (
          <div className="p-4 rounded-xl bg-rose-950/90 border border-rose-600 text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(225,29,72,0.4)]">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-stone-400 hover:text-white text-xs underline"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Portada / Hero Banner con logo oficial Devil AI */}
        <div className="rounded-3xl border border-fuchsia-800/40 bg-[#0b0412]/80 backdrop-blur-md px-5 py-6 sm:py-7 shadow-[0_10px_40px_rgba(168,85,247,0.18)]">
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden border-2 border-fuchsia-500/70 bg-[#08010d] p-1 shadow-[0_0_35px_rgba(232,121,249,0.4)] shrink-0">
              <img
                src={DEVIL_LOGO_ASSET}
                alt="Devil AI Portada"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-orange-950/85 to-purple-950/85 border border-orange-500/50 text-xs font-semibold text-orange-300">
                <Flame className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
                <span>{t.heroBadge}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-200 via-orange-200 to-rose-300">
                {t.heroTitle}
              </h2>
              <p className="text-xs sm:text-sm text-stone-300 max-w-2xl leading-relaxed">
                {t.heroDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Puertas del Ecosistema SXcaner + Gmail & Google (solo enlaces) */}
        <EcosystemBar />

        {/* Mobile Tab Toggle */}
        <div className="flex items-center justify-center lg:hidden">
          <div className="inline-flex p-1 rounded-xl bg-stone-900/90 border border-orange-500/40 shadow-[0_0_15px_rgba(255,107,0,0.2)]">
            <button
              type="button"
              onClick={() => setActiveTab('workspace')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-2 ${
                activeTab === 'workspace'
                  ? 'bg-orange-950 text-orange-200 border border-orange-600/60 shadow'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Feather className="w-3.5 h-3.5 text-orange-400" />
              <span>Taller Literario</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-2 ${
                activeTab === 'chat'
                  ? 'bg-orange-950 text-orange-200 border border-orange-600/60 shadow'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
              <span>Chat Devil AI</span>
            </button>
          </div>
        </div>

        {/* Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div
            className={`space-y-8 lg:col-span-7 xl:col-span-7 ${
              activeTab === 'workspace' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Step 1 */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                  1
                </span>
                <span>{t.step1}</span>
              </div>
              <ImageUploader
                currentImage={currentImage}
                onImageSelected={handleImageSelected}
                isLoading={isAnalyzing}
                lang={lang}
              />
            </section>

            {/* Step 2 */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                  2
                </span>
                <span>{t.step2}</span>
              </div>
              <WritingControls
                genre={genre}
                setGenre={setGenre}
                tone={tone}
                setTone={setTone}
                pov={pov}
                setPov={setPov}
                customGuidance={customGuidance}
                setCustomGuidance={setCustomGuidance}
                onGenerate={handleGenerateStory}
                isLoading={isAnalyzing}
                hasImage={!!currentImage}
                lang={lang}
              />
            </section>

            {/* Step 3 */}
            {analysis && (
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                  <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                    3
                  </span>
                  <span>{t.step3}</span>
                </div>
                <SceneAnalysis analysis={analysis} lang={lang} />
              </section>
            )}

            {/* Step 4 */}
            <section id="manuscript-section" className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                  <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                    4
                  </span>
                  <span>{t.step4}</span>
                </div>
              </div>
              <ManuscriptEditor
                title={title}
                setTitle={setTitle}
                manuscript={manuscript}
                setManuscript={setManuscript}
                onSaveChronicle={handleSaveChronicle}
                isSaved={isSaved}
                lang={lang}
              />
            </section>

            {/* Step 5 */}
            <section id="narration-player" className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                  5
                </span>
                <span>{t.step5}</span>
              </div>
              <AudioNarrationPlayer
                manuscriptText={manuscript}
                storyTitle={title}
                selectedVoice={selectedVoice}
                onSelectVoice={handleSelectVoice}
                lang={lang}
              />
            </section>
          </div>

          {/* Right Column: Devil AI Chat + Animated WWBookscaner Promo Below */}
          <div
            className={`space-y-4 lg:col-span-5 xl:col-span-5 lg:sticky lg:top-24 ${
              activeTab === 'chat' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
              <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-600/70 flex items-center justify-center text-[10px] text-orange-200">
                &infin;
              </span>
              <span>{t.coWriterTitle}</span>
            </div>

            <DemonioChat
              currentStory={manuscript}
              sceneTitle={title}
              atmosphere={analysis?.atmosphere || ''}
              selectedVoice={selectedVoice}
              onSelectVoice={handleSelectVoice}
              soulMemorySummary={soulMemorySummary}
              onOpenSoulMemory={() => setIsSoulMemoryOpen(true)}
              onOpenLocalStudio={() => setIsLocalStudioOpen(true)}
              onOpenCodeExporter={() => setIsCodeExporterOpen(true)}
              profiles={profiles}
              setProfiles={setProfiles}
              messages={messages}
              setMessages={setMessages}
              onAppendToStory={handleAppendToStory}
              onNarrateSnippet={handleNarrateSnippet}
              lang={lang}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-red-950/70 bg-[#050103]/90 backdrop-blur-md py-6 text-center text-xs text-stone-400 font-sans-ui mt-16">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p dangerouslySetInnerHTML={{ __html: t.footerText }} />
          <div className="flex items-center gap-4 text-[11px] text-red-400 font-mono">
            <span>Modelos Gratuitos · Gemini 4 Hydrogen &amp; 3.8 Flash TTS</span>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <SavedStoriesDrawer
        isOpen={isChroniclesOpen}
        onClose={() => setIsChroniclesOpen(false)}
        stories={savedStories}
        onLoadStory={handleLoadStory}
        onDeleteStory={handleDeleteStory}
        lang={lang}
      />

      {isSoulMemoryOpen && (
        <SoulMemoryPanel
          memory={soulMemory}
          onSaveMemory={handleSaveSoulMemory}
          onClose={() => setIsSoulMemoryOpen(false)}
        />
      )}

      <LocalCreativeStudio
        isOpen={isLocalStudioOpen}
        onClose={() => setIsLocalStudioOpen(false)}
        storyTitle={title}
        manuscript={manuscript}
        atmosphere={analysis?.atmosphere || ''}
      />

      <CleanCodeExporter
        isOpen={isCodeExporterOpen}
        onClose={() => setIsCodeExporterOpen(false)}
        messages={messages}
        sceneTitle={title}
        manuscript={manuscript}
        profiles={profiles}
      />
    </div>
  );
}
