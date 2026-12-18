import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthToken } from '../../api/session.js';
import {
  SUGGESTED_QUESTIONS,
  WELCOME_MESSAGE,
  findFaqMatch,
} from '../../data/helpFaq.js';
import { BrandLogo } from '../ui/BrandLogo.jsx';

function ChatBubbleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
      <path
        d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7A2.5 2.5 0 0 1 16.5 16H10l-4.2 3.3a.5.5 0 0 1-.8-.4V16h0A2.5 2.5 0 0 1 5 13.5v-7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 9.5h6M9 12.5h4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <path
        d="m4 4 8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="m3.5 10 13-6-3.2 12.5-3.3-4.2-6.5-2.3Zm6.5 2.3 6.5-8.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function createWelcomeMessages() {
  return [
    {
      id: 'welcome',
      role: 'assistant',
      text: WELCOME_MESSAGE,
      links: [],
      related: [],
    },
  ];
}

function resolveNavLinks(links = [], isSignedIn) {
  return links
    .filter((link) => !(link.guestOnly && isSignedIn))
    .map((link) => {
      if (link.authRequired && !isSignedIn) {
        return {
          label: `Sign in · ${link.label}`,
          to: '/login',
        };
      }
      return {
        label: link.label,
        to: link.to,
      };
    });
}

export function HelpChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(createWelcomeMessages);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(true);

  const token = useAuthToken();
  const isSignedIn = Boolean(token);

  const launcherRef = useRef(null);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && (messages.length > 1 || isTyping)) {
      messagesEndRef.current?.scrollIntoView?.({ behavior: 'auto', block: 'end' });
    }
  }, [open, messages, isTyping]);

  const askQuestion = (text, presetItem = null) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    const userMsg = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setShowAllSuggestions(false);
    setIsTyping(true);

    const result = presetItem
      ? findFaqMatch(presetItem.id)
      : findFaqMatch(trimmed);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delay = reducedMotion ? 20 : 220;

    timerRef.current = setTimeout(() => {
      const assistantMsg = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        text: result.matched ? result.item.answer : result.answer,
        links: result.matched ? result.item.links : result.links,
        related: result.related || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, delay);
  };

  const handleClear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsTyping(false);
    setMessages(createWelcomeMessages());
    setShowAllSuggestions(true);
    setInput('');
    inputRef.current?.focus();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    askQuestion(input);
  };

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
      {open && (
        <section
          role="dialog"
          aria-label="TechPath Assistant"
          aria-modal="false"
          className="animate-modal-in pointer-events-auto fixed inset-x-3 top-16 bottom-20 z-40 flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated shadow-[var(--shadow-elevated)] sm:static sm:mb-3 sm:h-[34rem] sm:w-[24.5rem]"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-subtle/75 px-4 py-3 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandLogo decorative size="sm" />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-ink">TechPath Assistant</h2>
                <p className="truncate text-xs text-ink-muted">Your guide to smarter learning.</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear conversation"
                className="cursor-pointer rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  launcherRef.current?.focus();
                }}
                aria-label="Close chat window"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
              >
                <CloseIcon />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div
            aria-live="polite"
            className="flex-1 space-y-3.5 overflow-y-auto bg-surface px-4 py-4"
          >
            {messages.map((message) => {
              const isUser = message.role === 'user';
              const navLinks = isUser ? [] : resolveNavLinks(message.links, isSignedIn);

              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-[var(--radius-lg)] px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs ${
                      isUser
                        ? 'bg-brand text-brand-ink'
                        : 'border border-border-subtle bg-surface-elevated text-ink'
                    }`}
                  >
                    <p className="whitespace-pre-line">{message.text}</p>

                    {navLinks.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border-subtle pt-2.5">
                        {navLinks.map((link) => (
                          <Link
                            key={`${message.id}-${link.to}-${link.label}`}
                            to={link.to}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-ink"
                          >
                            <span>{link.label}</span>
                            <span aria-hidden="true">→</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isUser && message.related?.length > 0 && (
                    <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                      {message.related.map((rel) => (
                        <button
                          key={`${message.id}-rel-${rel.id}`}
                          type="button"
                          onClick={() => askQuestion(rel.question, rel)}
                          className="cursor-pointer rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-1 text-left text-xs font-medium text-ink-muted transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand"
                        >
                          {rel.question}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div
                role="status"
                aria-label="TechPath Assistant is preparing a response"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated px-3.5 py-2.5 shadow-2xs"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                <span
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand"
                  style={{ animationDelay: '120ms' }}
                />
                <span
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand"
                  style={{ animationDelay: '240ms' }}
                />
              </div>
            )}

            {/* Suggested Questions */}
            <div className="pt-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  Suggested questions
                </p>
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSuggestions((v) => !v)}
                    className="cursor-pointer text-xs font-medium text-brand hover:underline"
                  >
                    {showAllSuggestions ? 'Hide list' : 'Show all'}
                  </button>
                )}
              </div>

              {showAllSuggestions && (
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Suggested FAQ questions">
                  {SUGGESTED_QUESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => askQuestion(item.question, item)}
                      className="cursor-pointer rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 text-left text-xs font-medium text-ink transition-all duration-150 hover:border-brand-border hover:bg-brand-soft hover:text-brand"
                    >
                      {item.question}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div ref={messagesEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border-subtle bg-surface-elevated px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about tracks, roadmaps, or resources…"
              aria-label="Ask TechPath Assistant a question"
              className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send question"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] bg-brand text-brand-ink shadow-2xs transition-all duration-150 hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SendIcon />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <div className="flex justify-end">
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'Close TechPath Assistant' : 'Open TechPath Assistant'}
          className="animate-fade-up pointer-events-auto inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-brand-border bg-brand text-brand-ink shadow-[var(--shadow-elevated)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-hover active:scale-95"
        >
          {open ? <CloseIcon /> : <ChatBubbleIcon />}
        </button>
      </div>
    </div>
  );
}
