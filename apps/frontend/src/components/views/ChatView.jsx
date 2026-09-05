import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sendChatMessage, analyzeDocument, fetchConversations, fetchSessionMessages, deleteConversation } from '../../services/api';
import { 
  Search, 
  Plus, 
  Paperclip, 
  Globe, 
  Image, 
  Code, 
  Monitor, 
  Mic, 
  Send, 
  FileText, 
  CheckCircle2, 
  Download, 
  ArrowRight,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Eye,
  BarChart3,
  FileCode,
  ZoomIn,
  ZoomOut,
  Copy,
  Check,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Trash2,
  X,
  MoreVertical,
  Pin,
  Edit2
} from 'lucide-react';

function parseInlineMarkdown(text) {
  if (!text) return text;
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  const tokens = text.split(regex);

  return tokens.map((token, i) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return <strong key={i} style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code key={i} style={{
          background: 'rgba(139, 92, 246, 0.18)',
          color: '#c084fc',
          padding: '2px 6px',
          borderRadius: '4px',
          fontSize: '0.82rem',
          fontFamily: 'var(--font-mono)',
          border: '1px solid rgba(139, 92, 246, 0.25)',
          margin: '0 2px'
        }}>
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function CodeBlockItem({ code, lang }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderHighlightedTokens = (text) => {
    const lines = text.split('\n');
    return lines.map((line, lIdx) => {
      const commentHashIdx = line.indexOf('#');
      const commentSlashIdx = line.indexOf('//');
      let commentIdx = -1;

      if (commentHashIdx !== -1 && commentSlashIdx !== -1) {
        commentIdx = Math.min(commentHashIdx, commentSlashIdx);
      } else if (commentHashIdx !== -1) {
        commentIdx = commentHashIdx;
      } else if (commentSlashIdx !== -1) {
        commentIdx = commentSlashIdx;
      }

      let codePart = line;
      let commentPart = '';

      if (commentIdx !== -1) {
        codePart = line.slice(0, commentIdx);
        commentPart = line.slice(commentIdx);
      }

      const tokenRegex = /(["'].*?["']|\b(?:def|class|import|from|as|return|if|else|elif|for|while|in|try|except|with|async|await|const|let|var|function)\b|\b\d+\b)/g;
      const tokens = codePart.split(tokenRegex);

      return (
        <div key={lIdx} style={{ minHeight: '1.4em', whiteSpace: 'pre' }}>
          {tokens.map((token, tIdx) => {
            if (!token) return null;
            if (/^["'].*?["']$/.test(token)) {
              return <span key={tIdx} style={{ color: '#34d399' }}>{token}</span>;
            }
            if (/^\b(?:def|class|import|from|as|return|if|else|elif|for|while|in|try|except|with|async|await|const|let|var|function)\b$/.test(token)) {
              return <span key={tIdx} style={{ color: '#f472b6', fontWeight: 600 }}>{token}</span>;
            }
            if (/^\b\d+\b$/.test(token)) {
              return <span key={tIdx} style={{ color: '#fbbf24' }}>{token}</span>;
            }
            return <span key={tIdx} style={{ color: '#e4e4e7' }}>{token}</span>;
          })}
          {commentPart && <span style={{ color: '#71717a', fontStyle: 'italic' }}>{commentPart}</span>}
        </div>
      );
    });
  };

  return (
    <div style={{
      margin: '14px 0',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      background: '#0d0d10',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
      maxWidth: '100%',
      boxSizing: 'border-box'
    }}>
      {/* Header Bar */}
      <div style={{
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        padding: '8px 14px',
        background: '#16161a',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{
          fontSize: '0.75rem',
          fontWeight: 600,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          textTransform: 'lowercase',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6' }}></span>
          {lang || 'code'}
        </div>
        <button
          onClick={handleCopy}
          style={{
            background: 'transparent',
            border: 'none',
            color: copied ? '#10b981' : 'var(--text-muted)',
            fontSize: '0.75rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '2px 8px',
            borderRadius: '4px',
            transition: 'all 0.15s ease'
          }}
        >
          {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
          <span>{copied ? 'Copied!' : 'Copy code'}</span>
        </button>
      </div>

      {/* Code Body */}
      <pre style={{
        padding: '16px',
        margin: 0,
        fontSize: '0.85rem',
        fontFamily: 'JetBrains Mono, Fira Code, monospace',
        overflowX: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        maxWidth: '100%',
        lineHeight: 1.6,
        background: '#0d0d10'
      }}>
        {renderHighlightedTokens(code)}
      </pre>
    </div>
  );
}

function renderFormattedMessage(text) {
  if (!text) return null;

  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts.map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const firstLineEnd = part.indexOf('\n');
      let lang = '';
      let code = part.slice(3, -3);
      if (firstLineEnd !== -1 && firstLineEnd < 25) {
        lang = part.slice(3, firstLineEnd).trim();
        code = part.slice(firstLineEnd + 1, -3);
      }
      return <CodeBlockItem key={index} code={code} lang={lang} />;
    }

    const lines = part.split('\n');
    return (
      <div key={index}>
        {lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={lineIdx} style={{ height: '6px' }} />;

          // Check if line is Markdown heading (#, ##, ###)
          const headingMatch = line.match(/^\s*#{1,6}\s+(.*)/);
          if (headingMatch) {
            const headerContent = parseInlineMarkdown(headingMatch[1]);
            return (
              <div key={lineIdx} style={{
                fontSize: '0.95rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: '10px 0 4px 0',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '4px'
              }}>
                {headerContent}
              </div>
            );
          }

          // Check if bullet list item (handles bullet characters, dashes, asterisks, and diamond bullets)
          const isBullet = /^\s*([•\-*◆]|\\u25c6)\s+(.*)/.test(line);
          if (isBullet) {
            const bulletMatch = line.match(/^\s*([•\-*◆]|\\u25c6)\s+(.*)/);
            const content = parseInlineMarkdown(bulletMatch[2]);
            return (
              <div key={lineIdx} style={{
                display: 'flex',
                gap: '10px',
                margin: '6px 0 6px 8px',
                alignItems: 'flex-start'
              }}>
                <span style={{ color: 'var(--accent-purple)', fontWeight: 700, fontSize: '0.9rem', lineHeight: '1.4' }}>•</span>
                <div style={{ flex: 1, lineHeight: '1.5' }}>{content}</div>
              </div>
            );
          }

          return (
            <div key={lineIdx} style={{ margin: '3px 0', lineHeight: '1.5' }}>
              {parseInlineMarkdown(line)}
            </div>
          );
        })}
      </div>
    );
  });
}

function SourcesSlideOverDrawer({ sourcesData, sourcesList, onClose }) {
  const [expandedGroupIdx, setExpandedGroupIdx] = useState(0);

  if (!sourcesData && (!sourcesList || sourcesList.length === 0)) return null;

  const queryGroups = sourcesData?.query_groups || [
    {
      query: "Searched web sources",
      type: "search",
      count: sourcesList?.length || 0,
      results: sourcesList || []
    }
  ];

  return (
    <>
      {/* Dark Overlay Backdrop */}
      <div 
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(3px)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease'
        }}
      />

      {/* Slide-Over Right Drawer */}
      <div style={{
        position: 'fixed',
        top: 0,
        right: 0,
        width: '420px',
        height: '100vh',
        background: '#09090b',
        borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.8)',
        animation: 'slideLeft 0.25s ease-out',
        color: '#fff',
        fontFamily: 'var(--font-sans)'
      }}>
        {/* Drawer Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '18px 22px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#0d0d11'
        }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#fff' }}>Sources</h3>
          <button 
            onClick={onClose} 
            style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', display: 'flex', padding: '4px' }}
            title="Close Drawer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Thinking Sub-Header (Screenshot 1) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e4e4e7', fontSize: '0.92rem', fontWeight: 600 }}>
            <Sparkles size={18} color="#f59e0b" />
            <span>Thinking about your request</span>
          </div>

          {/* Search Query Groups List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {queryGroups.map((group, gIdx) => {
              const isExpanded = expandedGroupIdx === gIdx;
              const isOpenedPage = group.type === 'opened_page';

              return (
                <div key={gIdx} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  
                  {/* Group Header Row (Screenshot 1) */}
                  <div 
                    onClick={() => setExpandedGroupIdx(isExpanded ? null : gIdx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      padding: '8px 4px',
                      borderRadius: '8px',
                      userSelect: 'none',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#9ca3af' }}>
                        <Globe size={14} />
                        <span>{isOpenedPage ? 'Opened page' : 'Searched web'}</span>
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', fontFamily: isOpenedPage ? 'var(--font-mono)' : 'inherit' }}>
                        {group.query}
                      </div>
                    </div>

                    {!isOpenedPage && group.count && (
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: '#9ca3af',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        background: 'rgba(255, 255, 255, 0.04)',
                        fontFamily: 'var(--font-mono)'
                      }}>
                        {group.count}
                      </span>
                    )}
                  </div>

                  {/* Expanded Rich Results Cards (Screenshot 2) */}
                  {isExpanded && group.results && group.results.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingLeft: '8px' }}>
                      {group.results.map((res, rIdx) => (
                        <a
                          key={rIdx}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '12px 14px',
                            borderRadius: '12px',
                            background: '#121216',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                            textDecoration: 'none',
                            transition: 'border-color 0.15s ease, background 0.15s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.4)'}
                          onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                        >
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f4f4f5', lineHeight: 1.4 }}>
                            {res.title}
                          </div>
                          {res.snippet && (
                            <div style={{ fontSize: '0.8rem', color: '#a1a1aa', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {res.snippet}
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                            <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justify: 'center', fontSize: '0.55rem', fontWeight: 700, color: '#fff' }}>
                              {res.domain ? res.domain[0].toUpperCase() : 'W'}
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#71717a' }}>
                              {res.domain || 'web source'}
                            </span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}

                </div>
              );
            })}
          </div>

        </div>
      </div>
    </>
  );
}

