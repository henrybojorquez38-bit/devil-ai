export interface StarterScene {
  id: string;
  title: string;
  imageUrl: string;
  genre: string;
  tone: string;
  pov: string;
  description: string;
}

export const STARTER_SCENES: StarterScene[] = [
  {
    id: 'sunken-cathedral',
    title: 'La Catedral Sumergida',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    genre: 'Fantasía Oscura Gótica',
    tone: 'Lírico y Perturbador',
    pov: 'Tercera Persona Limitada',
    description: 'Arcos de piedra ancestrales inundados de agua negra inmóvil y luz espectral.'
  },
  {
    id: 'cyberpunk-neon-fog',
    title: 'Callejones de Neón a Medianoche',
    imageUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80',
    genre: 'Noir Neón Cyberpunk',
    tone: 'Visceral y Urgente',
    pov: 'Primera Persona (Confesional)',
    description: 'Asfalto empapado de lluvia que refleja letreros carmesí y sombras de cromo.'
  },
  {
    id: 'obsidian-citadel',
    title: 'La Aguja de Obsidiana',
    imageUrl: 'https://images.unsplash.com/photo-1519074069444-1ba4ea16e6f6?auto=format&fit=crop&w=1200&q=80',
    genre: 'Horror Cósmico y Weird Fiction',
    tone: 'Siniestro y Tenso',
    pov: 'Segunda Persona (Tú)',
    description: 'Una ciudadela negra dentada alzándose entre la niebla con rituales olvidados.'
  },
  {
    id: 'clockwork-observatory',
    title: 'El Observatorio Olvidado',
    imageUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80',
    genre: 'Misterio Victoriano Gaslamp',
    tone: 'Barroco y Opulento',
    pov: 'Tercera Persona Limitada',
    description: 'Astrolabios de latón y constelaciones de polvo bajo una cúpula de vidrio agrietada.'
  },
  {
    id: 'overgrown-sanctuary',
    title: 'Los Bosques del Susurro',
    imageUrl: 'https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=1200&q=80',
    genre: 'Realismo Mítico Etéreo',
    tone: 'Sombrío y Melancólico',
    pov: 'Tercera Persona Limitada',
    description: 'Musgo esmeralda cubriendo monolitos antiguos donde el viento entona himnos caídos.'
  }
];

/**
 * EXACTAMENTE 3 opciones de voz oficiales de Devil AI (estilo de voz TTS, no clonación):
 * 1) Hombre grave (Fenrir - Voz ORIGINAL de Devil AI)
 * 2) Hombre natural (Puck - Voz masculina natural del mismo TTS)
 * 3) Mujer (Kore - Voz femenina del mismo TTS)
 */
export const VOICE_OPTIONS = [
  {
    id: 'Fenrir' as const,
    label: 'Hombre grave',
    name: 'Hombre grave (Fenrir)',
    vibe: 'Gothic & Resonant · Original Devil AI',
    description: 'Voz original de Devil AI: grave, gótica y resonante (Fallen Angel Epic Narrator).',
    gender: 'male' as const,
  },
  {
    id: 'Puck' as const,
    label: 'Hombre natural',
    name: 'Hombre natural (Puck)',
    vibe: 'Masculina Natural · Expresiva',
    description: 'Voz masculina natural del mismo motor TTS, ágil y con cadencia teatral.',
    gender: 'male' as const,
  },
  {
    id: 'Kore' as const,
    label: 'Mujer',
    name: 'Mujer (Kore)',
    vibe: 'Femenina Aterciopelada · Íntima',
    description: 'Voz femenina del mismo motor TTS, cálida, melancólica y envolvente.',
    gender: 'female' as const,
  },
];
