import { sendMessageStream, checkHealth } from '../../utils/api.js';

let messageIdCounter = 0;

Page({
  data: {
    messages: [],
    inputText: '',
    isThinking: false,
    connected: true,
    scrollToId: '',
    sessionId: null,
  },

  onLoad() {
    this.checkConnection();
    // Set dark theme for status bar
    if (typeof qk !== 'undefined' && qk.theme) {
      qk.theme.setWindowStyle({
        navigationBarTextStyle: 'white',
        navigationMenuTextStyle: 'white',
      });
    }
  },

  async checkConnection() {
    try {
      await checkHealth();
      this.setData({ connected: true });
    } catch (e) {
      this.setData({ connected: false });
      // Retry after 5 seconds
      setTimeout(() => this.checkConnection(), 5000);
    }
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  onSend() {
    const text = this.data.inputText.trim();
    if (!text || this.data.isThinking) return;

    const userMsgId = ++messageIdCounter;
    const aiMsgId = ++messageIdCounter;

    // Add user message
    const userMsg = { id: userMsgId, role: 'user', content: text };
    const messages = [...this.data.messages, userMsg];

    this.setData({
      messages,
      inputText: '',
      isThinking: true,
      scrollToId: `msg-${userMsgId}`,
    });

    let aiContent = '';

    sendMessageStream(text, this.data.sessionId, {
      onText: (chunk) => {
        aiContent += chunk;
        // Update or add AI message
        const msgs = [...this.data.messages];
        const existingIdx = msgs.findIndex((m) => m.id === aiMsgId);
        if (existingIdx >= 0) {
          msgs[existingIdx] = { ...msgs[existingIdx], content: aiContent };
        } else {
          msgs.push({ id: aiMsgId, role: 'assistant', content: aiContent });
        }
        this.setData({
          messages: msgs,
          isThinking: false,
          scrollToId: `msg-${aiMsgId}`,
        });
      },
      onDone: (sessionId) => {
        this.setData({
          isThinking: false,
          sessionId: sessionId || this.data.sessionId,
        });
      },
      onError: (err) => {
        console.error('Chat error:', err);
        const msgs = [...this.data.messages];
        msgs.push({
          id: aiMsgId,
          role: 'assistant',
          content: '抱歉，出错了，请稍后再试。',
        });
        this.setData({
          messages: msgs,
          isThinking: false,
          scrollToId: `msg-${aiMsgId}`,
        });
        if (typeof qk !== 'undefined') {
          qk.showToast({ content: '发送失败，请重试' });
        }
      },
    });
  },
});
