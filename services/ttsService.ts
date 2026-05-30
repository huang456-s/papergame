import { getCachedTTS, cacheTTS } from './ttsCacheService';
import { getApiKey } from './configService';

const API_KEY = () => getApiKey("siliconflow");
const API_URL = "https://api.siliconflow.cn/v1/audio/speech";
const MAX_CHARS = 50;

export const splitText = (text: string): string[] => {
  if (!text) return [];
  const parts: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= MAX_CHARS) {
      parts.push(remaining);
      break;
    }
    const chunk = remaining.slice(0, MAX_CHARS);
    const lastPunct = Math.max(
      chunk.lastIndexOf("。"), chunk.lastIndexOf("！"),
      chunk.lastIndexOf("？"), chunk.lastIndexOf("；"),
      chunk.lastIndexOf("."), chunk.lastIndexOf("!"),
      chunk.lastIndexOf("?"), chunk.lastIndexOf(","),
      chunk.lastIndexOf("，"), chunk.lastIndexOf(")"),
      chunk.lastIndexOf("）"), chunk.lastIndexOf("」"),
      chunk.lastIndexOf("』"),
    );
    const splitAt = lastPunct > 0 ? lastPunct + 1 : MAX_CHARS;
    parts.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).trim();
  }
  return parts;
};

export const generateTTS = async (text: string): Promise<Blob | null> => {
  const key = API_KEY();
  if (!key) return null;

  const cached = await getCachedTTS(text);
  if (cached) return cached;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "FunAudioLLM/CosyVoice2-0.5B",
        input: text,
        voice: "FunAudioLLM/CosyVoice2-0.5B:anna",
        response_format: "mp3",
        stream: false,
      }),
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    await cacheTTS(text, blob);
    return blob;
  } catch {
    return null;
  }
};

export class TTSPlayer {
  private cache = new Map<string, string[]>();
  private currentAudios: HTMLAudioElement[] = [];
  private currentSegIndex = 0;

  async preload(text: string): Promise<string[]> {
    if (this.cache.has(text)) return this.cache.get(text)!;
    const segments = splitText(text);
    const urls: string[] = [];
    for (const seg of segments) {
      const blob = await generateTTS(seg);
      if (blob) urls.push(URL.createObjectURL(blob));
    }
    this.cache.set(text, urls);
    return urls;
  }

  play(urls: string[]) {
    this.stop();
    this.currentAudios = urls.map(url => {
      const audio = new Audio(url);
      audio.onended = () => this.playNext();
      return audio;
    });
    this.currentSegIndex = 0;
    if (this.currentAudios.length > 0) this.currentAudios[0].play();
  }

  private playNext() {
    this.currentSegIndex++;
    if (this.currentSegIndex < this.currentAudios.length) {
      this.currentAudios[this.currentSegIndex].play();
    }
  }

  stop() {
    this.currentAudios.forEach(a => { a.pause(); a.currentTime = 0; });
    this.currentAudios = [];
    this.currentSegIndex = 0;
  }
}

export const ttsPlayer = new TTSPlayer();
