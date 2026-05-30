import localforage from 'localforage';

const CACHE_NAME = 'paper2galgame_tts';
const MAX_CACHE = 100;

export const getTextHash = (text: string): string => {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `tts_${hash}`;
};

export const getCachedTTS = async (text: string): Promise<Blob | null> => {
  const key = getTextHash(text);
  const cached = await localforage.getItem<ArrayBuffer>(key);
  if (cached) return new Blob([cached], { type: 'audio/mpeg' });
  return null;
};

export const cacheTTS = async (text: string, blob: Blob): Promise<void> => {
  const key = getTextHash(text);
  const ab = await blob.arrayBuffer();
  await localforage.setItem(key, ab);

  // Limit cache size
  const keys = await localforage.keys();
  const ttsKeys = keys.filter((k) => k.startsWith('tts_'));
  if (ttsKeys.length > MAX_CACHE) {
    const toDelete = ttsKeys.slice(0, ttsKeys.length - MAX_CACHE);
    await Promise.all(toDelete.map((k) => localforage.removeItem(k)));
  }
};

export const clearTTSCache = async (): Promise<void> => {
  const keys = await localforage.keys();
  const ttsKeys = keys.filter((k) => k.startsWith('tts_'));
  await Promise.all(ttsKeys.map((k) => localforage.removeItem(k)));
};
