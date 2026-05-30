export interface DialogueLine {
  speaker: string;
  text: string;
  emotion: 'normal' | 'happy' | 'angry' | 'surprised' | 'shy' | 'proud';
  note?: string;
}

export interface PaperAnalysisResponse {
  title: string;
  script: DialogueLine[];
}

export interface GameSettings {
  detailLevel: 'brief' | 'detailed' | 'academic';
  personality: 'tsundere' | 'gentle' | 'strict';
}

export interface PaperData {
  id: string;
  title: string;
  fullText: string;
  fileType: 'pdf' | 'docx';
  script: DialogueLine[];
  currentIndex: number;
  createdAt: number;
  updatedAt: number;
}

export enum GameState {
  IDLE,
  PROCESSING,
  PLAYING,
  PAUSED,
}

export interface ThemeUIConfig {
  mode: 'light' | 'dark' | 'custom';
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
}

export interface ThemeBackground {
  type: 'image' | 'video' | 'color';
  src?: string;
  overlayOpacity: number;
}

export interface ThemeModelConfig {
  provider: string;
  modelId: string;
  apiEndpoint: string;
  apiKeyEnv?: string;
}

export interface ThemeTTSConfig {
  provider: string;
  voiceName?: string;
  region?: string;
  rate?: number;
  pitch?: number;
}

export interface ThemeCharacter {
  id: string;
  name: string;
  avatar?: string;
  systemPrompt?: string;
}

export interface ThemeGameConfig {
  detailLevel: 'brief' | 'detailed' | 'academic';
  personality: 'tsundere' | 'gentle' | 'strict';
}

export interface ThemeConfig {
  name: string;
  version: string;
  author: string;
  ui: ThemeUIConfig;
  background: ThemeBackground;
  model?: ThemeModelConfig;
  tts?: ThemeTTSConfig;
  characters?: ThemeCharacter[];
  game?: ThemeGameConfig;
  characterId?: string;
  bgm?: string;
}

export interface InstalledTheme {
  id: string;
  config: ThemeConfig;
  installedAt: number;
  assetFiles: string[];
}

export interface UserPreferences {
  selectedModel: string;
  apiKeys: Record<string, string>;
  activeThemeId: string | null;
  currentCharacterId: string;
  modelOverrides?: ThemeModelConfig | null;
  ttsOverrides?: ThemeTTSConfig | null;
}

export interface BackupManifest {
  version: string;
  exportTime: number;
  papers: PaperData[];
  themes: InstalledTheme[];
  settings: UserPreferences;
}
