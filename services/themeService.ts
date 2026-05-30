import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { InstalledTheme, ThemeConfig, ThemeUIConfig, ThemeBackground, GameSettings } from '../types';
import { saveTheme, listThemes, getTheme, deleteTheme, saveUserPreferences, getUserPreferences } from './storageService';

const CACHE_NAME = 'themes';

function generateId(): string {
  return `theme_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function getCache(): Promise<Cache> {
  return await caches.open(CACHE_NAME);
}

// ─── Validate theme.json ───

function validateThemeConfig(json: any): ThemeConfig {
  if (!json || typeof json !== 'object') throw new Error('Invalid theme.json: not an object');
  if (!json.name || typeof json.name !== 'string') throw new Error('theme.json missing "name" (string)');
  if (!json.ui || typeof json.ui !== 'object') throw new Error('theme.json missing "ui" object');
  const ui = json.ui as ThemeUIConfig;
  if (!['light', 'dark', 'custom'].includes(ui.mode)) throw new Error('ui.mode must be "light", "dark", or "custom"');
  if (!ui.primaryColor || !ui.backgroundColor || !ui.textColor) throw new Error('ui missing color fields');
  return json as ThemeConfig;
}

// ─── Install theme from ZIP ───

export const installThemeFromZip = async (file: File): Promise<InstalledTheme> => {
  const zip = await JSZip.loadAsync(file);
  const themeJsonFile = zip.file('theme.json');
  if (!themeJsonFile) throw new Error('ZIP must contain theme.json at root');

  const raw = await themeJsonFile.async('string');
  const config = validateThemeConfig(JSON.parse(raw));
  const id = generateId();
  const assetFiles: string[] = [];

  const cache = await getCache();

  const promises: Promise<void>[] = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    if (relativePath === 'theme.json') return;
    assetFiles.push(relativePath);
    promises.push(
      entry.async('blob').then(blob => {
        const cacheKey = `theme_${id}_${relativePath}`;
        return cache.put(cacheKey, new Response(blob));
      })
    );
  });
  await Promise.all(promises);

  const theme: InstalledTheme = {
    id,
    config,
    installedAt: Date.now(),
    assetFiles,
  };

  await saveTheme(theme);
  return theme;
};

// ─── Apply theme ───

function getCssUrl(rawUrl: string): string {
  return rawUrl.startsWith('data:') || rawUrl.startsWith('http') ? rawUrl : '';
}

async function loadAssetUrl(themeId: string, assetPath: string): Promise<string> {
  const cache = await getCache();
  const cacheKey = `theme_${themeId}_${assetPath}`;
  const cached = await cache.match(cacheKey);
  if (cached) {
    const blob = await cached.blob();
    return URL.createObjectURL(blob);
  }
  return '';
}

export const applyTheme = async (themeId: string): Promise<void> => {
  const theme = await getTheme(themeId);
  if (!theme) throw new Error(`Theme not found: ${themeId}`);

  const { ui, background } = theme.config;
  const root = document.documentElement;

  root.style.setProperty('--theme-primary', ui.primaryColor);
  root.style.setProperty('--theme-bg', ui.backgroundColor);
  root.style.setProperty('--theme-text', ui.textColor);
  root.style.setProperty('--theme-font', ui.fontFamily || 'inherit');
  root.style.setProperty('--theme-mode', ui.mode);

  if (background.type === 'image' && background.src) {
    const url = await loadAssetUrl(themeId, background.src);
    if (url) {
      root.style.setProperty('--theme-bg-image', `url(${url})`);
      root.style.setProperty('--theme-bg-overlay', String(background.overlayOpacity));
    }
  } else if (background.type === 'video' && background.src) {
    const url = await loadAssetUrl(themeId, background.src);
    if (url) {
      root.style.setProperty('--theme-bg-video', `url(${url})`);
    }
  } else {
    root.style.setProperty('--theme-bg-image', 'none');
  }

  // Save active theme and overrides
  const prefs = await getUserPreferences();
  prefs.activeThemeId = themeId;
  prefs.modelOverrides = theme.config.model || null;
  prefs.ttsOverrides = theme.config.tts || null;
  await saveUserPreferences(prefs);
};

export const resetTheme = async (): Promise<void> => {
  const root = document.documentElement;
  root.style.removeProperty('--theme-primary');
  root.style.removeProperty('--theme-bg');
  root.style.removeProperty('--theme-text');
  root.style.removeProperty('--theme-font');
  root.style.removeProperty('--theme-mode');
  root.style.removeProperty('--theme-bg-image');
  root.style.removeProperty('--theme-bg-video');
  root.style.removeProperty('--theme-bg-overlay');

  const prefs = await getUserPreferences();
  prefs.activeThemeId = null;
  prefs.modelOverrides = null;
  prefs.ttsOverrides = null;
  await saveUserPreferences(prefs);
};

// ─── Export theme as ZIP ───

export const exportTheme = async (themeId: string): Promise<void> => {
  const theme = await getTheme(themeId);
  if (!theme) throw new Error(`Theme not found: ${themeId}`);

  const zip = new JSZip();
  zip.file('theme.json', JSON.stringify(theme.config, null, 2));

  const cache = await getCache();
  for (const assetPath of theme.assetFiles) {
    const cacheKey = `theme_${themeId}_${assetPath}`;
    const cached = await cache.match(cacheKey);
    if (cached) {
      const blob = await cached.blob();
      zip.file(assetPath, blob);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${theme.config.name}_v${theme.config.version}.zip`);
};

