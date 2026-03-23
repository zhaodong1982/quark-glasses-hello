const sessions = new Map();

const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

export function getSession(sessionId) {
  const session = sessions.get(sessionId);
  if (session) {
    session.lastAccess = Date.now();
    return session;
  }
  const newSession = { messages: [], lastAccess: Date.now() };
  sessions.set(sessionId, newSession);
  return newSession;
}

export function addMessage(sessionId, role, content) {
  const session = getSession(sessionId);
  session.messages.push({ role, content });
  // Keep last 50 messages to avoid token overflow
  if (session.messages.length > 50) {
    session.messages = session.messages.slice(-50);
  }
}

export function clearSession(sessionId) {
  sessions.delete(sessionId);
}

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.lastAccess > SESSION_TTL) {
      sessions.delete(id);
    }
  }
}, 5 * 60 * 1000);
