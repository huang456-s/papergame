// API Key Configuration Service
// Keys are loaded from .env (build time) and can be overridden via Settings UI (localStorage)

export interface ApiConfig {
  mimo: string;
  siliconflow: string;
}

const STORAGE_KEY = 'papergame_api_config';

// Load keys from .env at build time
function getEnvKeys(): ApiConfig {
  return {
    mimo: import.meta.env.VITE_MIMO_API_KEY || '',
    siliconflow: import.meta.env.VITE_SILICONFLOW_API_KEY || '',
  };
}

// Load keys from localStorage (user override from Settings UI)
function getStoredKeys(): Partial<ApiConfig> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return {};
}

// Get final API key: localStorage override > .env
export function getApiKey(provider: 'mimo' | 'siliconflow'): string {
  const stored = getStoredKeys();
  const env = getEnvKeys();

  if (provider === 'mimo') {
    return stored.mimo || env.mimo;
  }
  if (provider === 'siliconflow') {
    return stored.siliconflow || env.siliconflow;
  }
  return '';
}

// Save API keys from Settings UI
export function saveApiKeys(keys: Partial<ApiConfig>): void {
  const current = getStoredKeys();
  const merged = { ...current, ...keys };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
}

// Get all keys status for Settings UI display
export function getApiKeysStatus(): { mimo: boolean; siliconflow: boolean; mimoSource: string; siliconflowSource: string } {
  const stored = getStoredKeys();
  const env = getEnvKeys();

  return {
    mimo: !!(stored.mimo || env.mimo),
    siliconflow: !!(stored.siliconflow || env.siliconflow),
    mimoSource: stored.mimo ? 'Settings' : env.mimo ? '.env' : 'Not set',
    siliconflowSource: stored.siliconflow ? 'Settings' : env.siliconflow ? '.env' : 'Not set',
  };
}

// Clear stored keys (revert to .env)
export function clearStoredKeys(): void {
  localStorage.removeItem(STORAGE_KEY);
}
