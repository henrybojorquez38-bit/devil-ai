import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  User,
  PlusCircle,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Trash2,
  Cpu,
  Loader2,
  Play,
  Square,
  RotateCcw,
  Users,
  Search,
  MapPin,
  ExternalLink,
  Globe,
  Flame,
  Mic,
  MicOff,
  Plus,
  Camera,
  Paperclip,
  X,
  History,
  MessageSquarePlus,
  Brain,
  Code2,
  Palette,
  BookOpen,
  FileText,
  Film,
} from 'lucide-react';
import {
  CharacterProfile,
  ChatAttachment,
  ChatMessage,
  ChatThread,
  GeminiChatModel,
  GroundingLink,
  VoiceName,
} from '../types';
import { VOICE_OPTIONS } from '../constants/starterScenes';
import { Language, translations } from '../i18n';
import { safeFetchJson } from '../utils/safeFetchJson';
import { PolyphonyMatrixPanel } from './PolyphonyMatrixPanel';
import {
  getVoiceSampleText,
  speakDemoEsMx,
  stopDemoSpeech,
} from '../utils/voiceUtils';

const CHAT_HISTORY_KEY = 'devil_ai_chat_history_v1';
const PROFILES_STORAGE_KEY = 'devil_ai_profiles_fallen_v1';

const isSafeHttpUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

function createWelcomeMessage(model: GeminiChatModel = 'gemini-4-hydrogen'): ChatMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: 'model',
    content:
      'Soy Devil AI (Demonio AI), tu coautor literario del Estudio Ángel Caído. Yo pongo el fuego neón y el acero; tú pones la sangre. Configura tus personajes en la Matriz de Polifonía, dicta por micrófono o adjunta archivos para forjar la escena.',
    timestamp: Date.now(),
    modelUsed: model,
  };
}

interface DemonioChatProps {
  currentStory: string;
  sceneTitle: string;
  atmosphere: string;
  selectedVoice: VoiceName;
  onSelectVoice: (voice: VoiceName) => void;
  soulMemorySummary: string;
  onOpenSoulMemory: () => void;
  onOpenLocalStudio: () => void;
  onOpenCodeExporter: () => void;
  profiles: CharacterProfile[];
  setProfiles: React.Dispatch<React.SetStateAction<CharacterProfile[]>>;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onAppendToStory: (text: string) => void;
  onNarrateSnippet: (text: string) => void;
  lang: Language;
}

