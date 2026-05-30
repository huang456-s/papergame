import React, { useState, useCallback } from 'react';
import { analyzePaper } from '../services/geminiService';
import { DialogueLine, GameSettings } from '../types';
import { extractText } from '../services/fileParser';

interface UploadScreenProps {
  onScriptGenerated: (script: DialogueLine[], title: string) => void;
  onBack: () => void;
  settings: GameSettings;
  onFullTextExtracted: (fullText: string, fileType: string) => void;
  characterId?: string;
}

type UploadStep = 'select' | 'parsing' | 'generating' | 'done' | 'error';

const STEPS: { key: UploadStep; label: string; icon: string }[] = [
  { key: 'parsing', label: 'Parsing document...', icon: 'fa-file-alt' },
  { key: 'generating', label: 'AI generating script...', icon: 'fa-brain' },
  { key: 'done', label: 'Complete!', icon: 'fa-check-circle' },
];

export const UploadScreen: React.FC<UploadScreenProps> = ({ onScriptGenerated, onBack, settings, onFullTextExtracted, characterId = 'murasame' }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<UploadStep>('select');
  const [stepProgress, setStepProgress] = useState(0);
  const [enableDubbing, setEnableDubbing] = useState(() => {
    return localStorage.getItem('paper2galgame_dubbing') !== '0';
  });
  const [fileName, setFileName] = useState('');

  const toggleDubbing = () => {
    const next = !enableDubbing;
    setEnableDubbing(next);
    localStorage.setItem('paper2galgame_dubbing', next ? '1' : '0');
  };

  const allowedTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ];

  const processFile = async (file: File) => {
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|docx?)$/i)) {
      setError("Please upload a PDF or DOCX file!");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setFileName(file.name);
    setCurrentStep('parsing');
    setStepProgress(10);

    try {
      // Step 1: Parse document
      const parseTimer = setInterval(() => {
        setStepProgress(p => Math.min(p + 5, 40));
      }, 500);

      const arrayBuffer = await file.arrayBuffer();
      const file1 = new File([arrayBuffer], file.name, { type: file.type });
      const file2 = new File([arrayBuffer], file.name, { type: file.type });

      const fullText = await extractText(file1);
      const fileType = file.type === "application/pdf" ? "pdf" : "docx";
      onFullTextExtracted(fullText, fileType);
      clearInterval(parseTimer);
      setStepProgress(50);

      // Step 2: AI Generation
      setCurrentStep('generating');
      const genTimer = setInterval(() => {
        setStepProgress(p => Math.min(p + 3, 90));
      }, 1000);

      const result = await analyzePaper(file2, settings, characterId);
      clearInterval(genTimer);
      setStepProgress(100);

      // Step 3: Done
      setCurrentStep('done');
      setTimeout(() => {
        onScriptGenerated(result.script, result.title);
      }, 800);
    } catch (err: any) {
      console.error("UploadScreen error:", err);
      const msg = err.message || String(err);
      if (msg.includes("API Key") || msg.includes("VITE_")) {
        setError(`API Key missing! Check .env file.`);
      } else if (msg.includes("PDF") || msg.includes("DOCX")) {
        setError(`${msg}`);
      } else if (msg.includes("JSON")) {
        setError(`AI returned invalid response: ${msg}`);
      } else {
        setError(`Error: ${msg}`);
      }
      setCurrentStep('error');
      setIsProcessing(false);
    }
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const currentStepIndex = STEPS.findIndex(s => s.key === currentStep);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-white/50 backdrop-blur-md p-8">
      <button
        onClick={onBack}
        className="absolute top-8 left-8 text-gal-pink-dark hover:text-gal-pink font-bold flex items-center gap-2 transition-colors z-10"
      >
        <i className="fas fa-arrow-left"></i> Return
      </button>

      <div className="max-w-xl w-full">
        <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">Upload Document</h2>
        <p className="text-center text-gray-500 mb-4">Upload your PDF or DOCX to begin.</p>

        {/* Dubbing Toggle */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <span className="text-sm font-bold text-gray-600">
            <i className="fas fa-microphone mr-1"></i>Voice
          </span>
          <button
            onClick={toggleDubbing}
            className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
              enableDubbing ? 'bg-amber-500' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
              enableDubbing ? 'translate-x-6' : 'translate-x-0.5'
            }`} />
          </button>
          <span className={`text-xs font-bold ${enableDubbing ? 'text-amber-600' : 'text-gray-400'}`}>
            {enableDubbing ? 'ON' : 'OFF'}
          </span>
        </div>

        {isProcessing ? (
          <div className="bg-white rounded-3xl shadow-xl border-4 border-gal-pink/30 p-8">
            {/* File info */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-file-alt text-amber-600"></i>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-800 truncate text-sm">{fileName}</p>
                <p className="text-xs text-gray-400">{currentStep === 'parsing' ? 'Reading...' : currentStep === 'generating' ? 'AI thinking...' : 'Done!'}</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-gray-100 rounded-full h-3 mb-4 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-gal-pink to-amber-400 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${stepProgress}%` }}
              />
            </div>

            {/* Steps */}
            <div className="space-y-2">
              {STEPS.map((step, idx) => {
                const isActive = step.key === currentStep;
                const isDone = idx < currentStepIndex || currentStep === 'done';
                return (
                  <div key={step.key} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    isActive ? 'bg-amber-50 border border-amber-200' : isDone ? 'opacity-50' : 'opacity-30'
                  }`}>
                    <i className={`fas ${isDone ? 'fa-check text-green-500' : isActive ? 'fa-spinner fa-spin text-amber-500' : step.icon + ' text-gray-400'}`}></i>
                    <span className={`text-sm font-bold ${isActive ? 'text-amber-800' : 'text-gray-600'}`}>{step.label}</span>
                  </div>
                );
              })}
            </div>

            {currentStep === 'done' && (
              <div className="mt-4 text-center">
                <p className="text-green-600 font-bold animate-pulse">
                  <i className="fas fa-check-circle mr-1"></i>Entering game...
                </p>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`
              relative group cursor-pointer
              flex flex-col items-center justify-center p-12
              border-4 border-dashed rounded-3xl transition-all duration-300
              ${isDragging
                ? 'border-gal-blue bg-blue-50 scale-105'
                : 'border-gal-pink/50 bg-white hover:border-gal-pink hover:shadow-xl'
              }
            `}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => document.getElementById('fileInput')?.click()}
          >
            <input
              type="file"
              id="fileInput"
              className="hidden"
              accept=".pdf,.docx,.doc"
              onChange={onFileSelect}
            />

            <div className={`w-20 h-20 bg-gal-pink/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <i className="fas fa-book-open text-3xl text-gal-pink-dark"></i>
            </div>

            <p className="text-xl font-bold text-gray-700 mb-2">
              Click or Drag PDF / DOCX Here
            </p>
            <p className="text-sm text-gray-400">
              Maximum file size: 10MB
            </p>

            {error && (
              <div className="mt-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm font-bold flex items-center">
                <i className="fas fa-exclamation-circle mr-2"></i> {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
