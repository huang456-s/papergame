import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { BackupManifest, InstalledTheme, UserPreferences } from '../types';
import { listAllPapers, clearAllPapers, clearAllThemes, saveTheme, clearUserPreferences, saveUserPreferences, getUserPreferences, PaperSave, savePaper } from './storageService';
import { getInstalledThemes } from './themeService';

const CACHE_NAME = 'themes';

function generateBackupId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `backup_${y}${m}${d}`;
}

// ─── Export ───

export const exportBackup = async (): Promise<void> => {
  const papers = await listAllPapers();
  const themes = await getInstalledThemes();
  const settings = await getUserPreferences();

  const manifest: BackupManifest = {
    version: '1.0',
    exportTime: Date.now(),
    papers,
    themes,
    settings,
  };

  const zip = new JSZip();
  zip.file('backup.json', JSON.stringify(manifest, null, 2));

  // Add theme assets from cache
  const cache = await caches.open(CACHE_NAME);
  for (const theme of themes) {
    for (const assetPath of theme.assetFiles) {
      const cacheKey = `theme_${theme.id}_${assetPath}`;
      const cached = await cache.match(cacheKey);
      if (cached) {
        const blob = await cached.blob();
        zip.file(`assets/theme_${theme.id}/${assetPath}`, blob);
      }
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${generateBackupId()}.zip`);
};

// ─── Import ───

export const importBackup = async (file: File): Promise<void> => {
  const zip = await JSZip.loadAsync(file);
  const manifestFile = zip.file('backup.json');
  if (!manifestFile) throw new Error('ZIP does not contain backup.json');

  const raw = await manifestFile.async('string');
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(raw);
  } catch {
    throw new Error('backup.json is not valid JSON');
  }

  if (!manifest.version || !Array.isArray(manifest.papers)) {
    throw new Error('Invalid backup format');
  }

  // Clear existing data
  await clearAllPapers();
  await clearAllThemes();
  await clearUserPreferences();

  // Restore papers
  for (const paper of manifest.papers) {
    const save: PaperSave = {
      id: paper.id,
      title: paper.title,
      fullText: paper.fullText || '',
      fileType: paper.fileType || 'pdf',
      script: paper.script,
      currentIndex: paper.currentIndex || 0,
      createdAt: paper.createdAt || Date.now(),
      updatedAt: paper.updatedAt || Date.now(),
    };
    await savePaper(save.id, {
      title: save.title,
      script: save.script,
      currentIndex: save.currentIndex,
      fullText: save.fullText,
      fileType: save.fileType,
    });
  }

  // Restore themes and their assets
  const cache = await caches.open(CACHE_NAME);
  for (const theme of manifest.themes) {
    await saveTheme(theme);

    const themeDir = `assets/theme_${theme.id}/`;
    for (const assetPath of theme.assetFiles) {
      const zipEntry = zip.file(themeDir + assetPath);
      if (zipEntry) {
        const blob = await zipEntry.async('blob');
        const cacheKey = `theme_${theme.id}_${assetPath}`;
        await cache.put(cacheKey, new Response(blob));
      }
    }
  }

  // Restore settings
  if (manifest.settings) {
    await saveUserPreferences(manifest.settings);
  }
};
