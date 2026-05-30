import React, { useState } from 'react';
import { DialogueLine, GameSettings } from '../types';
import { callAIModel } from '../services/modelService';
import { getCharacterById, buildSystemPrompt } from '../constants/characters';
import { getUserPreferences } from '../services/storageService';

interface AIGenerateScreenProps {
  onScriptGenerated: (script: DialogueLine[], title: string) => void;
  onBack: () => void;
  settings: GameSettings;
  characterId?: string;
}

export const AIGenerateScreen: React.FC<AIGenerateScreenProps> = ({ onScriptGenerated, onBack, settings, characterId = 'murasame' }) => {
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState('');

  const handleGenerate = async () => {
    if (!topic.trim() || isGenerating) return;
    setIsGenerating(true);
    setError(null);
    setProgress('Analyzing topic...');

    try {
      const character = getCharacterById(characterId) || getCharacterById('murasame')!;

      let detailInstruction = "";
      switch (settings.detailLevel) {
        case "detailed":
          detailInstruction = "讲解要极其细致，对话回合数至少要25轮以上。不要略过任何技术细节。";
          break;
        case "academic":
          detailInstruction = "讲解要专业且有深度，使用专业术语但随后进行解释，对话长度30轮左右。";
          break;
        default:
          detailInstruction = "讲解要简明扼要，重点突出，15轮左右。";
      }

      let personalityInstruction = "";
      switch (settings.personality) {
        case "tsundere":
          personalityInstruction = `语气要非常傲娇。虽然很嫌弃（用户）看不懂，但还是很用心地解释。多用"真拿你没办法"、"笨蛋"等词汇。`;
          break;
        case "gentle":
          personalityInstruction = `语气要非常温柔，像大姐姐一样。多鼓励，"没关系，慢慢来"、"真棒"。`;
          break;
        default:
          personalityInstruction = "语气要严厉，像魔鬼教官。要求必须跟上思路，不许偷懒。";
      }

      const systemPrompt = `你现在是Visual Novel游戏中的角色"${character.name}"（${character.title}）。

人物设定：
1. 身份：${character.title}
2. 称呼：自称"${character.selfTitle}"，称呼用户为"${character.userTitle}"。
3. 核心性格：${character.personality}，${personalityInstruction}
4. 口癖：${character.speakingStyle}

任务：以Visual Novel对话的形式向"${character.userTitle}"详细讲解以下学习内容：「${topic}」

${detailInstruction}

请按以下结构讲解：
1. **开场**：对学习内容做简要评价。
2. **基础知识**：核心概念和原理（需要互动确认理解）。
3. **重点内容**：分点详细讲解。
4. **例题/应用**：结合实际例子加深理解。
5. **总结**：回顾重点。

输出格式必须是严格的JSON：
{
  "title": "学习内容标题",
  "script": [
    {
      "speaker": "${character.name}",
      "text": "对话内容",
      "emotion": "normal",
      "note": "可选的补充说明"
    }
  ]
}

只输出JSON，不要输出任何其他内容。`;

      setProgress('Generating learning content...');

      const result = await callAIModel(topic, 'mimo-v2.5', systemPrompt);

      setProgress('Processing...');

      if (result.error) {
        throw new Error(result.error);
      }

      let parsed;
      const raw = result.content || '';
      try { parsed = JSON.parse(raw); } catch {
        // Try extracting JSON from markdown code block
        const codeBlockMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) {
          try { parsed = JSON.parse(codeBlockMatch[1].trim()); } catch {}
        }
        if (!parsed) {
          const match = raw.match(/\{[\s\S]*\}/);
          if (match) try { parsed = JSON.parse(match[0]); } catch {}
        }
      }

      if (!parsed?.script || !Array.isArray(parsed.script) || parsed.script.length === 0) {
        throw new Error('Failed to generate valid content. Raw response: ' + raw.slice(0, 200));
      }

      parsed.script = parsed.script.map((line: DialogueLine) => ({
        ...line,
        speaker: character.name,
        emotion: line.emotion || 'normal',
      }));

      onScriptGenerated(parsed.script, parsed.title || topic);
    } catch (err: any) {
      setError(err.message || 'Generation failed');
    }
    setIsGenerating(false);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-white/50 backdrop-blur-md p-8">
      <button
        onClick={onBack}
        className="absolute top-8 left-8 text-gal-pink-dark hover:text-gal-pink font-bold flex items-center gap-2 transition-colors"
      >
        <i className="fas fa-arrow-left"></i> Return
      </button>

      <div className="max-w-xl w-full">
        <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">
          <i className="fas fa-robot text-purple-500 mr-2"></i>AI Generate
        </h2>
        <p className="text-center text-gray-500 mb-8">Describe what you want to learn and AI will generate study content.</p>

        {isGenerating ? (
          <div className="flex flex-col items-center justify-center py-12 bg-white rounded-3xl shadow-xl border-4 border-purple-300">
            <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-xl text-purple-600 font-serif animate-pulse">{progress}</p>
            <p className="text-sm text-gray-400 mt-2">This may take a moment...</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-xl border-2 border-purple-200 p-8">
            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-700 mb-2">What do you want to learn?</label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. 高中生物必修一知识&#10;or: 机器学习基础&#10;or: 高等数学微积分"
                className="w-full h-32 px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-purple-400 outline-none resize-none text-gray-800"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleGenerate}
                disabled={!topic.trim() || isGenerating}
                className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white font-bold rounded-xl hover:from-purple-600 hover:to-purple-700 disabled:opacity-50 shadow-lg"
              >
                <i className="fas fa-magic mr-2"></i>Generate
              </button>
              <button
                onClick={onBack}
                className="px-6 py-3 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm font-bold">
                <i className="fas fa-exclamation-circle mr-2"></i>{error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
