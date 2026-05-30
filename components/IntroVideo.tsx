import React, { useState, useEffect } from 'react';

const INTRO_SEEN_KEY = 'paper2galgame_intro_seen';

export const IntroVideo: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem(INTRO_SEEN_KEY) || localStorage.getItem(INTRO_SEEN_KEY);
    if (seen) {
      onFinish();
      return;
    }
    setVisible(true);
  }, [onFinish]);

  const handleSkip = () => {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    localStorage.setItem(INTRO_SEEN_KEY, '1');
    setVisible(false);
    onFinish();
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
      <iframe
        src="https://player.bilibili.com/player.html?bvid=BV1L4421S7Kr&autoplay=1&muted=false&controls=0"
        className="w-full h-full"
        allow="autoplay; fullscreen"
        allowFullScreen
        title="Intro"
      />
      <button
        onClick={handleSkip}
        className="absolute bottom-8 right-8 px-6 py-3 bg-white/20 backdrop-blur-sm text-white rounded-full font-bold hover:bg-white/40 transition-all z-10"
      >
        <i className="fas fa-forward mr-2"></i>Skip
      </button>
    </div>
  );
};