export const DemonioChat: React.FC<DemonioChatProps> = ({
  currentStory,
  sceneTitle,
  atmosphere,
  selectedVoice,
  onSelectVoice,
  soulMemorySummary,
  onOpenSoulMemory,
  onOpenLocalStudio,
  onOpenCodeExporter,
  profiles,
  setProfiles,
  messages,
  setMessages,
  onAppendToStory,
  lang,
}) => {
  const t = translations[lang];

  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState<GeminiChatModel>('gemini-4-hydrogen');
  const [autoVoice, setAutoVoice] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [nodeCount, setNodeCount] = useState<number>(0);

  // Panels
  const [showPolyphonyPanel, setShowPolyphonyPanel] = useState<boolean>(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState<boolean>(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState<boolean>(false);

  // Local Conversation History
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => `thread-${Date.now()}`);

  // Grounding tool toggles (mutually exclusive)
  const [useSearch, setUseSearch] = useState<boolean>(false);
  const [useMaps, setUseMaps] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Dictation Mic (Web Speech API es-MX)
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  // Attachments (+) & Camera (getUserMedia with permission)
  const [showAttachMenu, setShowAttachMenu] = useState<boolean>(false);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const attachFileRef = useRef<HTMLInputElement | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  // Voice & TTS state
  const [toolNotice, setToolNotice] = useState<string | null>(null);
  const [synthesizingMsgId, setSynthesizingMsgId] = useState<string | null>(null);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [isDemoVoiceActive, setIsDemoVoiceActive] = useState<boolean>(false);
  const [isTestingVoice, setIsTestingVoice] = useState<boolean>(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const activeAudioRequestRef = useRef<string | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Load saved chat history & guest profiles from localStorage
  useEffect(() => {
    try {
      const rawHistory = localStorage.getItem(CHAT_HISTORY_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) {
          setThreads(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }

    try {
      const storedProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
      if (storedProfiles) {
        const parsed = JSON.parse(storedProfiles);
        if (Array.isArray(parsed)) {
          setProfiles(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [setProfiles]);

  // Persist current thread whenever user has sent at least 1 message
  useEffect(() => {
    const hasUserMessage = messages.some((m) => m.role === 'user');
    if (!hasUserMessage) return;

    const firstUser = messages.find((m) => m.role === 'user');
    const threadTitle = (firstUser?.content || sceneTitle || 'Conversación Devil AI').slice(0, 56);

    setThreads((prev) => {
      const nextThread: ChatThread = {
        id: activeThreadId,
        title: threadTitle,
        updatedAt: Date.now(),
        messages: messages.map((m) => ({
          ...m,
          // Keep thumbnails compact in localStorage
          attachments: m.attachments?.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            kind: a.kind,
          })),
        })),
      };
      const filtered = prev.filter((tr) => tr.id !== activeThreadId);
      const updated = [nextThread, ...filtered].slice(0, 30);
      try {
        localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(updated));
      } catch {
        // ignore quota errors
      }
      return updated;
    });
  }, [messages, activeThreadId, sceneTitle]);

  const closeCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((tr) => tr.stop());
      cameraStreamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      closeCamera();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopDemoSpeech();
      activeAudioRequestRef.current = null;
      if (chatAudioRef.current) {
        chatAudioRef.current.pause();
        chatAudioRef.current.src = '';
      }
      Object.values(audioCacheRef.current).forEach((url) => {
        URL.revokeObjectURL(url);
      });
      audioCacheRef.current = {};
    };
  }, []);

  const stopPlayback = () => {
    activeAudioRequestRef.current = null;
    setSynthesizingMsgId(null);
    stopDemoSpeech();
    setIsDemoVoiceActive(false);
    if (chatAudioRef.current) {
      chatAudioRef.current.pause();
      chatAudioRef.current.currentTime = 0;
    }
    setPlayingMsgId(null);
  };

  // PRESERVED ORIGINAL TTS IMPLEMENTATION + HONEST DEMO speechSynthesis es-MX FALLBACK
  const playMessageVoice = async (msgId: string, text: string, voiceOverride?: VoiceName) => {
    const cleanContent = text.trim();
    if (!cleanContent) return;

    if (playingMsgId === msgId || synthesizingMsgId === msgId) {
      stopPlayback();
      return;
    }

    stopPlayback();
    setTtsError(null);

    const targetVoice = voiceOverride || selectedVoice;
    const cacheKey = `${msgId}:${targetVoice}`;
    activeAudioRequestRef.current = cacheKey;

    if (!chatAudioRef.current) {
      chatAudioRef.current = new Audio();
    }

    const startAudioElement = async (url: string) => {
      if (!chatAudioRef.current || activeAudioRequestRef.current !== cacheKey) return;
      const audio = chatAudioRef.current;
      audio.src = url;
      audio.onended = () => {
        if (activeAudioRequestRef.current === cacheKey) {
          setPlayingMsgId(null);
        }
      };
      audio.onerror = () => {
        if (activeAudioRequestRef.current === cacheKey) {
          setPlayingMsgId(null);
          setTtsError('Error al reproducir el audio WAV generado.');
        }
      };
      setPlayingMsgId(msgId);
      try {
        await audio.play();
      } catch {
        setPlayingMsgId(null);
        setTtsError('Haz clic en "Escuchar" en el mensaje para iniciar el audio.');
      }
    };

    const cachedUrl = audioCacheRef.current[cacheKey];
    if (cachedUrl) {
      await startAudioElement(cachedUrl);
      return;
    }

    setSynthesizingMsgId(msgId);
    try {
      const data = await safeFetchJson<{ audioBase64?: string }>('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanContent,
          voice: targetVoice,
          style: 'Voz literaria oscura, profunda, expresiva y magnética en español de México',
        }),
      });

      if (activeAudioRequestRef.current !== cacheKey) return;

      const base64Audio = data.audioBase64;
      if (!base64Audio) {
        throw new Error('No se recibió audio del servidor.');
      }

      const byteCharacters = atob(base64Audio);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);

      audioCacheRef.current[cacheKey] = blobUrl;
      setSynthesizingMsgId(null);
      await startAudioElement(blobUrl);
    } catch {
      if (activeAudioRequestRef.current !== cacheKey) return;
      setSynthesizingMsgId(null);
      setTtsError('DEMO (speechSynthesis es-MX): TTS de Gemini sin cuota; reproduciendo voz local.');
      const ok = speakDemoEsMx(
        cleanContent,
        targetVoice,
        () => {
          setIsDemoVoiceActive(true);
          setPlayingMsgId(msgId);
        },
        () => {
          setIsDemoVoiceActive(false);
          setPlayingMsgId(null);
        },
        (msg) => {
          setIsDemoVoiceActive(false);
          setPlayingMsgId(null);
          setTtsError(`DEMO: ${msg}`);
        }
      );
      if (!ok) {
        setPlayingMsgId(null);
      }
    }
  };

  const handleTestVoice = async () => {
    setIsTestingVoice(true);
    try {
      await playMessageVoice(`test-${selectedVoice}-${Date.now()}`, getVoiceSampleText(selectedVoice), selectedVoice);
    } finally {
      setIsTestingVoice(false);
    }
  };

  // Dictado con Web Speech API (es-MX)
  const handleToggleDictation = () => {
    setToolNotice(null);
    if (isDictating && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsDictating(false);
      return;
    }

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      setToolNotice(
        'Dictado no disponible: este navegador no soporta Web Speech API (SpeechRecognition).'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'es-MX';
      recognition.interimResults = true;
      recognition.continuous = true;

      const baseInput = input.trim();
      let finalTranscript = '';

      recognition.onstart = () => {
        setIsDictating(true);
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += `${piece} `;
          } else {
            interim += piece;
          }
        }
        const combined = [baseInput, finalTranscript.trim(), interim.trim()]
          .filter(Boolean)
          .join(' ');
        setInput(combined);
      };

      recognition.onerror = (ev: any) => {
        const code = ev?.error || 'desconocido';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setToolNotice('Permiso de micrófono denegado. Habilita el micrófono en tu navegador.');
        } else {
          setToolNotice(`Error de dictado es-MX (${code}).`);
        }
        setIsDictating(false);
      };

      recognition.onend = () => {
        setIsDictating(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsDictating(false);
      setToolNotice('No se pudo iniciar el micrófono de dictado es-MX.');
    }
  };

  // Adjuntar archivos/fotos/videos
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    e.target.value = '';
    setShowAttachMenu(false);
    if (!fileList || fileList.length === 0) return;

    const nextItems: ChatAttachment[] = [];
    for (const file of Array.from(fileList).slice(0, 4)) {
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.readAsDataURL(file);
        });
        nextItems.push({
          id,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: 'image',
          dataUrl,
        });
      } else if (file.type.startsWith('video/')) {
        const objectUrl = URL.createObjectURL(file);
        nextItems.push({
          id,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: 'video',
          dataUrl: objectUrl,
        });
      } else if (file.type.startsWith('audio/')) {
        nextItems.push({
          id,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: 'audio',
        });
      } else if (
        file.type.startsWith('text/') ||
        /\.(txt|md|json|csv)$/i.test(file.name)
      ) {
        const textPreview = (await file.text()).slice(0, 3000);
        nextItems.push({
          id,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          kind: 'text',
          textPreview,
        });
      } else {
        nextItems.push({
          id,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          kind: 'file',
        });
      }
    }

    setAttachments((prev) => [...prev, ...nextItems].slice(0, 4));
  };

  // Cámara con vista previa (getUserMedia, solo con permiso)
  const handleOpenCamera = async () => {
    setShowAttachMenu(false);
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Tu navegador no soporta acceso a cámara (getUserMedia).');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError('Permiso de cámara denegado o cámara no disponible.');
    }
  };

  const handleCapturePhoto = () => {
    const video = cameraVideoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setAttachments((prev) =>
        [
          ...prev,
          {
            id: `cam-${Date.now()}`,
            name: `captura-${new Date().toLocaleTimeString('es-MX')}.jpg`,
            mimeType: 'image/jpeg',
            size: dataUrl.length,
            kind: 'image' as const,
            dataUrl,
          },
        ].slice(0, 4)
      );
    }
    closeCamera();
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.kind === 'video' && target.dataUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.dataUrl);
      }
      return prev.filter((a) => a.id !== id);
    });
  };

  const handleToggleSearch = () => {
    const next = !useSearch;
    setUseSearch(next);
    if (next) setUseMaps(false);
  };

  const handleToggleMaps = () => {
    const next = !useMaps;
    setUseMaps(next);
    if (next) {
      setUseSearch(false);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          },
          () => {
            // Ubicación opcional
          },
          { timeout: 4000 }
        );
      }
    }
  };

  const saveLocalProfiles = (list: CharacterProfile[]) => {
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddProfile = async (profileInput: Omit<CharacterProfile, 'id'>) => {
    const localProfile: CharacterProfile = {
      ...profileInput,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setProfiles((prev) => {
      const next = [localProfile, ...prev];
      saveLocalProfiles(next);
      return next;
    });
    void syncNodeMonitor(`Polifonía: ${profileInput.name}`, 'voice');
  };

  const handleToggleProfile = async (id: number | string, nextActive: boolean) => {
    setProfiles((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, isActive: nextActive } : p));
      saveLocalProfiles(next);
      return next;
    });
  };

  const handleDeleteProfile = async (id: number | string) => {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalProfiles(next);
      return next;
    });
  };

  const syncNodeMonitor = async (
    label: string,
    type: 'decision' | 'object' | 'promise' | 'lie' | 'event' | 'motif' | 'voice' | 'tension' = 'event'
  ) => {
    try {
      const data = await safeFetchJson<{ totalNodes?: number }>('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, type }),
      });
      if (typeof data.totalNodes === 'number') {
        setNodeCount(data.totalNodes);
      }
    } catch {
      // Non-blocking
    }
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const rawText = (customPrompt ?? input).trim();
    if ((!rawText && attachments.length === 0) || isLoading) return;

    const textToSend = rawText || 'Analiza los archivos adjuntos desde la óptica de Devil AI.';

    if (autoVoice && !chatAudioRef.current) {
      chatAudioRef.current = new Audio();
    }

    const currentAttachments = [...attachments];
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: Date.now(),
      attachments: currentAttachments.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        kind: a.kind,
        dataUrl: a.kind === 'image' ? a.dataUrl : undefined,
      })),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!customPrompt) {
      setInput('');
      setAttachments([]);
    }
    setIsLoading(true);
    setTtsError(null);
    setToolNotice(null);

    if (textToSend.startsWith('/mariposa')) {
      const eventLabel = textToSend.replace('/mariposa', '').trim() || sceneTitle || 'Giro de trama';
      void syncNodeMonitor(eventLabel, 'decision');
    } else if (textToSend.startsWith('/subtexto')) {
      const motifLabel = textToSend.replace('/subtexto', '').trim() || 'Motivo recurrente';
      void syncNodeMonitor(motifLabel, 'motif');
    } else if (textToSend.startsWith('/polifonia')) {
      const voiceLabel = textToSend.replace('/polifonia', '').trim() || 'Voz de personaje';
      void syncNodeMonitor(voiceLabel, 'voice');
    } else if (textToSend.startsWith('/tension')) {
      void syncNodeMonitor(sceneTitle || 'Curva de Tensión Macro', 'tension');
    }

    try {
      const activeCharacters = profiles.filter((p) => p.isActive);
      const data = await safeFetchJson<{
        text: string;
        modelUsed?: string;
        groundingLinks?: GroundingLink[];
        toolUsed?: 'search' | 'maps' | 'polyphony' | null;
        isDemo?: boolean;
      }>('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          model: selectedModel,
          attachments: currentAttachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            kind: a.kind,
            dataUrl: a.kind === 'image' ? a.dataUrl : undefined,
            textPreview: a.textPreview,
          })),
          context: {
            sceneTitle,
            atmosphere,
            currentStory,
            lang: 'es-MX',
            soulMemorySummary,
            activeCharacters,
            useSearch,
            useMaps,
            userLocation,
          },
        }),
      });

      const modelReply: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        content: data.text,
        timestamp: Date.now(),
        modelUsed: data.modelUsed || selectedModel,
        groundingLinks: data.groundingLinks,
        toolUsed: data.toolUsed,
        isDemo: Boolean(data.isDemo),
      };

      setMessages((prev) => [...prev, modelReply]);

      if (autoVoice && data.text.trim()) {
        void playMessageVoice(modelReply.id, data.text);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        content: `[MODO DEMO · Sin conexión con servidor] No se pudo completar la petición (${err?.message || 'error de red'}). Puedes reintentar o revisar tu conexión.`,
        timestamp: Date.now(),
        isDemo: true,
        modelUsed: 'DEMO-LOCAL',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleCopyText = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStartNewThread = () => {
    stopPlayback();
    setTtsError(null);
    setToolNotice(null);
    setActiveThreadId(`thread-${Date.now()}`);
    setMessages([createWelcomeMessage(selectedModel)]);
    setShowHistoryPanel(false);
  };

  const handleLoadThread = (thread: ChatThread) => {
    stopPlayback();
    setActiveThreadId(thread.id);
    setMessages(thread.messages.length ? thread.messages : [createWelcomeMessage(selectedModel)]);
    setShowHistoryPanel(false);
  };

  const handleDeleteAllHistory = () => {
    setThreads([]);
    try {
      localStorage.removeItem(CHAT_HISTORY_KEY);
    } catch {
      // ignore
    }
    setConfirmClearHistory(false);
    handleStartNewThread();
  };

  const handleToggleAutoVoice = () => {
    const next = !autoVoice;
    setAutoVoice(next);
    if (!next) {
      stopPlayback();
    } else if (!chatAudioRef.current) {
      chatAudioRef.current = new Audio();
    }
  };

  const SLASH_COMMANDS = [
    { cmd: '/polifonia ', label: '/polifonia', prefillOnly: true },
    { cmd: '/subtexto ', label: '/subtexto', prefillOnly: true },
    { cmd: '/tension', label: '/tension' },
    { cmd: '/pulso pavor', label: '/pulso' },
    { cmd: '/mariposa ', label: '/mariposa', prefillOnly: true },
    { cmd: '/atmosfera', label: '/atmosfera' },
    { cmd: '/pacto ', label: '/pacto', prefillOnly: true },
  ];

  const QUICK_PROMPTS = [
    'Continúa la escena con tensión de neón',
    'Escribe un diálogo aplicando la Matriz de Polifonía',
    'Dame 3 giros celestiales inesperados',
  ];

  const activeProfileCount = profiles.filter((p) => p.isActive).length;
  const currentVoiceObj = VOICE_OPTIONS.find((v) => v.id === selectedVoice) || VOICE_OPTIONS[0];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-red-900/60 bg-[#090306]/95 shadow-[0_10px_45px_rgba(255,20,40,0.28)] backdrop-blur-md flex flex-col h-[720px] overflow-hidden">
        {/* Chat Header (SIN avatar de imagen/video) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-red-950/70 bg-[#12050a]/95">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border border-red-500/70 bg-gradient-to-br from-red-950 to-purple-950 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-orange-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-stone-200">
                  {t.coWriterTitle}
                </h3>
                {nodeCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-red-950/80 border border-red-700/50 text-[9px] font-mono text-red-300">
                    {nodeCount} nodos
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-400 font-sans-ui hidden sm:block">
                {t.coWriterSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleAutoVoice}
              className={`px-2 py-1 rounded-xl border text-[11px] font-mono flex items-center gap-1.5 transition-all ${
                autoVoice
                  ? 'bg-red-950/80 border-red-500/60 text-red-200 shadow-[0_0_12px_rgba(255,30,50,0.3)]'
                  : 'bg-stone-900/70 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
              title="Generar y reproducir voz automáticamente en cada respuesta"
            >
              {autoVoice ? (
                <Volume2 className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-stone-500" />
              )}
              <span>Auto-Voz</span>
            </button>

            <select
              value={selectedVoice}
              onChange={(e) => onSelectVoice(e.target.value as VoiceName)}
              className="bg-stone-900/90 border border-red-900/50 rounded-xl px-2 py-1 text-[11px] font-mono text-stone-200 focus:border-red-500 focus:outline-none"
              title="Estilo de voz TTS (no clonación)"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} ({v.id})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleTestVoice()}
              disabled={isTestingVoice}
              className="px-2 py-1 rounded-xl bg-orange-950/80 hover:bg-orange-900 border border-orange-600/60 text-[11px] text-orange-200 flex items-center gap-1"
              title={`Probar voz (${currentVoiceObj.label})`}
            >
              <Play className="w-3 h-3 fill-orange-300 text-orange-300" />
              <span>Probar voz</span>
            </button>

            <div className="relative">
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value as GeminiChatModel)}
                className="appearance-none bg-stone-900/90 border border-red-900/50 rounded-xl px-2.5 py-1 text-[11px] font-mono text-stone-200 focus:border-red-500 focus:outline-none pr-6"
                title="Solo modelos Gemini gratuitos"
              >
                <option value="gemini-4-hydrogen">gemini-4-hydrogen (Gratis)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Gratis)</option>
              </select>
              <Cpu className="pointer-events-none absolute right-1.5 top-1.5 w-3 h-3 text-red-400" />
            </div>

            <button
              type="button"
              onClick={handleStartNewThread}
              className="p-1.5 rounded-xl bg-stone-900/70 hover:bg-stone-800 text-stone-300 hover:text-white border border-stone-800 transition-colors"
              title="Nueva conversación"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-orange-400" />
            </button>
          </div>
        </div>

        {/* Tools & Shortcuts Strip (SIN Voz en Vivo) */}
        <div className="px-3 sm:px-4 py-2 border-b border-red-950/60 bg-[#0d0409]/95 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowPolyphonyPanel((v) => !v);
              setShowHistoryPanel(false);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 transition-all ${
              showPolyphonyPanel || activeProfileCount > 0
                ? 'bg-red-950/85 border-red-500/70 text-red-200'
                : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:border-red-700/60'
            }`}
          >
            <Users className="w-3 h-3 text-red-400" />
            <span>Polifonía</span>
            {activeProfileCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-red-600 text-white text-[9px] font-bold">
                {activeProfileCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowHistoryPanel((v) => !v);
              setShowPolyphonyPanel(false);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 transition-all ${
              showHistoryPanel
                ? 'bg-purple-950/90 border-fuchsia-500/70 text-fuchsia-200'
                : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:border-fuchsia-600/60'
            }`}
          >
            <History className="w-3 h-3 text-fuchsia-400" />
            <span>Historial ({threads.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenSoulMemory}
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono border bg-stone-900/80 border-stone-800 hover:border-fuchsia-600/60 text-stone-300 hover:text-fuchsia-200 flex items-center gap-1.5"
          >
            <Brain className="w-3 h-3 text-fuchsia-400" />
            <span>Alma</span>
          </button>

          <button
            type="button"
            onClick={onOpenLocalStudio}
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono border bg-stone-900/80 border-stone-800 hover:border-orange-500/60 text-stone-300 hover:text-orange-200 flex items-center gap-1.5"
          >
            <Palette className="w-3 h-3 text-orange-400" />
            <span>Canvas/WebM</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodeExporter}
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono border bg-stone-900/80 border-stone-800 hover:border-amber-500/60 text-stone-300 hover:text-amber-200 flex items-center gap-1.5"
          >
            <Code2 className="w-3 h-3 text-amber-400" />
            <span>Código</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSearch}
            className={`px-2 py-1 rounded-lg text-[11px] font-mono border flex items-center gap-1 transition-all ${
              useSearch
                ? 'bg-orange-950/90 border-orange-500 text-orange-200'
                : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:border-orange-600/60'
            }`}
            title="Activar Búsqueda Web con Google"
          >
            <Search className="w-3 h-3 text-orange-400" />
            <span>Web</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMaps}
            className={`px-2 py-1 rounded-lg text-[11px] font-mono border flex items-center gap-1 transition-all ${
              useMaps
                ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:border-rose-600/60'
            }`}
            title="Activar Google Maps Grounding"
          >
            <MapPin className="w-3 h-3 text-rose-400" />
            <span>Maps</span>
          </button>
        </div>

        {/* Polyphony Panel */}
        {showPolyphonyPanel && (
          <PolyphonyMatrixPanel
            profiles={profiles}
            onAddProfile={handleAddProfile}
            onToggleProfile={handleToggleProfile}
            onDeleteProfile={handleDeleteProfile}
            onInvokeCharacter={(charName) => {
              setInput(`/polifonia ${charName}: `);
              setShowPolyphonyPanel(false);
            }}
            onClose={() => setShowPolyphonyPanel(false)}
            lang={lang}
          />
        )}

        {/* Conversation History Panel (localStorage + confirmación antes de borrar) */}
        {showHistoryPanel && (
          <div className="border-b border-fuchsia-900/60 bg-[#0d0512]/95 p-3.5 space-y-2.5 max-h-[280px] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-fuchsia-200">
                <History className="w-4 h-4 text-fuchsia-400" />
                <span>Historial Local de Conversaciones</span>
              </div>
              <div className="flex items-center gap-1.5">
                {threads.length > 0 && !confirmClearHistory && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-600/60 text-[11px] text-rose-200 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Borrar historial</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowHistoryPanel(false)}
                  className="p-1 rounded-lg bg-stone-900 text-stone-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {confirmClearHistory && (
              <div className="rounded-xl border border-rose-500/70 bg-rose-950/60 p-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-rose-100">
                  ¿Confirmas borrar todo el historial local?
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDeleteAllHistory}
                    className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-semibold text-[11px]"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="px-2.5 py-1 rounded-lg bg-stone-800 text-stone-300 text-[11px]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {threads.length === 0 ? (
              <p className="text-[11px] text-stone-500 italic">
                Aún no hay conversaciones guardadas en este navegador.
              </p>
            ) : (
              <div className="space-y-1.5">
                {threads.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => handleLoadThread(tr)}
                    className={`w-full text-left rounded-xl border px-3 py-2 transition-colors ${
                      tr.id === activeThreadId
                        ? 'bg-fuchsia-950/60 border-fuchsia-500/70 text-fuchsia-100'
                        : 'bg-stone-950/80 hover:bg-stone-900 border-stone-800 text-stone-300'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{tr.title}</div>
                    <div className="text-[10px] font-mono text-stone-400 flex items-center justify-between mt-0.5">
                      <span>{tr.messages.length} mensajes</span>
                      <span>{new Date(tr.updatedAt).toLocaleString('es-MX')}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick Prompts & Slash Commands */}
        <div className="px-4 py-2 border-b border-orange-950/40 bg-[#080610] overflow-x-auto flex items-center gap-1.5 scrollbar-none">
          <span className="text-[10px] text-orange-400 font-mono uppercase shrink-0 flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5 text-orange-400" /> {t.quickWhispers}
          </span>
          {SLASH_COMMANDS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => (sc.prefillOnly ? setInput(sc.cmd) : void handleSendMessage(sc.cmd))}
              disabled={isLoading}
              className="shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-mono bg-orange-950/70 hover:bg-orange-900/80 border border-orange-600/50 text-orange-300 hover:text-orange-100 transition-colors"
            >
              {sc.label}
            </button>
          ))}
          {QUICK_PROMPTS.map((qp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void handleSendMessage(qp)}
              disabled={isLoading}
              className="shrink-0 px-2.5 py-1 rounded-xl text-[11px] bg-stone-900/80 hover:bg-orange-950/70 border border-stone-800 hover:border-orange-600/60 text-stone-300 hover:text-orange-200 transition-colors"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Message Thread (Sin avatar foto/video) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSynthesizingThis = synthesizingMsgId === msg.id;
            const isPlayingThis = playingMsgId === msg.id;
            const safeLinks = (msg.groundingLinks || []).filter((l) => isSafeHttpUrl(l.uri));

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center text-xs font-bold border ${
                    isUser
                      ? 'bg-orange-900/80 border-orange-600 text-orange-100'
                      : 'bg-red-950/90 border-red-500/60 text-orange-300'
                  }`}
                >
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
                </div>

                <div
                  className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-orange-950/50 border border-orange-700/60 text-orange-100 rounded-tr-none'
                      : 'bg-stone-900/85 border border-stone-800 text-stone-200 rounded-tl-none font-serif-story text-base shadow-[0_0_15px_rgba(255,107,0,0.05)]'
                  }`}
                >
                  {msg.isDemo && !isUser && (
                    <div className="mb-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-950/90 border border-amber-500/60 text-[10px] font-mono uppercase text-amber-200">
                      <span>DEMO</span>
                    </div>
                  )}

                  {/* Sent attachments preview */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2.5 flex flex-wrap gap-2">
                      {msg.attachments.map((att, idx) => (
                        <div
                          key={`${att.name}-${idx}`}
                          className="rounded-lg border border-orange-700/50 bg-black/50 px-2 py-1 text-[11px] flex items-center gap-1.5"
                        >
                          {att.kind === 'image' && att.dataUrl ? (
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              className="w-8 h-8 rounded object-cover"
                            />
                          ) : (
                            <Paperclip className="w-3 h-3 text-orange-400" />
                          )}
                          <span className="max-w-[140px] truncate font-mono">{att.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {/* Grounding Links */}
                  {safeLinks.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-stone-800/80 space-y-1.5 font-sans-ui">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-orange-400">
                        Fuentes verificadas:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {safeLinks.map((link, idx) => (
                          <a
                            key={`${link.uri}-${idx}`}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-950/90 hover:bg-red-950/60 border border-stone-800 hover:border-red-600/60 text-[11px] text-stone-200 transition-colors"
                          >
                            {link.sourceType === 'maps' ? (
                              <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                            ) : (
                              <Globe className="w-3 h-3 text-orange-400 shrink-0" />
                            )}
                            <span className="max-w-[200px] truncate">{link.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-stone-500 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {!isUser && msg.id.startsWith('err-') && (
                    <div className="mt-3 pt-2.5 border-t border-stone-800/80 flex items-center gap-2 font-sans-ui text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                          if (lastUser) {
                            setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                            void handleSendMessage(lastUser.content);
                          }
                        }}
                        disabled={isLoading}
                        className="px-2.5 py-1 rounded-xl bg-red-950/70 hover:bg-red-900/80 text-red-200 border border-red-700/60 transition-colors flex items-center gap-1.5 text-[11px]"
                      >
                        <RotateCcw className="w-3 h-3 text-red-400" />
                        <span>Reintentar</span>
                      </button>
                    </div>
                  )}

                  {!isUser && !msg.id.startsWith('err-') && (
                    <div className="mt-3 pt-2.5 border-t border-stone-800/80 flex flex-wrap items-center gap-2 font-sans-ui text-xs">
                      {!msg.id.startsWith('welcome-') && (
                        <button
                          type="button"
                          onClick={() => onAppendToStory(msg.content)}
                          className="px-2.5 py-1 rounded-xl bg-orange-950/70 hover:bg-orange-900/80 text-orange-300 border border-orange-700/60 transition-colors flex items-center gap-1.5 text-[11px]"
                        >
                          <PlusCircle className="w-3 h-3 text-orange-400" />
                          <span>{t.appendStory}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void playMessageVoice(msg.id, msg.content)}
                        className={`px-2.5 py-1 rounded-xl border transition-colors flex items-center gap-1.5 text-[11px] ${
                          isPlayingThis
                            ? 'bg-red-950/80 text-red-200 border-red-500/70 shadow-[0_0_12px_rgba(255,30,50,0.35)]'
                            : isSynthesizingThis
                            ? 'bg-orange-950/70 text-orange-200 border-orange-600/60'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 hover:text-white border-stone-800'
                        }`}
                      >
                        {isSynthesizingThis ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-orange-400" />
                            <span>Generando voz...</span>
                          </>
                        ) : isPlayingThis ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-red-400 text-red-400" />
                            <span>Detener voz</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 text-red-400 fill-red-400" />
                            <span>Escuchar</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.content)}
                        className="p-1 px-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-white border border-stone-800 transition-colors text-[11px] flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>

                      {msg.modelUsed && (
                        <span className="ml-auto text-[10px] font-mono text-stone-500">
                          {msg.modelUsed.replace('gemini-', '')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-xl bg-red-950/90 border border-red-500/60 flex items-center justify-center shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
              </div>
              <div className="rounded-2xl rounded-tl-none bg-stone-900/80 border border-stone-800 p-4 text-xs text-red-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                <span className="font-serif-story italic">
                  Devil AI está tejiendo la prosa...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Camera Live Preview (ONLY when user opens it with permission) */}
        {isCameraOpen && (
          <div className="mx-3 mb-2 rounded-xl border border-orange-500/60 bg-black/95 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-orange-200">
              <span className="font-semibold flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-orange-400" />
                Vista previa de cámara (getUserMedia)
              </span>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1 rounded bg-stone-900 text-stone-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <video
              ref={cameraVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-h-44 rounded-lg bg-black object-cover"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeCamera}
                className="px-3 py-1 rounded-lg bg-stone-800 text-xs text-stone-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="px-3 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
              >
                Capturar Foto
              </button>
            </div>
          </div>
        )}

        {/* Input Bar + Status + Attachments */}
        <div className="p-3 sm:p-4 border-t border-red-950/60 bg-[#12050a]/95 space-y-2 relative">
          {(synthesizingMsgId || playingMsgId || ttsError || toolNotice || cameraError || isDictating) && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-800/60 text-[11px]">
              {isDictating ? (
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-orange-200 flex items-center gap-2 font-mono">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    Dictando en español (es-MX)... Habla ahora
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleDictation}
                    className="px-2 py-0.5 rounded bg-red-900 text-red-100 text-[10px] font-mono"
                  >
                    Detener
                  </button>
                </div>
              ) : synthesizingMsgId ? (
                <span className="text-orange-300 flex items-center gap-2 font-mono">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400" />
                  Sintetizando voz de Devil AI ({currentVoiceObj.label})...
                </span>
              ) : playingMsgId ? (
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-red-200 flex items-center gap-2 font-mono">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    {isDemoVoiceActive
                      ? `DEMO speechSynthesis es-MX (${currentVoiceObj.label})...`
                      : `Devil AI narrando (${currentVoiceObj.label})...`}
                  </span>
                  <button
                    type="button"
                    onClick={stopPlayback}
                    className="px-2 py-0.5 rounded bg-red-900/80 hover:bg-red-800 text-red-100 border border-red-600/60 text-[10px] font-mono"
                  >
                    Detener
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-rose-200">{cameraError || toolNotice || ttsError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTtsError(null);
                      setToolNotice(null);
                      setCameraError(null);
                    }}
                    className="text-stone-400 hover:text-white text-[10px] underline shrink-0"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Pending Attachments Thumbnails / Chips */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 pb-1">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-xl border border-orange-600/50 bg-stone-950/90 px-2.5 py-1.5 text-[11px] text-stone-200"
                >
                  {att.kind === 'image' && att.dataUrl ? (
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-8 h-8 rounded-lg object-cover border border-stone-700"
                    />
                  ) : att.kind === 'video' ? (
                    <Film className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-orange-400 shrink-0" />
                  )}
                  <span className="max-w-[130px] truncate font-mono">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    className="p-0.5 rounded-full bg-stone-800 hover:bg-rose-700 text-stone-300 hover:text-white"
                    title="Quitar adjunto"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Hidden File Input */}
          <input
            ref={attachFileRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.txt,.md,.json,.csv"
            onChange={handleFilesSelected}
            className="hidden"
          />

          {/* + Attach Menu Popover */}
          {showAttachMenu && (
            <div className="absolute bottom-20 left-3 z-30 rounded-xl border border-orange-500/60 bg-[#140814] shadow-[0_8px_30px_rgba(0,0,0,0.75)] p-1.5 space-y-1 min-w-[220px]">
              <button
                type="button"
                onClick={() => attachFileRef.current?.click()}
                className="w-full px-3 py-2 rounded-lg hover:bg-orange-950/70 text-left text-xs text-stone-200 flex items-center gap-2"
              >
                <Paperclip className="w-3.5 h-3.5 text-orange-400" />
                <span>Adjuntar archivo, foto o video</span>
              </button>
              <button
                type="button"
                onClick={() => void handleOpenCamera()}
                className="w-full px-3 py-2 rounded-lg hover:bg-orange-950/70 text-left text-xs text-stone-200 flex items-center gap-2"
              >
                <Camera className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Usar cámara (con permiso)</span>
              </button>
            </div>
          )}

          <div className="relative flex items-end gap-1.5">
            {/* + Button */}
            <button
              type="button"
              onClick={() => setShowAttachMenu((v) => !v)}
              className="h-10 w-10 shrink-0 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 hover:border-orange-500 text-orange-300 flex items-center justify-center transition-colors"
              title="Adjuntar archivos, fotos, videos o cámara"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Dictation Mic es-MX */}
            <button
              type="button"
              onClick={handleToggleDictation}
              className={`h-10 w-10 shrink-0 rounded-xl border flex items-center justify-center transition-all ${
                isDictating
                  ? 'bg-red-700 border-red-400 text-white animate-pulse shadow-[0_0_15px_rgba(255,20,40,0.6)]'
                  : 'bg-stone-900 hover:bg-stone-800 border-stone-700 hover:border-red-500 text-red-300'
              }`}
              title="Dictar por micrófono (es-MX)"
            >
              {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t.chatPlaceholder}
              rows={2}
              disabled={isLoading}
              className="flex-1 rounded-xl bg-stone-950/90 border border-stone-800 p-2.5 text-xs sm:text-sm text-stone-200 placeholder-stone-600 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 transition-colors resize-none"
            />

            <button
              type="button"
              onClick={() => void handleSendMessage()}
              disabled={isLoading || (!input.trim() && attachments.length === 0)}
              className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-red-700 via-orange-600 to-rose-700 hover:from-red-600 hover:to-rose-600 text-white border border-red-400/70 font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,30,40,0.45)]"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Puerta visible a WWBookscaner + Caja local animada de anuncio/promo DEBAJO de la conversación */}
      <div className="relative overflow-hidden rounded-2xl border border-orange-500/60 bg-gradient-to-r from-[#1c0713] via-[#2b0920] to-[#190609] p-4 shadow-[0_0_30px_rgba(255,107,0,0.22)]">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-orange-500/15 blur-2xl animate-pulse pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-600/90 text-white text-[10px] font-mono font-bold uppercase animate-pulse">
                Promo Local · SXcaner
              </span>
              <span className="text-xs font-display font-bold text-orange-200 tracking-wide">
                WWBookscaner Search
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-snug">
              ¿Buscas libros, archivos literarios o referencias para tu próxima crónica? Cruza la puerta hacia{' '}
              <strong className="text-orange-200">WWBookscaner</strong>.
            </p>
          </div>
          <a
            href="https://wwbookscaner-search.ai.studio"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-rose-700 hover:from-orange-500 hover:to-rose-600 text-white text-xs font-display font-bold uppercase tracking-wider border border-orange-400/70 shadow-[0_0_18px_rgba(255,107,0,0.4)] transition-transform hover:scale-[1.02]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Abrir WWBookscaner</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
