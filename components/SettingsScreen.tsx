import React, { useState, useEffect } from 'react';
import { GameSettings } from '../types';
import { AVAILABLE_MODELS } from '../constants/models';
import { getUserPreferences, saveUserPreferences } from '../services/storageService';
import { getApiKeysStatus, saveApiKeys, clearStoredKeys } from '../services/configService';
import { ThemeManager } from './ThemeManager';
import { BackupManager } from './BackupManager';
import Live2DViewer from './Live2DViewer';
import BackgroundUploader from './BackgroundUploader';

interface SettingsScreenProps {
  currentSettings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
}

type TabId = 'game' | 'model' | 'character' | 'background' | 'apikey' | 'theme' | 'backup';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'game', label: 'Game', icon: 'fa-gamepad' },
  { id: 'model', label: 'AI Model', icon: 'fa-microchip' },
  { id: 'character', label: 'Character', icon: 'fa-user' },
  { id: 'background', label: 'Background', icon: 'fa-image' },
  { id: 'apikey', label: 'API Keys', icon: 'fa-key' },
  { id: 'theme', label: 'Themes', icon: 'fa-palette' },
  { id: 'backup', label: 'Backup', icon: 'fa-database' },
];

const LIVE2D_MODELS = [
  { id: 'sakiko', name: '祥子', folder: '果体小祥爆改祥爹', modelPath: '/果体小祥爆改祥爹/model.json' },
  { id: 'soyo', name: '素世', folder: '果体素世', modelPath: '/果体小祥爆改祥爹/果体/果体素世/model.json' },
  { id: 'taki', name: '立希', folder: '果体立希', modelPath: '/果体小祥爆改祥爹/果体/果体立希/model.json' },
  { id: 'rana', name: '乐奈', folder: '果体乐奈', modelPath: '/果体小祥爆改祥爹/果体/果体乐奈/model.json' },
  { id: 'uika', name: '初华', folder: '果体初华', modelPath: '/果体小祥爆改祥爹/果体/果体初华/model.json' },
  { id: 'mutsumi', name: '小睦', folder: '果体小睦', modelPath: '/果体小祥爆改祥爹/果体/果体小睦/model.json' },
  { id: 'nyamu', name: '喵梦', folder: '果体喵梦', modelPath: '/果体小祥爆改祥爹/果体/果体喵梦/model.json' },
  { id: 'uminé', name: '海铃', folder: '果体海铃', modelPath: '/果体小祥爆改祥爹/果体/果体海铃/model.json' },
  { id: 'anon', name: '爱音', folder: '果体爱音', modelPath: '/果体小祥爆改祥爹/果体/果体爱音/model.json' },
  { id: 'tomori', name: '灯', folder: '果体灯', modelPath: '/果体小祥爆改祥爹/果体/果体灯/model.json' },
  { id: 'saki', name: '小祥', folder: '果体小祥', modelPath: '/果体小祥爆改祥爹/果体/果体小祥/model.json' },
  { id: 'mana', name: '真奈', folder: '果体真奈', modelPath: '/果体小祥爆改祥爹/果体/果体真奈/model.json' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ currentSettings, onSave, onBack }) => {
  const [settings, setSettings] = useState<GameSettings>(currentSettings);
  const [activeTab, setActiveTab] = useState<TabId>('game');
  const [userPrefs, setUserPrefs] = useState({ selectedModel: 'qwen-vl-siliconflow', apiKeys: {} as Record<string, string>, activeThemeId: null as string | null, currentCharacterId: 'murasame' });
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [selectedLive2D, setSelectedLive2D] = useState(LIVE2D_MODELS[0]);

  useEffect(() => {
    getUserPreferences().then(p => {
      setUserPrefs(p);
      const found = LIVE2D_MODELS.find(m => m.id === p.currentCharacterId);
      if (found) setSelectedLive2D(found);
    });
  }, []);

  const handleModelChange = (modelId: string) => {
    const next = { ...userPrefs, selectedModel: modelId };
    setUserPrefs(next);
    saveUserPreferences(next);
  };

  const handleSaveApiKey = () => {
    if (!apiKeyInput.trim()) return;
    const provider = AVAILABLE_MODELS.find(m => m.id === userPrefs.selectedModel)?.provider;
    if (!provider) return;
    localStorage.setItem(`api_key_${provider}`, apiKeyInput.trim());
    const next = { ...userPrefs, apiKeys: { ...userPrefs.apiKeys, [provider]: apiKeyInput.trim() } };
    setUserPrefs(next);
    saveUserPreferences(next);
    setApiKeyInput('');
  };

  const handleCharacterSelect = (model: typeof LIVE2D_MODELS[0]) => {
    setSelectedLive2D(model);
    const next = { ...userPrefs, currentCharacterId: model.id };
    setUserPrefs(next);
    saveUserPreferences(next);
  };

  const selectedModel = AVAILABLE_MODELS.find(m => m.id === userPrefs.selectedModel);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-gradient-to-br from-amber-50 to-pink-50 backdrop-blur-md p-4 md:p-8 relative">
      <div className="absolute top-0 left-0 w-full h-full bg-amber-100/20 -z-10"></div>

      <div className="bg-white/90 rounded-2xl shadow-2xl p-4 md:p-8 max-w-4xl w-full border-2 border-amber-200 overflow-y-auto max-h-full">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-amber-900 mb-4 flex items-center justify-center gap-3" style={{ fontFamily: '"Noto Serif SC", serif' }}>
          <i className="fas fa-cog animate-spin-slow text-amber-700"></i> 系统设定
        </h2>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 md:mb-6 border-b border-amber-200 overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 md:px-4 py-2 text-xs md:text-sm font-bold rounded-t-lg transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-gradient-to-b from-amber-600 to-amber-700 text-white shadow-md'
                  : 'text-amber-800 hover:text-amber-900 hover:bg-amber-50'
              }`}
            >
              <i className={`fas ${tab.icon} mr-1`}></i>{tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="space-y-4 md:space-y-6 min-h-[300px]">
          {activeTab === 'game' && (
            <>
              <div>
                <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
                  <i className="fas fa-book-reader text-amber-700 mr-2"></i>分析深度
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  <SettingOption label="简要" desc="~15回合" selected={settings.detailLevel === 'brief'} onClick={() => setSettings({ ...settings, detailLevel: 'brief' })} />
                  <SettingOption label="详细" desc="~25回合" selected={settings.detailLevel === 'detailed'} onClick={() => setSettings({ ...settings, detailLevel: 'detailed' })} />
                  <SettingOption label="学术" desc="~30回合" selected={settings.detailLevel === 'academic'} onClick={() => setSettings({ ...settings, detailLevel: 'academic' })} />
                </div>
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
                  <i className="fas fa-heart text-pink-500 mr-2"></i>角色性格
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  <SettingOption label="傲娇" desc="标准" selected={settings.personality === 'tsundere'} onClick={() => setSettings({ ...settings, personality: 'tsundere' })} />
                  <SettingOption label="温柔" desc="支持型" selected={settings.personality === 'gentle'} onClick={() => setSettings({ ...settings, personality: 'gentle' })} />
                  <SettingOption label="严厉" desc="不许偷懒" selected={settings.personality === 'strict'} onClick={() => setSettings({ ...settings, personality: 'strict' })} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'model' && (
            <div>
              <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
                <i className="fas fa-microchip text-purple-500 mr-2"></i>AI 模型
              </h3>
              <select value={userPrefs.selectedModel} onChange={(e) => handleModelChange(e.target.value)} className="w-full p-3 rounded-xl border-2 border-amber-200 text-amber-900 font-bold bg-white">
                {AVAILABLE_MODELS.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
              </select>
              {selectedModel && selectedModel.provider !== 'siliconflow' && (
                <div className="mt-4 flex gap-2">
                  <input type="password" placeholder={`API Key for ${selectedModel.provider}`} value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)} className="flex-1 p-2 rounded-xl border-2 border-amber-200 text-sm" />
                  <button onClick={handleSaveApiKey} className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 transition-colors">保存密钥</button>
                </div>
              )}
              <p className="text-xs text-amber-700/60 mt-2">SiliconFlow 密钥使用 <code>.env</code> 文件；其他提供商的密钥保存在本地。</p>
            </div>
          )}

          {activeTab === 'character' && (
            <div>
              <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
                <i className="fas fa-user text-pink-500 mr-2"></i>角色模型选择
              </h3>
              
              <div className="flex flex-col lg:flex-row gap-4 md:gap-6">
                {/* Model List */}
                <div className="w-full lg:w-1/2">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3 max-h-[300px] overflow-y-auto pr-2">
                    {LIVE2D_MODELS.map((model) => (
                      <button
                        key={model.id}
                        onClick={() => handleCharacterSelect(model)}
                        className={`
                          p-2 md:p-3 rounded-xl border-2 transition-all duration-300 text-left
                          ${selectedLive2D.id === model.id 
                            ? 'border-amber-600 bg-gradient-to-b from-amber-50 to-pink-50 shadow-lg transform scale-105' 
                            : 'border-amber-200 hover:border-amber-400 hover:bg-amber-50'
                          }
                        `}
                      >
                        <div className={`font-bold text-sm md:text-base ${selectedLive2D.id === model.id ? 'text-amber-800' : 'text-amber-900/70'}`} style={{ fontFamily: '"Noto Serif SC", serif' }}>
                          {model.name}
                        </div>
                        <div className="text-xs text-amber-700/50 mt-1 truncate">{model.folder}</div>
                        {selectedLive2D.id === model.id && (
                          <div className="mt-2 flex items-center gap-1">
                            <div className="w-2 h-2 bg-amber-600 rounded-full animate-pulse"></div>
                            <span className="text-xs text-amber-600 font-bold">使用中</span>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live2D Preview */}
                <div className="w-full lg:w-1/2 flex justify-center">
                  <div className="text-center">
                    <div className="mb-2 text-amber-800 font-bold" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                      {selectedLive2D.name} - 模型预览
                    </div>
                    <Live2DViewer
                      modelPath={selectedLive2D.modelPath}
                      modelName={selectedLive2D.id}
                      width={350}
                      height={400}
                      className="rounded-xl shadow-xl border-2 border-amber-200"
                    />
                    <p className="text-xs text-amber-700/50 mt-2">点击模型可以触发互动</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'background' && <BackgroundUploader />}

          {activeTab === 'apikey' && <ApiKeyConfig />}

          {activeTab === 'theme' && <ThemeManager />}

          {activeTab === 'backup' && <BackupManager />}
        </div>

        <div className="flex justify-end gap-4 mt-6 md:mt-8 pt-4 border-t border-amber-200">
          <button onClick={onBack} className="px-4 md:px-6 py-2 rounded-full font-bold text-amber-700 hover:bg-amber-100 transition-colors">取消</button>
          <button onClick={() => onSave(settings)} className="px-6 md:px-8 py-2 rounded-full font-bold bg-gradient-to-r from-amber-600 to-amber-700 text-white hover:from-amber-700 hover:to-amber-800 shadow-md transform hover:scale-105 transition-all">保存更改</button>
        </div>
      </div>
    </div>
  );
};

const SettingOption: React.FC<{ label: string; desc: string; selected: boolean; onClick: () => void }> = ({ label, desc, selected, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center p-3 md:p-4 rounded-xl border-2 transition-all duration-200 ${selected ? 'border-amber-600 bg-gradient-to-b from-amber-50 to-pink-50 text-amber-900 shadow-md scale-105' : 'border-amber-200 hover:border-amber-400 hover:bg-amber-50 text-amber-800/70'}`}>
    <div className="font-bold text-base md:text-lg mb-1" style={{ fontFamily: '"Noto Serif SC", serif' }}>{label}</div>
    <div className="text-xs opacity-70">{desc}</div>
  </button>
);

