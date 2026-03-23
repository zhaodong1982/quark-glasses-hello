import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  model: 'claude-sonnet-4-6',
  maxTokens: 1024,
  systemPrompt: `你是一个智能眼镜上的 AI 助手。
- 回复要简洁明了，适合在小屏幕上阅读
- 优先使用短句，避免长段落
- 如果用户用中文提问就用中文回复，英文提问就用英文回复
- 你可以帮助用户翻译、总结、回答问题、提供建议等`,
};
