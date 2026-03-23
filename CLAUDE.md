# Claude Code 开发指引

## 项目概述

夸克智能眼镜 AI 助手小程序，让用户通过眼镜与 Claude AI 实时对话。

## 关键文档

- `docs/REQUIREMENTS.md` — 完整需求文档、架构设计、开发顺序
- `docs/quark-miniprogram-api.md` — 夸克小程序全部 API 参考（从官方文档抓取）

## 开发规范

- 后端放在 `server/` 目录，使用 Node.js + Express + @anthropic-ai/sdk
- 小程序页面放在 `pages/` 目录，遵循夸克小程序文件结构（.js / .html / .css）
- 暗色主题 UI，大字体，适配眼镜小屏幕
- API Key 通过环境变量 `ANTHROPIC_API_KEY` 配置，绝不硬编码
- 网络请求优先用 `fetch`，准备降级方案

## 当前状态

- [x] Hello World 小程序
- [x] API 文档抓取整理
- [x] Phase 1: 后端服务（Claude API 代理 + SSE）
- [x] Phase 2: 眼镜端对话 UI
- [ ] Phase 3: 语音交互
- [ ] Phase 4: 增强功能