function WebSourcesBar({ sources, sourcesData, onOpenDrawer }) {
  if (!sources || !Array.isArray(sources) || sources.length === 0) return null;

  return (
    <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {/* Sources Capsule Pill (ChatGPT / Grok style) */}
      <div 
        onClick={() => onOpenDrawer(sourcesData, sources)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '5px 14px',
          borderRadius: '20px',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          userSelect: 'none',
          maxWidth: 'fit-content'
        }}
        className="glass-card"
        title="Click to open Sources drawer"
      >
        {/* Favicons / domain dots stack */}
        <div style={{ display: 'flex', alignItems: 'center', marginLeft: '-2px' }}>
          {sources.slice(0, 3).map((s, idx) => (
            <div 
              key={idx}
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: idx === 0 ? '#10b981' : idx === 1 ? '#3b82f6' : '#8b5cf6',
                border: '2px solid #121215',
                marginLeft: idx > 0 ? '-6px' : '0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.6rem',
                fontWeight: 700,
                color: '#fff',
                flexShrink: 0
              }}
            >
              {s.domain ? s.domain[0].toUpperCase() : 'W'}
            </div>
          ))}
        </div>

        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Globe size={13} />
          {sources.length} {sources.length === 1 ? 'source' : 'sources'}
        </span>
      </div>
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, Suraj ☀️";
  if (hour < 18) return "Good afternoon, Suraj 🚀";
  return "Good evening, Suraj 👋";
}

