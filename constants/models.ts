export interface AIModel {
  id: string;
  name: string;
  provider: "siliconflow" | "dashscope" | "openai" | "gemini" | "mimo";
  apiEndpoint: string;
}

export const AVAILABLE_MODELS: AIModel[] = [
  {
    id: "mimo-v2.5",
    name: "MiMo V2.5（小米官方）",
    provider: "mimo",
    apiEndpoint: "https://api.xiaomimimo.com/v1/chat/completions",
  },
  {
    id: "qwen-vl-siliconflow",
    name: "千问 VL（硅基流动）",
    provider: "siliconflow",
    apiEndpoint: "https://api.siliconflow.cn/v1/chat/completions",
  },
  {
    id: "qwen-vl-dashscope",
    name: "千问 VL（阿里云 DashScope）",
    provider: "dashscope",
    apiEndpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
  },
  {
    id: "openai",
    name: "OpenAI GPT-4o",
    provider: "openai",
    apiEndpoint: "https://api.openai.com/v1/chat/completions",
  },
  {
    id: "gemini",
    name: "Gemini 2.0 Flash",
    provider: "gemini",
    apiEndpoint: "https://generativelanguage.googleapis.com/v1beta/models",
  },
];

export const getModelById = (id: string): AIModel | undefined =>
  AVAILABLE_MODELS.find((m) => m.id === id);
