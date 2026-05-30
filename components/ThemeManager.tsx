import React, { useRef, useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { installThemeFromZip, exportTheme, deleteThemeWithAssets, exportCurrentSettingsAsTheme } from '../services/themeService';
import { getUserPreferences } from '../services/storageService';

export const ThemeManager: React.FC = () => {
  const { themes, activeTheme, loading, refresh, activate, deactivate } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [exportName, setExportName] = useState('My Theme');
  const [exportAuthor, setExportAuthor] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportBgType, setExportBgType] = useState<'video' | 'image' | 'color'>('video');
  const [exportBgOverlay, setExportBgOverlay] = useState(0.5);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInstalling(true);
    setError(null);
    try {
      await installThemeFromZip(file);
      await refresh();
      alert(`Theme installed successfully!`);
    } catch (err: any) {
      setError(err.message || 'Install failed');
    }
    setInstalling(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleActivate = async (id: string) => {
    try {
      await activate(id);
      alert('Theme activated. Restart the app for model/TTS changes to fully apply.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeactivate = async () => {
    await deactivate();
    alert('Theme deactivated. Default styles restored.');
  };

  const handleExport = async (id: string) => {
    try {
      await exportTheme(id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (activeTheme?.id === id) {
      alert('Cannot delete the currently active theme. Deactivate it first.');
      return;
    }
    if (!confirm('Delete this theme permanently?')) return;
    try {
      await deleteThemeWithAssets(id);
      await refresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExportCurrent = async () => {
    setExporting(true);
    try {
      const prefs = await getUserPreferences();
      const root = document.documentElement;

      const ui = {
        mode: (root.style.getPropertyValue('--theme-mode') || 'custom') as 'light' | 'dark' | 'custom',
        primaryColor: root.style.getPropertyValue('--theme-primary') || '#D4A574',
        backgroundColor: root.style.getPropertyValue('--theme-bg') || '#FDF6EC',
        textColor: root.style.getPropertyValue('--theme-text') || '#5D4037',
        fontFamily: root.style.getPropertyValue('--theme-font') || '"Noto Serif SC", serif',
      };

      const bgVideoSrc = root.style.getPropertyValue('--theme-bg-video');
      const bgImageSrc = root.style.getPropertyValue('--theme-bg-image');
      let background: { type: 'video' | 'image' | 'color'; src: string; overlayOpacity: number } = { type: 'video', src: '/Azusa_swimsuit_Idle.mp4', overlayOpacity: exportBgOverlay };
      if (exportBgType === 'image') {
        background = { type: 'image', src: bgImageSrc || '', overlayOpacity: exportBgOverlay };
      } else if (exportBgType === 'color') {
        background = { type: 'color', src: '', overlayOpacity: exportBgOverlay };
      }

      const gameSettingsStr = localStorage.getItem('paper2galgame_settings');
      const gameSettings = gameSettingsStr ? JSON.parse(gameSettingsStr) : { detailLevel: 'detailed', personality: 'tsundere' };

      await exportCurrentSettingsAsTheme({
        themeName: exportName,
        author: exportAuthor || 'PaperGame User',
        ui,
        background,
        characterId: prefs.currentCharacterId || 'murasame',
        gameSettings,
      });
      alert('Theme exported successfully!');
      setShowExport(false);
    } catch (err: any) {
      alert('Export failed: ' + err.message);
    }
    setExporting(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-xl font-bold text-gray-700">
          <i className="fas fa-palette text-purple-500 mr-2"></i>Theme Manager
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setShowExport(!showExport)}
            className="px-4 py-2 rounded-xl bg-green-500 text-white font-bold hover:bg-green-600 text-sm"
          >
            <i className="fas fa-file-export mr-1"></i>Export Current Settings
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={installing}
            className="px-4 py-2 rounded-xl bg-purple-500 text-white font-bold hover:bg-purple-600 disabled:opacity-50 text-sm"
          >
            {installing ? <><i className="fas fa-spinner fa-spin mr-1"></i>Installing...</> : <><i className="fas fa-upload mr-1"></i>Upload Theme (.zip)</>}
          </button>
          <input ref={fileRef} type="file" accept=".zip" className="hidden" onChange={handleUpload} />
        </div>
      </div>

      {/* Export Panel */}
      {showExport && (
        <div className="p-4 rounded-xl border-2 border-green-300 bg-green-50 space-y-3">
          <h4 className="font-bold text-green-800">
            <i className="fas fa-file-export mr-2"></i>Export Current Settings as Theme
          </h4>
          <p className="text-xs text-green-700/70">
            This will export: UI colors, background, character model, personality settings, and BGM.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-green-800 mb-1 block">Theme Name</label>
              <input
                type="text"
                value={exportName}
                onChange={(e) => setExportName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-green-200 text-sm focus:border-green-500 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-green-800 mb-1 block">Author</label>
              <input
                type="text"
                value={exportAuthor}
                onChange={(e) => setExportAuthor(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2 rounded-lg border-2 border-green-200 text-sm focus:border-green-500 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-green-800 mb-1 block">Background Type</label>
              <select
                value={exportBgType}
                onChange={(e) => setExportBgType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border-2 border-green-200 text-sm focus:border-green-500 outline-none"
              >
                <option value="video">Video</option>
                <option value="image">Image</option>
                <option value="color">Solid Color</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-green-800 mb-1 block">Overlay Opacity: {exportBgOverlay}</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={exportBgOverlay}
                onChange={(e) => setExportBgOverlay(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowExport(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100">Cancel</button>
            <button
              onClick={handleExportCurrent}
              disabled={exporting || !exportName.trim()}
              className="px-4 py-2 rounded-lg bg-green-600 text-white font-bold text-sm hover:bg-green-700 disabled:opacity-50"
            >
              {exporting ? <><i className="fas fa-spinner fa-spin mr-1"></i>Exporting...</> : <><i className="fas fa-download mr-1"></i>Download .zip</>}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-100 text-red-600 rounded-lg text-sm flex items-center">
          <i className="fas fa-exclamation-circle mr-2"></i>{error}
        </div>
      )}

      {loading ? (
        <div className="text-center text-gray-400 py-8"><i className="fas fa-spinner fa-spin text-3xl"></i></div>
      ) : themes.length === 0 ? (
        <div className="text-center text-gray-400 py-8">
          <i className="fas fa-palette text-4xl mb-3 block opacity-40"></i>
          <p>No themes installed. Upload a .zip theme to get started.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {themes.map((t) => (
            <div key={t.id} className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${activeTheme?.id === t.id ? 'border-purple-500 bg-purple-50 shadow-md' : 'border-gray-200 bg-white hover:border-purple-300'}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-800 truncate">{t.config.name}</span>
                  {activeTheme?.id === t.id && <span className="text-xs bg-purple-500 text-white px-2 py-0.5 rounded-full">Active</span>}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  v{t.config.version} by {t.config.author} &middot; Mode: {t.config.ui.mode} &middot; {t.assetFiles.length} asset(s)
                </div>
              </div>
              <div className="flex gap-2 shrink-0 ml-4">
                {activeTheme?.id === t.id ? (
                  <button onClick={handleDeactivate} className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-300">Deactivate</button>
                ) : (
                  <button onClick={() => handleActivate(t.id)} className="px-3 py-1.5 rounded-lg bg-purple-500 text-white text-sm font-bold hover:bg-purple-600">Activate</button>
                )}
                <button onClick={() => handleExport(t.id)} className="px-3 py-1.5 rounded-lg bg-blue-100 text-blue-600 text-sm font-bold hover:bg-blue-200"><i className="fas fa-download"></i></button>
                <button onClick={() => handleDelete(t.id)} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-600 text-sm font-bold hover:bg-red-200"><i className="fas fa-trash"></i></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
