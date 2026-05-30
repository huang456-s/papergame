import React, { useState, useEffect } from 'react';

interface TitleScreenProps {
  onStart: () => void;
  onSettings: () => void;
  onLoad: () => void;
  onAIGenerate: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onSettings, onLoad, onAIGenerate }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [showSubMenu, setShowSubMenu] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 800);
    return () => clearTimeout(timer);
  }, []);

  const menuItems = [
    { label: '新的游戏', subLabel: 'NEW GAME', icon: '★', action: () => setShowSubMenu(true) },
    { label: '继续游戏', subLabel: 'CONTINUE', icon: '■', action: onLoad },
    { label: '快速读档', subLabel: 'QUICK LOAD', icon: '▶', action: onLoad },
    { label: '系统设定', subLabel: 'CONFIG', icon: '⚙', action: onSettings },
    { label: '结束游戏', subLabel: 'EXIT', icon: '⏻', action: () => {} },
  ];

  const subMenuItems = [
    { label: '上传论文', subLabel: 'UPLOAD PAPER', icon: '📄', action: onStart },
    { label: 'AI 生成', subLabel: 'AI GENERATE', icon: '🤖', action: onAIGenerate },
  ];

  return (
    <div className="flex h-full w-full relative">
      {/* Sub menu overlay */}
      {showSubMenu && (
        <div className="absolute inset-0 z-30 flex items-center justify-center" onClick={() => setShowSubMenu(false)}>
          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-8 max-w-sm w-full border-2 border-amber-300" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold text-amber-900 mb-6 text-center" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              New Game
            </h3>
            <div className="flex flex-col gap-3">
              {subMenuItems.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => { setShowSubMenu(false); item.action(); }}
                  className="flex items-center gap-4 p-4 rounded-xl border-2 border-amber-200 hover:border-amber-500 hover:bg-amber-50 transition-all group"
                >
                  <span className="text-3xl">{item.icon}</span>
                  <div className="text-left">
                    <div className="font-bold text-lg text-amber-900" style={{ fontFamily: '"Noto Serif SC", serif' }}>{item.label}</div>
                    <div className="text-xs text-amber-700/50 tracking-wider">{item.subLabel}</div>
                  </div>
                </button>
              ))}
            </div>
            <button onClick={() => setShowSubMenu(false)} className="mt-4 w-full text-center text-sm text-gray-500 hover:text-gray-700">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main menu */}
      <div
        className="w-full h-full flex flex-col justify-center pl-8 md:pl-16 z-20 transition-all duration-1000 ease-out"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateX(0)' : 'translateX(100px)',
        }}
      >
        {/* Title */}
        <div className="mb-8 md:mb-12">
          <h1 className="text-5xl md:text-8xl font-black tracking-wider" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            <span className="text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">Paper</span>
            <span className="text-amber-300 text-3xl md:text-6xl mx-2 drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">Game</span>
          </h1>
          <div className="flex gap-2 mt-2">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-amber-300/60 text-lg">◆</span>
            ))}
          </div>
        </div>

        {/* Menu Items */}
        <div className="flex flex-col gap-2">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={() => {
                setSelectedIndex(index);
                item.action();
              }}
              onMouseEnter={() => setSelectedIndex(index)}
              className={`
                group flex items-center gap-4 py-3 px-5 rounded-lg transition-all duration-300 text-left
                ${selectedIndex === index
                  ? 'bg-gradient-to-r from-amber-400/30 to-transparent border-l-4 border-amber-300 shadow-lg transform scale-105'
                  : 'border-l-4 border-transparent hover:bg-white/10'
                }
              `}
            >
              <span className={`
                text-xl w-8 text-center transition-all duration-300
                ${selectedIndex === index ? 'text-amber-300 scale-125' : 'text-white/50'}
              `}>
                {item.icon}
              </span>
              <div className="flex flex-col">
                <span className={`
                  text-xl md:text-2xl font-bold transition-all duration-300
                  ${selectedIndex === index ? 'text-white' : 'text-white/70'}
                `} style={{ fontFamily: '"Noto Serif SC", serif' }}>
                  {item.label}
                </span>
                <span className={`
                  text-xs tracking-widest transition-all duration-300
                  ${selectedIndex === index ? 'text-amber-300/80' : 'text-white/30'}
                `}>
                  {item.subLabel}
                </span>
              </div>
              {selectedIndex === index && (
                <div className="ml-auto w-2 h-2 bg-amber-300 rounded-full animate-pulse" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom credit */}
      <div className="absolute bottom-4 left-8 text-white/30 text-xs z-20">
        Powered by MiMo 2.5
      </div>
    </div>
  );
};
