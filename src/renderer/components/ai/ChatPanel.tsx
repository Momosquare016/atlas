import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAIStore, ChatMessage } from '../../stores/aiStore';
import AtlasOrb from './AtlasOrb';

export default function ChatPanel() {
  const { state, messages, isInitialized, dailyRequestsRemaining, setState, addMessage, deleteMessage, clearMessages } = useAIStore();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Check AI status on mount
  useEffect(() => {
    let cancelled = false;
    const checkStatus = async (retries = 3) => {
      for (let i = 0; i < retries; i++) {
        try {
          const s = await window.atlas.ai.status();
          if (!cancelled) useAIStore.getState().setInitialized(s.initialized);
          const stats = await window.atlas.ai.stats();
          if (!cancelled) useAIStore.getState().setDailyRemaining(stats.remainingToday);
          return;
        } catch (err) {
          if (i < retries - 1) await new Promise(r => setTimeout(r, 1000));
        }
      }
    };
    checkStatus();
    return () => { cancelled = true; };
  }, []);

  // AI state and TTS audio are handled by PanelApp.tsx — no duplicate listeners here

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || sending) return;

    setInput('');
    setSending(true);
    addMessage('user', msg);
    setState('thinking');

    try {
      const response = await window.atlas.ai.send(msg);
      addMessage('atlas', response.text);
      // State transitions (thinking → speaking → idle) and audio playback
      // are handled by PanelApp.tsx via aiStateChange and aiTtsReady listeners

      const stats = await window.atlas.ai.stats();
      useAIStore.getState().setDailyRemaining(stats.remainingToday);
    } catch (err) {
      addMessage('atlas', 'Something went wrong. Please try again.');
      setState('idle');
    }

    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '4px 8px',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 10, color: 'rgba(224,232,255,0.6)', fontFamily: 'Consolas, monospace', letterSpacing: 1, textTransform: 'uppercase' }}>
          Atlas AI
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, color: 'rgba(224,232,255,0.4)', fontFamily: 'Consolas, monospace' }}>
            {isInitialized ? `${dailyRequestsRemaining} left` : 'Not connected'}
          </span>
          {messages.length > 0 && (
            <button
              onClick={() => {
                if (confirm('Clear all chat messages?')) clearMessages();
              }}
              style={{
                background: 'rgba(255, 34, 68, 0.1)',
                border: '1px solid rgba(255, 34, 68, 0.25)',
                color: 'rgba(255, 34, 68, 0.6)',
                borderRadius: 3,
                padding: '1px 6px',
                cursor: 'pointer',
                fontSize: 9,
                fontFamily: 'Consolas, monospace',
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
              title="Clear all messages"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Messages area — fills available space, scrollable */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '4px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        scrollbarWidth: 'thin',
      }}>
        {messages.length === 0 && (
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: 8,
          }}>
            <AtlasOrb state={state} size={48} />
            <span style={{ fontSize: 11, color: 'rgba(224,232,255,0.6)', fontFamily: 'Consolas, monospace' }}>
              Hey Mo! Welcome back. How can I help you today?
            </span>
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {sending && (
          <div style={{ fontSize: 11, color: 'rgba(224,232,255,0.4)', fontFamily: 'Consolas, monospace', padding: '4px 0' }}>
            Atlas is thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar — pinned to bottom */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 8px',
        borderTop: '1px solid rgba(224, 232, 255, 0.1)',
        flexShrink: 0,
      }}>
        {/* Mic button — click to toggle voice input */}
        <button
          onClick={() => {
            const voice = (window as any).__atlasVoice;
            if (voice) {
              if (state === 'listening') voice.stopListening();
              else voice.startListening();
            }
          }}
          disabled={sending}
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            border: state === 'listening' ? '2px solid #ff4444' : '1px solid rgba(224, 232, 255, 0.2)',
            background: state === 'listening' ? 'rgba(255, 68, 68, 0.2)' : 'rgba(224, 232, 255, 0.06)',
            color: state === 'listening' ? '#ff4444' : '#e0e8ff',
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            animation: state === 'listening' ? 'pulse-mic 1s ease-in-out infinite' : 'none',
          }}
          title={state === 'listening' ? 'Turn off mic' : 'Turn on mic (Alt+T)'}
        >
          🎤
        </button>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={state === 'listening' ? 'Listening...' : isInitialized ? 'Ask Atlas...' : 'AI not connected'}
          disabled={!isInitialized || sending}
          style={{
            flex: 1,
            padding: '6px 10px',
            background: 'rgba(0, 2, 4, 0.6)',
            border: `1px solid ${state === 'listening' ? 'rgba(255, 68, 68, 0.3)' : 'rgba(224, 232, 255, 0.15)'}`,
            borderRadius: 16,
            color: '#d0d8e8',
            fontSize: 12,
            fontFamily: 'Consolas, monospace',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || sending || !isInitialized}
          style={{
            padding: '6px 12px',
            background: input.trim() && !sending ? '#b0b8d0' : 'rgba(224,232,255,0.1)',
            color: input.trim() && !sending ? '#000' : 'rgba(224,232,255,0.4)',
            border: 'none',
            borderRadius: 16,
            fontSize: 13,
            fontWeight: 700,
            cursor: input.trim() && !sending ? 'pointer' : 'default',
            opacity: input.trim() && !sending ? 1 : 0.5,
          }}
        >
          {sending ? '...' : '▶'}
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const deleteMessage = useAIStore((s) => s.deleteMessage);
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '85%',
        padding: '8px 12px',
        borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
        background: isUser ? 'rgba(224, 232, 255, 0.15)' : 'rgba(0, 2, 4, 0.85)',
        border: isUser ? '1px solid rgba(224, 232, 255, 0.2)' : '1px solid rgba(224, 232, 255, 0.08)',
        fontSize: 12,
        lineHeight: 1.4,
        color: isUser ? '#d0d8e8' : 'rgba(224, 232, 255, 0.8)',
        wordBreak: 'break-word',
        userSelect: 'text',
        cursor: 'text',
        position: 'relative',
      }}
    >
      {hovered && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            deleteMessage(message.id);
          }}
          style={{
            position: 'absolute',
            top: -6,
            right: isUser ? -6 : undefined,
            left: isUser ? undefined : -6,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: 'rgba(255, 34, 68, 0.85)',
            border: 'none',
            color: '#fff',
            fontSize: 9,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1,
            padding: 0,
            zIndex: 10,
          }}
          title="Delete message"
        >
          ✕
        </button>
      )}
      {!isUser && (
        <div style={{ fontSize: 9, color: '#e0e8ff', fontWeight: 600, marginBottom: 2, userSelect: 'none' }}>
          Atlas
        </div>
      )}
      {message.text}
    </motion.div>
  );
}
