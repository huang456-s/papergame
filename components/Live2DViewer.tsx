import React, { useState, useRef, useEffect } from 'react';

interface Live2DViewerProps {
  modelPath: string;
  texturePath?: string;
  width?: number;
  height?: number;
  className?: string;
  modelName?: string;
}

const MODEL_TEXTURES: Record<string, string> = {
  'sakiko': '/果体小祥爆改祥爹/live2d/chara/341_general_rip/texture_00.png',
  'soyo': '/果体小祥爆改祥爹/果体/果体素世/live2d/chara/039_general_rip/texture_00.png',
  'taki': '/果体小祥爆改祥爹/果体/果体立希/live2d/chara/040_general_rip/texture_00.png',
  'rana': '/果体小祥爆改祥爹/果体/果体乐奈/live2d/chara/038_general_rip/texture_00.png',
  'uika': '/果体小祥爆改祥爹/果体/果体初华/live2d/chara/337_general_rip/texture_00.png',
  'mutsumi': '/果体小祥爆改祥爹/果体/果体小睦/live2d/chara/338_general_rip/texture_00.png',
  'nyamu': '/果体小祥爆改祥爹/果体/果体喵梦/live2d/chara/340_general_rip/texture_00.png',
  'uminé': '/果体小祥爆改祥爹/果体/果体海铃/live2d/chara/339_general_rip/texture_00.png',
  'anon': '/果体小祥爆改祥爹/果体/果体爱音/live2d/chara/037_general_rip/texture_00.png',
  'tomori': '/果体小祥爆改祥爹/果体/果体灯/live2d/chara/036_general_rip/texture_00.png',
  'saki': '/果体小祥爆改祥爹/果体/果体小祥/live2d/chara/341_general_rip/texture_00.png',
  'mana': '/果体小祥爆改祥爹/果体/果体真奈/live2d/chara/229_general_rip/texture_00.png',
};

function waitForSDK(timeout = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    const check = () => {
      const w = window as any;
      if (w.Live2D && typeof w.Live2D === 'object' && Object.keys(w.Live2D).length > 0) {
        console.log('Live2D SDK detected:', Object.keys(w.Live2D).slice(0, 5));
        resolve(true);
        return true;
      }
      return false;
    };

    if (check()) return;

    const start = Date.now();
    const interval = setInterval(() => {
      if (check() || Date.now() - start > timeout) {
        clearInterval(interval);
        if (!check()) {
          console.warn('Live2D SDK not found. window.Live2D =', (window as any).Live2D);
          resolve(false);
        }
      }
    }, 200);
  });
}

export const Live2DViewer: React.FC<Live2DViewerProps> = ({
  modelPath,
  texturePath,
  width = 400,
  height = 500,
  className = '',
  modelName = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<any>(null);
  const modelRef = useRef<any>(null);
  const [mode, setMode] = useState<'loading' | 'live2d' | 'texture' | 'placeholder'>('loading');

  const textureUrl = texturePath || MODEL_TEXTURES[modelName] || '';

  useEffect(() => {
    let mounted = true;
    let destroyed = false;

    const tryLoadLive2D = async () => {
      try {
        // Wait for Cubism 2 runtime to be available
        const sdkReady = await waitForSDK(8000);

        if (!sdkReady || destroyed) {
          console.warn('Live2D SDK not loaded after 8s');
          if (mounted) setMode(textureUrl ? 'texture' : 'placeholder');
          return;
        }

        if (!canvasRef.current) {
          if (mounted) setMode(textureUrl ? 'texture' : 'placeholder');
          return;
        }

        const PIXI = await import('pixi.js');
        if (destroyed) return;

        const { Live2DModel } = await import('pixi-live2d-display');
        if (destroyed) return;

        (window as any).PIXI = PIXI;

        if ((window as any).Live2D) {
          await import('pixi-live2d-display/cubism2');
        } else {
          await import('pixi-live2d-display/cubism4');
        }
        if (destroyed) return;

        if (appRef.current) appRef.current.destroy(true);

        const app = new PIXI.Application({
          view: canvasRef.current,
          width,
          height,
          backgroundColor: 0x00000000,
          backgroundAlpha: 0,
          antialias: true,
        });
        appRef.current = app;

        console.log('Loading Live2D model:', modelPath);
        const model = await Live2DModel.from(modelPath, { autoInteract: true });
        if (destroyed) { model.destroy(); return; }

        const scale = Math.min((width * 0.8) / model.width, (height * 0.9) / model.height);
        model.scale.set(scale);
        model.anchor.set(0.5, 0.5);
        model.x = width / 2;
        model.y = height / 2;
        model.motion('idle');
        app.stage.addChild(model);
        modelRef.current = model;
        console.log('Live2D model loaded successfully');
        if (mounted) setMode('live2d');
      } catch (err) {
        console.error('Live2D load error:', err);
        if (mounted) setMode(textureUrl ? 'texture' : 'placeholder');
      }
    };

    setMode('loading');
    tryLoadLive2D();

    return () => {
      mounted = false;
      destroyed = true;
      if (modelRef.current) { modelRef.current.destroy(); modelRef.current = null; }
      if (appRef.current) { appRef.current.destroy(true); appRef.current = null; }
    };
  }, [modelPath, width, height, textureUrl]);

  const bg = 'linear-gradient(180deg, rgba(255,182,193,0.25) 0%, rgba(255,218,185,0.35) 100%)';

  return (
    <div className={`relative ${className}`} style={{ width, height }}>
      {mode === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl" style={{ background: bg }}>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <span className="text-amber-800 font-bold text-sm">Loading Live2D...</span>
          </div>
        </div>
      )}

      {mode === 'texture' && textureUrl && (
        <div className="w-full h-full flex items-center justify-center rounded-xl overflow-hidden" style={{ background: bg }}>
          <img
            src={textureUrl}
            alt={modelName}
            className="max-h-full max-w-full object-contain"
            style={{ filter: 'drop-shadow(0 4px 20px rgba(0,0,0,0.15))' }}
            onError={() => setMode('placeholder')}
          />
        </div>
      )}

      {mode === 'placeholder' && (
        <div className="w-full h-full flex items-center justify-center rounded-xl" style={{ background: bg }}>
          <div className="text-center p-4">
            <div className="w-20 h-20 mx-auto mb-3 rounded-full bg-gradient-to-br from-pink-200 to-amber-200 flex items-center justify-center">
              <i className="fas fa-user-astronaut text-3xl text-amber-700"></i>
            </div>
            <p className="text-amber-800 font-bold" style={{ fontFamily: '"Noto Serif SC", serif' }}>{modelName || 'Character'}</p>
            <p className="text-amber-700/50 text-xs mt-1">Preview</p>
          </div>
        </div>
      )}

      {mode === 'live2d' && (
        <canvas
          ref={canvasRef}
          className="rounded-xl"
          style={{ width: '100%', height: '100%', background: bg }}
        />
      )}
    </div>
  );
};

export default Live2DViewer;
