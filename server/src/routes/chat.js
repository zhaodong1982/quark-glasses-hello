import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getSession, addMessage, clearSession } from '../services/session.js';
import { streamChat, syncChat } from '../services/claude.js';

const router = Router();

// SSE streaming chat
router.post('/chat', (req, res) => {
  const { message, session_id } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' });
  }

  const sessionId = session_id || uuidv4();
  const session = getSession(sessionId);

  addMessage(sessionId, 'user', message);

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Session-Id', sessionId);
  res.flushHeaders();

  streamChat(
    session.messages,
    (text) => {
      res.write(`data: ${JSON.stringify({ type: 'text', content: text })}\n\n`);
    },
    (fullText) => {
      addMessage(sessionId, 'assistant', fullText);
      res.write(`data: ${JSON.stringify({ type: 'done', session_id: sessionId })}\n\n`);
      res.end();
    },
    (err) => {
      console.error('Claude API error:', err.message);
      res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
      // Remove the failed user message
      session.messages.pop();
      res.end();
    }
  );

  req.on('close', () => {
    // Client disconnected
  });
});

// Sync chat (fallback if SSE not supported)
router.post('/chat/sync', async (req, res) => {
  const { message, session_id } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' });
  }

  const sessionId = session_id || uuidv4();
  const session = getSession(sessionId);

  addMessage(sessionId, 'user', message);

  try {
    const reply = await syncChat(session.messages);
    addMessage(sessionId, 'assistant', reply);
    res.json({ reply, session_id: sessionId });
  } catch (err) {
    console.error('Claude API error:', err.message);
    session.messages.pop();
    res.status(500).json({ error: 'AI service error', message: err.message });
  }
});

// Clear session
router.delete('/chat/session/:sessionId', (req, res) => {
  clearSession(req.params.sessionId);
  res.json({ status: 'cleared' });
});

export default router;
