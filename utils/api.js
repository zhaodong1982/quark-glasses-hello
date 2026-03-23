const BASE_URL = 'http://localhost:3000/api';

/**
 * Send message via SSE streaming.
 * Falls back to sync API if streaming fails.
 */
export function sendMessageStream(message, sessionId, { onText, onDone, onError }) {
  // Try fetch + ReadableStream first
  if (typeof fetch !== 'undefined') {
    return _fetchStream(message, sessionId, { onText, onDone, onError });
  }
  // Fallback to sync
  return sendMessageSync(message, sessionId).then(onDone).catch(onError);
}

async function _fetchStream(message, sessionId, { onText, onDone, onError }) {
  try {
    const response = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, session_id: sessionId }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    // Try streaming with ReadableStream
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let newSessionId = sessionId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete line in buffer

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'text') {
              onText(data.content);
            } else if (data.type === 'done') {
              newSessionId = data.session_id;
            } else if (data.type === 'error') {
              onError(new Error(data.message));
              return;
            }
          } catch (e) {
            // skip malformed lines
          }
        }
      }
      onDone(newSessionId);
    } else {
      // No ReadableStream support, read full body and parse SSE
      const text = await response.text();
      let fullReply = '';
      let newSessionId = sessionId;
      for (const line of text.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === 'text') {
            fullReply += data.content;
          } else if (data.type === 'done') {
            newSessionId = data.session_id;
          }
        } catch (e) {}
      }
      if (fullReply) onText(fullReply);
      onDone(newSessionId);
    }
  } catch (err) {
    // Fallback to sync API
    console.warn('Stream failed, falling back to sync:', err.message);
    try {
      const result = await sendMessageSync(message, sessionId);
      onText(result.reply);
      onDone(result.session_id);
    } catch (syncErr) {
      onError(syncErr);
    }
  }
}

/**
 * Sync chat API (fallback)
 */
export async function sendMessageSync(message, sessionId) {
  const response = await fetch(`${BASE_URL}/chat/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, session_id: sessionId }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Health check
 */
export async function checkHealth() {
  const response = await fetch(`${BASE_URL}/health`);
  return response.json();
}
