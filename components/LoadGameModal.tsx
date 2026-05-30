import React, { useEffect, useState } from 'react';
import { PaperSave, listAllPapers } from '../services/storageService';

interface LoadGameModalProps {
  onClose: () => void;
  onLoad: (save: PaperSave) => void;
}

const formatTime = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const LoadGameModal: React.FC<LoadGameModalProps> = ({ onClose, onLoad }) => {
  const [papers, setPapers] = useState<PaperSave[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listAllPapers().then(list => {
      setPapers(list);
      setLoading(false);
    });
  }, []);

  return (
    <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4 md:p-10" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl max-h-[80vh] rounded-xl overflow-hidden flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="bg-gradient-to-r from-gal-blue to-purple-500 p-4 flex justify-between items-center text-white shrink-0">
          <h3 className="font-bold text-xl"><i className="fas fa-save mr-2"></i> Load Game</h3>
          <button onClick={onClose} className="hover:text-gray-200"><i className="fas fa-times text-2xl"></i></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-pink-50">
          {loading ? (
            <div className="text-center text-gray-400 py-12"><i className="fas fa-spinner fa-spin text-3xl"></i></div>
          ) : papers.length === 0 ? (
            <div className="text-center text-gray-400 py-12">
              <i className="fas fa-inbox text-5xl mb-4 block opacity-50"></i>
              <p className="text-lg">No saved games found.</p>
              <p className="text-sm mt-1">Upload a paper to create a save.</p>
            </div>
          ) : (
            papers.map(p => (
              <button
                key={p.id}
                onClick={() => onLoad(p)}
                className="w-full text-left bg-white rounded-xl p-4 shadow hover:shadow-lg transition-shadow border border-pink-100 hover:border-gal-pink cursor-pointer"
              >
                <div className="font-bold text-gray-800 text-lg truncate">{p.title}</div>
                <div className="flex justify-between items-center mt-2 text-sm text-gray-500">
                  <span><i className="fas fa-clock mr-1"></i>{formatTime(p.updatedAt)}</span>
                  <span><i className="fas fa-comments mr-1"></i>{p.currentIndex + 1} / {p.script.length}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