const ApiKeyConfig: React.FC = () => {
  const [mimoKey, setMimoKey] = useState('');
  const [siliconKey, setSiliconKey] = useState('');
  const [status, setStatus] = useState(getApiKeysStatus());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setStatus(getApiKeysStatus());
  }, []);

  const handleSave = () => {
    const keys: { mimo?: string; siliconflow?: string } = {};
    if (mimoKey.trim()) keys.mimo = mimoKey.trim();
    if (siliconKey.trim()) keys.siliconflow = siliconKey.trim();
    saveApiKeys(keys);
    setStatus(getApiKeysStatus());
    setMimoKey('');
    setSiliconKey('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = () => {
    clearStoredKeys();
    setStatus(getApiKeysStatus());
    setSaved(false);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
        <i className="fas fa-key text-amber-600 mr-2"></i>API Key Configuration
      </h3>
      <p className="text-xs text-amber-700/60 mb-4">
        Enter your API keys below. They will be saved locally in your browser.
        You can also set them via <code>.env</code> file.
      </p>

      {/* MiMo Key */}
      <div className="p-4 rounded-xl border-2 border-amber-200 bg-white">
        <div className="flex items-center justify-between mb-2">
          <label className="font-bold text-amber-900 text-sm">Xiaomi MiMo API Key</label>
          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${status.mimo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
            {status.mimo ? 'Configured' : 'Not set'}
          </span>
        </div>
        <p className="text-xs text-gray-500 mb-2">Source: {status.mimoSource} &middot; Used for: AI Generate, Q&A, Exercises</p>
        <input
          type="password"
          value={mimoKey}
          onChange={(e) => setMimoKey(e.target.value)}
          placeholder={status.mimo ? '•••••••• (already set, enter new to replace)' : 'Enter your MiMo API key'}
          className="w-full px-3 py-2 rounded-lg border-2 border-amber-200 text-sm focus:border-amber-500 outline-none"
        />
      </div>

      {/* SiliconFlow Key */}
      <div className="p-4 rounded-xl border-2 border-amber-200 bg-white">
        <div className="flex items-center justify-between mb-2">
          <label className="font-bold text-amber-900 text-sm">SiliconFlow API Key</label>
          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${status.siliconflow ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
            {status.siliconflow ? 'Configured' : 'Not set'}
          </span>
        </div>
        <p className="text-xs text-gray-500 mb-2">Source: {status.siliconflowSource} &middot; Used for: PDF parsing, TTS voice</p>
        <input
          type="password"
          value={siliconKey}
          onChange={(e) => setSiliconKey(e.target.value)}
          placeholder={status.siliconflow ? '•••••••• (already set, enter new to replace)' : 'Enter your SiliconFlow API key'}
          className="w-full px-3 py-2 rounded-lg border-2 border-amber-200 text-sm focus:border-amber-500 outline-none"
        />
      </div>

      <div className="flex gap-3">
        <button onClick={handleSave} className="px-6 py-2 bg-amber-600 text-white font-bold rounded-xl hover:bg-amber-700 transition-colors">
          <i className="fas fa-save mr-1"></i>Save Keys
        </button>
        <button onClick={handleClear} className="px-4 py-2 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300 transition-colors">
          <i className="fas fa-undo mr-1"></i>Reset to .env
        </button>
        {saved && <span className="text-green-600 font-bold text-sm self-center animate-pulse"><i className="fas fa-check mr-1"></i>Saved!</span>}
      </div>
    </div>
  );
};
