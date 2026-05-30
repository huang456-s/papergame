import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { DialogueLine } from '../types';
import { renderMath } from '../utils/math';
import { ttsPlayer } from '../services/ttsService';
import { savePaper, getUserPreferences } from '../services/storageService';
import { callAIModel } from '../services/modelService';
import { getCharacterById } from '../constants/characters';

interface GameScreenProps {
  script: DialogueLine[];
  title: string;
  fullText?: string;
  startIndex?: number;
  paperId?: string;
  characterId?: string;
  onExit: () => void;
}

const PRESET_QUESTIONS = [
  "这篇论文要解决的核心问题是什么？",
  "作者使用了哪些创新方法？",
  "实验结果是否显著？",
  "论文的局限性有哪些？",
  "这篇论文对实际应用有什么启发？",
  "论文的主要贡献是什么？",
  "本文与之前的工作相比有哪些改进？",
  "论文中的关键公式或理论是什么？",
];

interface QAEntry {
  question: string;
  answer: string;
}

interface ExerciseEntry {
  question: string;
  options: string[];
  correctIndex: number;
  selectedIndex?: number;
}

export const GameScreen: React.FC<GameScreenProps> = ({ script, title, fullText = "", startIndex = 0, paperId, characterId = 'murasame', onExit }) => {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const indexRef = useRef(currentIndex);
  indexRef.current = currentIndex;

  const currentCharacter = useMemo(() => getCharacterById(characterId) || getCharacterById('murasame')!, [characterId]);
  const characterImages = currentCharacter.images;

  const isVoiceEnabled = localStorage.getItem('paper2galgame_dubbing') !== '0';

  useEffect(() => {
    if (!paperId || !script.length) return;
    savePaper(paperId, { title, script, currentIndex, fullText, fileType: "pdf" });
  }, [currentIndex, paperId, title, script, fullText]);

  useEffect(() => {
    return () => {
      if (paperId && script.length) {
        savePaper(paperId, { title, script, currentIndex: indexRef.current, fullText, fileType: "pdf" });
      }
    };
  }, []);

  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isAuto, setIsAuto] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [hideUI, setHideUI] = useState(false);
  const [isVoice, setIsVoice] = useState(isVoiceEnabled);
  const [jumpKey, setJumpKey] = useState(0);
  const [showQA, setShowQA] = useState(false);
  const [qaList, setQaList] = useState<QAEntry[]>([]);
  const [questionInput, setQuestionInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [showExercises, setShowExercises] = useState(false);
  const [exercises, setExercises] = useState<ExerciseEntry[]>([]);
  const [generatingExercises, setGeneratingExercises] = useState(false);
  const [exerciseScore, setExerciseScore] = useState<{ correct: number; total: number } | null>(null);
  const [showEpilogue, setShowEpilogue] = useState(false);
  const [epilogueContent, setEpilogueContent] = useState<string>("");
  const [generatingEpilogue, setGeneratingEpilogue] = useState(false);
  const [storyComplete, setStoryComplete] = useState(false);
  const isFinished = storyComplete;

  const currentLine = script[currentIndex];
  const typingSpeed = 30;
  const autoDelay = 2000;
  const displayHtml = useMemo(() => {
    if (isTyping || !currentLine) return null;
    return renderMath(currentLine.text);
  }, [isTyping, currentLine]);

  const timerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const qaEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    qaEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [qaList]);

  useEffect(() => {
    setJumpKey(prev => prev + 1);
  }, [currentIndex]);

  const getSpriteUrl = (emotion: string) => {
    const key = emotion.toLowerCase();
    return characterImages[key as keyof typeof characterImages] || characterImages.normal;
  };

  useEffect(() => {
    if (!currentLine) return;
    setDisplayedText("");
    setIsTyping(true);
    let charIndex = 0;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      charIndex++;
      setDisplayedText(currentLine.text.slice(0, charIndex));
      if (charIndex >= currentLine.text.length) {
        setIsTyping(false);
        if (timerRef.current) clearInterval(timerRef.current);
      }
    }, typingSpeed);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, currentLine]);

  const playedRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (!isVoice || !currentLine) return;
    ttsPlayer.stop();
    if (!playedRef.current.has(currentIndex)) {
      playedRef.current.add(currentIndex);
      ttsPlayer.preload(currentLine.text).then(urls => {
        if (urls.length > 0) ttsPlayer.play(urls);
      });
    }
  }, [currentIndex, isVoice, currentLine]);

  useEffect(() => {
    if (!isVoice) return;
    const preloadNext = async () => {
      for (let i = 1; i <= 2; i++) {
        const idx = currentIndex + i;
        if (idx < script.length && !playedRef.current.has(idx)) {
          await ttsPlayer.preload(script[idx].text);
        }
      }
    };
    preloadNext();
  }, [currentIndex, isVoice, script]);

  const handleNext = useCallback(() => {
    if (isTyping) {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayedText(currentLine.text);
      setIsTyping(false);
    } else {
      if (currentIndex < script.length - 1) {
        ttsPlayer.stop();
        setCurrentIndex(prev => prev + 1);
      } else {
        setIsAuto(false);
        setStoryComplete(true);
      }
    }
  }, [isTyping, currentIndex, currentLine, script.length]);

  useEffect(() => {
    if (isAuto && !isTyping && currentIndex < script.length - 1) {
      autoTimerRef.current = window.setTimeout(() => { handleNext(); }, autoDelay);
    }
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [isAuto, isTyping, currentIndex, script.length]);

  const askQuestion = async (question: string) => {
    if (!question.trim() || isAsking) return;
    setIsAsking(true);
    const userQ = question.trim();

    const contextInfo = fullText ? `论文内容：\n${fullText}\n\n` : '';
    const systemPrompt = `你是"${currentCharacter.name}"，一位知识渊博的AI学习助手。你可以回答任何问题，不限于论文内容。回答要详细、有用。如果论文内容与问题相关，请结合论文内容回答。`;
    const prompt = `${contextInfo}用户问题：${userQ}`;

    const settings = await getUserPreferences();
    const result = await callAIModel(prompt, settings.selectedModel, systemPrompt);

    setQaList(prev => [...prev, { question: userQ, answer: result.content || result.error || "No response" }]);
    setQuestionInput("");
    setIsAsking(false);
  };

  const handleRandomQuestion = () => {
    const q = PRESET_QUESTIONS[Math.floor(Math.random() * PRESET_QUESTIONS.length)];
    setQuestionInput(q);
  };

  const generateExercises = async () => {
    setGeneratingExercises(true);
    try {
      const settings = await getUserPreferences();
      const systemPrompt = `你是一位出题专家。根据以下论文内容生成5道选择题（含4个选项和正确答案）。输出严格JSON格式：
{"exercises":[{"question":"题目","options":["A.选项1","B.选项2","C.选项3","D.选项4"],"correctIndex":0}]}
只输出JSON，不要其他内容。`;
      const prompt = `论文内容：\n${fullText || title}`;
      const result = await callAIModel(prompt, settings.selectedModel, systemPrompt);

      let parsed;
      try { parsed = JSON.parse(result.content); } catch {
        const match = result.content.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
      }
      if (parsed?.exercises) {
        setExercises(parsed.exercises);
        setShowExercises(true);
      }
    } catch {
      alert('Failed to generate exercises');
    }
    setGeneratingExercises(false);
  };

  const handleExerciseAnswer = (exerciseIdx: number, optionIdx: number) => {
    setExercises(prev => prev.map((e, i) =>
      i === exerciseIdx ? { ...e, selectedIndex: optionIdx } : e
    ));
  };

  const submitExercises = () => {
    const correct = exercises.filter(e => e.selectedIndex === e.correctIndex).length;
    setExerciseScore({ correct, total: exercises.length });
  };

  const generateEpilogue = async () => {
    setGeneratingEpilogue(true);
    setShowEpilogue(true);
    try {
      const settings = await getUserPreferences();
      const systemPrompt = `你是"${currentCharacter.name}"，学习结束后的总结角色。请用轻松有趣的语气写一段"日后谈"，总结这次学习的收获、重点知识回顾、以及对用户的鼓励。200字左右。`;
      const prompt = `论文标题：${title}\n论文内容摘要：${(fullText || '').slice(0, 2000)}`;
      const result = await callAIModel(prompt, settings.selectedModel, systemPrompt);
      setEpilogueContent(result.content || "学习完成！辛苦了~");
    } catch {
      setEpilogueContent("学习完成！辛苦了~");
    }
    setGeneratingEpilogue(false);
  };

  if (!currentLine) return <div className="text-white">End of Chapter</div>;

  return (
    <div className="w-full h-full relative" onClick={handleNext}>
      {!hideUI && (
        <div key={jumpKey} className="absolute bottom-0 right-0 md:right-32 h-[90%] z-10 animate-jump-once">
          <img src={getSpriteUrl(currentLine.emotion)} alt={currentCharacter.name} className="h-full w-auto object-contain drop-shadow-2xl transition-opacity duration-300" />
        </div>
      )}

      {!hideUI && (
        <div className="absolute inset-0 z-20 flex flex-col justify-end pb-8 px-4 md:px-32 pointer-events-none">
          {currentLine.note && (
            <div className="self-end mb-4 mr-10 max-w-md bg-yellow-50 border-2 border-yellow-200 text-yellow-800 p-3 rounded-lg shadow-lg animate-bounce-slow">
              <div className="text-xs font-bold uppercase text-yellow-500 mb-1"><i className="fas fa-lightbulb"></i> Note</div>
              <div className="text-sm">{currentLine.note}</div>
            </div>
          )}

          <div className="flex justify-end gap-2 mb-2 pointer-events-auto flex-wrap">
            <ControlButton active={isAuto} onClick={(e) => { e.stopPropagation(); setIsAuto(!isAuto); }} icon="fa-forward" label="Auto" />
            <ControlButton active={isVoice} onClick={(e) => { e.stopPropagation(); setIsVoice(!isVoice); if (!isVoice) playedRef.current.clear(); ttsPlayer.stop(); }} icon="fa-volume-up" label="Voice" />
            <ControlButton onClick={(e) => { e.stopPropagation(); setShowLog(true); }} icon="fa-history" label="Log" />
            <ControlButton onClick={(e) => { e.stopPropagation(); setHideUI(true); }} icon="fa-eye-slash" label="Hide" />
            <ControlButton onClick={(e) => { e.stopPropagation(); setShowQA(!showQA); }} icon="fa-question-circle" label="Q&A" active={showQA} />
            {isFinished && (
              <ControlButton onClick={(e) => { e.stopPropagation(); generateExercises(); }} icon="fa-clipboard-check" label="Exercises" active={showExercises} />
            )}
            <ControlButton onClick={(e) => { e.stopPropagation(); onExit(); }} icon="fa-door-open" label="Exit" />
          </div>

          {showQA && (
            <div className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-2xl border-2 border-purple-300 shadow-xl mb-2 overflow-hidden flex flex-col max-h-[50vh]" onClick={e => e.stopPropagation()}>
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-4 py-2 font-bold flex justify-between items-center shrink-0">
                <span><i className="fas fa-question-circle mr-2"></i>Q&A - Ask anything</span>
                <button onClick={() => setShowQA(false)} className="hover:text-gray-200"><i className="fas fa-times"></i></button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-purple-50 min-h-[120px]">
                {qaList.map((qa, idx) => (
                  <div key={idx}>
                    <div className="text-right mb-1">
                      <span className="inline-block bg-blue-500 text-white px-3 py-1.5 rounded-2xl rounded-br-sm text-sm max-w-[80%]">{qa.question}</span>
                    </div>
                    <div className="text-left">
                      <span className="inline-block bg-white text-gray-800 px-3 py-1.5 rounded-2xl rounded-bl-sm text-sm max-w-[80%] shadow">{qa.answer}</span>
                    </div>
                  </div>
                ))}
                {isAsking && (
                  <div className="text-left">
                    <span className="inline-block bg-white text-gray-400 px-3 py-1.5 rounded-2xl rounded-bl-sm text-sm shadow"><i className="fas fa-spinner fa-spin mr-1"></i>Thinking...</span>
                  </div>
                )}
                <div ref={qaEndRef} />
              </div>
              <div className="p-2 border-t border-purple-200 flex gap-2 bg-white">
                <button onClick={handleRandomQuestion} className="px-3 py-1.5 bg-purple-100 text-purple-600 rounded-xl text-sm font-bold hover:bg-purple-200 shrink-0">
                  <i className="fas fa-random mr-1"></i>Random
                </button>
                <input value={questionInput} onChange={e => setQuestionInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') askQuestion(questionInput); }} placeholder="Ask anything..." className="flex-1 px-3 py-1.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-purple-400" />
                <button onClick={() => askQuestion(questionInput)} disabled={isAsking || !questionInput.trim()} className="px-4 py-1.5 bg-purple-500 text-white rounded-xl text-sm font-bold hover:bg-purple-600 disabled:opacity-50 shrink-0">Ask</button>
              </div>
            </div>
          )}

          <div className="bg-white/90 backdrop-blur-md border-4 border-gal-pink/50 rounded-2xl p-6 md:p-8 shadow-[0_10px_40px_rgba(0,0,0,0.3)] pointer-events-auto relative min-h-[200px]">
            <div className="absolute -top-6 left-10 bg-gradient-to-r from-gal-blue to-blue-400 text-white px-8 py-2 rounded-full shadow-md transform -skew-x-12 border-2 border-white">
              <span className="font-bold text-lg skew-x-12 inline-block">
                {currentLine.speaker} <i className="fas fa-sparkles ml-1 text-yellow-300"></i>
              </span>
            </div>
            <div className="mt-4 text-xl md:text-2xl font-bold text-gray-800 leading-relaxed font-serif tracking-wide">
              {displayHtml ? <span dangerouslySetInnerHTML={{ __html: displayHtml }} /> : displayedText}
              {isTyping && <span className="inline-block w-2 h-6 bg-gal-pink ml-1 animate-pulse"></span>}
            </div>
            {!isTyping && (
              <div className="absolute bottom-4 right-6 text-gal-pink-dark animate-bounce cursor-pointer">
                <i className="fas fa-chevron-down text-2xl"></i>
              </div>
            )}
          </div>
        </div>
      )}

      {hideUI && (
        <div className="absolute inset-0 z-50 cursor-pointer" onClick={(e) => { e.stopPropagation(); setHideUI(false); }} />
      )}

      {/* Finished popup - 日后谈 */}
      {isFinished && !showQA && !showExercises && !showEpilogue && (
        <div className="absolute bottom-0 left-0 right-0 z-30 pointer-events-auto" onClick={e => e.stopPropagation()}>
          <div className="bg-white/95 backdrop-blur-md border-t-2 border-amber-300 shadow-[0_-4px_20px_rgba(0,0,0,0.2)] p-4 px-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🎓</span>
              <div>
                <p className="font-bold text-amber-900" style={{ fontFamily: '"Noto Serif SC", serif' }}>Learning Complete!</p>
                <p className="text-xs text-gray-500">Generate an after-learning summary?</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => generateEpilogue()} className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold rounded-xl hover:from-amber-600 hover:to-amber-700 text-sm shadow-lg">
                <i className="fas fa-star mr-1"></i>日后谈
              </button>
              <button onClick={() => generateExercises()} className="px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white font-bold rounded-xl hover:from-purple-600 hover:to-purple-700 text-sm shadow-lg">
                <i className="fas fa-clipboard-check mr-1"></i>课后习题
              </button>
              <button onClick={onExit} className="px-4 py-2 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300 text-sm">
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Epilogue modal */}
      {showEpilogue && (
        <div className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center p-8" onClick={e => e.stopPropagation()}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white p-4 flex justify-between items-center">
              <h3 className="font-bold text-xl"><i className="fas fa-star mr-2"></i>日后谈 - After Talk</h3>
              <button onClick={() => setShowEpilogue(false)} className="hover:text-gray-200"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {generatingEpilogue ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500">Generating summary...</p>
                </div>
              ) : (
                <div className="prose prose-lg max-w-none">
                  <p className="text-gray-800 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: '"Noto Serif SC", serif' }}>{epilogueContent}</p>
                </div>
              )}
            </div>
            <div className="p-4 border-t flex justify-end gap-3">
              <button onClick={() => setShowEpilogue(false)} className="px-4 py-2 bg-amber-500 text-white font-bold rounded-xl hover:bg-amber-600">Close</button>
              <button onClick={onExit} className="px-4 py-2 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300">Exit</button>
            </div>
          </div>
        </div>
      )}

      {/* Exercises modal */}
      {showExercises && (
        <div className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center p-8" onClick={e => e.stopPropagation()}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 flex justify-between items-center">
              <h3 className="font-bold text-xl"><i className="fas fa-clipboard-check mr-2"></i>Post-Lesson Exercises</h3>
              <button onClick={() => { setShowExercises(false); setExerciseScore(null); }} className="hover:text-gray-200"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {generatingExercises ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500">Generating exercises...</p>
                </div>
              ) : exerciseScore ? (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">{exerciseScore.correct === exerciseScore.total ? '🏆' : exerciseScore.correct >= exerciseScore.total / 2 ? '👏' : '💪'}</div>
                  <h4 className="text-2xl font-bold text-gray-800 mb-2">Score: {exerciseScore.correct}/{exerciseScore.total}</h4>
                  <p className="text-gray-500">Accuracy: {Math.round(exerciseScore.correct / exerciseScore.total * 100)}%</p>
                </div>
              ) : (
                exercises.map((ex, idx) => (
                  <div key={idx} className="border-2 border-gray-200 rounded-xl p-4">
                    <p className="font-bold text-gray-800 mb-3">{idx + 1}. {ex.question}</p>
                    <div className="grid grid-cols-1 gap-2">
                      {ex.options.map((opt, optIdx) => {
                        const isSelected = ex.selectedIndex === optIdx;
                        const isCorrect = optIdx === ex.correctIndex;
                        const showResult = ex.selectedIndex !== undefined;
                        return (
                          <button
                            key={optIdx}
                            onClick={() => handleExerciseAnswer(idx, optIdx)}
                            disabled={showResult}
                            className={`text-left p-3 rounded-lg border-2 transition-all text-sm font-bold ${
                              showResult && isCorrect ? 'border-green-500 bg-green-50 text-green-800' :
                              showResult && isSelected && !isCorrect ? 'border-red-500 bg-red-50 text-red-800' :
                              isSelected ? 'border-purple-500 bg-purple-50 text-purple-800' :
                              'border-gray-200 hover:border-purple-300 text-gray-700'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
            {!generatingExercises && !exerciseScore && exercises.length > 0 && (
              <div className="p-4 border-t flex justify-end">
                <button onClick={submitExercises} className="px-6 py-2 bg-purple-500 text-white font-bold rounded-xl hover:bg-purple-600">
                  Submit Answers
                </button>
              </div>
            )}
            {exerciseScore && (
              <div className="p-4 border-t flex justify-end gap-3">
                <button onClick={() => { setExerciseScore(null); setExercises([]); generateExercises(); }} className="px-4 py-2 bg-purple-100 text-purple-700 font-bold rounded-xl hover:bg-purple-200">Retry</button>
                <button onClick={() => { setShowExercises(false); setExerciseScore(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300">Close</button>
              </div>
            )}
          </div>
        </div>
      )}

      {showLog && (
        <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-10" onClick={(e) => e.stopPropagation()}>
          <div className="bg-white w-full max-w-4xl h-[80%] rounded-xl overflow-hidden flex flex-col shadow-2xl">
            <div className="bg-gal-pink-dark p-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-xl"><i className="fas fa-history mr-2"></i> Dialogue History</h3>
              <button onClick={() => setShowLog(false)} className="hover:text-gray-200"><i className="fas fa-times text-2xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-pink-50">
              {script.slice(0, currentIndex + 1).map((line, idx) => (
                <div key={idx} className="border-b border-pink-200 pb-2">
                  <div className="text-gal-pink-dark font-bold text-sm mb-1">{line.speaker}</div>
                  <div className="text-gray-700">{line.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ControlButton: React.FC<{ onClick: (e: any) => void; icon: string; label: string; active?: boolean }> = ({ onClick, icon, label, active }) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-4 py-1 rounded-full text-sm font-bold transition-all ${active ? 'bg-gal-pink text-white shadow-inner' : 'bg-white/80 hover:bg-white text-gray-600 hover:text-gal-pink-dark'}`}>
    <i className={`fas ${icon}`}></i> {label}
  </button>
);
