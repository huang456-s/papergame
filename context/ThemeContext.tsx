import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { InstalledTheme } from '../types';
import { getTheme, getUserPreferences } from '../services/storageService';
import { applyTheme, resetTheme, getInstalledThemes } from '../services/themeService';

interface ThemeContextValue {
  activeTheme: InstalledTheme | null;
  themes: InstalledTheme[];
  loading: boolean;
  refresh: () => Promise<void>;
  activate: (themeId: string) => Promise<void>;
  deactivate: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  activeTheme: null,
  themes: [],
  loading: true,
  refresh: async () => {},
  activate: async () => {},
  deactivate: async () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTheme, setActiveTheme] = useState<InstalledTheme | null>(null);
  const [themes, setThemes] = useState<InstalledTheme[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await getInstalledThemes();
    setThemes(list);
    const prefs = await getUserPreferences();
    if (prefs.activeThemeId) {
      const t = list.find(t => t.id === prefs.activeThemeId) || null;
      setActiveTheme(t);
    } else {
      setActiveTheme(null);
    }
  }, []);

  const activate = useCallback(async (themeId: string) => {
    await applyTheme(themeId);
    await refresh();
  }, [refresh]);

  const deactivate = useCallback(async () => {
    await resetTheme();
    await refresh();
  }, [refresh]);

  useEffect(() => {
    refresh().then(() => setLoading(false));
  }, [refresh]);

  return (
    <ThemeContext.Provider value={{ activeTheme, themes, loading, refresh, activate, deactivate }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => useContext(ThemeContext);
