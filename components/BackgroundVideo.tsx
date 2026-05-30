import React, { useRef, useEffect, useState } from 'react';

const VIDEOS = ['/Azusa_swimsuit_Idle.mp4', '/Hoshino_swimsuit_Idle.mp4'];

interface BackgroundVideoProps {
  visible: boolean;
  videoIndex?: number;
  cycleOnReturn?: boolean;
}

export const BackgroundVideo: React.FC<BackgroundVideoProps> = ({ visible, videoIndex: propIndex, cycleOnReturn = true }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentIndex, setCurrentIndex] = useState(propIndex ?? 0);
  const wasVisibleRef = useRef(visible);

  useEffect(() => {
    if (cycleOnReturn && wasVisibleRef.current && !visible) {
      // When leaving to another menu, prepare to cycle
    }
    if (cycleOnReturn && !wasVisibleRef.current && visible) {
      // Returning from another menu - cycle video
      setCurrentIndex(prev => (prev + 1) % VIDEOS.length);
    }
    wasVisibleRef.current = visible;
  }, [visible, cycleOnReturn]);

  useEffect(() => {
    if (propIndex !== undefined) {
      setCurrentIndex(propIndex);
    }
  }, [propIndex]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (visible) {
      v.load();
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [visible, currentIndex]);

  return (
    <video
      ref={videoRef}
      src={VIDEOS[currentIndex]}
      muted
      loop
      playsInline
      className="w-full h-full object-cover"
    />
  );
};
