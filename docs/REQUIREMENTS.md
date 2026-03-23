# 夸克眼镜 AI 助手 — 需求文档

## 项目目标

在夸克智能眼镜上运行一个 AI 助手小程序，让用户在走路、通勤等移动场景下，通过语音和文字与 Claude AI 实时交互。

**核心体验：** 戴上眼镜，随时和 Claude 对话，看到回复，解放双手。

---

## 系统架构

```
┌─────────────────────────┐
│   夸克眼镜小程序 (前端)    │
│                         │
│  - 语音输入 → 文字        │
│  - 文字输入（备用）        │
│  - 流式显示 AI 回复       │
│  - TTS 语音播报回复       │
│  - 对话历史管理           │
└────────┬────────────────┘
         │ HTTP / fetch
         ▼
┌─────────────────────────┐
│   后端服务 (Node.js)      │
│                         │
│  - 代理 Claude API       │
│  - 管理对话上下文          │
│  - 流式响应 (SSE)         │
│  - TTS 接口（文字→音频）   │
│  - 用户 session 管理      │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│   Claude API             │
│   (Anthropic)            │
└─────────────────────────┘
```

---

## 功能需求

### P0 — 核心功能（第一版必须）

#### 1. 文字对话
- 用户通过输入框发送文字消息
- 后端调用 Claude API，流式返回回复
- 眼镜端逐字/逐段显示 AI 回复（适配小屏幕，大字体）
- 保持对话上下文（多轮对话）

#### 2. 对话界面
- 暗色主题（OLED 眼镜省电，户外可读）
- 大字体、高对比度，走路时可快速扫视
- 对话气泡：用户消息右侧，AI 回复左侧
- 自动滚动到最新消息
- 适配 safeArea（异形屏兼容）

#### 3. 后端代理服务
- `POST /api/chat` — 接收用户消息，调用 Claude API，返回 SSE 流
- `POST /api/chat/sync` — 同步接口备用（如果眼镜端不支持 SSE）
- `GET /api/health` — 健康检查
- 对话历史存储在服务端内存（按 session）
- Claude 模型使用 `claude-sonnet-4-6`（速度优先）

### P1 — 语音交互（第二版）

#### 4. 语音输入
- 按住按钮录音，松开发送
- 录音数据发送到后端，后端调用语音识别（Whisper / 阿里云 ASR）转文字
- 转写文字显示在对话框中，然后发给 Claude
- 备注：夸克小程序有 `qk.requestRecordAudioPermission` 但录音 API 文档尚未发布，需测试 Web 标准 `MediaRecorder` API 或等官方 API

#### 5. 语音播报
- AI 回复自动转语音播放
- 使用 `qk.createAudioContext` 播放音频（支持 ArrayBuffer / base64 / url）
- 后端提供 TTS 接口（可选：Edge TTS / 阿里云 TTS / OpenAI TTS）
- 用户可开关语音播报

### P2 — 增强功能（后续迭代）

#### 6. 快捷指令
- 预设常用指令（翻译、总结、天气、导航提示等）
- 一键触发，无需打字

#### 7. 图片识别
- 通过 `qk.chooseMedia` 拍照
- 图片发送到后端，调用 Claude Vision 分析
- 场景：识别路牌、翻译菜单、识别物体

#### 8. 上下文感知
- 利用设备信息（时间、位置）提供上下文相关回答
- 例如：根据时间自动调整问候、根据场景推荐操作

---

## 技术规格

### 眼镜端小程序

- **框架：** 夸克小程序（JS 框架，类似微信/支付宝小程序）
- **文件结构：**
  ```
  app.json          # 小程序配置（页面路由、窗口设置）
  app.js            # 入口
  pages/
    chat/
      chat.js       # 对话页面逻辑
      chat.html     # 对话页面模板
      chat.css      # 对话页面样式
    settings/
      settings.js   # 设置页面
      settings.html
      settings.css
  utils/
    api.js          # 后端 API 调用封装
    audio.js        # 音频录制/播放封装
  ```
