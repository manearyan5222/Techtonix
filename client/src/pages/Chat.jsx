import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import {
  streamAIChat,
  fetchChatSessions,
  createOrUpdateChatSession,
  deleteChatSession,
  fetchChatMessages,
  saveChatMessage,
} from '../lib/api';
import { speakText, stopSpeech, isSpeaking } from '../lib/ttsUtils';
import { exportToMarkdown, exportToPDF } from '../lib/exportUtils';
import {
  Send,
  Square,
  Sparkles,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Plus,
  Trash2,
  Edit2,
  Check,
  Download,
  FileText,
  FileCode,
  Globe,
  Bot,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';

const LANGUAGES = [
  { code: 'en', name: 'English (US)', speechLang: 'en-US' },
  { code: 'es', name: 'Spanish (Español)', speechLang: 'es-ES' },
  { code: 'fr', name: 'French (Français)', speechLang: 'fr-FR' },
  { code: 'de', name: 'German (Deutsch)', speechLang: 'de-DE' },
  { code: 'hi', name: 'Hindi (हिन्दी)', speechLang: 'hi-IN' },
  { code: 'ja', name: 'Japanese (日本語)', speechLang: 'ja-JP' },
  { code: 'zh', name: 'Mandarin (中文)', speechLang: 'zh-CN' },
];

export const Chat = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(() => `session_${Date.now()}`);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      content:
        'Hello! I am **Techtonix AI**, your civic intelligence assistant powered by Google Gemini 2.0. How can I help you today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [selectedModel, setSelectedModel] = useState('gemini-2.0-flash');
  const [voiceMode, setVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageIndex, setSpeakingMessageIndex] = useState(null);

  // Session rename state
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionTitle, setEditSessionTitle] = useState('');

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Load user chat sessions
  const loadSessions = async () => {
    if (!user) return;
    try {
      const res = await fetchChatSessions();
      if (res.success && Array.isArray(res.data)) {
        setSessions(res.data);
      }
    } catch (err) {
      console.warn('Failed to load chat sessions:', err);
    }
  };

  useEffect(() => {
    if (user) {
      loadSessions();
    }
  }, [user]);

  // Switch chat session
  const handleSelectSession = async (sessionId) => {
    if (sessionId === currentSessionId) return;
    setCurrentSessionId(sessionId);

    try {
      const res = await fetchChatMessages(sessionId);
      if (res.success && res.data && res.data.length > 0) {
        setMessages(
          res.data.map((m) => ({
            role: m.role,
            content: m.content,
          }))
        );
      } else {
        setMessages([
          {
            role: 'model',
            content: 'Loaded conversation. How can I assist you further?',
          },
        ]);
      }
    } catch (err) {
      showToast('Could not load past conversation', 'error');
    }
  };

  // Start a new conversation
  const handleNewChat = () => {
    if (isGenerating && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const newId = `session_${Date.now()}`;
    setCurrentSessionId(newId);
    setMessages([
      {
        role: 'model',
        content: 'Started a new conversation with Techtonix AI. What would you like to explore?',
      },
    ]);
  };

  // Rename session
  const handleSaveRename = async (sessionId) => {
    if (!editSessionTitle.trim()) return;
    try {
      await createOrUpdateChatSession(sessionId, editSessionTitle.trim());
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, title: editSessionTitle.trim() } : s))
      );
      setEditingSessionId(null);
      showToast('Chat renamed', 'success');
    } catch {
      showToast('Failed to rename session', 'error');
    }
  };

  // Delete session
  const handleDeleteSession = async (sessionId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;

    try {
      await deleteChatSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        handleNewChat();
      }
      showToast('Chat session deleted', 'info');
    } catch {
      showToast('Failed to delete chat session', 'error');
    }
  };

  // Browser Speech-to-text integration for input
  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      showToast('Speech recognition is not supported in this browser.', 'error');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    const currentLangObj = LANGUAGES.find((l) => l.code === selectedLanguage);
    recognition.lang = currentLangObj?.speechLang || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        showToast(
          'Microphone permission denied. Please enable mic access in your browser.',
          'error'
        );
      } else {
        showToast(`Mic error: ${event.error}`, 'error');
      }
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };

    recognition.start();
  };

  // Text to speech playback
  const handleSpeakMessage = (index, text) => {
    if (speakingMessageIndex === index) {
      stopSpeech();
      setSpeakingMessageIndex(null);
      return;
    }

    const currentLangObj = LANGUAGES.find((l) => l.code === selectedLanguage);
    setSpeakingMessageIndex(index);
    speakText(text, currentLangObj?.speechLang || 'en-US', () => {
      setSpeakingMessageIndex(null);
    });
  };

  // Stop generation
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    showToast('Generation stopped', 'info');
  };

  // Send message & Stream response
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!input.trim() || isGenerating) return;

    if (!user) {
      showToast('Please sign in or use 1-click Demo login to chat with Techtonix AI.', 'error');
      return;
    }

    const userText = input.trim();
    setInput('');

    const newMessages = [...messages, { role: 'user', content: userText }];
    setMessages(newMessages);
    setIsGenerating(true);

    // Save user message to database
    saveChatMessage({
      sessionId: currentSessionId,
      role: 'user',
      content: userText,
    }).catch(() => {});

    // Ensure session title in database
    if (sessions.findIndex((s) => s.id === currentSessionId) === -1) {
      const autoTitle = userText.slice(0, 32) + (userText.length > 32 ? '...' : '');
      createOrUpdateChatSession(currentSessionId, autoTitle)
        .then(() => loadSessions())
        .catch(() => {});
    }

    // Prepare placeholder for assistant model response
    setMessages((prev) => [...prev, { role: 'model', content: '' }]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedText = '';

    await streamAIChat({
      messages: newMessages,
      model: selectedModel,
      language: selectedLanguage,
      signal: controller.signal,
      onChunk: (chunk) => {
        accumulatedText += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === 'model') {
            updated[lastIdx] = { ...updated[lastIdx], content: accumulatedText };
          }
          return updated;
        });
      },
      onDone: () => {
        setIsGenerating(false);
        abortControllerRef.current = null;

        // Save assistant message to database
        if (accumulatedText.trim()) {
          saveChatMessage({
            sessionId: currentSessionId,
            role: 'model',
            content: accumulatedText,
          }).catch(() => {});
        }

        // Auto-read reply in voice conversation mode
        if (voiceMode && accumulatedText.trim()) {
          const currentLangObj = LANGUAGES.find((l) => l.code === selectedLanguage);
          speakText(accumulatedText, currentLangObj?.speechLang || 'en-US');
        }
      },
      onError: (err) => {
        setIsGenerating(false);
        abortControllerRef.current = null;
        showToast(err.message || 'Streaming failed', 'error');
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === 'model') {
            updated[lastIdx] = {
              ...updated[lastIdx],
              content: updated[lastIdx].content || `⚠️ Error: ${err.message}`,
            };
          }
          return updated;
        });
      },
    });
  };

  // Export handlers
  const handleExportMarkdown = () => {
    let md = `# Techtonix AI Chat Transcript\n`;
    md += `*Session ID: ${currentSessionId} | Date: ${new Date().toLocaleString()}*\n\n---\n\n`;
    messages.forEach((m) => {
      const sender = m.role === 'user' ? '👤 **You**' : '🤖 **Techtonix AI**';
      md += `${sender}:\n${m.content}\n\n---\n\n`;
    });
    exportToMarkdown(md, `techtonix-chat-${currentSessionId}.md`);
    showToast('Exported chat to Markdown', 'success');
  };

  const handleExportPDF = () => {
    let textBody = '';
    messages.forEach((m) => {
      const sender = m.role === 'user' ? 'User' : 'Techtonix AI';
      textBody += `[${sender}]:\n${m.content}\n\n`;
    });
    exportToPDF({
      title: 'Techtonix AI Conversation Transcript',
      subtitle: `Session: ${currentSessionId} • Model: ${selectedModel}`,
      content: textBody,
      filename: `techtonix-chat-${currentSessionId}.pdf`,
    });
    showToast('Exported chat to PDF', 'success');
  };

  return (
    <div
      style={{
        display: 'flex',
        height: 'calc(100vh - 120px)',
        gap: '16px',
        maxWidth: '1380px',
        margin: '0 auto',
        padding: '0 16px 16px 16px',
      }}
    >
      {/* 1. History Sidebar */}
      <div
        className="card"
        style={{
          width: sidebarOpen ? '280px' : '0px',
          padding: sidebarOpen ? '16px' : '0px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          transition: 'all 0.25s ease',
          backgroundColor: 'var(--bg-surface)',
          border: sidebarOpen ? '1px solid var(--border-subtle)' : 'none',
          opacity: sidebarOpen ? 1 : 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <button
            onClick={handleNewChat}
            className="btn btn-primary btn-sm"
            style={{ width: '100%', gap: '6px' }}
            id="btn-new-chat"
          >
            <Plus size={16} /> New Chat
          </button>
        </div>

        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            marginBottom: '8px',
          }}
        >
          Chat History
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {sessions.length === 0 ? (
            <div
              style={{
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                padding: '16px 8px',
                textAlign: 'center',
              }}
            >
              No past sessions yet.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => handleSelectSession(s.id)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm, 6px)',
                  backgroundColor:
                    s.id === currentSessionId
                      ? 'var(--accent-primary-subtle, rgba(0,82,255,0.1))'
                      : 'transparent',
                  border:
                    s.id === currentSessionId
                      ? '1px solid var(--accent-primary-border, rgba(0,82,255,0.3))'
                      : '1px solid transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.85rem',
                  color:
                    s.id === currentSessionId ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                {editingSessionId === s.id ? (
                  <div
                    style={{ display: 'flex', gap: '4px', width: '100%' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      value={editSessionTitle}
                      onChange={(e) => setEditSessionTitle(e.target.value)}
                      className="input-control"
                      style={{ fontSize: '0.78rem', padding: '2px 6px' }}
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveRename(s.id)}
                      className="btn btn-primary btn-sm"
                      style={{ padding: '2px 6px' }}
                    >
                      <Check size={12} />
                    </button>
                  </div>
                ) : (
                  <>
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                      }}
                    >
                      <MessageSquare size={13} style={{ display: 'inline', marginRight: '6px' }} />
                      {s.title || 'Conversation'}
                    </span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSessionId(s.id);
                          setEditSessionTitle(s.title || '');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                        }}
                        title="Rename"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        onClick={(e) => handleDeleteSession(s.id, e)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--rose, #ef4444)',
                          cursor: 'pointer',
                        }}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Main Chat Area */}
      <div
        className="card"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        {/* Chat Top Controls Bar */}
        <div
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="btn btn-ghost btn-sm"
              title="Toggle sidebar"
            >
              {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={16} color="var(--accent-primary)" />
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Techtonix Assistant</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Model Selector */}
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="input-control"
              style={{ fontSize: '0.8rem', padding: '4px 8px', width: 'auto' }}
            >
              <option value="gemini-2.0-flash">⚡ Gemini 2.0 Flash (Fast)</option>
              <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
              <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep)</option>
            </select>

            {/* Language Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Globe size={14} color="var(--text-muted)" />
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="input-control"
                style={{ fontSize: '0.8rem', padding: '4px 8px', width: 'auto' }}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Voice Mode Toggle */}
            <button
              onClick={() => {
                setVoiceMode(!voiceMode);
                showToast(
                  voiceMode
                    ? 'Voice conversation disabled'
                    : 'Voice conversation enabled (auto-read replies)',
                  'info'
                );
              }}
              className={`btn btn-sm ${voiceMode ? 'btn-primary' : 'btn-secondary'}`}
              title="Auto-read assistant replies out loud"
            >
              <Volume2 size={14} />
              <span>Voice Mode: {voiceMode ? 'ON' : 'OFF'}</span>
            </button>

            {/* Export Dropdown / Buttons */}
            <button
              onClick={handleExportMarkdown}
              className="btn btn-ghost btn-sm"
              title="Export as Markdown"
            >
              <FileCode size={15} /> .MD
            </button>
            <button
              onClick={handleExportPDF}
              className="btn btn-ghost btn-sm"
              title="Export as PDF"
            >
              <FileText size={15} /> .PDF
            </button>
          </div>
        </div>

        {/* Message Stream Display */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          {messages.map((msg, idx) => {
            const isModel = msg.role === 'model' || msg.role === 'assistant';
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  gap: '12px',
                  alignSelf: isModel ? 'flex-start' : 'flex-end',
                  maxWidth: '82%',
                }}
              >
                {isModel && (
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--accent-primary-subtle, rgba(0,82,255,0.15))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Bot size={18} />
                  </div>
                )}

                <div
                  style={{
                    backgroundColor: isModel
                      ? 'var(--bg-subtle, #f8fafc)'
                      : 'var(--accent-primary)',
                    color: isModel ? 'var(--text-primary)' : '#ffffff',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: isModel ? '1px solid var(--border-subtle)' : 'none',
                    fontSize: '0.925rem',
                    lineHeight: 1.6,
                    position: 'relative',
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {msg.content ? (
                    msg.content
                  ) : isGenerating && idx === messages.length - 1 ? (
                    <span
                      className="animate-pulse-subtle"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <span>Thinking with Gemini</span>
                      <span className="dot-pulse">...</span>
                    </span>
                  ) : null}

                  {/* Actions for assistant messages */}
                  {isModel && msg.content && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '6px',
                        marginTop: '8px',
                      }}
                    >
                      <button
                        onClick={() => handleSpeakMessage(idx, msg.content)}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontSize: '0.75rem', height: 'auto' }}
                        title={
                          speakingMessageIndex === idx ? 'Stop speaking' : 'Read message out loud'
                        }
                      >
                        {speakingMessageIndex === idx ? (
                          <VolumeX size={13} color="var(--rose, #ef4444)" />
                        ) : (
                          <Volume2 size={13} />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {!isModel && (
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-subtle, #e2e8f0)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <User size={18} />
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <form
            onSubmit={handleSendMessage}
            style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              className={`btn btn-secondary ${isListening ? 'btn-danger animate-pulse-subtle' : ''}`}
              title="Voice recording input"
              style={{ flexShrink: 0 }}
            >
              {isListening ? <MicOff size={18} color="#ef4444" /> : <Mic size={18} />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening to voice...'
                  : 'Ask Techtonix AI anything or dictate with mic...'
              }
              className="input-control"
              style={{ flex: 1, padding: '12px 16px' }}
              disabled={isGenerating}
            />

            {isGenerating ? (
              <button
                type="button"
                onClick={handleStopGeneration}
                className="btn btn-secondary"
                style={{
                  backgroundColor: 'var(--rose-bg, #fee2e2)',
                  color: '#dc2626',
                  borderColor: '#fca5a5',
                }}
              >
                <Square size={16} fill="#dc2626" /> Stop
              </button>
            ) : (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!input.trim()}
                style={{ padding: '12px 20px' }}
              >
                <Send size={18} />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