// ─── Delete theme (including cache assets) ───

export const deleteThemeWithAssets = async (themeId: string): Promise<void> => {
  const theme = await getTheme(themeId);
  if (!theme) return;

  const cache = await getCache();
  const keys = await cache.keys();
  const toDelete = keys.filter(k => k.url.includes(`theme_${themeId}_`));
  await Promise.all(toDelete.map(k => cache.delete(k)));

  await deleteTheme(themeId);
};

// ─── List installed themes ───

export const getInstalledThemes = async (): Promise<InstalledTheme[]> => {
  return listThemes();
};

// ─── Export current settings as a theme ───

export interface CurrentSettingsExport {
  themeName: string;
  author: string;
  ui: ThemeUIConfig;
  background: ThemeBackground;
  characterId: string;
  gameSettings: GameSettings;
}

export const exportCurrentSettingsAsTheme = async (exportData: CurrentSettingsExport): Promise<void> => {
  const prefs = await getUserPreferences();

  const config: ThemeConfig = {
    name: exportData.themeName,
    version: '1.0.0',
    author: exportData.author || 'PaperGame User',
    ui: exportData.ui,
    background: exportData.background,
    game: exportData.gameSettings,
    characterId: exportData.characterId,
    model: prefs.modelOverrides || undefined,
    tts: prefs.ttsOverrides || undefined,
  };

  const zip = new JSZip();
  zip.file('theme.json', JSON.stringify(config, null, 2));

  // Try to include BGM if available
  try {
    const bgmResponse = await fetch('/bgm.mp3');
    if (bgmResponse.ok) {
      const bgmBlob = await bgmResponse.blob();
      zip.file('bgm.mp3', bgmBlob);
      config.bgm = 'bgm.mp3';
      // Update theme.json with bgm reference
      zip.file('theme.json', JSON.stringify(config, null, 2));
    }
  } catch {
    // BGM not available, skip
  }

  // Include background video if it's a local file
  if (exportData.background.type === 'video' && exportData.background.src) {
    try {
      const videoResponse = await fetch(exportData.background.src);
      if (videoResponse.ok) {
        const videoBlob = await videoResponse.blob();
        const fileName = exportData.background.src.split('/').pop() || 'background.mp4';
        zip.file(fileName, videoBlob);
        config.background.src = fileName;
        zip.file('theme.json', JSON.stringify(config, null, 2));
      }
    } catch {
      // Video not available locally
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `theme_${exportData.themeName}_v1.0.0.zip`);
};
