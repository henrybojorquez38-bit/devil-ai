import fs from 'fs/promises';
import path from 'path';

export interface StoredUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  createdAt: string;
}

export interface StoredCharacterProfile {
  id: number;
  userId: number;
  name: string;
  archetype: string;
  lexicon: string;
  syntaxPattern: string;
  tacticalPauses: string;
  deceptionLevel: number;
  voicePersona: string;
  isActive: boolean;
  createdAt: string;
}

export interface StoredNarrativeNode {
  id: number;
  userId: number;
  label: string;
  type: string;
  immediateEffect: string | null;
  midTermEffect: string | null;
  longTermEffect: string | null;
  createdAt: string;
}

export interface StoredChronicle {
  id: number;
  userId: number;
  title: string;
  genre: string;
  tone: string;
  pov: string;
  atmosphere: string;
  manuscript: string;
  createdAt: string;
}

interface StoreState {
  nextId: {
    users: number;
    characterProfiles: number;
    narrativeNodes: number;
    chronicles: number;
  };
  users: StoredUser[];
  characterProfiles: StoredCharacterProfile[];
  narrativeNodes: StoredNarrativeNode[];
  chronicles: StoredChronicle[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'demonio-store.json');

const DEFAULT_STATE: StoreState = {
  nextId: {
    users: 1,
    characterProfiles: 1,
    narrativeNodes: 1,
    chronicles: 1,
  },
  users: [],
  characterProfiles: [],
  narrativeNodes: [],
  chronicles: [],
};

let memoryState: StoreState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function loadState(): Promise<StoreState> {
  if (memoryState) return memoryState;
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    memoryState = {
      nextId: {
        users: parsed.nextId?.users ?? 1,
        characterProfiles: parsed.nextId?.characterProfiles ?? 1,
        narrativeNodes: parsed.nextId?.narrativeNodes ?? 1,
        chronicles: parsed.nextId?.chronicles ?? 1,
      },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      characterProfiles: Array.isArray(parsed.characterProfiles) ? parsed.characterProfiles : [],
      narrativeNodes: Array.isArray(parsed.narrativeNodes) ? parsed.narrativeNodes : [],
      chronicles: Array.isArray(parsed.chronicles) ? parsed.chronicles : [],
    };
  } catch {
    memoryState = structuredClone(DEFAULT_STATE);
  }
  return memoryState;
}

function enqueuePersist(state: StoreState): Promise<void> {
  const snapshot = JSON.stringify(state, null, 2);
  writeQueue = writeQueue.then(async () => {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_PATH}.tmp`;
      await fs.writeFile(tmpPath, snapshot, 'utf8');
      await fs.rename(tmpPath, STORE_PATH);
    } catch (err) {
      // Keep running with in-memory state if filesystem is read-only
      console.warn('Local store file persistence skipped:', (err as Error)?.message || err);
    }
  });
  return writeQueue;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<StoredUser> {
  const state = await loadState();
  const existing = state.users.find((u) => u.uid === uid);
  if (existing) {
    let changed = false;
    if (existing.email !== email) {
      existing.email = email;
      changed = true;
    }
    if (displayName && existing.displayName !== displayName) {
      existing.displayName = displayName;
      changed = true;
    }
    if (changed) {
      await enqueuePersist(state);
    }
    return existing;
  }

  const created: StoredUser = {
    id: state.nextId.users++,
    uid,
    email,
    displayName: displayName || null,
    createdAt: new Date().toISOString(),
  };
  state.users.push(created);
  await enqueuePersist(state);
  return created;
}

export async function listCharacterProfiles(userId: number): Promise<StoredCharacterProfile[]> {
  const state = await loadState();
  return state.characterProfiles
    .filter((p) => p.userId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function createCharacterProfile(
  userId: number,
  input: {
    name: string;
    archetype: string;
    lexicon: string;
    syntaxPattern: string;
    tacticalPauses: string;
    deceptionLevel: number;
    voicePersona: string;
    isActive: boolean;
  }
): Promise<StoredCharacterProfile> {
  const state = await loadState();
  const created: StoredCharacterProfile = {
    id: state.nextId.characterProfiles++,
    userId,
    name: input.name,
    archetype: input.archetype,
    lexicon: input.lexicon,
    syntaxPattern: input.syntaxPattern,
    tacticalPauses: input.tacticalPauses,
    deceptionLevel: input.deceptionLevel,
    voicePersona: input.voicePersona,
    isActive: input.isActive,
    createdAt: new Date().toISOString(),
  };
  state.characterProfiles.push(created);
  await enqueuePersist(state);
  return created;
}

export async function toggleCharacterProfile(
  userId: number,
  profileId: number,
  isActive: boolean
): Promise<StoredCharacterProfile | null> {
  const state = await loadState();
  const target = state.characterProfiles.find(
    (p) => p.id === profileId && p.userId === userId
  );
  if (!target) return null;
  target.isActive = isActive;
  await enqueuePersist(state);
  return target;
}

export async function deleteCharacterProfile(
  userId: number,
  profileId: number
): Promise<StoredCharacterProfile | null> {
  const state = await loadState();
  const idx = state.characterProfiles.findIndex(
    (p) => p.id === profileId && p.userId === userId
  );
  if (idx === -1) return null;
  const [removed] = state.characterProfiles.splice(idx, 1);
  await enqueuePersist(state);
  return removed;
}

export async function listUserNodes(userId: number): Promise<StoredNarrativeNode[]> {
  const state = await loadState();
  return state.narrativeNodes
    .filter((n) => n.userId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 50);
}

export async function createUserNode(
  userId: number,
  input: {
    label: string;
    type: string;
    immediateEffect?: string;
    midTermEffect?: string;
    longTermEffect?: string;
  }
): Promise<StoredNarrativeNode> {
  const state = await loadState();
  const created: StoredNarrativeNode = {
    id: state.nextId.narrativeNodes++,
    userId,
    label: input.label,
    type: input.type,
    immediateEffect: input.immediateEffect || null,
    midTermEffect: input.midTermEffect || null,
    longTermEffect: input.longTermEffect || null,
    createdAt: new Date().toISOString(),
  };
  state.narrativeNodes.push(created);
  await enqueuePersist(state);
  return created;
}

export async function listUserChronicles(userId: number): Promise<StoredChronicle[]> {
  const state = await loadState();
  return state.chronicles
    .filter((c) => c.userId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function createUserChronicle(
  userId: number,
  input: {
    title: string;
    genre: string;
    tone: string;
    pov: string;
    atmosphere: string;
    manuscript: string;
  }
): Promise<StoredChronicle> {
  const state = await loadState();
  const created: StoredChronicle = {
    id: state.nextId.chronicles++,
    userId,
    title: input.title,
    genre: input.genre,
    tone: input.tone,
    pov: input.pov,
    atmosphere: input.atmosphere,
    manuscript: input.manuscript,
    createdAt: new Date().toISOString(),
  };
  state.chronicles.push(created);
  await enqueuePersist(state);
  return created;
}

export async function deleteUserChronicle(
  userId: number,
  chronicleId: number
): Promise<StoredChronicle | null> {
  const state = await loadState();
  const idx = state.chronicles.findIndex(
    (c) => c.id === chronicleId && c.userId === userId
  );
  if (idx === -1) return null;
  const [removed] = state.chronicles.splice(idx, 1);
  await enqueuePersist(state);
  return removed;
}
