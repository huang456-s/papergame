import React, { useState, useRef, useEffect } from 'react';

interface StoredBackground {
  type: 'image' | 'video';
  name: string;
  dataUrl: string;
  uploadedAt: number;
}

const STORAGE_KEY = 'papergame_custom_background';

const BackgroundUploader: React.FC = () => {
  const [background, setBackground] = useState<StoredBackground | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setBackground(JSON.parse(stored));
      } catch {}
    }
  }, []);

  const handleUpload = async (file: File) => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      setError('Please upload an image (JPG/PNG/GIF) or video (MP4/WebM)');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError('File too large. Max 50MB.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onprogress = (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 80));
        }
      };
      reader.onload = () => {
        setProgress(90);
        const dataUrl = reader.result as string;
        const bg: StoredBackground = {
          type: isVideo ? 'video' : 'image',
          name: file.name,
          dataUrl,
          uploadedAt: Date.now(),
        };

        // Validate size of stored data
        if (dataUrl.length > 100 * 1024 * 1024) {
          setError('File too large after processing. Use a smaller file.');
          setUploading(false);
          return;
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(bg));
        setBackground(bg);
        setProgress(100);
        setTimeout(() => setUploading(false), 500);
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setError('Upload failed');
      setUploading(false);
    }
  };

  const handleRemove = () => {
    localStorage.removeItem(STORAGE_KEY);
    setBackground(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg md:text-xl font-bold text-amber-900 mb-3 md:mb-4 border-b-2 border-amber-100 pb-2">
        <i className="fas fa-image text-blue-500 mr-2"></i>Custom Background
      </h3>
      <p className="text-xs text-amber-700/60">Upload a custom background image or video. It will be displayed behind the title screen.</p>

      {background && (
        <div className="rounded-xl overflow-hidden border-2 border-amber-200 relative">
          {background.type === 'video' ? (
            <video src={background.dataUrl} className="w-full h-40 object-cover" muted loop autoPlay playsInline />
          ) : (
            <img src={background.dataUrl} alt="Background" className="w-full h-40 object-cover" />
          )}
          <div className="absolute top-2 right-2 flex gap-2">
            <span className="bg-black/50 text-white text-xs px-2 py-1 rounded">{background.type === 'video' ? 'Video' : 'Image'}</span>
            <button onClick={handleRemove} className="bg-red-500 text-white text-xs px-2 py-1 rounded hover:bg-red-600">
              <i className="fas fa-trash"></i> Remove
            </button>
          </div>
          <div className="p-2 bg-white text-xs text-gray-500 truncate">{background.name}</div>
        </div>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 text-center">{progress}%</p>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-100 text-red-600 rounded-lg text-sm">
          <i className="fas fa-exclamation-circle mr-2"></i>{error}
        </div>
      )}

      <div
        onClick={() => fileRef.current?.click()}
        className="cursor-pointer border-2 border-dashed border-amber-300 rounded-xl p-6 text-center hover:bg-amber-50 transition-all"
      >
        <i className="fas fa-cloud-upload-alt text-2xl text-amber-400 mb-2 block"></i>
        <p className="text-sm font-bold text-amber-800">Click to upload</p>
        <p className="text-xs text-amber-600/50">JPG, PNG, GIF, MP4, WebM (max 50MB)</p>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUpload(file);
          if (fileRef.current) fileRef.current.value = '';
        }}
      />
    </div>
  );
};

export default BackgroundUploader;