export default function ChatView() {
  const { accentId, themeMode } = useTheme();

  const [activeConvId, setActiveConvId] = useState(() => {
    return localStorage.getItem('reteh_active_conv_id') || 'new';
  });
  const [inputMsg, setInputMsg] = useState('');
  const [selectedModel, setSelectedModel] = useState('NVIDIA Nemotron 3.5 Lightning');
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  
  // Action Icon States
  const [webSearchActive, setWebSearchActive] = useState(false);
  const [activeSourcesDrawer, setActiveSourcesDrawer] = useState(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [attachActive, setAttachActive] = useState(false);
  const [screenAnalyzeActive, setScreenAnalyzeActive] = useState(false);

  // Sidebars collapse states
  const [isHistoryCollapsed, setIsHistoryCollapsed] = useState(() => {
    return localStorage.getItem('reteh_chat_history_collapsed') === 'true';
  });
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('reteh_chat_history_collapsed', isHistoryCollapsed);
  }, [isHistoryCollapsed]);

  useEffect(() => {
    const pendingRaw = localStorage.getItem('reteh_pending_action');
    if (pendingRaw) {
      try {
        const actionState = JSON.parse(pendingRaw);
        localStorage.removeItem('reteh_pending_action');
        if (actionState.mode === 'screen_analyze') {
          setScreenAnalyzeActive(true);
          setInputMsg("RETEH, please analyze my current screen and assist with any visual elements or code errors.");
        } else if (actionState.mode === 'deep_research') {
          setWebSearchActive(true);
          setInputMsg("What are the top AI technology trends in 2026?");
        }
      } catch (e) {}
    }
  }, []);

  // Active document and tab state
  const [activeDocId, setActiveDocId] = useState(null);
  const [docTab, setDocTab] = useState('preview'); // 'preview' | 'analysis' | 'text'
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copied, setCopied] = useState(false);

  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [documents, setDocuments] = useState({});
  const [isThinking, setIsThinking] = useState(false);
  const [queuedMessages, setQueuedMessages] = useState([]);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [copiedUserMsgId, setCopiedUserMsgId] = useState(null);

  const handleCopyUserMsg = (msgId, text) => {
    navigator.clipboard.writeText(text);
    setCopiedUserMsgId(msgId);
    setTimeout(() => setCopiedUserMsgId(null), 2000);
  };

  const handleSaveEditedUserMsg = async (msgId) => {
    if (!editingText.trim()) return;
    const newText = editingText.trim();
    setEditingMsgId(null);

    const currentMsgs = Array.isArray(messages) ? messages : [];
    const msgIndex = currentMsgs.findIndex(m => m.id === msgId);
    let targetMsg = null;
    let pairedAiMsgId = null;
    let currentAiText = '';

    if (msgIndex !== -1) {
      targetMsg = currentMsgs[msgIndex];
      const nextMsg = currentMsgs[msgIndex + 1];
      if (nextMsg && (nextMsg.sender === 'ai' || nextMsg.role === 'ai' || nextMsg.role === 'assistant')) {
        pairedAiMsgId = nextMsg.id;
        currentAiText = nextMsg.text;
      }
    }

    if (!targetMsg) return;

    const versions = Array.isArray(targetMsg.versions) ? [...targetMsg.versions] : [targetMsg.text];
    const aiResponses = Array.isArray(targetMsg.aiResponses) ? [...targetMsg.aiResponses] : (currentAiText ? [currentAiText] : []);

    versions.push(newText);
    const newVersionIndex = versions.length - 1;

    setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
      if (m.id === msgId) {
        return {
          ...m,
          text: newText,
          versions: versions,
          activeVersionIndex: newVersionIndex,
          pairedAiMsgId: pairedAiMsgId,
          aiResponses: aiResponses
        };
      }
      return m;
    }));

    setIsThinking(true);
    const targetConvId = (activeConvId === 'new' || !activeConvId) ? `session_${Date.now()}` : activeConvId;

    try {
      const apiRes = await sendChatMessage(newText, targetConvId);
      const newAiText = apiRes && apiRes.response ? apiRes.response : (apiRes && apiRes.message ? apiRes.message : "Response received from RETEH backend.");
      const updatedAiResponses = [...aiResponses, newAiText];

      setMessages(prev => {
        const list = Array.isArray(prev) ? prev : [];
        return list.map(m => {
          if (m.id === msgId) {
            return {
              ...m,
              aiResponses: updatedAiResponses
            };
          }
          if (m.id === pairedAiMsgId) {
            return {
              ...m,
              text: newAiText
            };
          }
          return m;
        });
      });

      if (!pairedAiMsgId) {
        const newAiMsg = {
          id: Date.now() + 1,
          sender: 'ai',
          text: newAiText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...(Array.isArray(prev) ? prev : []), newAiMsg]);
      }

      const res = await fetchConversations();
      if (res && Array.isArray(res.conversations)) {
        setConversations(res.conversations);
      }
    } catch (err) {
      console.error("Error sending edited message:", err);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSwitchUserMsgVersion = (userMsgId, newIndex) => {
    setMessages(prev => {
      const list = Array.isArray(prev) ? prev : [];
      const userMsg = list.find(m => m.id === userMsgId);
      if (!userMsg || !userMsg.versions || !userMsg.versions[newIndex]) return list;

      const targetText = userMsg.versions[newIndex];
      const targetAiText = userMsg.aiResponses && userMsg.aiResponses[newIndex] ? userMsg.aiResponses[newIndex] : null;

      return list.map(m => {
        if (m.id === userMsgId) {
          return {
            ...m,
            text: targetText,
            activeVersionIndex: newIndex
          };
        }
        if (m.id === userMsg.pairedAiMsgId && targetAiText) {
          return {
            ...m,
            text: targetAiText
          };
        }
        return m;
      });
    });
  };

  const isSendingRef = useRef(false);
  const messagesEndRef = useRef(null);
  const [historySearchQuery, setHistorySearchQuery] = useState('');

  // Auto-scroll to bottom whenever new messages arrive or thinking status changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const selectConversation = (id, userClick = false) => {
    if (userClick) {
      isSendingRef.current = false;
    }
    setActiveConvId(id);
    localStorage.setItem('reteh_active_conv_id', id);
  };

  useEffect(() => {
    async function loadConversations() {
      try {
        const res = await fetchConversations();
        if (res && Array.isArray(res.conversations)) {
          setConversations(res.conversations);
        } else {
          setConversations([]);
        }
      } catch (err) {
        console.error("Error fetching conversations:", err);
        setConversations([]);
      }
    }
    loadConversations();
  }, []);

  useEffect(() => {
    async function loadMessages() {
      if (!activeConvId || activeConvId === 'new') {
        setMessages([]);
        return;
      }
      // Skip wiping current state when a new chat message send is in progress
      if (isSendingRef.current) return;

      try {
        const res = await fetchSessionMessages(activeConvId);
        if (res && Array.isArray(res.messages) && res.messages.length > 0) {
          setMessages(res.messages);
        }
      } catch (err) {
        console.error("Error fetching messages:", err);
      }
    }
    loadMessages();
  }, [activeConvId]);

  const [openMenuConvId, setOpenMenuConvId] = useState(null);

  const togglePinConversation = (convId, e) => {
    e?.stopPropagation();
    setConversations(prev => (Array.isArray(prev) ? prev : []).map(c => {
      if (c && c.id === convId) {
        return { ...c, isPinned: !c.isPinned };
      }
      return c;
    }));
    setOpenMenuConvId(null);
  };

  const [editingConvId, setEditingConvId] = useState(null);
  const [editTitleText, setEditTitleText] = useState('');

  const startRenameConversation = (conv, e) => {
    e?.stopPropagation();
    setEditingConvId(conv.id);
    setEditTitleText(conv.title || '');
    setOpenMenuConvId(null);
  };

  const saveInlineRename = (convId) => {
    if (editTitleText.trim()) {
      setConversations(prev => (Array.isArray(prev) ? prev : []).map(c => {
        if (c && c.id === convId) {
          return { ...c, title: editTitleText.trim() };
        }
        return c;
      }));
    }
    setEditingConvId(null);
  };

  const [deletingConvTarget, setDeletingConvTarget] = useState(null);

  const requestDeleteConversation = (convId, e) => {
    e?.stopPropagation();
    setOpenMenuConvId(null);
    setDeletingConvTarget(convId);
  };

  const confirmDeleteConversation = async () => {
    if (!deletingConvTarget) return;
    const convId = deletingConvTarget;
    setDeletingConvTarget(null);

    await deleteConversation(convId);
    setConversations(prev => (Array.isArray(prev) ? prev : []).filter(c => c && c.id !== convId));
    if (activeConvId === convId) {
      const remaining = (Array.isArray(conversations) ? conversations : []).filter(c => c && c.id !== convId);
      if (remaining.length > 0) {
        selectConversation(remaining[0].id);
      } else {
        selectConversation('new');
        setMessages([]);
      }
    }
  };

  const currentDoc = activeDocId && documents && documents[activeDocId] ? documents[activeDocId] : null;

  const fileInputRef = useRef(null);
  const heroInputRef = useRef(null);
  const bottomInputRef = useRef(null);
  const [attachedFile, setAttachedFile] = useState(null);

  const focusChatInput = () => {
    setTimeout(() => {
      if (messages.length === 0) {
        heroInputRef.current?.focus();
      } else {
        bottomInputRef.current?.focus();
      }
    }, 50);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const fileId = `doc_${Date.now()}`;
    const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);

    if (isImg) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const dataUrl = evt.target.result;
        setAttachedFile({
          id: fileId,
          name: file.name,
          size: `${(file.size / 1024).toFixed(1)} KB`,
          type: file.type || 'Image',
          isImage: true,
          dataUrl: dataUrl,
          rawText: `[Image File: ${file.name}]`
        });
        focusChatInput();
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const result = evt.target.result;
        const cleanText = typeof result === 'string'
          ? result.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
          : `[Document: ${file.name}]`;

        setAttachedFile({
          id: fileId,
          name: file.name,
          size: `${(file.size / 1024).toFixed(1)} KB`,
          type: file.type || 'Document',
          isImage: false,
          rawText: cleanText.slice(0, 8000)
        });
        focusChatInput();
      };
      reader.readAsText(file);
    }
  };

  const processQueuedItem = (queuedItem) => {
    if (!queuedItem) return;
    setInputMsg(queuedItem.text);
    if (queuedItem.attachment) {
      setAttachedFile(queuedItem.attachment);
    }
    setTimeout(() => {
      handleSend();
    }, 50);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    if (!inputMsg.trim() && !attachedFile) return;

    // If AI is currently thinking/processing, put the message into queue!
    if (isThinking) {
      const currentAttachment = attachedFile;
      setAttachedFile(null);
      const promptText = inputMsg.trim() || (currentAttachment ? `Please analyze the attached file: ${currentAttachment.name}` : '');
      const queuedItem = {
        id: `queue_${Date.now()}`,
        text: promptText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        attachment: currentAttachment
      };
      setQueuedMessages(prev => [...(Array.isArray(prev) ? prev : []), queuedItem]);
      setInputMsg('');
      return;
    }

    isSendingRef.current = true;
    const targetConvId = (activeConvId === 'new' || !activeConvId) ? `session_${Date.now()}` : activeConvId;
    if (activeConvId !== targetConvId) {
      selectConversation(targetConvId);
    }

    const currentAttachment = attachedFile;
    setAttachedFile(null);

    const promptText = inputMsg.trim() || (currentAttachment ? `Please analyze the attached file: ${currentAttachment.name}` : '');
    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: promptText,
      time: userTime,
      attachment: currentAttachment
    };

    if (currentAttachment) {
      setDocuments(prev => ({
        ...(prev || {}),
        [currentAttachment.id]: {
          id: currentAttachment.id,
          name: currentAttachment.name,
          size: currentAttachment.size,
          type: currentAttachment.type,
          rawText: currentAttachment.rawText,
          score: '94/100',
          sections: [
            { title: 'Document Summary', content: `File "${currentAttachment.name}" (${currentAttachment.size}) uploaded successfully into RETEH workspace.` },
            { title: 'Content Preview', content: currentAttachment.rawText.slice(0, 1000) }
          ]
        }
      }));
    }

    setMessages(prev => [...(Array.isArray(prev) ? prev : []), userMessage]);
    setInputMsg('');
    setIsThinking(true);

    try {
      const isImg = currentAttachment && currentAttachment.isImage;
      let fullPrompt = currentAttachment
        ? (isImg
            ? `${promptText}\n\n[Attached Image: ${currentAttachment.name}]`
            : `${promptText}\n\n[Attached File: ${currentAttachment.name}]\n${currentAttachment.rawText.slice(0, 4000)}`)
        : promptText;

      if (webSearchActive) {
        fullPrompt = `${fullPrompt}\n\n[Web Search Mode Enabled: Please search the web and provide real-time, live factual information.]`;
      }

      const imageDataPayload = isImg ? currentAttachment.dataUrl : null;
      const apiRes = await sendChatMessage(fullPrompt, targetConvId, null, null, imageDataPayload);

      const aiMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: apiRes && apiRes.response ? apiRes.response : (apiRes && apiRes.message ? apiRes.message : "Response received from RETEH backend."),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: apiRes && apiRes.sources && Array.isArray(apiRes.sources) && apiRes.sources.length > 0 ? apiRes.sources : null,
        sourcesData: apiRes && apiRes.sources_data ? apiRes.sources_data : null
      };

      setMessages(prev => [...(Array.isArray(prev) ? prev : []), aiMessage]);

      // Refresh conversation list from backend
      const res = await fetchConversations();
      if (res && Array.isArray(res.conversations)) {
        setConversations(res.conversations);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setIsThinking(false);
      isSendingRef.current = false;
    }
  };

  const copyRawText = () => {
    if (!currentDoc || !currentDoc.rawText) return;
    navigator.clipboard.writeText(currentDoc.rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeConv = (Array.isArray(conversations) ? conversations : []).find(c => c && c.id === activeConvId) || { title: 'New Conversation' };

  return (
    <div style={{ flex: 1, display: 'flex', height: '100%', overflow: 'hidden' }}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        accept=".pdf,.doc,.docx,.txt,.csv,.json,.py,.js,.png,.jpg,.md,.html"
      />
      
      {/* Left Chat Conversations Sidebar (Collapsible) */}
      <div style={{
        width: isHistoryCollapsed ? '0px' : '300px',
        minWidth: isHistoryCollapsed ? '0px' : '300px',
        opacity: isHistoryCollapsed ? 0 : 1,
        pointerEvents: isHistoryCollapsed ? 'none' : 'auto',
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: isHistoryCollapsed ? 'none' : '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        padding: isHistoryCollapsed ? '0px' : '16px',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden',
        zIndex: 2
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>Chat History</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button 
              onClick={() => {
                selectConversation('new');
                setMessages([]);
              }}
              className="btn btn-primary" 
              style={{ padding: '6px 10px', fontSize: '0.8rem' }}
            >
              <Plus size={14} /> New
            </button>
            <button 
              onClick={() => setIsHistoryCollapsed(true)} 
              className="btn-icon" 
              title="Collapse Chat History"
              style={{ padding: '6px' }}
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          background: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '16px'
        }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={historySearchQuery}
            onChange={(e) => setHistorySearchQuery(e.target.value)}
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.8rem', width: '100%' }}
          />
          {historySearchQuery && (
            <button
              onClick={() => setHistorySearchQuery('')}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Conversations List */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!conversations || conversations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 12px', color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.5 }}>
              No past conversations.<br />Click <strong>+ New</strong> to start a new session.
            </div>
          ) : (
            ['Today', 'Yesterday', 'Previous 7 Days'].map(groupName => {
              const groupItems = (conversations || [])
                .filter(c => c && (c.group === groupName || (groupName === 'Today' && !c.group)))
                .filter(c => !historySearchQuery.trim() || (c.title && c.title.toLowerCase().includes(historySearchQuery.toLowerCase())));
              if (!groupItems.length) return null;
              return (
                <div key={groupName}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
                    {groupName}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {groupItems.map(c => {
                      const isActive = activeConvId === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => selectConversation(c.id, true)}
                          className={`chat-history-item ${openMenuConvId === c.id ? 'menu-active' : ''}`}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 'var(--radius-md)',
                            background: isActive ? 'var(--accent-gradient)' : 'transparent',
                            border: isActive ? 'none' : '1px solid transparent',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            {editingConvId === c.id ? (
                              <input
                                type="text"
                                value={editTitleText}
                                onChange={(e) => setEditTitleText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveInlineRename(c.id);
                                  if (e.key === 'Escape') setEditingConvId(null);
                                }}
                                onBlur={() => saveInlineRename(c.id)}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                                style={{
                                  background: 'rgba(0, 0, 0, 0.5)',
                                  border: '1px solid var(--accent-purple)',
                                  borderRadius: '4px',
                                  color: '#ffffff',
                                  fontSize: '0.85rem',
                                  padding: '2px 6px',
                                  outline: 'none',
                                  width: '100%',
                                  fontWeight: 600,
                                  fontFamily: 'inherit'
                                }}
                              />
                            ) : (
                              <span style={{ fontWeight: isActive ? 600 : 500, fontSize: '0.85rem', color: isActive ? (accentId === 'mono' ? '#18181b' : '#ffffff') : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, paddingRight: '6px' }}>
                                {c.title}
                              </span>
                            )}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', position: 'relative' }}>
                              {c.isPinned && <Pin size={11} color="#c084fc" title="Pinned Chat" />}
                              
                              <div className="history-actions">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenuConvId(openMenuConvId === c.id ? null : c.id);
                                  }}
                                  title="Chat Options"
                                  className="capsule-icon-btn"
                                  style={{
                                    padding: '2px 4px',
                                    color: isActive ? '#ffffff' : 'var(--text-muted)'
                                  }}
                                >
                                  <MoreVertical size={14} />
                                </button>
                              </div>

                              {openMenuConvId === c.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: '22px',
                                    zIndex: 999,
                                    background: '#16161a',
                                    border: '1px solid var(--border-glow)',
                                    borderRadius: '8px',
                                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.8)',
                                    padding: '4px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    minWidth: '125px'
                                  }}
                                >
                                  <button
                                    onClick={(e) => togglePinConversation(c.id, e)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      padding: '7px 10px',
                                      background: 'transparent',
                                      border: 'none',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.78rem',
                                      cursor: 'pointer',
                                      borderRadius: '4px',
                                      textAlign: 'left'
                                    }}
                                  >
                                    <Pin size={13} color={c.isPinned ? '#c084fc' : 'var(--text-muted)'} />
                                    <span>{c.isPinned ? 'Unpin' : 'Pin'}</span>
                                  </button>
                                  <button
                                    onClick={(e) => startRenameConversation(c, e)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      padding: '7px 10px',
                                      background: 'transparent',
                                      border: 'none',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.78rem',
                                      cursor: 'pointer',
                                      borderRadius: '4px',
                                      textAlign: 'left'
                                    }}
                                  >
                                    <Edit2 size={13} color="var(--text-muted)" />
                                    <span>Rename</span>
                                  </button>
                                  <button
                                    onClick={(e) => requestDeleteConversation(c.id, e)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      padding: '7px 10px',
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#f87171',
                                      fontSize: '0.78rem',
                                      cursor: 'pointer',
                                      borderRadius: '4px',
                                      textAlign: 'left'
                                    }}
                                  >
                                    <Trash2 size={13} color="#f87171" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: isActive ? (accentId === 'mono' ? '#27272a' : 'rgba(255, 255, 255, 0.8)') : 'var(--text-muted)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {c.preview}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Center Main Chat Conversation Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-dark)', minWidth: 0, position: 'relative' }}>
        
        {/* Floating Expand Sidebar Button when History is Collapsed */}
        {isHistoryCollapsed && (
          <button 
            onClick={() => setIsHistoryCollapsed(false)} 
            className="btn-icon" 
            title="Expand Chat History"
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              zIndex: 30,
              padding: '8px',
              borderRadius: '50%',
              background: 'rgba(18, 18, 22, 0.85)',
              border: '1px solid var(--border-glow)',
              boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
            }}
          >
            <PanelLeftOpen size={18} />
          </button>
        )}

        {/* Chat Feed */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {messages.length === 0 && !isThinking ? (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '840px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', position: 'relative', padding: '20px' }}>
              <div className="ambient-hero-glow" />
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.2rem', fontWeight: 700, boxShadow: 'var(--shadow-glow)', marginBottom: '8px' }}>
                  RETEH
                </div>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                  {getGreeting()}
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  What would you like RETEH to assist you with today?
                </p>
              </div>

              {/* Single-Row Central Floating Input Capsule */}
              <form
                onSubmit={handleSend}
                className="floating-input-capsule"
                style={{
                  width: '100%',
                  padding: '6px 10px 6px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderRadius: '9999px',
                  background: 'rgba(18, 18, 22, 0.85)',
                  border: '1px solid var(--border-glow)',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(139, 92, 246, 0.15)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.blur();
                      fileInputRef.current?.click();
                    }}
                    className={`capsule-icon-btn ${attachedFile ? 'active' : ''}`}
                    title="Attach File"
                  >
                    <Paperclip size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWebSearchActive(!webSearchActive)}
                    className={`capsule-icon-btn ${webSearchActive ? 'active' : ''}`}
                    title="Web Search"
                  >
                    <Globe size={18} />
                  </button>
                </div>

                {webSearchActive && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    background: 'rgba(59, 130, 246, 0.18)',
                    border: '1px solid rgba(59, 130, 246, 0.4)',
                    color: '#60a5fa',
                    fontSize: '0.8rem',
                    flexShrink: 0
                  }}>
                    <Globe size={13} />
                    <span>Web Search On</span>
                    <button
                      type="button"
                      onClick={() => setWebSearchActive(false)}
                      style={{ background: 'transparent', border: 'none', color: '#60a5fa', cursor: 'pointer', display: 'flex', padding: 0 }}
                      title="Turn off Web Search"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                {attachedFile && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    background: 'rgba(139, 92, 246, 0.18)',
                    border: '1px solid rgba(139, 92, 246, 0.4)',
                    color: '#c084fc',
                    fontSize: '0.8rem',
                    flexShrink: 0
                  }}>
                    <FileText size={13} />
                    <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {attachedFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      style={{ background: 'transparent', border: 'none', color: '#c084fc', cursor: 'pointer', display: 'flex', padding: 0 }}
                      title="Remove Attachment"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                <input
                  ref={heroInputRef}
                  type="text"
                  placeholder="Ask RETEH anything..."
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: 'var(--text-primary)',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    padding: '6px 8px'
                  }}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => setVoiceActive(!voiceActive)}
                    className={`capsule-icon-btn ${voiceActive ? 'active' : ''}`}
                    title="Voice Input"
                  >
                    <Mic size={18} />
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                    title="Send Message"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div style={{ width: '100%', maxWidth: '840px', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '28px', flex: 1 }}>
              {messages.map(msg => {
                const isUser = msg.sender === 'user' || msg.role === 'user';
                return (
                  <div 
                    key={msg.id} 
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isUser ? 'flex-end' : 'flex-start',
                      width: '100%',
                      gap: '8px'
                    }}
                  >
                    {isUser ? (
                      editingMsgId === msg.id ? (
                        <div style={{ width: '100%', maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSaveEditedUserMsg(msg.id);
                              } else if (e.key === 'Escape') {
                                setEditingMsgId(null);
                              }
                            }}
                            style={{
                              width: '100%',
                              minHeight: '70px',
                              padding: '10px 14px',
                              borderRadius: '16px',
                              background: 'rgba(18, 18, 22, 0.95)',
                              border: '1px solid var(--accent-indigo)',
                              color: 'var(--text-primary)',
                              fontFamily: 'inherit',
                              fontSize: '0.95rem',
                              outline: 'none',
                              resize: 'vertical'
                            }}
                            autoFocus
                          />
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              style={{
                                padding: '5px 12px',
                                borderRadius: '8px',
                                fontSize: '0.78rem',
                                background: 'rgba(255, 255, 255, 0.08)',
                                color: 'var(--text-muted)',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer',
                                fontWeight: 500
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedUserMsg(msg.id)}
                              className="btn btn-primary"
                              style={{
                                padding: '5px 14px',
                                borderRadius: '8px',
                                fontSize: '0.78rem',
                                fontWeight: 600
                              }}
                            >
                              Save & Submit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="user-msg-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexDirection: 'row-reverse', maxWidth: '80%' }}>
                          <div style={{
                            padding: '10px 18px',
                            borderRadius: '20px',
                            background: 'var(--accent-gradient)',
                            color: accentId === 'mono' ? '#18181b' : '#ffffff',
                            fontSize: '0.95rem',
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)'
                          }}>
                            {renderFormattedMessage(msg.text)}
                          </div>

                          <div className="user-msg-actions" style={{ display: 'flex', alignItems: 'center', gap: '4px', opacity: (msg.versions && msg.versions.length > 1) ? 1 : 0, transition: 'opacity 0.15s ease' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditingText(msg.text);
                              }}
                              title="Edit message"
                              style={{
                                padding: '5px',
                                borderRadius: '6px',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                            >
                              <Edit2 size={13} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyUserMsg(msg.id, msg.text)}
                              title="Copy message"
                              style={{
                                padding: '5px',
                                borderRadius: '6px',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                            >
                              {copiedUserMsgId === msg.id ? <Check size={13} color="#4ade80" /> : <Copy size={13} />}
                            </button>

                            {msg.versions && msg.versions.length > 1 && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginLeft: '4px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '6px', padding: '2px 4px', border: '1px solid var(--border-color)' }}>
                                <button
                                  type="button"
                                  disabled={(msg.activeVersionIndex || 0) <= 0}
                                  onClick={() => handleSwitchUserMsgVersion(msg.id, (msg.activeVersionIndex || 0) - 1)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: (msg.activeVersionIndex || 0) > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                                    cursor: (msg.activeVersionIndex || 0) > 0 ? 'pointer' : 'default',
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '2px',
                                    opacity: (msg.activeVersionIndex || 0) > 0 ? 1 : 0.3
                                  }}
                                  title="Previous generation"
                                >
                                  <ChevronLeft size={14} />
                                </button>

                                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, padding: '0 4px', userSelect: 'none' }}>
                                  {(msg.activeVersionIndex !== undefined ? msg.activeVersionIndex : msg.versions.length - 1) + 1} / {msg.versions.length}
                                </span>

                                <button
                                  type="button"
                                  disabled={(msg.activeVersionIndex || 0) >= msg.versions.length - 1}
                                  onClick={() => handleSwitchUserMsgVersion(msg.id, (msg.activeVersionIndex || 0) + 1)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: (msg.activeVersionIndex || 0) < msg.versions.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)',
                                    cursor: (msg.activeVersionIndex || 0) < msg.versions.length - 1 ? 'pointer' : 'default',
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '2px',
                                    opacity: (msg.activeVersionIndex || 0) < msg.versions.length - 1 ? 1 : 0.3
                                  }}
                                  title="Next generation"
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    ) : (
                      <div style={{ display: 'flex', gap: '14px', width: '100%', alignItems: 'flex-start' }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'var(--accent-gradient)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          color: accentId === 'mono' ? '#18181b' : '#ffffff',
                          boxShadow: 'var(--shadow-glow)',
                          flexShrink: 0,
                          marginTop: '2px'
                        }}>
                          RETEH
                        </div>
                        <div style={{
                          flex: 1,
                          minWidth: 0,
                          maxWidth: '100%',
                          fontSize: '0.96rem',
                          lineHeight: 1.6,
                          color: 'var(--text-primary)',
                          wordBreak: 'break-word',
                          overflowWrap: 'break-word'
                        }}>
                          {renderFormattedMessage(msg.text)}

                          {/* Web Sources Capsule Bar & Cited Drawer */}
                          {msg.sources && msg.sources.length > 0 && (
                            <WebSourcesBar 
                              sources={msg.sources} 
                              sourcesData={msg.sourcesData}
                              onOpenDrawer={(data, list) => setActiveSourcesDrawer({ data, list })}
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {/* Attachment if present - Image thumbnail or Document Card */}
                    {msg.attachment && (
                      msg.attachment.isImage && msg.attachment.dataUrl ? (
                        <div style={{ marginTop: '4px' }}>
                          <img
                            src={msg.attachment.dataUrl}
                            alt={msg.attachment.name}
                            style={{
                              maxWidth: '320px',
                              maxHeight: '220px',
                              borderRadius: '12px',
                              border: '1px solid var(--border-glow)',
                              objectFit: 'cover',
                              cursor: 'pointer',
                              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
                            }}
                            onClick={() => window.open(msg.attachment.dataUrl, '_blank')}
                            title="Click to view full resolution"
                          />
                        </div>
                      ) : (
                        <div 
                          onClick={() => {
                            setActiveDocId(msg.attachment.id || 'doc-1');
                            setIsDocSidebarOpen(true);
                          }}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 'var(--radius-md)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            border: '1px solid var(--border-glow)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            width: '100%',
                            maxWidth: '320px',
                            boxSizing: 'border-box',
                            cursor: 'pointer',
                            transition: 'transform 0.15s ease, background 0.15s ease'
                          }}
                          className="glass-card"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                            <div style={{ padding: '8px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)', flexShrink: 0 }}>
                              <FileText size={18} />
                            </div>
                            <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                              <div style={{ fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={msg.attachment.name}>
                                {msg.attachment.name}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {msg.attachment.size} • Click to inspect
                              </div>
                            </div>
                          </div>
                          <button className="btn-icon" title="Inspect Document" style={{ flexShrink: 0 }}><Eye size={16} color="var(--accent-primary)" /></button>
                        </div>
                      )
                    )}

                    {/* Report Card if present */}
                    {msg.reportCard && (
                      <div className="glass-card" style={{ padding: '16px', width: '380px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Overall Score</span>
                          <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>{msg.reportCard.score}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Strengths</span>
                          <span className="badge badge-green">{msg.reportCard.strengths}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Improvements</span>
                          <span className="badge badge-amber">{msg.reportCard.improvements}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Missing Keywords</span>
                          <span className="badge badge-purple">{msg.reportCard.missingKeywords}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ATS Checklist</span>
                          <span className="badge badge-green">{msg.reportCard.atsStatus}</span>
                        </div>
                        <button 
                          onClick={() => {
                            setActiveDocId(msg.reportCard.docId);
                            setDocTab('analysis');
                            setIsDocSidebarOpen(true);
                          }}
                          className="btn btn-primary" 
                          style={{ width: '100%', marginTop: '6px', justifyContent: 'space-between' }}
                        >
                          <span>Open Document Inspector</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {isThinking && (
                <div style={{ display: 'flex', gap: '14px', width: '100%', alignItems: 'flex-start', margin: '8px 0' }}>
                  <div className="beeping-ring" style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'var(--accent-gradient)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    color: accentId === 'mono' ? '#18181b' : '#ffffff',
                    boxShadow: 'var(--shadow-glow)',
                    flexShrink: 0,
                    marginTop: '2px'
                  }}>
                    RETEH
                  </div>
                  <div style={{
                    padding: '10px 18px',
                    borderRadius: '20px',
                    background: webSearchActive ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.05)',
                    border: webSearchActive ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid var(--border-glow)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    {webSearchActive ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa' }}>
                        <Globe size={16} />
                        <span className="thinking-shimmer" style={{ fontSize: '0.9rem', color: '#60a5fa' }}>
                          Searching live web sources for latest data...
                        </span>
                      </div>
                    ) : (
                      <span className="thinking-shimmer" style={{ fontSize: '0.9rem' }}>RETEH is thinking</span>
                    )}
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                      <span className="thinking-dot" style={{ background: webSearchActive ? '#60a5fa' : undefined }}></span>
                      <span className="thinking-dot" style={{ background: webSearchActive ? '#60a5fa' : undefined }}></span>
                      <span className="thinking-dot" style={{ background: webSearchActive ? '#60a5fa' : undefined }}></span>
                    </div>
                  </div>
                </div>
              )}

              {/* Queued Messages List (Inline Start/Discard Controls) */}
              {queuedMessages && queuedMessages.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', margin: '12px 0' }}>
                  {queuedMessages.map(qMsg => (
                    <div 
                      key={qMsg.id} 
                      style={{
                        padding: '10px 16px',
                        borderRadius: '16px',
                        background: 'rgba(245, 158, 11, 0.08)',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                        <span className="badge badge-amber" style={{ fontSize: '0.7rem', flexShrink: 0 }}>
                          ⏳ Queued
                        </span>
                        <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          "{qMsg.text}"
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        {!isThinking ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setQueuedMessages(prev => (Array.isArray(prev) ? prev : []).filter(m => m.id !== qMsg.id))}
                              style={{
                                padding: '5px 12px',
                                borderRadius: '8px',
                                fontSize: '0.78rem',
                                background: 'rgba(255, 255, 255, 0.08)',
                                color: 'var(--text-muted)',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer',
                                fontWeight: 500
                              }}
                            >
                              Discard
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setQueuedMessages(prev => (Array.isArray(prev) ? prev : []).filter(m => m.id !== qMsg.id));
                                processQueuedItem(qMsg);
                              }}
                              className="btn btn-primary"
                              style={{
                                padding: '5px 14px',
                                borderRadius: '8px',
                                fontSize: '0.78rem',
                                fontWeight: 600
                              }}
                            >
                              Start
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setQueuedMessages(prev => (Array.isArray(prev) ? prev : []).filter(m => m.id !== qMsg.id))}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
                            title="Cancel queued message"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Bottom Input Area (Visible during Active Conversation) */}
        {(messages.length > 0 || isThinking) && (
          <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'center' }}>
            <form
              onSubmit={handleSend}
              className="floating-input-capsule"
              style={{
                width: '100%',
                maxWidth: '840px',
                padding: '6px 10px 6px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '9999px',
                background: 'rgba(18, 18, 22, 0.85)',
                border: '1px solid var(--border-glow)',
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(139, 92, 246, 0.15)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.blur();
                    fileInputRef.current?.click();
                  }}
                  className={`capsule-icon-btn ${attachedFile ? 'active' : ''}`}
                  title="Attach File"
                >
                  <Paperclip size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setWebSearchActive(!webSearchActive)}
                  className={`capsule-icon-btn ${webSearchActive ? 'active' : ''}`}
                  title="Web Search"
                >
                  <Globe size={18} />
                </button>
              </div>

              {webSearchActive && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  background: 'rgba(59, 130, 246, 0.18)',
                  border: '1px solid rgba(59, 130, 246, 0.4)',
                  color: '#60a5fa',
                  fontSize: '0.8rem',
                  flexShrink: 0
                }}>
                  <Globe size={13} />
                  <span>Web Search On</span>
                  <button
                    type="button"
                    onClick={() => setWebSearchActive(false)}
                    style={{ background: 'transparent', border: 'none', color: '#60a5fa', cursor: 'pointer', display: 'flex', padding: 0 }}
                    title="Turn off Web Search"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {attachedFile && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  background: 'rgba(139, 92, 246, 0.18)',
                  border: '1px solid rgba(139, 92, 246, 0.4)',
                  color: '#c084fc',
                  fontSize: '0.8rem',
                  flexShrink: 0
                }}>
                  <FileText size={13} />
                  <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {attachedFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    style={{ background: 'transparent', border: 'none', color: '#c084fc', cursor: 'pointer', display: 'flex', padding: 0 }}
                    title="Remove Attachment"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              <input
                ref={bottomInputRef}
                type="text"
                placeholder="Type a message..."
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  padding: '6px 8px'
                }}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setVoiceActive(!voiceActive)}
                  className={`capsule-icon-btn ${voiceActive ? 'active' : ''}`}
                  title="Voice Input"
                >
                  <Mic size={18} />
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                  title="Send Message"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Right Document Showing Sidebar (Collapsible) */}
      <div style={{
        width: isDocSidebarOpen ? '380px' : '0px',
        minWidth: isDocSidebarOpen ? '380px' : '0px',
        opacity: isDocSidebarOpen ? 1 : 0,
        pointerEvents: isDocSidebarOpen ? 'auto' : 'none',
        backgroundColor: 'var(--bg-sidebar)',
        borderLeft: isDocSidebarOpen ? '1px solid var(--border-color)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden',
        zIndex: 2
      }}>
        {/* Document Header */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
            <div style={{ padding: '6px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)', flexShrink: 0 }}>
              <FileText size={18} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentDoc ? currentDoc.name : 'No Document Selected'}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {currentDoc ? `${currentDoc.type || 'Document'} • ${currentDoc.size || ''}` : 'Upload a document to inspect'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button className="btn-icon" title="Download Document">
              <Download size={16} />
            </button>
            <button 
              onClick={() => setIsDocSidebarOpen(false)} 
              className="btn-icon" 
              title="Close Document Sidebar"
            >
              <PanelRightClose size={16} />
            </button>
          </div>
        </div>

        {/* View Mode Navigation Tabs */}
        <div style={{
          display: 'flex',
          padding: '8px 12px',
          gap: '4px',
          borderBottom: '1px solid var(--border-color)',
          background: 'rgba(0, 0, 0, 0.2)'
        }}>
          {[
            { id: 'preview', label: 'Preview', icon: Eye },
            { id: 'analysis', label: 'Analysis', icon: BarChart3 },
            { id: 'text', label: 'Extracted Text', icon: FileCode },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = docTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setDocTab(tab.id)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: isActive ? 'var(--accent-indigo)' : 'transparent',
                  color: isActive ? '#fff' : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Document Body Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!currentDoc ? (
            <div style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <FileText size={32} color="var(--text-muted)" />
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>No Document Selected</div>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.4, maxWidth: '260px' }}>
                Upload a document in chat or attach a file to inspect its preview, analysis, and extracted text.
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: VISUAL PREVIEW */}
              {docTab === 'preview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Zoom bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span>Zoom Level: {zoomLevel}%</span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button onClick={() => setZoomLevel(prev => Math.max(70, prev - 10))} className="btn-icon" style={{ padding: '4px' }}>
                        <ZoomOut size={14} />
                      </button>
                      <button onClick={() => setZoomLevel(100)} className="btn-icon" style={{ padding: '4px' }}>100%</button>
                      <button onClick={() => setZoomLevel(prev => Math.min(140, prev + 10))} className="btn-icon" style={{ padding: '4px' }}>
                        <ZoomIn size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Rendered Document Sheet */}
                  <div style={{
                    background: '#ffffff',
                    color: '#1e293b',
                    borderRadius: 'var(--radius-md)',
                    padding: `${16 * (zoomLevel / 100)}px`,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                    transformOrigin: 'top center',
                    fontSize: `${0.8 * (zoomLevel / 100)}rem`,
                    lineHeight: 1.5,
                    fontFamily: 'Inter, sans-serif'
                  }}>
                    <div style={{ borderBottom: '2px solid #6366f1', paddingBottom: '8px', marginBottom: '12px' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>{currentDoc.header || currentDoc.name}</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4f46e5', marginTop: '2px' }}>{currentDoc.title || ''}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>{currentDoc.contact || ''}</div>
                    </div>

                    {currentDoc.summary && (
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>
                          Summary
                        </div>
                        <div style={{ color: '#334155', fontSize: '0.75rem' }}>{currentDoc.summary}</div>
                      </div>
                    )}

                    {Array.isArray(currentDoc?.skills) && (
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.5px' }}>
                          Core Skills
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {currentDoc.skills.map((s, idx) => (
                            <span key={idx} style={{ background: '#e0e7ff', color: '#3730a3', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 500 }}>
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(currentDoc?.experience) && (
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.5px' }}>
                          Work Experience
                        </div>
                        {currentDoc.experience.map((exp, idx) => (
                          <div key={idx} style={{ marginBottom: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.75rem', color: '#0f172a' }}>
                              <span>{exp?.role || ''} — {exp?.company || ''}</span>
                              <span style={{ color: '#64748b', fontSize: '0.65rem' }}>{exp?.period || ''}</span>
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '2px' }}>{exp?.desc || ''}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: ANALYSIS */}
              {docTab === 'analysis' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="glass-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.15))' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Overall Score</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>{currentDoc.score || 'N/A'}</div>
                    </div>
                    <div className="badge badge-green" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                      <CheckCircle2 size={14} style={{ marginRight: '4px' }} /> Compatible
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: EXTRACTED TEXT */}
              {docTab === 'text' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Raw Extracted Content</span>
                    <button onClick={copyRawText} className="btn" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                      {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                      <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                    </button>
                  </div>

                  <pre style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px',
                    fontSize: '0.75rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    lineHeight: 1.6
                  }}>
                    {currentDoc.rawText || 'No extracted text available.'}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>

      </div>

      {/* Custom Claude-style Delete Confirmation Modal */}
      {deletingConvTarget && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '380px',
            background: '#1d1d21',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              Delete chat
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Are you sure you want to delete this chat?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button
                onClick={() => setDeletingConvTarget(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  fontWeight: 500
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteConversation}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  background: '#e11d48',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSourcesDrawer && (
        <SourcesSlideOverDrawer
          sourcesData={activeSourcesDrawer.data}
          sourcesList={activeSourcesDrawer.list}
          onClose={() => setActiveSourcesDrawer(null)}
        />
      )}

    </div>
  );
}