- **网络请求：** 优先使用 `fetch`（夸克小程序基于 WebView，大概率支持），如不可用降级为 `qk.downloadFile` + 本地文件读取
- **API 参考：** 见 `docs/quark-miniprogram-api.md`

### 后端服务

- **语言：** Node.js + Express
- **目录：** `server/`
  ```
  server/
    package.json
    src/
      index.js          # Express 入口
      routes/
        chat.js         # /api/chat 路由
        tts.js          # /api/tts 路由
        health.js       # /api/health
      services/
        claude.js       # Claude API 封装（流式）
        tts.js          # TTS 服务封装
        session.js      # Session / 对话历史管理
      config.js         # 配置（API Key、模型选择等）
  ```
- **Claude API 调用：**
  ```js
  // 使用 @anthropic-ai/sdk
  import Anthropic from '@anthropic-ai/sdk';
  const client = new Anthropic();
  const stream = client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: '你是一个智能眼镜上的 AI 助手。回复要简洁...',
    messages: conversationHistory,
  });
  ```
- **环境变量：**
  ```
  ANTHROPIC_API_KEY=sk-ant-...
  PORT=3000
  TTS_PROVIDER=edge    # edge / aliyun / openai
  ```

### 部署

- 后端先本地开发，后续部署到云服务器（需公网 HTTPS）
- 小程序需在夸克开发者平台提审上线

---

## 眼镜端 UI 设计要点

1. **屏幕小、走路看** — 所有文字 ≥ 18px，关键信息 ≥ 24px
2. **暗色为主** — 背景 #0A0A0A，文字 #FFFFFF，强调色 #00E5FF
3. **最少操作** — 主界面就是对话，无多余导航
4. **状态提示** — 明显的"正在思考..."、"正在录音..."状态指示
5. **自动滚动** — 新消息自动滚到底部
6. **断线重连** — 网络不稳时自动重试 + 提示

---

## 已知限制与风险

| 风险 | 说明 | 应对方案 |
|------|------|----------|
| 网络 API 文档缺失 | `/api/network` 文档未发布，不确定 `qk.request` 是否存在 | 优先用 `fetch`，不行用 `XMLHttpRequest`，再不行用 `qk.downloadFile` 变通 |
| 录音 API 未知 | 有 `requestRecordAudioPermission` 但无录音 API 文档 | 先测试 Web `MediaRecorder`，第一版可不做语音输入 |
| 开发者账号审批中 | 还未拿到 app_id | 不影响代码开发，拿到后配置即可 |
| 眼镜端性能 | 不确定眼镜 WebView 的 JS 性能 | 代码尽量轻量，避免复杂动画 |
| SSE 支持不确定 | 不知道眼镜端 fetch 是否支持 SSE/ReadableStream | 准备 sync 备用接口 |

---

## 开发顺序

```
Phase 1: 后端服务搭建
  ├── Express 项目初始化
  ├── Claude API 流式调用
  ├── SSE + 同步双模式接口
  └── Session 管理

Phase 2: 眼镜端文字对话
  ├── 对话页面 UI
  ├── 网络请求封装（fetch / 降级方案）
  ├── 流式显示 AI 回复
  └── 多轮对话

Phase 3: 语音功能
  ├── TTS 后端接口
  ├── 眼镜端音频播放
  ├── 录音 + ASR（视 API 可用性）
  └── 语音交互整合

Phase 4: 增强功能
  ├── 快捷指令
  ├── 图片识别
  └── 上下文感知
```

---

## 给后续开发者 (Claude) 的备注

1. 所有夸克小程序 API 文档已整理在 `docs/quark-miniprogram-api.md`
2. 同步 API 返回值可能是 string，需要 `JSON.parse` 处理
3. 夸克小程序用的是 Ant Design Pro + Umi 框架的开发者平台，小程序本身是类微信小程序的 JS 框架
4. 眼镜端交互方式尚不明确（触摸板/语音/按键），UI 设计需兼顾多种输入方式
5. `ANTHROPIC_API_KEY` 需要用户在 `.env` 中配置，不要硬编码
