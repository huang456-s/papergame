import localforage from 'localforage';
import { DialogueLine, InstalledTheme, UserPreferences } from '../types';

export interface PaperSave {
  id: string;
  title: string;
  fullText: string;
  fileType: 'pdf' | 'docx';
  script: DialogueLine[];
  currentIndex: number;
  createdAt: number;
  updatedAt: number;
}

const papersStore = localforage.createInstance({ name: 'paper2galgame' });
const themesStore = localforage.createInstance({ name: 'paper2galgame_themes' });
const prefsStore = localforage.createInstance({ name: 'paper2galgame_prefs' });

function isElectron(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI;
}

function electronOr<T>(electronFn: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  return isElectron() ? electronFn() : fallback();
}

// ─── Papers ───

export const savePaper = async (id: string, data: Omit<PaperSave, 'id' | 'createdAt' | 'updatedAt' | 'fullText' | 'fileType'> & { fullText?: string; fileType?: string }): Promise<void> => {
  const existing = await (isElectron() ? window.electronAPI!.loadPaper(id) : papersStore.getItem<PaperSave>(id));
  const record: PaperSave = {
    id,
    fullText: data.fullText || existing?.fullText || "",
    fileType: (data.fileType as any) || existing?.fileType || "pdf",
    title: data.title,
    script: data.script,
    currentIndex: data.currentIndex,
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  };
  if (isElectron()) {
    await window.electronAPI!.savePaper(id, record);
  } else {
    await papersStore.setItem(id, record);
  }
};

export const loadPaper = async (id: string): Promise<PaperSave | null> => {
  return isElectron() ? window.electronAPI!.loadPaper(id) : papersStore.getItem<PaperSave>(id);
};

export const listAllPapers = async (): Promise<PaperSave[]> => {
  if (isElectron()) {
    const list = await window.electronAPI!.listAllPapers();
    list.sort((a: PaperSave, b: PaperSave) => b.updatedAt - a.updatedAt);
    return list;
  }
  const papers: PaperSave[] = [];
  await papersStore.iterate<PaperSave, void>((value) => { papers.push(value); });
  papers.sort((a, b) => b.updatedAt - a.updatedAt);
  return papers;
};

export const deletePaper = async (id: string): Promise<void> => {
  if (isElectron()) {
    await window.electronAPI!.deletePaper(id);
  } else {
    await papersStore.removeItem(id);
  }
};

export const clearAllPapers = async (): Promise<void> => {
  await papersStore.clear();
};

export const generateId = (): string => `paper_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

// ─── Themes ───

export const saveTheme = async (theme: InstalledTheme): Promise<void> => {
  await themesStore.setItem(theme.id, theme);
};

export const listThemes = async (): Promise<InstalledTheme[]> => {
  const list: InstalledTheme[] = [];
  await themesStore.iterate<InstalledTheme, void>((value) => { list.push(value); });
  return list;
};

export const getTheme = async (id: string): Promise<InstalledTheme | null> => {
  return themesStore.getItem<InstalledTheme>(id);
};

export const deleteTheme = async (id: string): Promise<void> => {
  await themesStore.removeItem(id);
};

export const clearAllThemes = async (): Promise<void> => {
  await themesStore.clear();
};

// ─── User Preferences ───

export const getUserPreferences = async (): Promise<UserPreferences> => {
  const prefs = await prefsStore.getItem<UserPreferences>('prefs');
  return prefs || { selectedModel: 'mimo-v2.5', apiKeys: {}, activeThemeId: null, currentCharacterId: 'murasame' };
};

export const saveUserPreferences = async (prefs: UserPreferences): Promise<void> => {
  await prefsStore.setItem('prefs', prefs);
};

export const clearUserPreferences = async (): Promise<void> => {
  await prefsStore.clear();
};
