import { getModelById } from "../constants/models";
import { getApiKey } from "./configService";

interface CallResult {
  content: string;
  error?: string;
}

export const callAIModel = async (
  prompt: string,
  modelId: string = "mimo-v2.5",
  systemPrompt?: string
): Promise<CallResult> => {
  const model = getModelById(modelId);
  if (!model) {
    // Fallback to mimo-v2.5 if stored model ID is outdated
    const fallback = getModelById("mimo-v2.5");
    if (!fallback) return { content: "", error: `Unknown model: ${modelId}` };
    return await callOpenAICompatible(prompt, fallback, systemPrompt);
  }

  const provider = model.provider;

  try {
    if (provider === "gemini") {
      return await callGemini(prompt, systemPrompt);
    }
    return await callOpenAICompatible(prompt, model, systemPrompt);
  } catch (err: any) {
    return { content: "", error: err.message || "API call failed" };
  }
};

function getModelIdForProvider(model: { id: string; provider: string }): string {
  if (model.id === "mimo-v2.5") return "mimo-v2.5-pro";
  if (model.provider === "siliconflow") return "Qwen/Qwen3-VL-32B-Instruct";
  if (model.provider === "dashscope") return "qwen-vl-max";
  return "gpt-4o";
}

async function callOpenAICompatible(
  prompt: string,
  model: { id: string; provider: string; apiEndpoint: string },
  systemPrompt?: string
): Promise<CallResult> {
  const apiKey = getApiKeyForProvider(model.provider);
  if (!apiKey) return { content: "", error: `No API key configured for ${model.provider}` };

  const messages: any[] = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });

  const isMiMo = model.provider === "mimo";

  const response = await fetch(model.apiEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getModelIdForProvider(model),
      messages,
      temperature: 0.7,
      max_tokens: isMiMo ? 16384 : 4096,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  const msg = data.choices?.[0]?.message;
  let content = msg?.content || "";

  // MiMo returns reasoning_content separately; if content is empty, try reasoning
  if (!content && msg?.reasoning_content) {
    content = msg.reasoning_content;
  }

  return { content };
}

async function callGemini(prompt: string, systemPrompt?: string): Promise<CallResult> {
  const apiKey = localStorage.getItem('api_key_gemini');
  if (!apiKey) return { content: "", error: "No Gemini API key configured" };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const contents: any[] = [];
  if (systemPrompt) {
    contents.push({ role: "user", parts: [{ text: systemPrompt }] });
    contents.push({ role: "model", parts: [{ text: "Understood." }] });
  }
  contents.push({ role: "user", parts: [{ text: prompt }] });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini error (${response.status}): ${err}`);
  }

  const data = await response.json();
  return { content: data.candidates?.[0]?.content?.parts?.[0]?.text || "" };
}

function getApiKeyForProvider(provider: string): string | null {
  if (provider === "mimo") {
    return getApiKey("mimo") || null;
  }
  if (provider === "siliconflow") {
    return getApiKey("siliconflow") || null;
  }
  const stored = localStorage.getItem(`api_key_${provider}`);
  return stored || null;
}
