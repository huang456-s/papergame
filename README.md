# PaperGame

将学术论文/学习文档转化为 Galgame 风格的 AI 对话学习体验。

## 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 配置 API Keys
复制 `.env.example` 为 `.env`，填入你的 API Key：
```bash
cp .env.example .env
```

或者在网页端 **设置 > API Keys** 中直接输入。

### 3. 启动开发服务器
```bash
npm run dev
```

### 4. 构建 Electron EXE
```bash
npm run build:electron
```

---

## API Keys 说明

| Key | 获取地址 | 用途 |
|-----|---------|------|
| **MiMo API Key** | [platform.xiaomimimo.com](https://platform.xiaomimimo.com) | AI 对话生成、Q&A、课后习题、日后谈 |
| **SiliconFlow API Key** | [cloud.siliconflow.cn](https://cloud.siliconflow.cn) | PDF 视觉解析（转图片）、TTS 语音合成 |

配置优先级：**网页端设置 > .env 文件**

---

## 功能列表

- **论文上传** - 支持 PDF、DOCX（含旧版 .doc），自动解析并生成 Galgame 风格对话
- **AI 生成** - 输入主题（如"高中生物必修一"），AI 自动生成学习内容
- **角色系统** - 12 个 Live2D 角色可选（祥子、素世、立希等）
- **Q&A** - 学习过程中可随时向 AI 提问（不限于论文内容）
- **课后习题** - 学完后生成选择题，统计正确率
- **日后谈** - 学完后生成总结性回顾
- **配音** - 可选 TTS 语音合成
- **自定义背景** - 上传图片/视频作为主题背景
- **主题系统** - 导入/导出主题包（UI + 背景 + 角色 + 性格 + BGM）
- **存档系统** - 自动保存学习进度

---

## 项目结构

```
/
├── index.html              # 入口，加载 Live2D SDK + Tailwind
├── index.tsx               # React 挂载
├── App.tsx                 # 主路由（标题→上传→游戏→设置→AI生成）
├── types.ts                # TypeScript 类型定义
├── constants/
│   ├── models.ts           # AI 模型列表（MiMo、千问等）
│   └── characters.ts       # 角色设定与 Prompt
├── services/
│   ├── configService.ts    # API Key 管理（.env + localStorage）
│   ├── modelService.ts     # AI 模型调用（OpenAI 兼容格式）
│   ├── geminiService.ts    # PDF/DOCX → AI 对话生成
│   ├── ttsService.ts       # TTS 语音合成
│   ├── fileParser.ts       # PDF/DOCX 文本提取
│   ├── storageService.ts   # 存档管理（localforage）
│   └── themeService.ts     # 主题导入/导出
├── components/（网盘）
│   ├── TitleScreen.tsx     # 主菜单（带 AI 生成子菜单）
│   ├── UploadScreen.tsx    # 文件上传 + 进度条
│   ├── GameScreen.tsx      # 游戏界面（对话 + Q&A + 习题 + 日后谈）
│   ├── SettingsScreen.tsx  # 设置（7 个 tab）
│   ├── AIGenerateScreen.tsx# AI 主题学习生成
│   ├── Live2DViewer.tsx    # Live2D 模型预览
│   ├── BackgroundUploader.tsx # 自定义背景上传
│   ├── BGMPlayer.tsx       # 背景音乐
│   └── BackgroundVideo.tsx # 视频背景（网盘）
├── public/
│   ├── live2d.min.js       # Cubism 2 Runtime
│   ├── live2dcubismcore.min.js # Cubism 5 Core
│   ├── bgm.mp3            # 背景音乐
│   ├── *.mp4               # 视频背景
│   └── 果体小祥爆改祥爹/    # Live2D 模型文件
├── .env.example            # API Key 模板
├── .env                    # API Key
└── electron/               # Electron 打包
```

---

## 技术栈

- React 19 + TypeScript
- Vite 6
- Tailwind CSS (CDN)
- pixi.js + pixi-live2d-display (Live2D)
- pdf.js (PDF 解析)
- mammoth (DOCX 解析)
- localforage (本地存储)
- JSZip (主题包)
- Electron (桌面打包)

---

## 注意事项

- API Key 存储在浏览器 localStorage 中，清除浏览器数据会丢失
- PDF 视觉解析使用 SiliconFlow 的 Qwen3-VL 模型
- AI 对话使用小米 MiMo V2.5 模型
- Live2D 预览需要 Cubism 2 Runtime（已包含在 public/ 中）
- 首次使用需在设置中配置 API Key
由于一些文件太大装不放网盘了下https://1815597956.share.123865.com/123pan/TV3zVv-TDBwA?pwd=ns5Q# 提取码:ns5Q
