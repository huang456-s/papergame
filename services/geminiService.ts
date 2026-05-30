import { PaperAnalysisResponse, DialogueLine, GameSettings } from "../types";
import { getCharacterById, buildSystemPrompt } from "../constants/characters";
import pdfjsLib from "./pdfSetup";
import mammoth from "mammoth";
import { getApiKey } from "./configService";

const renderPageToImage = async (pdf: pdfjsLib.PDFDocumentProxy, pageNum: number, scale: number = 1.5): Promise<string> => {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Failed to create canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.8);
};

const pdfToImages = async (file: File, maxPages: number = 15): Promise<string[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = Math.min(pdf.numPages, maxPages);
  const images: string[] = [];
  for (let i = 1; i <= totalPages; i++) {
    const img = await renderPageToImage(pdf, i);
    images.push(img);
  }
  return images;
};

const extractDocxText = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
};

const buildInstructions = (settings: GameSettings) => {
  let detailInstruction = "";
  switch (settings.detailLevel) {
    case "detailed":
      detailInstruction = "讲解要极其细致，对话回合数至少要25轮以上。不要略过任何技术细节，尤其是方法论和实验部分。";
      break;
    case "academic":
      detailInstruction = "讲解要专业且有深度，使用专业术语但随后进行解释，重点分析论文的创新点和不足，对话长度30轮左右。";
      break;
    default:
      detailInstruction = "讲解要简明扼要，重点突出，适合快速阅读，15轮左右。";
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
  return { detailInstruction, personalityInstruction };
};

export const analyzePaper = async (
  file: File,
  settings: GameSettings,
  characterId: string = 'murasame'
): Promise<PaperAnalysisResponse> => {
  const isPDF = file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf');

  const { detailInstruction, personalityInstruction } = buildInstructions(settings);
  const character = getCharacterById(characterId) || getCharacterById('murasame')!;
  const systemPrompt = buildSystemPrompt(character, detailInstruction, personalityInstruction);

  // Try PDF first, if it fails try as DOCX (some .doc files have .pdf extension)
  if (isPDF) {
    try {
      return await processAsPDF(file, systemPrompt, character);
    } catch (pdfErr: any) {
      console.warn("PDF parsing failed, trying as DOCX:", pdfErr.message);
      try {
        return await processAsDOCX(file, systemPrompt, character);
      } catch {
        throw new Error(`PDF parsing failed (${pdfErr.message}). If this is a Word document, please rename to .docx`);
      }
    }
  } else {
    return await processAsDOCX(file, systemPrompt, character);
  }
}

async function processAsPDF(file: File, systemPrompt: string, character: any): Promise<PaperAnalysisResponse> {
  const API_KEY = getApiKey("siliconflow");
  if (!API_KEY) throw new Error("SiliconFlow API Key missing. Set it in Settings > AI Model.");

  let pageImages: string[];
  try {
    pageImages = await pdfToImages(file, 15);
  } catch (err: any) {
    throw new Error(`PDF conversion failed: ${err.message}`);
  }

  const content: any[] = [];
  for (const imgUrl of pageImages) {
    content.push({ type: "image_url", image_url: { url: imgUrl, detail: "high" } });
  }
  content.push({ type: "text", text: systemPrompt });

  const response = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: "Qwen/Qwen3-VL-32B-Instruct",
      messages: [{ role: "user", content }],
      temperature: 0.7,
      response_format: { type: "json_object" },
      max_tokens: 131072,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return parseAIResponse(data.choices[0].message.content, character);
}

async function processAsDOCX(file: File, systemPrompt: string, character: any): Promise<PaperAnalysisResponse> {
  let fullText: string;
  try {
    fullText = await extractDocxText(file);
  } catch (err: any) {
    throw new Error(`DOCX parsing failed: ${err.message}`);
  }

  if (!fullText || fullText.trim().length === 0) {
    throw new Error("No text content found in the document");
  }

  const prompt = `以下是文档内容：\n\n${fullText.slice(0, 8000)}\n\n请根据以上内容生成Galgame风格的对话讲解。`;

  const { callAIModel } = await import("./modelService");
  const result = await callAIModel(prompt, "mimo-v2.5", systemPrompt);
  if (result.error) throw new Error(result.error);
  return parseAIResponse(result.content, character);
}

function parseAIResponse(content: string, character: any): PaperAnalysisResponse {
  let result: any;
  try { result = JSON.parse(content); } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) try { result = JSON.parse(match[0]); } catch {}
  }

  if (!result?.script || !Array.isArray(result.script) || result.script.length === 0) {
    throw new Error("AI did not return valid dialogue script");
  }

  result.script = result.script.map((line: DialogueLine) => ({
    ...line,
    speaker: character.name,
    emotion: line.emotion || "normal",
  }));

  return { title: result.title || "Untitled", script: result.script };
}

function fallbackResponse(errorMsg: string, character: any): PaperAnalysisResponse {
  return {
    title: "Processing Error",
    script: [
      { speaker: character.name, text: `Something went wrong: ${errorMsg}`, emotion: "shy" },
      { speaker: character.name, text: "Please check your API key and try again.", emotion: "angry" },
    ],
  };
}
