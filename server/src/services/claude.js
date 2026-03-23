import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

export async function streamChat(messages, onText, onDone, onError) {
  try {
    const stream = client.messages.stream({
      model: config.model,
      max_tokens: config.maxTokens,
      system: config.systemPrompt,
      messages,
    });

    stream.on('text', (text) => {
      onText(text);
    });

    const finalMessage = await stream.finalMessage();
    const fullText = finalMessage.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('');
    onDone(fullText);
  } catch (err) {
    onError(err);
  }
}

export async function syncChat(messages) {
  const response = await client.messages.create({
    model: config.model,
    max_tokens: config.maxTokens,
    system: config.systemPrompt,
    messages,
  });

  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}
