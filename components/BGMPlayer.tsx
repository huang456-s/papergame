import React, { useState, useRef, useEffect } from 'react';

const BGM_KEY = 'paper2galgame_bgm_enabled';
const SRC = '/bgm.mp3';

interface BGMPlayerProps {
  isPlaying: boolean;
}

export const BGMPlayer: React.FC<BGMPlayerProps> = ({ isPlaying }) => {
  const [enabled, setEnabled] = useState(() => {
    const stored = localStorage.getItem(BGM_KEY);
    return stored === null ? true : stored === '1';
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);

  // Create audio once on mount
  useEffect(() => {
    const audio = new Audio(SRC);
    audio.loop = true;
    audio.volume = 0.3;
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);

  // First-play requires user gesture (browser autoplay policy)
  useEffect(() => {
    if (startedRef.current || !enabled) return;
    const play = () => {
      startedRef.current = true;
      const a = audioRef.current;
      if (a && enabled && isPlaying) a.play().catch(() => {});
    };
    document.addEventListener('pointerdown', play, { once: true });
    return () => document.removeEventListener('pointerdown', play);
  }, [enabled, isPlaying]);

  // React to isPlaying / enabled changes
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !startedRef.current) return;
    if (enabled && isPlaying) {
      a.play().catch(() => {});
    } else {
      a.pause();
    }
  }, [isPlaying, enabled]);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(BGM_KEY, next ? '1' : '0');
    const a = audioRef.current;
    if (!a) return;
    startedRef.current = true;
    if (next && isPlaying) {
      a.play().catch(() => {});
    } else {
      a.pause();
    }
  };

  return (
    <button
      onClick={(e) => { e.stopPropagation(); toggle(); }}
      className="fixed top-4 right-4 z-50 w-10 h-10 flex items-center justify-center bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/40 transition-all"
      title={enabled ? '静音' : '播放BGM'}
    >
      <i className={`fas ${enabled ? 'fa-music' : 'fa-volume-mute'}`}></i>
    </button>
  );
};
