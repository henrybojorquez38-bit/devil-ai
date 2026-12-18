export interface MoodAnalysis {
  title: string;
  atmosphere: string;
  sensoryAnchors: string[];
  loreClues: string[];
  openingParagraph: string;
  isDemo?: boolean;
}

export interface GroundingLink {
  title: string;
  uri: string;
  sourceType: 'web' | 'maps';
  snippet?: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video' | 'audio' | 'text' | 'file';
  dataUrl?: string;
  textPreview?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  modelUsed?: string;
  groundingLinks?: GroundingLink[];
  toolUsed?: 'search' | 'maps' | 'polyphony' | null;
  isDemo?: boolean;
  attachments?: {
    name: string;
    mimeType: string;
    kind: ChatAttachment['kind'];
    dataUrl?: string;
  }[];
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface CharacterProfile {
  id: number | string;
  name: string;
  archetype: string;
  lexicon: string;
  syntaxPattern: string;
  tacticalPauses: string;
  deceptionLevel: number;
  voicePersona: VoiceName;
  isActive: boolean;
}

export interface SavedStory {
  id: string;
  dbId?: number;
  title: string;
  genre: string;
  tone: string;
  pov: string;
  imageThumbnail: string;
  fullImage: string;
  atmosphere: string;
  sensoryAnchors: string[];
  loreClues: string[];
  manuscript: string;
  createdAt: number;
}

export type VoiceName = 'Fenrir' | 'Puck' | 'Kore';

export interface VoiceOption {
  id: VoiceName;
  label: string;
  name: string;
  description: string;
  vibe: string;
  gender: 'male' | 'female';
}

export type GeminiChatModel = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

export interface SoulMemoryData {
  soulText: string;
  importedMemory: string;
  updatedAt: number;
}
