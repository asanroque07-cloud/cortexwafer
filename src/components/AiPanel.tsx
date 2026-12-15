import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types';
import { Icon } from './Icon';

interface AiPanelProps {
  messages: ChatMessage[];
  thinking: boolean;
  engineLabel: string;
  engineTitle: string;
  suggestions: string[];
  onSend: (text: string) => void;
}

function renderInline(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g).filter((p) => p.length > 0);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={`${keyPrefix}-${i}`}>{part}</span>
    ),
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, i) => (
        <span key={i} className="rt-line">
          {renderInline(line, `l${i}`)}
          {i < lines.length - 1 ? '\n' : null}
        </span>
      ))}
    </>
  );
}

export function AiPanel({ messages, thinking, engineLabel, engineTitle, suggestions, onSend }: AiPanelProps) {
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  function submit() {
    const text = input.trim();
    if (!text || thinking) return;
    setInput('');
    onSend(text);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <section className="panel ai-panel" aria-label="AI builder">
      <div className="panel-head ai-head">
        <div className="ai-title">
          <span className="ai-title-icon">
            <Icon name="spark" size={15} />
          </span>
          <span className="panel-kicker">AI BUILDER</span>
        </div>
        <span className="engine-pill" title={engineTitle}>
          <i />
          {engineLabel}
        </span>
      </div>

      <div className="ai-messages" ref={listRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`msg msg-${msg.role}${msg.error ? ' is-error' : ''}`}>
            {msg.role === 'assistant' && (
              <span className="msg-avatar">
                <Icon name="spark" size={13} />
              </span>
            )}
            <div className="msg-body">
              <div className="msg-bubble">
                <RichText text={msg.text} />
              </div>
              {msg.notes && msg.notes.length > 0 && (
                <div className="msg-notes">
                  <span className="msg-notes-title">Design notes</span>
                  <ul>
                    {msg.notes.map((note, i) => (
                      <li key={i}>
                        <RichText text={note} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}

        {messages.length <= 1 && (
          <div className="suggestions">
            {suggestions.map((s) => (
              <button key={s} type="button" className="suggestion" disabled={thinking} onClick={() => onSend(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        {thinking && (
          <div className="msg msg-assistant">
            <span className="msg-avatar">
              <Icon name="spark" size={13} />
            </span>
            <div className="msg-bubble thinking" aria-label="AI is thinking">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      <form
        className="ai-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          maxLength={2000}
          placeholder="Describe what to build, or ask what a part does…"
          aria-label="Message the AI builder"
        />
        <button
          type="submit"
          className="send-btn"
          disabled={!input.trim() || thinking}
          aria-label="Send message"
          title="Send (Enter)"
        >
          <Icon name="send" size={18} />
        </button>
      </form>
    </section>
  );
}
