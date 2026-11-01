import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sendChatMessage, streamChatMessage, analyzeDocument, fetchConversations, fetchSessionMessages, deleteConversation, uploadAndParseDocument, fetchProjects, fetchSkills, generateSpeechUrl, fetchGithubStatus, uploadVoiceAudio } from '../../services/api';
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
  Square,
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
  BookOpen,
  ShieldCheck,
  X,
  MoreVertical,
  Pin,
  Edit2,
  RefreshCw,
  Play,
  FolderPlus,
  Folder,
  Share2,
  Brain,
  ShieldAlert,
  ListChecks,
  ChevronDown,
  Layers,
  Bot,
  Zap,
  Volume2,
  VolumeX,
  GitBranch,
  GitPullRequest,
  GitFork
} from 'lucide-react';
import ActivityIndicator from '../common/ActivityIndicator';
import ArtifactCanvas from '../common/ArtifactCanvas';

function parseInlineMarkdown(text) {
  if (!text) return text;
  const regex = /(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\)|(?<!\*)\*[^*\n]+?\*(?!\*))/g;
  const tokens = text.split(regex);

  return tokens.map((token, i) => {
    if (!token) return null;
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
    const linkMatch = token.match(/^\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: 'var(--accent-primary)',
            fontWeight: 600,
            textDecoration: 'none'
          }}
          onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
        >
          {linkMatch[1]}
        </a>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return <em key={i} style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{token.slice(1, -1)}</em>;
    }
    return token;
  });
}

function CodeBlockItem({ code, lang, title, onOpenCanvas }) {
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
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6' }}></span>
          {title && !title.startsWith('Snippet.') ? (
            <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{title}</span>
          ) : (
            <span style={{ textTransform: 'lowercase' }}>{lang || 'code'}</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onOpenCanvas && (
            <button
              type="button"
              onClick={() => onOpenCanvas({ code, language: lang, title: title || `Snippet.${lang || 'txt'}` })}
              style={{
                background: 'rgba(168, 85, 247, 0.15)',
                border: '1px solid rgba(168, 85, 247, 0.35)',
                color: '#c084fc',
                fontSize: '0.74rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 8px',
                borderRadius: '5px',
                fontWeight: 600,
                transition: 'all 0.15s ease'
              }}
              title="Open in Interactive Canvas / Artifacts"
            >
              <Layers size={12} />
              <span>Canvas</span>
            </button>
          )}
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

function extractThinking(rawText) {
  if (!rawText) return { thinking: null, isStreamingThinking: false, cleanText: '' };

  // 1. Fully closed <think>...</think>
  const closedMatch = rawText.match(/<think>([\s\S]*?)<\/think>/i);
  if (closedMatch) {
    const thinking = closedMatch[1].trim();
    const cleanText = rawText.replace(/<think>[\s\S]*?<\/think>/i, '').trim();
    return { thinking, isStreamingThinking: false, cleanText };
  }

  // 2. Open <think> that is still currently streaming
  const openMatch = rawText.match(/<think>([\s\S]*)$/i);
  if (openMatch) {
    const thinking = openMatch[1].trim();
    const cleanText = rawText.replace(/<think>[\s\S]*$/i, '').trim();
    return { thinking, isStreamingThinking: true, cleanText };
  }

  return { thinking: null, isStreamingThinking: false, cleanText: rawText };
}

function ThinkingAccordion({ thinking, isStreaming = false, duration = null }) {
  const [isOpen, setIsOpen] = useState(isStreaming);
  const [copiedThinking, setCopiedThinking] = useState(false);

  useEffect(() => {
    if (isStreaming) {
      setIsOpen(true);
    }
  }, [isStreaming]);

  if (!thinking && !isStreaming) return null;

  return (
    <div style={{
      margin: '6px 0 12px 0',
      borderRadius: '10px',
      border: '1px solid rgba(139, 92, 246, 0.22)',
      background: 'rgba(15, 15, 23, 0.75)',
      backdropFilter: 'blur(10px)',
      overflow: 'hidden',
      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)'
    }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: isOpen ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
          border: 'none',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
          fontSize: '0.82rem',
          fontWeight: 600,
          outline: 'none',
          transition: 'background 0.2s ease'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isStreaming ? (
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#a78bfa',
              display: 'inline-block',
              boxShadow: '0 0 10px #a78bfa',
              animation: 'pulse 1.4s infinite ease-in-out'
            }} />
          ) : (
            <Sparkles size={14} color="#a78bfa" />
          )}
          <span style={{ color: isStreaming ? '#c4b5fd' : 'var(--text-secondary)' }}>
            {isStreaming ? 'Thinking...' : (duration ? `Thought for ${duration}s` : 'Thought Process')}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
          <span style={{ fontSize: '0.74rem' }}>{isOpen ? 'Hide reasoning' : 'Show reasoning'}</span>
          <ChevronDown
            size={14}
            style={{
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.25s ease'
            }}
          />
        </div>
      </button>

      {isOpen && (
        <div style={{
          padding: '10px 14px 12px 14px',
          borderTop: '1px solid rgba(139, 92, 246, 0.16)',
          fontSize: '0.83rem',
          lineHeight: '1.65',
          color: 'rgba(235, 235, 245, 0.8)',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          background: 'rgba(5, 5, 10, 0.35)',
          maxHeight: '340px',
          overflowY: 'auto'
        }}>
          {thinking && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '6px' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigator.clipboard.writeText(thinking || '');
                  setCopiedThinking(true);
                  setTimeout(() => setCopiedThinking(false), 2000);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: 'var(--text-muted)',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                title="Copy internal reasoning trace only"
              >
                {copiedThinking ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                <span>{copiedThinking ? 'Copied' : 'Copy thought'}</span>
              </button>
            </div>
          )}
          {thinking || (isStreaming ? 'Analyzing query, formulating steps...' : 'Reasoning process complete.')}
        </div>
      )}
    </div>
  );
}

function renderFormattedMessage(text, onOpenCanvas) {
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
      // Smart Filename Detection
      let detectedTitle = '';

      // 1. Check preceding text chunk for filename pattern (e.g. "script.js", "### script.js", "**script.js**", "File: script.js")
      if (index > 0 && parts[index - 1]) {
        const prevLines = parts[index - 1].trim().split('\n');
        for (let i = prevLines.length - 1; i >= Math.max(0, prevLines.length - 3); i--) {
          const line = prevLines[i].trim();
          const fnMatch = line.match(/(?:(?:file|filename|path):\s*)?[#*`]*([a-zA-Z0-9_\-./\\]+\.[a-zA-Z0-9]+)[#*`]*$/i);
          if (fnMatch && fnMatch[1]) {
            detectedTitle = fnMatch[1].replace(/^[#*`\s]+|[#*`\s]+$/g, '');
            break;
          }
        }
      }

      // 2. Check if first line of code is a comment filename (e.g. "// script.js", "/* script.js */", "# main.py")
      if (!detectedTitle) {
        const firstCodeLine = code.trim().split('\n')[0].trim();
        const commentMatch = firstCodeLine.match(/^(?:\/\/|#|\/\*|<!--)\s*([a-zA-Z0-9_\-./\\]+\.[a-zA-Z0-9]+)(?:\s*\*\/|-->)?$/i);
        if (commentMatch && commentMatch[1]) {
          detectedTitle = commentMatch[1].trim();
        }
      }

      // 3. Fallback title
      if (!detectedTitle) {
        const ext = lang === 'javascript' ? 'js' : lang === 'python' ? 'py' : lang === 'typescript' ? 'ts' : lang || 'txt';
        detectedTitle = `Snippet.${ext}`;
      }

      return <CodeBlockItem key={index} code={code} lang={lang} title={detectedTitle} onOpenCanvas={onOpenCanvas} />;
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
  const [copiedChunkId, setCopiedChunkId] = useState(null);

  if (!sourcesData && (!sourcesList || sourcesList.length === 0)) return null;

  const docCitations = (sourcesList || []).filter(s => 
    s.type === 'document_chunk' || s.type === 'knowledge_base' || s.chunk_id || (!s.url && s.source)
  );

  const webCitations = (sourcesList || []).filter(s => 
    s.type === 'web' || s.type === 'web_source' || s.url || s.domain
  );

  const queryGroups = sourcesData?.query_groups || (webCitations.length > 0 ? [
    {
      query: "Live Web Search Sources",
      type: "search",
      count: webCitations.length,
      results: webCitations
    }
  ] : []);

  const handleCopySnippet = (id, text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedChunkId(id);
      setTimeout(() => setCopiedChunkId(null), 2000);
    }
  };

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
        width: '450px',
        maxWidth: '92vw',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(59, 130, 246, 0.15))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              color: '#c084fc'
            }}>
              <BookOpen size={16} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#fff' }}>Cited Sources & Evidence</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Blueprint §5.6 • Verified Knowledge Chunks & Web Context
              </span>
            </div>
          </div>
          <button 
            onClick={onClose} 
            style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', display: 'flex', padding: '4px' }}
            title="Close Drawer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Section 1: Indexed Document Chunks (if present) */}
          {docCitations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={14} color="#10b981" />
                  Knowledge Base Grounding ({docCitations.length})
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Local Indexed Files</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {docCitations.map((doc, dIdx) => {
                  const matchPct = doc.score ? Math.round(doc.score > 1 ? doc.score : doc.score * 100) : 85;
                  const docKey = doc.chunk_id || `doc-${dIdx}`;
                  const isCopied = copiedChunkId === docKey;

                  return (
                    <div 
                      key={dIdx}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.025)',
                        border: '1px solid rgba(168, 85, 247, 0.25)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FileText size={15} color="#c084fc" />
                          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {doc.title || doc.source || 'Document'}
                          </span>
                        </div>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: matchPct >= 75 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: matchPct >= 75 ? '#34d399' : '#fbbf24',
                          border: `1px solid ${matchPct >= 75 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`
                        }}>
                          {matchPct}% Match
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        <span>Partition: {doc.kb_name || 'Knowledge Base'}</span>
                        {doc.chunk_id && <span>• Chunk #{doc.chunk_id}</span>}
                      </div>

                      {/* Snippet text */}
                      <div style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        background: 'rgba(0, 0, 0, 0.4)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        fontSize: '0.8rem',
                        lineHeight: 1.5,
                        color: 'var(--text-secondary)',
                        fontFamily: 'inherit',
                        maxHeight: '140px',
                        overflowY: 'auto'
                      }}>
                        {doc.snippet || doc.full_content || 'Indexed chunk content.'}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2px' }}>
                        <button
                          type="button"
                          onClick={() => handleCopySnippet(docKey, doc.full_content || doc.snippet || '')}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid var(--border-color)',
                            color: isCopied ? '#4ade80' : 'var(--text-muted)',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          {isCopied ? <Check size={12} /> : <Copy size={12} />}
                          <span>{isCopied ? 'Copied' : 'Copy Excerpt'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 2: Live Web Search Sources (if present) */}
          {queryGroups.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#60a5fa', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Globe size={14} color="#60a5fa" />
                  Live Web Sources ({webCitations.length})
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>External Search</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {queryGroups.map((group, gIdx) => {
                  const isExpanded = expandedGroupIdx === gIdx;
                  const isOpenedPage = group.type === 'opened_page';

                  return (
                    <div key={gIdx} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div 
                        onClick={() => setExpandedGroupIdx(isExpanded ? null : gIdx)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border-color)',
                          userSelect: 'none',
                          transition: 'background 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#9ca3af' }}>
                            <Globe size={13} />
                            <span>{isOpenedPage ? 'Opened page' : 'Searched web'}</span>
                          </div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f4f4f5' }}>
                            {group.query}
                          </div>
                        </div>

                        {group.count && (
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            color: '#9ca3af',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            border: '1px solid rgba(255, 255, 255, 0.15)',
                            background: 'rgba(255, 255, 255, 0.04)'
                          }}>
                            {group.count}
                          </span>
                        )}
                      </div>

                      {/* Expanded Rich Results Cards */}
                      {isExpanded && group.results && group.results.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingLeft: '4px' }}>
                          {group.results.map((res, rIdx) => (
                            <a
                              key={rIdx}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                padding: '12px 14px',
                                borderRadius: '10px',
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
                              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f4f4f5', lineHeight: 1.4 }}>
                                {res.title}
                              </div>
                              {res.snippet && (
                                <div style={{ fontSize: '0.78rem', color: '#a1a1aa', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                  {res.snippet}
                                </div>
                              )}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.55rem', fontWeight: 700, color: '#fff' }}>
                                  {res.domain ? res.domain[0].toUpperCase() : 'W'}
                                </div>
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#71717a' }}>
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
          )}

        </div>
      </div>
    </>
  );
}

function WebSourcesBar({ sources, sourcesData, onOpenDrawer }) {
  if (!sources || !Array.isArray(sources) || sources.length === 0) return null;

  const docCitations = sources.filter(s => 
    s.type === 'document_chunk' || s.type === 'knowledge_base' || s.chunk_id || (!s.url && s.source)
  );

  const webSources = sources.filter(s => 
    s.type === 'web' || s.type === 'web_source' || s.url || s.domain
  );

  return (
    <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
      {/* Knowledge Base Document Citations Pill */}
      {docCitations.length > 0 && (
        <div 
          onClick={() => onOpenDrawer(sourcesData, sources)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 14px',
            borderRadius: '20px',
            background: 'rgba(168, 85, 247, 0.08)',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            userSelect: 'none'
          }}
          className="glass-card"
          title="Click to view verified Knowledge Base citations"
        >
          <BookOpen size={13} color="#c084fc" />
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#c084fc' }}>
            {docCitations.length} {docCitations.length === 1 ? 'Document Citation' : 'Document Citations'}
          </span>
          {docCitations[0]?.score && (
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}>
              {Math.round(docCitations[0].score > 1 ? docCitations[0].score : docCitations[0].score * 100)}% Match
            </span>
          )}
        </div>
      )}

      {/* Live Web Sources Pill */}
      {webSources.length > 0 && (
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
            userSelect: 'none'
          }}
          className="glass-card"
          title="Click to open Web Sources drawer"
        >
          <div style={{ display: 'flex', alignItems: 'center', marginLeft: '-2px' }}>
            {webSources.slice(0, 3).map((s, idx) => (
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
            {webSources.length} {webSources.length === 1 ? 'web source' : 'web sources'}
          </span>
        </div>
      )}
    </div>
  );
}

function ComposerActionMenu({
  isOpen,
  onToggle,
  onUploadClick,
  webSearchActive,
  onToggleWebSearch,
  taskModeActive,
  onToggleTaskMode,
  onScreenAnalyze,
  onTriggerGithubPrompt,
  githubStatus
}) {
  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggle();
        }}
        className={`capsule-icon-btn ${isOpen ? 'active' : ''}`}
        title="More Actions (+)"
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: isOpen ? '#c084fc' : 'var(--text-secondary)',
          background: isOpen ? 'rgba(192, 132, 252, 0.15)' : 'transparent',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <Plus size={18} style={{ transform: isOpen ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s ease' }} />
      </button>

      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            bottom: '42px',
            left: '0px',
            zIndex: 1000,
            background: '#16161a',
            border: '1px solid var(--border-glow)',
            borderRadius: '12px',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.85), 0 0 15px rgba(139, 92, 246, 0.2)',
            padding: '6px',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            minWidth: '220px',
            animation: 'fadeIn 0.15s ease'
          }}
        >
          <button
            type="button"
            onClick={() => {
              onUploadClick();
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <Paperclip size={14} color="#c084fc" />
            <span>Upload File / Document</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleWebSearch();
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <Globe size={14} color={webSearchActive ? '#60a5fa' : 'var(--text-muted)'} />
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <span>Live Web Search</span>
              <span style={{ fontSize: '0.7rem', color: webSearchActive ? '#60a5fa' : 'var(--text-muted)' }}>
                {webSearchActive ? 'ON' : 'OFF'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleTaskMode();
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <Sparkles size={14} color={taskModeActive ? '#facc15' : 'var(--text-muted)'} />
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <span>Deep Task Mode</span>
              <span style={{ fontSize: '0.7rem', color: taskModeActive ? '#facc15' : 'var(--text-muted)' }}>
                {taskModeActive ? 'ON' : 'OFF'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onScreenAnalyze();
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <Monitor size={14} color="#34d399" />
            <span>Screen Analyze</span>
          </button>

          <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.08)', margin: '4px 0' }} />

          <button
            type="button"
            onClick={() => {
              onTriggerGithubPrompt && onTriggerGithubPrompt('/github repos');
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <GitBranch size={14} color="#4ade80" />
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <span>GitHub Repositories</span>
              {githubStatus?.user?.login && (
                <span style={{ fontSize: '0.7rem', color: '#4ade80' }}>@{githubStatus.user.login}</span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onTriggerGithubPrompt && onTriggerGithubPrompt('/github issues');
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <GitFork size={14} color="#fbbf24" />
            <span>GitHub Open Issues</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTriggerGithubPrompt && onTriggerGithubPrompt('/github prs');
              onToggle();
            }}
            className="dropdown-item-btn"
          >
            <GitPullRequest size={14} color="#60a5fa" />
            <span>GitHub Pull Requests</span>
          </button>
        </div>
      )}
    </div>
  );
}

function ComposerSubbar({
  selectedModel,
  onSelectModel,
  activeProject,
  onSelectProject,
  projectsList,
  taskModeActive,
  onToggleTaskMode,
  onTriggerGithubPrompt,
  githubStatus
}) {
  const [modelOpen, setModelOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [githubOpen, setGithubOpen] = useState(false);

  return (
    <div
      className="composer-subbar"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        marginTop: '10px',
        flexWrap: 'wrap',
        userSelect: 'none'
      }}
    >
      {/* Model Router Pill */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setProjectOpen(false);
            setGithubOpen(false);
            setModelOpen(!modelOpen);
          }}
          className="subbar-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <Bot size={13} color="#c084fc" />
          <span>{selectedModel}</span>
          <ChevronDown size={12} />
        </button>

        {modelOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: '34px',
              left: 0,
              background: '#16161a',
              border: '1px solid var(--border-glow)',
              borderRadius: '10px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.85)',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              minWidth: '220px',
              zIndex: 1000
            }}
          >
            {['Auto (Intelligent Router)', 'Claude 3.7 Sonnet', 'GPT-4o', 'Gemini 2.5 Pro', 'DeepSeek R1', 'Local Llama 3.3'].map(m => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onSelectModel(m);
                  setModelOpen(false);
                }}
                className="dropdown-item-btn"
                style={{
                  fontWeight: selectedModel === m ? 600 : 400,
                  color: selectedModel === m ? '#c084fc' : 'var(--text-primary)'
                }}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Project Selector Pill */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setModelOpen(false);
            setGithubOpen(false);
            setProjectOpen(!projectOpen);
          }}
          className="subbar-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <Folder size={13} color="#60a5fa" />
          <span>Project: {activeProject}</span>
          <ChevronDown size={12} />
        </button>

        {projectOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: '34px',
              left: 0,
              background: '#16161a',
              border: '1px solid var(--border-glow)',
              borderRadius: '10px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.85)',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              minWidth: '190px',
              zIndex: 1000
            }}
          >
            <button
              type="button"
              onClick={() => {
                onSelectProject('None');
                setProjectOpen(false);
              }}
              className="dropdown-item-btn"
              style={{ fontWeight: activeProject === 'None' ? 600 : 400 }}
            >
              None (Default)
            </button>
            {projectsList.map(p => (
              <button
                key={p.id || p.name}
                type="button"
                onClick={() => {
                  onSelectProject(p.name);
                  setProjectOpen(false);
                }}
                className="dropdown-item-btn"
                style={{ fontWeight: activeProject === p.name ? 600 : 400 }}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* GitHub Integration Pill */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setModelOpen(false);
            setProjectOpen(false);
            setGithubOpen(!githubOpen);
          }}
          className="subbar-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: githubStatus?.connected ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.04)',
            border: githubStatus?.connected ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.78rem',
            color: githubStatus?.connected ? '#4ade80' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          title={githubStatus?.connected ? `Connected as @${githubStatus?.user?.login}` : "GitHub Integration"}
        >
          <GitBranch size={13} color={githubStatus?.connected ? "#4ade80" : "var(--text-muted)"} />
          <span>{githubStatus?.connected ? `@${githubStatus?.user?.login}` : 'GitHub'}</span>
          <ChevronDown size={12} />
        </button>

        {githubOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: '34px',
              left: 0,
              background: '#16161a',
              border: '1px solid var(--border-glow)',
              borderRadius: '10px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.85)',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              minWidth: '220px',
              zIndex: 1000
            }}
          >
            <div style={{ padding: '6px 8px', fontSize: '0.74rem', color: '#a1a1aa', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
              {githubStatus?.connected ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#4ade80' }} />
                  <span>@{githubStatus?.user?.login} (Connected)</span>
                </div>
              ) : (
                <span>GitHub: Not Connected</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onTriggerGithubPrompt && onTriggerGithubPrompt('/github repos');
                setGithubOpen(false);
              }}
              className="dropdown-item-btn"
            >
              <GitBranch size={13} color="#4ade80" />
              <span>List My Repositories</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerGithubPrompt && onTriggerGithubPrompt('/github status');
                setGithubOpen(false);
              }}
              className="dropdown-item-btn"
            >
              <Bot size={13} color="#c084fc" />
              <span>View Account Status</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerGithubPrompt && onTriggerGithubPrompt('/github issues');
                setGithubOpen(false);
              }}
              className="dropdown-item-btn"
            >
              <GitFork size={13} color="#fbbf24" />
              <span>Check Issues</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerGithubPrompt && onTriggerGithubPrompt('/github prs');
                setGithubOpen(false);
              }}
              className="dropdown-item-btn"
            >
              <GitPullRequest size={13} color="#60a5fa" />
              <span>Check Pull Requests</span>
            </button>
          </div>
        )}
      </div>

      {/* Memory Indicator */}
      <div
        className="subbar-pill"
        title="RETEH SQLite Persistent Long-Term Memory Active"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(168, 85, 247, 0.08)',
          border: '1px solid rgba(168, 85, 247, 0.25)',
          borderRadius: '9999px',
          padding: '4px 12px',
          fontSize: '0.78rem',
          color: '#c084fc'
        }}
      >
        <Brain size={13} color="#c084fc" />
        <span>Memory: Persistent Sync</span>
      </div>

      {/* Task Mode Toggle Pill */}
      <button
        type="button"
        onClick={onToggleTaskMode}
        className="subbar-pill"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: taskModeActive ? 'rgba(234, 179, 8, 0.16)' : 'rgba(255, 255, 255, 0.04)',
          border: taskModeActive ? '1px solid rgba(234, 179, 8, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '9999px',
          padding: '4px 12px',
          fontSize: '0.78rem',
          color: taskModeActive ? '#facc15' : 'var(--text-secondary)',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <Sparkles size={13} color={taskModeActive ? '#facc15' : 'var(--text-muted)'} />
        <span>Task Mode {taskModeActive ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  );
}

function SlashCommandsPopover({
  skills = [],
  filter = '',
  selectedIndex = 0,
  onSelect,
  onClose
}) {
  const cleanFilter = filter.toLowerCase().trim();
  const filtered = skills.filter(s =>
    !cleanFilter ||
    s.name.toLowerCase().includes(cleanFilter) ||
    (s.description && s.description.toLowerCase().includes(cleanFilter)) ||
    (s.tags && s.tags.some(t => t.toLowerCase().includes(cleanFilter)))
  );

  if (filtered.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 'calc(100% + 10px)',
        left: '0',
        right: '0',
        background: 'rgba(15, 15, 23, 0.96)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(192, 132, 252, 0.35)',
        borderRadius: '14px',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.7), 0 0 25px rgba(168, 85, 247, 0.15)',
        zIndex: 1000,
        overflow: 'hidden',
        maxHeight: '290px',
        display: 'flex',
        flexDirection: 'column',
        animation: 'fadeIn 0.15s ease'
      }}
    >
      <div
        style={{
          padding: '9px 14px',
          background: 'rgba(255, 255, 255, 0.03)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.74rem',
          color: '#c084fc',
          fontWeight: 600,
          letterSpacing: '0.03em'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Zap size={13} color="#c084fc" />
          AVAILABLE OPERATIONAL SKILLS ({filtered.length})
        </span>
        <span style={{ fontSize: '0.68rem', color: '#9ca3af', fontWeight: 400 }}>
          ↑↓ navigate • ↵ or Tab to select • Esc dismiss
        </span>
      </div>

      <div style={{ overflowY: 'auto', padding: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {filtered.map((skill, idx) => {
          const isSelected = idx === selectedIndex;
          const isBuiltin = skill.is_builtin;

          return (
            <div
              key={skill.name}
              onClick={() => onSelect(skill.name)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '8px',
                background: isSelected ? 'rgba(168, 85, 247, 0.22)' : 'transparent',
                border: isSelected ? '1px solid rgba(168, 85, 247, 0.45)' : '1px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '7px',
                    background: isBuiltin ? 'rgba(168, 85, 247, 0.18)' : 'rgba(52, 211, 153, 0.18)',
                    border: isBuiltin ? '1px solid rgba(168, 85, 247, 0.3)' : '1px solid rgba(52, 211, 153, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Zap size={14} color={isBuiltin ? '#c084fc' : '#34d399'} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem', color: '#f3f4f6', fontFamily: 'var(--font-mono)' }}>
                      /{skill.name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.65rem',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        background: isBuiltin ? 'rgba(168, 85, 247, 0.15)' : 'rgba(52, 211, 153, 0.15)',
                        color: isBuiltin ? '#c084fc' : '#34d399',
                        fontWeight: 600,
                        textTransform: 'uppercase'
                      }}
                    >
                      {skill.category || (isBuiltin ? 'builtin' : 'workspace')}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.76rem', color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {skill.description}
                  </span>
                </div>
              </div>

              <span style={{ fontSize: '0.7rem', color: isSelected ? '#c084fc' : '#6b7280', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                ↵
              </span>
            </div>
          );
        })}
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
  const [selectedModel, setSelectedModel] = useState('Auto (Intelligent Router)');
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(() => localStorage.getItem('reteh_active_project') || 'None');
  const [projectsList, setProjectsList] = useState([]);
  const [isProjectMenuOpen, setIsProjectMenuOpen] = useState(false);
  const [taskModeActive, setTaskModeActive] = useState(false);
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [activeMsgMenuId, setActiveMsgMenuId] = useState(null);
  const [copiedAiMsgId, setCopiedAiMsgId] = useState(null);
  const [isParsingDoc, setIsParsingDoc] = useState(false);
  const [permissionPrompt, setPermissionPrompt] = useState(null);
  
  // Action Icon States
  const [webSearchActive, setWebSearchActive] = useState(false);
  const [activeSourcesDrawer, setActiveSourcesDrawer] = useState(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [attachActive, setAttachActive] = useState(false);
  const [screenAnalyzeActive, setScreenAnalyzeActive] = useState(false);

  // Interactive Artifacts / Canvas State
  const [activeArtifact, setActiveArtifact] = useState(null);
  const [isArtifactCanvasOpen, setIsArtifactCanvasOpen] = useState(false);

  const handleOpenArtifact = (art) => {
    setActiveArtifact(art);
    setIsArtifactCanvasOpen(true);
  };

  // Sidebars collapse states
  const [isHistoryCollapsed, setIsHistoryCollapsed] = useState(() => {
    return localStorage.getItem('reteh_chat_history_collapsed') === 'true';
  });
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false);

  // GitHub Integration State
  const [githubStatus, setGithubStatus] = useState(null);

  useEffect(() => {
    fetchGithubStatus().then(res => {
      if (res) setGithubStatus(res);
    }).catch(() => {});
  }, []);

  const handleTriggerGithubPrompt = (promptText) => {
    setInputMsg(promptText);
    setTimeout(() => {
      handleSend();
    }, 50);
  };

  // Slash Commands & Operational Skills
  const [availableSkills, setAvailableSkills] = useState([]);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [selectedSkillIdx, setSelectedSkillIdx] = useState(0);

  useEffect(() => {
    const builtinSkills = [
      {
        name: 'github',
        description: 'GitHub operations: /github repos, /github status, /github issues, /github prs',
        category: 'Integrations',
        tags: ['git', 'code', 'repos', 'pulls', 'issues'],
        is_builtin: true
      },
      {
        name: 'gmail',
        description: 'Gmail operations: /gmail (unread emails), /gmail [query]',
        category: 'Integrations',
        tags: ['gmail', 'email', 'inbox', 'messages', 'mail'],
        is_builtin: true
      },
      {
        name: 'calendar',
        description: 'Google Calendar operations: /calendar (upcoming meetings & agenda)',
        category: 'Integrations',
        tags: ['calendar', 'events', 'meeting', 'agenda', 'schedule'],
        is_builtin: true
      },
      {
        name: 'drive',
        description: 'Google Drive operations: /drive [filename search]',
        category: 'Integrations',
        tags: ['drive', 'files', 'docs', 'storage'],
        is_builtin: true
      },
      {
        name: 'deep-research',
        description: 'Execute multi-source deep web investigation & synthesis',
        category: 'Research',
        tags: ['research', 'web', 'search', 'investigate', 'sources'],
        is_builtin: true
      },
      {
        name: 'agent',
        description: 'Launch autonomous multi-turn agent loop for complex tasks',
        category: 'Autonomous',
        tags: ['agent', 'loop', 'autonomous', 'tool', 'multi-step'],
        is_builtin: true
      },
      {
        name: 'code',
        description: 'Write, inspect, and patch source code in workspace',
        category: 'Coding',
        tags: ['code', 'python', 'javascript', 'bug', 'patch', 'file'],
        is_builtin: true
      },
      {
        name: 'summarize',
        description: 'Generate an executive recap of activities & topics discussed',
        category: 'Productivity',
        tags: ['summarize', 'summary', 'recap', 'today', 'briefing'],
        is_builtin: true
      },
      {
        name: 'web',
        description: 'Search real-time web for latest information & news',
        category: 'Research',
        tags: ['web', 'google', 'search', 'news', 'live'],
        is_builtin: true
      },
      {
        name: 'clear',
        description: 'Clear active session messages and reset conversation',
        category: 'System',
        tags: ['clear', 'reset', 'clean', 'new'],
        is_builtin: true
      },
      {
        name: 'status',
        description: 'Check health, models, and connection status of all services',
        category: 'System',
        tags: ['status', 'health', 'system', 'ping'],
        is_builtin: true
      }
    ];

    fetchSkills().then(res => {
      let skills = (res && Array.isArray(res.skills)) ? [...res.skills] : [];
      for (const b of builtinSkills) {
        if (!skills.some(s => s.name === b.name)) {
          skills.unshift(b);
        }
      }
      setAvailableSkills(skills);
    }).catch(() => {
      setAvailableSkills(builtinSkills);
    });
  }, []);

  // Voice Synthesis & Recognition State
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const currentAudioRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const stopAllSpeech = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
  };

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeak = async (msgId, text) => {
    if (speakingMsgId === msgId) {
      stopAllSpeech();
      return;
    }

    stopAllSpeech();
    setSpeakingMsgId(msgId);

    const cleanSpeechText = (text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/#+\s*/g, '')
      .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Retrieve user-selected neural voice & speed preferences from Settings
    let voiceToUse = 'en-US-ChristopherNeural';
    let rateToUse = '+0%';
    let volumeToUse = 0.85;
    try {
      const stored = localStorage.getItem('reteh_voice_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.selectedVoice) voiceToUse = parsed.selectedVoice;
        if (parsed.speechSpeed) {
          const pct = Math.round((Number(parsed.speechSpeed) - 1) * 100);
          rateToUse = pct >= 0 ? `+${pct}%` : `${pct}%`;
        }
        if (parsed.volume !== undefined) {
          volumeToUse = Math.max(0, Math.min(1.0, Number(parsed.volume) / 100));
        }
      }
    } catch {}

    const { cleanText } = extractThinking(text);
    const textToSpeak = cleanText || cleanSpeechText || text;

    const fallbackBrowserSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 1.0;
        utterance.volume = volumeToUse;
        utterance.onend = () => setSpeakingMsgId(null);
        utterance.onerror = () => setSpeakingMsgId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setSpeakingMsgId(null);
      }
    };

    try {
      const audioUrl = await generateSpeechUrl(textToSpeak, voiceToUse, rateToUse);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = volumeToUse;
        currentAudioRef.current = audio;
        audio.onended = () => {
          setSpeakingMsgId(null);
          currentAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl);
          fallbackBrowserSpeech();
        };
        audio.play().catch(() => {
          fallbackBrowserSpeech();
        });
      } else {
        fallbackBrowserSpeech();
      }
    } catch {
      fallbackBrowserSpeech();
    }
  };

  const startBackendRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setIsRecordingAudio(false);
        setVoiceActive(false);

        if (audioBlob.size > 500) {
          try {
            const result = await uploadVoiceAudio(audioBlob);
            if (result && result.text) {
              setInputMsg(prev => prev ? `${prev} ${result.text}` : result.text);
            }
          } catch (err) {
            console.error("Backend transcription failed:", err);
          }
        }
        focusChatInput();
      };

      mediaRecorder.start();
      setIsRecordingAudio(true);
      setVoiceActive(true);
    } catch (err) {
      console.error("Microphone access error:", err);
      setIsRecordingAudio(false);
      setVoiceActive(false);
    }
  };

  const handleToggleVoiceInput = async () => {
    if (voiceActive || isRecordingAudio) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch(e) {}
      }
      setVoiceActive(false);
      setIsRecordingAudio(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        recognitionRef.current = rec;
        rec.continuous = false;
        rec.interimResults = true;
        rec.lang = 'en-US';

        rec.onstart = () => {
          setVoiceActive(true);
        };

        rec.onresult = (evt) => {
          const transcript = Array.from(evt.results)
            .map(result => result[0].transcript)
            .join('');
          setInputMsg(transcript);
        };

        rec.onerror = (evt) => {
          console.warn("Speech recognition error, falling back to MediaRecorder Whisper:", evt);
          setVoiceActive(false);
          startBackendRecording();
        };

        rec.onend = () => {
          setVoiceActive(false);
          focusChatInput();
        };

        rec.start();
        return;
      } catch (e) {
        console.warn("Speech start failed, trying MediaRecorder:", e);
      }
    }

    await startBackendRecording();
  };

  const handleInputChange = (val) => {
    setInputMsg(val);
    if (val.startsWith('/')) {
      if (!val.includes(' ')) {
        setSlashFilter(val.slice(1));
        setSlashMenuOpen(true);
        setSelectedSkillIdx(0);
        return;
      }
    }
    setSlashMenuOpen(false);
  };

  const handleSelectSkill = (skillName) => {
    setInputMsg(`/${skillName} `);
    setSlashMenuOpen(false);
    setTimeout(() => {
      if (bottomInputRef.current) bottomInputRef.current.focus();
      if (heroInputRef.current) heroInputRef.current.focus();
    }, 10);
  };

  const handleInputKeyDown = (e) => {
    if (slashMenuOpen) {
      const cleanFilter = slashFilter.toLowerCase().trim();
      const filtered = availableSkills.filter(s =>
        !cleanFilter ||
        s.name.toLowerCase().includes(cleanFilter) ||
        (s.description && s.description.toLowerCase().includes(cleanFilter)) ||
        (s.tags && s.tags.some(t => t.toLowerCase().includes(cleanFilter)))
      );

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSkillIdx(prev => Math.min(prev + 1, Math.max(0, filtered.length - 1)));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSkillIdx(prev => Math.max(prev - 1, 0));
        return;
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && filtered.length > 0) {
        e.preventDefault();
        handleSelectSkill(filtered[selectedSkillIdx]?.name || filtered[0].name);
        return;
      }
      if (e.key === 'Escape') {
        setSlashMenuOpen(false);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const adjustTextareaHeight = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 180);
    el.style.height = `${Math.max(26, nextHeight)}px`;
  };

  useEffect(() => {
    adjustTextareaHeight(heroInputRef.current);
    adjustTextareaHeight(bottomInputRef.current);
  }, [inputMsg]);


  useEffect(() => {
    localStorage.setItem('reteh_chat_history_collapsed', isHistoryCollapsed);
  }, [isHistoryCollapsed]);

  useEffect(() => {
    fetchProjects().then(res => {
      if (res && Array.isArray(res.projects)) {
        setProjectsList(res.projects);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setInChatSearchOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setInChatSearchOpen(false);
        setIsActionMenuOpen(false);
        setIsModelMenuOpen(false);
        setIsProjectMenuOpen(false);
        setActiveMsgMenuId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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

  const handleDownloadWorkspaceFile = (fileName, filePath) => {
    const targetPath = filePath || fileName;
    const downloadUrl = `/api/chat/files/download?path=${encodeURIComponent(targetPath)}`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName || 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
    if (newText === targetMsg.text) return;

    const versions = Array.isArray(targetMsg.versions) ? [...targetMsg.versions] : [targetMsg.text];
    const aiResponses = Array.isArray(targetMsg.aiResponses) ? [...targetMsg.aiResponses] : (currentAiText ? [currentAiText] : []);

    versions.push(newText);
    const newVersionIndex = versions.length - 1;

    if (!pairedAiMsgId) {
      pairedAiMsgId = Date.now() + 1;
    }

    // Set streaming state for paired AI message in UI
    setMessages(prev => {
      const list = Array.isArray(prev) ? prev : [];
      let updated = list.map(m => {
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
        if (m.id === pairedAiMsgId) {
          return {
            ...m,
            text: '',
            steps: [],
            isStreaming: true
          };
        }
        return m;
      });

      if (!list.some(m => m.id === pairedAiMsgId)) {
        const insertIdx = list.findIndex(m => m.id === msgId);
        const newAiMsg = {
          id: pairedAiMsgId,
          sender: 'ai',
          text: '',
          steps: [],
          isStreaming: true,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        if (insertIdx !== -1) {
          updated.splice(insertIdx + 1, 0, newAiMsg);
        } else {
          updated.push(newAiMsg);
        }
      }
      return updated;
    });

    setIsThinking(true);
    const targetConvId = (activeConvId === 'new' || !activeConvId) ? `session_${Date.now()}` : activeConvId;
    let streamedAccumulator = '';
    abortControllerRef.current = new AbortController();

    try {
      const modelPayload = selectedModel && !selectedModel.startsWith('Auto') ? selectedModel : null;
      const startTime = Date.now();
      let thinkingDuration = null;

      await streamChatMessage({
        message: newText,
        sessionId: targetConvId,
        provider: null,
        model: modelPayload,
        signal: abortControllerRef.current.signal,
        onStep: (stepEvent) => {
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === pairedAiMsgId) {
              const currentSteps = Array.isArray(m.steps) ? [...m.steps] : [];
              const existingIdx = currentSteps.findIndex(s => s.id === stepEvent.id);

              if (stepEvent.type === 'step_start') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_end') {
                if (existingIdx >= 0) {
                  const sTime = currentSteps[existingIdx].timestamp;
                  const dur = sTime ? ((Date.now() - (typeof sTime === 'number' && sTime < 10000000000 ? sTime * 1000 : sTime)) / 1000).toFixed(1) : null;
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'done',
                    duration: dur > 0 ? dur : null
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'done',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_error') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'failed'
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'failed',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'final') {
                const finalized = currentSteps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s);
                return {
                  ...m,
                  steps: finalized
                };
              }
              return { ...m, steps: currentSteps };
            }
            return m;
          }));
        },
        onChunk: (chunk) => {
          streamedAccumulator += chunk;
          if (streamedAccumulator.includes('</think>') && !thinkingDuration) {
            thinkingDuration = ((Date.now() - startTime) / 1000).toFixed(1);
          }
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === pairedAiMsgId) {
              return {
                ...m,
                text: streamedAccumulator,
                isStreaming: true,
                thinkingDuration: thinkingDuration || m.thinkingDuration
              };
            }
            return m;
          }));
        }
      });

      const updatedAiResponses = [...aiResponses, streamedAccumulator];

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
              text: streamedAccumulator,
              isStreaming: false
            };
          }
          return m;
        });
      });

      // Save branch metadata to localStorage
      try {
        const storedKey = `reteh_branches_${targetConvId}`;
        const existingData = JSON.parse(localStorage.getItem(storedKey) || '{}');
        existingData[msgId] = {
          versions,
          activeVersionIndex: newVersionIndex,
          aiResponses: updatedAiResponses,
          pairedAiMsgId
        };
        localStorage.setItem(storedKey, JSON.stringify(existingData));
      } catch (e) {}

      fetchConversations().then(res => {
        if (res && Array.isArray(res.conversations)) {
          setConversations(res.conversations);
        }
      }).catch(() => {});
    } catch (err) {
      console.error("Error streaming edited message:", err);
      setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
        if (m.id === pairedAiMsgId) {
          return {
            ...m,
            text: streamedAccumulator || "Error generating response for edited message.",
            isStreaming: false
          };
        }
        return m;
      }));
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
      const targetAiText = userMsg.aiResponses && userMsg.aiResponses[newIndex] ? userMsg.aiResponses[newIndex] : '';

      // Find paired AI message ID
      let pairedAiId = userMsg.pairedAiMsgId;
      if (!pairedAiId) {
        const uIdx = list.findIndex(m => m.id === userMsgId);
        if (uIdx !== -1 && list[uIdx + 1] && (list[uIdx + 1].sender === 'ai' || list[uIdx + 1].role === 'ai' || list[uIdx + 1].role === 'assistant')) {
          pairedAiId = list[uIdx + 1].id;
        }
      }

      const updated = list.map(m => {
        if (m.id === userMsgId) {
          return {
            ...m,
            text: targetText,
            activeVersionIndex: newIndex,
            pairedAiMsgId: pairedAiId
          };
        }
        if (m.id === pairedAiId) {
          return {
            ...m,
            text: targetAiText
          };
        }
        return m;
      });

      // Persist active version switch in localStorage
      try {
        const targetConvId = activeConvId;
        const storedKey = `reteh_branches_${targetConvId}`;
        const existingData = JSON.parse(localStorage.getItem(storedKey) || '{}');
        if (existingData[userMsgId]) {
          existingData[userMsgId].activeVersionIndex = newIndex;
          localStorage.setItem(storedKey, JSON.stringify(existingData));
        }
      } catch (e) {}

      return updated;
    });
  };

  const handleCopyAiMsg = (msgId, text) => {
    const { cleanText } = extractThinking(text);
    const contentToCopy = cleanText || text;
    navigator.clipboard.writeText(contentToCopy);
    setCopiedAiMsgId(msgId);
    setTimeout(() => setCopiedAiMsgId(null), 2000);
  };

  const handleContinueResponse = () => {
    setInputMsg("Continue exactly from where you left off. Do not repeat text.");
    setTimeout(() => {
      handleSend();
    }, 50);
  };

  const handleRegenerate = async (msgIndex) => {
    const currentMsgs = Array.isArray(messages) ? messages : [];
    let userMsg = null;
    let aiMsg = currentMsgs[msgIndex];

    for (let i = msgIndex - 1; i >= 0; i--) {
      if (currentMsgs[i].sender === 'user' || currentMsgs[i].role === 'user') {
        userMsg = currentMsgs[i];
        break;
      }
    }

    if (!userMsg || !userMsg.text) return;

    // Stream new response in place for aiMsg
    setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
      if (m.id === aiMsg.id) {
        return { ...m, text: '', steps: [], isStreaming: true };
      }
      return m;
    }));

    setIsThinking(true);
    const targetConvId = (activeConvId === 'new' || !activeConvId) ? `session_${Date.now()}` : activeConvId;
    let streamedAccumulator = '';
    const startTime = Date.now();
    let thinkingDuration = null;
    abortControllerRef.current = new AbortController();

    try {
      const modelPayload = selectedModel && !selectedModel.startsWith('Auto') ? selectedModel : null;
      await streamChatMessage({
        message: userMsg.text,
        sessionId: targetConvId,
        provider: null,
        model: modelPayload,
        signal: abortControllerRef.current.signal,
        onStep: (stepEvent) => {
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === aiMsg.id) {
              const currentSteps = Array.isArray(m.steps) ? [...m.steps] : [];
              const existingIdx = currentSteps.findIndex(s => s.id === stepEvent.id);

              if (stepEvent.type === 'step_start') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_end') {
                if (existingIdx >= 0) {
                  const sTime = currentSteps[existingIdx].timestamp;
                  const dur = sTime ? ((Date.now() - (typeof sTime === 'number' && sTime < 10000000000 ? sTime * 1000 : sTime)) / 1000).toFixed(1) : null;
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'done',
                    duration: dur > 0 ? dur : null
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'done',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_error') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'failed'
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'failed',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'final') {
                const finalized = currentSteps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s);
                return { ...m, steps: finalized };
              }
              return { ...m, steps: currentSteps };
            }
            return m;
          }));
        },
        onChunk: (chunk) => {
          streamedAccumulator += chunk;
          if (streamedAccumulator.includes('</think>') && !thinkingDuration) {
            thinkingDuration = ((Date.now() - startTime) / 1000).toFixed(1);
          }
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === aiMsg.id) {
              return {
                ...m,
                text: streamedAccumulator,
                isStreaming: true,
                thinkingDuration: thinkingDuration || m.thinkingDuration
              };
            }
            return m;
          }));
        }
      });

      // Update in active branch & state
      setMessages(prev => {
        const list = Array.isArray(prev) ? prev : [];
        return list.map(m => {
          if (m.id === userMsg.id) {
            const activeIdx = m.activeVersionIndex || 0;
            const aiResps = Array.isArray(m.aiResponses) ? [...m.aiResponses] : [];
            aiResps[activeIdx] = streamedAccumulator;
            return {
              ...m,
              aiResponses: aiResps
            };
          }
          if (m.id === aiMsg.id) {
            return {
              ...m,
              text: streamedAccumulator,
              isStreaming: false
            };
          }
          return m;
        });
      });

      // Update in localStorage
      try {
        const storedKey = `reteh_branches_${targetConvId}`;
        const existingData = JSON.parse(localStorage.getItem(storedKey) || '{}');
        if (existingData[userMsg.id]) {
          const activeIdx = existingData[userMsg.id].activeVersionIndex || 0;
          if (!existingData[userMsg.id].aiResponses) existingData[userMsg.id].aiResponses = [];
          existingData[userMsg.id].aiResponses[activeIdx] = streamedAccumulator;
          localStorage.setItem(storedKey, JSON.stringify(existingData));
        }
      } catch (e) {}

    } catch (err) {
      console.error("Error regenerating response:", err);
      setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
        if (m.id === aiMsg.id) {
          return {
            ...m,
            text: streamedAccumulator || "Error regenerating response.",
            isStreaming: false
          };
        }
        return m;
      }));
    } finally {
      setIsThinking(false);
    }
  };

  const handleSaveToProject = (msg) => {
    const projName = activeProject !== 'None' ? activeProject : (projectsList[0]?.name || 'RETEH Workspace');
    alert(`Saved response snippet to project "${projName}"!`);
  };

  const handleShareResponse = (text) => {
    const { cleanText } = extractThinking(text);
    const content = cleanText || text;
    if (navigator.share) {
      navigator.share({ title: 'RETEH Response', text: content }).catch(() => {});
    } else {
      navigator.clipboard.writeText(content);
      alert('Markdown response copied to clipboard for sharing!');
    }
  };

  const handleExportMd = (text) => {
    const { cleanText } = extractThinking(text);
    const content = cleanText || text;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reteh-response-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setActiveMsgMenuId(null);
  };

  const handleExplainSimpler = (text) => {
    const { cleanText } = extractThinking(text);
    const content = cleanText || text;
    setInputMsg(`Can you explain the following in simpler, non-technical terms?\n\n"${content.slice(0, 300)}..."`);
    setActiveMsgMenuId(null);
    setTimeout(() => handleSend(), 50);
  };

  const handlePinMessage = (msgId) => {
    setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
      if (m.id === msgId) {
        return { ...m, isPinned: !m.isPinned };
      }
      return m;
    }));
    setActiveMsgMenuId(null);
  };

  const isSendingRef = useRef(false);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);
  const [historySearchQuery, setHistorySearchQuery] = useState('');

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsThinking(false);
    isSendingRef.current = false;
    setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
      if (m.isStreaming) {
        return { ...m, isStreaming: false };
      }
      return m;
    }));
  };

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
          // Restore all attached documents into local documents dictionary so document viewer works seamlessly
          setDocuments(prev => {
            const next = { ...(prev || {}) };
            res.messages.forEach(m => {
              const atts = (Array.isArray(m.attachments) && m.attachments.length > 0)
                ? m.attachments
                : (m.attachment ? [m.attachment] : []);
              atts.forEach(att => {
                if (att && (att.id || att.name)) {
                  const docKey = att.id || att.name;
                  next[docKey] = {
                    id: docKey,
                    name: att.name,
                    size: att.size || 'Attached',
                    type: att.type || 'Document',
                    rawText: att.rawText || '',
                    score: '94/100',
                    sections: [
                      { title: 'Document Summary', content: `File "${att.name}" loaded from RETEH persistent memory.` },
                      { title: 'Content Preview', content: (att.rawText || att.preview || '').slice(0, 1000) }
                    ]
                  };
                }
              });
            });
            return next;
          });

          try {
            const storedKey = `reteh_branches_${activeConvId}`;
            const branchData = JSON.parse(localStorage.getItem(storedKey) || '{}');
            const messagesWithBranches = [...res.messages];
            for (let idx = 0; idx < messagesWithBranches.length; idx++) {
              const m = messagesWithBranches[idx];
              if (m.role === 'user' || m.sender === 'user') {
                const branch = branchData[m.id] || Object.values(branchData).find(b => b.versions && b.versions.includes(m.text || m.content));
                if (branch) {
                  const activeIdx = branch.activeVersionIndex || 0;
                  const pairedAi = messagesWithBranches[idx + 1];
                  messagesWithBranches[idx] = {
                    ...m,
                    text: branch.versions[activeIdx] || m.text,
                    versions: branch.versions,
                    activeVersionIndex: activeIdx,
                    aiResponses: branch.aiResponses,
                    pairedAiMsgId: pairedAi ? pairedAi.id : branch.pairedAiMsgId
                  };
                  if (pairedAi && branch.aiResponses && branch.aiResponses[activeIdx]) {
                    messagesWithBranches[idx + 1] = {
                      ...pairedAi,
                      text: branch.aiResponses[activeIdx]
                    };
                  }
                }
              }
            }
            setMessages(messagesWithBranches);
            return;
          } catch (e) {}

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
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [parsingFileIds, setParsingFileIds] = useState(new Set());
  const attachedFile = attachedFiles[0] || null;
  const setAttachedFile = (file) => {
    if (!file) setAttachedFiles([]);
    else if (Array.isArray(file)) setAttachedFiles(file);
    else setAttachedFiles([file]);
  };

  const focusChatInput = () => {
    setTimeout(() => {
      if (messages.length === 0) {
        heroInputRef.current?.focus();
      } else {
        bottomInputRef.current?.focus();
      }
    }, 50);
  };

  const handleFileSelect = async (e) => {
    const fileList = Array.from(e?.target?.files || []);
    if (fileList.length === 0) return;
    if (e?.target) e.target.value = '';

    const newPlaceholders = fileList.map(file => {
      const fileId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);
      return {
        file,
        id: fileId,
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        type: isImg ? 'Image' : 'Document',
        isImage: isImg,
        ready: false,
        rawText: ''
      };
    });

    setAttachedFiles(prev => [...prev, ...newPlaceholders]);
    setParsingFileIds(prev => new Set([...prev, ...newPlaceholders.map(p => p.id)]));
    setIsParsingDoc(true);

    try {
      await Promise.all(newPlaceholders.map(async (placeholder) => {
        const file = placeholder.file;
        const isImg = placeholder.isImage;
        try {
          let dataUrl = null;
          if (isImg) {
            dataUrl = await new Promise((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(r.result);
              r.onerror = () => resolve(null);
              r.readAsDataURL(file);
            });
          }

          const parsed = await uploadAndParseDocument(file);
          if (parsed && parsed.status === 'success') {
            setAttachedFiles(prev => prev.map(f => {
              if (f.id === placeholder.id) {
                return {
                  ...f,
                  name: parsed.file_name || f.name,
                  size: parsed.size_str || f.size,
                  type: parsed.file_type || f.type,
                  pageCount: parsed.page_count,
                  wordCount: parsed.word_count,
                  preview: parsed.preview,
                  isImage: isImg,
                  dataUrl: dataUrl,
                  rawText: parsed.extracted_text || `[Document: ${parsed.file_name}]`,
                  ready: true
                };
              }
              return f;
            }));
          } else {
            const textContent = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (evt) => resolve(evt.target.result || `[Document: ${file.name}]`);
              reader.onerror = () => resolve(`[Document: ${file.name}]`);
              reader.readAsText(file);
            });

            setAttachedFiles(prev => prev.map(f => {
              if (f.id === placeholder.id) {
                return {
                  ...f,
                  dataUrl: dataUrl,
                  rawText: textContent,
                  ready: true
                };
              }
              return f;
            }));
          }
        } catch (err) {
          console.warn("File parsing error for", file.name, err);
          setAttachedFiles(prev => prev.map(f => f.id === placeholder.id ? { ...f, ready: true } : f));
        } finally {
          setParsingFileIds(prev => {
            const next = new Set(prev);
            next.delete(placeholder.id);
            return next;
          });
        }
      }));
    } finally {
      setIsParsingDoc(false);
      focusChatInput();
    }
  };

  const renderAttachmentThumbnail = () => {
    if (!attachedFiles || attachedFiles.length === 0) return null;
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        marginBottom: '8px',
        paddingLeft: '2px',
        paddingBottom: '4px',
        overflowX: 'auto',
        maxWidth: '100%',
        scrollbarWidth: 'thin'
      }}>
        {attachedFiles.map((file) => {
          const isPdf = file.name?.toLowerCase().endsWith('.pdf');
          const isParsingThis = parsingFileIds.has(file.id) || !file.ready;
          return (
            <div
              key={file.id}
              style={{
                width: '76px',
                height: '76px',
                borderRadius: '14px',
                position: 'relative',
                overflow: 'hidden',
                background: isPdf ? '#1e1e24' : 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flexShrink: 0,
                cursor: 'pointer'
              }}
              onClick={() => {
                if (file.dataUrl && file.isImage) {
                  window.open(file.dataUrl, '_blank');
                }
              }}
            >
              {file.isImage && file.dataUrl ? (
                <img
                  src={file.dataUrl}
                  alt={file.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#26262a' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6px 8px 0 8px', gap: '3px' }}>
                    <div style={{ width: '32px', height: '3px', background: 'rgba(255, 255, 255, 0.25)', borderRadius: '2px' }} />
                    <div style={{ width: '24px', height: '3px', background: 'rgba(255, 255, 255, 0.15)', borderRadius: '2px' }} />
                    <div style={{ width: '28px', height: '3px', background: 'rgba(255, 255, 255, 0.15)', borderRadius: '2px' }} />
                  </div>
                  <div
                    style={{
                      background: 'rgba(15, 15, 18, 0.95)',
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                      padding: '4px 6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                  >
                    {isPdf ? (
                      <div style={{
                        background: '#ef4444',
                        color: '#ffffff',
                        fontSize: '0.55rem',
                        fontWeight: 800,
                        padding: '1px 3px',
                        borderRadius: '3px',
                        lineHeight: '1',
                        flexShrink: 0
                      }}>
                        PDF
                      </div>
                    ) : (
                      <FileText size={11} color="#a78bfa" style={{ flexShrink: 0 }} />
                    )}
                    <span
                      style={{
                        fontSize: '0.62rem',
                        color: '#e2e8f0',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        width: '100%'
                      }}
                      title={file.name}
                    >
                      {file.name}
                    </span>
                  </div>
                </div>
              )}

              {/* Loading spinner while uploading/parsing */}
              {isParsingThis && (
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0, 0, 0, 0.65)',
                  backdropFilter: 'blur(2px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 3
                }}>
                  <div className="chatgpt-upload-spinner" />
                </div>
              )}

              {/* Circular remove button (X) hovering on top-right */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setAttachedFiles(prev => prev.filter(f => f.id !== file.id));
                }}
                title={`Remove ${file.name}`}
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: 'rgba(20, 20, 24, 0.85)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.6)',
                  zIndex: 5
                }}
              >
                <X size={10} strokeWidth={2.5} />
              </button>
            </div>
          );
        })}

        {/* Add more files button (+) in carousel */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Add more files"
          style={{
            width: '76px',
            height: '76px',
            borderRadius: '14px',
            border: '1.5px dashed rgba(255, 255, 255, 0.2)',
            background: 'rgba(255, 255, 255, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--accent-primary)';
            e.currentTarget.style.color = 'var(--accent-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          <Plus size={20} />
          <span style={{ fontSize: '0.65rem', fontWeight: 600 }}>Add More</span>
        </button>
      </div>
    );
  };

  const handleCaptureScreen = async () => {
    try {
      setScreenAnalyzeActive(true);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        alert("Screen capture is not supported in this browser environment.");
        setScreenAnalyzeActive(false);
        return;
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false
      });
      const track = stream.getVideoTracks()[0];
      
      const video = document.createElement("video");
      video.srcObject = stream;
      await new Promise((resolve) => {
        video.onloadedmetadata = () => {
          video.play();
          resolve();
        };
      });

      // Small pause for frame rendering
      await new Promise((r) => setTimeout(r, 250));

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Stop tracks immediately
      track.stop();
      stream.getTracks().forEach((t) => t.stop());

      const dataUrl = canvas.toDataURL("image/png");
      const sizeKb = Math.round((dataUrl.length * 0.75) / 1024);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/:/g, '-');
      const fileName = `Screen_Capture_${timeStr}.png`;

      setAttachedFile({
        id: `screen_${Date.now()}`,
        name: fileName,
        size: `${sizeKb} KB`,
        type: 'Image',
        pageCount: 1,
        preview: `${canvas.width}x${canvas.height} px live screen snapshot`,
        isImage: true,
        dataUrl: dataUrl,
        rawText: `[Live Screen Capture (${canvas.width}x${canvas.height} px) attached for Vision Agent inspection]`,
        ready: true
      });

      setInputMsg("RETEH, please analyze my current screen snapshot and assist with any visual elements, UI components, or errors.");
      focusChatInput();
    } catch (err) {
      if (err.name !== "NotAllowedError") {
        console.warn("Screen capture failed:", err);
      }
      setScreenAnalyzeActive(false);
    }
  };

  const processQueuedItem = (queuedItem) => {
    if (!queuedItem) return;
    setInputMsg(queuedItem.text);
    if (queuedItem.attachments && queuedItem.attachments.length > 0) {
      setAttachedFiles(queuedItem.attachments);
    } else if (queuedItem.attachment) {
      setAttachedFiles([queuedItem.attachment]);
    }
    setTimeout(() => {
      handleSend();
    }, 50);
  };

  const handleSend = async (e, overrideText = null, isVoice = false) => {
    e?.preventDefault();
    const userTyped = (overrideText !== null ? overrideText : inputMsg).trim();
    if (!userTyped && (!attachedFiles || attachedFiles.length === 0)) return;

    // If AI is currently thinking/processing, put the message into queue!
    if (isThinking) {
      const currentAttachments = [...attachedFiles];
      setAttachedFiles([]);
      const fileNamesStr = currentAttachments.map(f => f.name).join(', ');
      const promptText = userTyped || (currentAttachments.length > 0 ? `Please analyze the attached files: ${fileNamesStr}` : '');
      const queuedItem = {
        id: `queue_${Date.now()}`,
        text: promptText,
        hasTypedText: !!userTyped,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        attachment: currentAttachments[0] || null,
        attachments: currentAttachments
      };
      setQueuedMessages(prev => [...(Array.isArray(prev) ? prev : []), queuedItem]);
      setInputMsg('');
      if (heroInputRef.current) heroInputRef.current.style.height = '26px';
      if (bottomInputRef.current) bottomInputRef.current.style.height = '26px';
      return;
    }

    isSendingRef.current = true;
    const targetConvId = (activeConvId === 'new' || !activeConvId) ? `session_${Date.now()}` : activeConvId;
    if (activeConvId !== targetConvId) {
      selectConversation(targetConvId);
    }

    const currentAttachments = [...attachedFiles];
    setAttachedFiles([]);

    const fileNamesStr = currentAttachments.map(f => f.name).join(', ');
    const promptText = userTyped || (currentAttachments.length > 0 ? `Please analyze the attached files: ${fileNamesStr}` : '');
    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: promptText,
      hasTypedText: !!userTyped,
      time: userTime,
      attachment: currentAttachments[0] || null,
      attachments: currentAttachments
    };

    if (currentAttachments.length > 0) {
      setDocuments(prev => {
        const next = { ...(prev || {}) };
        currentAttachments.forEach(att => {
          next[att.id] = {
            id: att.id,
            name: att.name,
            size: att.size,
            type: att.type,
            rawText: att.rawText || '',
            score: '94/100',
            sections: [
              { title: 'Document Summary', content: `File "${att.name}" (${att.size}) uploaded successfully into RETEH workspace.` },
              { title: 'Content Preview', content: (att.rawText || '').slice(0, 1000) }
            ]
          };
        });
        return next;
      });
    }

    setMessages(prev => [...(Array.isArray(prev) ? prev : []), userMessage]);
    setInputMsg('');
    if (heroInputRef.current) heroInputRef.current.style.height = '26px';
    if (bottomInputRef.current) bottomInputRef.current.style.height = '26px';
    setIsThinking(true);

    try {
      let fullPrompt = promptText;
      if (currentAttachments.length > 0) {
        currentAttachments.forEach((att, idx) => {
          if (att.isImage) {
            fullPrompt += `\n\n[Attached Image ${idx + 1}: ${att.name}]`;
          } else {
            const docInfo = att.pageCount 
              ? `${att.type}, ${att.size}, ${att.pageCount} pages, ${att.wordCount || ''} words`
              : `${att.type}, ${att.size}`;
            fullPrompt += `\n\n[DOCUMENT CONTENT ${idx + 1}: ${att.name} (${docInfo})]:\n${(att.rawText || '').slice(0, 12000)}`;
          }
        });
      }

      if (webSearchActive) {
        fullPrompt = `${fullPrompt}\n\n[Web Search Mode Enabled: Please search the web and provide real-time, live factual information.]`;
      }

      if (taskModeActive) {
        fullPrompt = `${fullPrompt}\n\n[Task Execution Mode Active: Break down this objective into sequential steps, verify findings, and report results.]`;
      }

      if (activeProject && activeProject !== 'None') {
        fullPrompt = `${fullPrompt}\n\n[Active Project Context: ${activeProject}]`;
      }

      const modelPayload = selectedModel && !selectedModel.startsWith('Auto') ? selectedModel : null;
      const firstImage = currentAttachments.find(a => a.isImage && a.dataUrl);
      const imageDataPayload = firstImage ? firstImage.dataUrl : null;

      const aiMsgId = Date.now() + 1;
      const startTime = Date.now();
      let streamedAccumulator = '';
      let thinkingDuration = null;

      // Add streaming placeholder message
      setMessages(prev => [
        ...(Array.isArray(prev) ? prev : []),
        {
          id: aiMsgId,
          sender: 'ai',
          text: '',
          steps: [],
          isStreaming: true,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      abortControllerRef.current = new AbortController();

      await streamChatMessage({
        message: fullPrompt,
        sessionId: targetConvId,
        provider: null,
        model: modelPayload,
        imageData: imageDataPayload,
        attachments: currentAttachments,
        signal: abortControllerRef.current.signal,
        onStep: (stepEvent) => {
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === aiMsgId) {
              const currentSteps = Array.isArray(m.steps) ? [...m.steps] : [];
              const existingIdx = currentSteps.findIndex(s => s.id === stepEvent.id);

              if (stepEvent.type === 'step_start') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'running',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_end') {
                if (existingIdx >= 0) {
                  const sTime = currentSteps[existingIdx].timestamp;
                  const dur = sTime ? ((Date.now() - (typeof sTime === 'number' && sTime < 10000000000 ? sTime * 1000 : sTime)) / 1000).toFixed(1) : null;
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'done',
                    duration: dur > 0 ? dur : null
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'done',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'step_error') {
                if (existingIdx >= 0) {
                  currentSteps[existingIdx] = {
                    ...currentSteps[existingIdx],
                    label: stepEvent.label || currentSteps[existingIdx].label,
                    status: 'failed'
                  };
                } else {
                  currentSteps.push({
                    id: stepEvent.id,
                    label: stepEvent.label,
                    status: 'failed',
                    timestamp: stepEvent.timestamp || Date.now()
                  });
                }
              } else if (stepEvent.type === 'final') {
                const finalized = currentSteps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s);
                return {
                  ...m,
                  steps: finalized
                };
              }

              return {
                ...m,
                steps: currentSteps
              };
            }
            return m;
          }));
        },
        onChunk: (chunk) => {
          streamedAccumulator += chunk;
          if (streamedAccumulator.includes('</think>') && !thinkingDuration) {
            thinkingDuration = ((Date.now() - startTime) / 1000).toFixed(1);
          }
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === aiMsgId) {
              return {
                ...m,
                text: streamedAccumulator,
                thinkingDuration: thinkingDuration || m.thinkingDuration
              };
            }
            return m;
          }));
        },
        onDone: () => {
          if (!thinkingDuration && streamedAccumulator.includes('<think>')) {
            thinkingDuration = ((Date.now() - startTime) / 1000).toFixed(1);
          }
          setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
            if (m.id === aiMsgId) {
              const finalizedSteps = Array.isArray(m.steps) 
                ? m.steps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s)
                : [];
              return {
                ...m,
                isStreaming: false,
                steps: finalizedSteps,
                thinkingDuration: thinkingDuration || m.thinkingDuration
              };
            }
            return m;
          }));
        },
        onError: async (errorMsg) => {
          console.warn("[Streaming fallback] Switching to sync chat:", errorMsg);
          if (!streamedAccumulator) {
            const apiRes = await sendChatMessage(fullPrompt, targetConvId, null, modelPayload, imageDataPayload, false, 3, currentAttachments);
            const fallbackText = apiRes && apiRes.response ? apiRes.response : "Response received from RETEH backend.";
            setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
              if (m.id === aiMsgId) {
                const finalizedSteps = Array.isArray(m.steps) 
                  ? m.steps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s)
                  : [];
                return {
                  ...m,
                  text: fallbackText,
                  steps: finalizedSteps,
                  isStreaming: false,
                  sources: apiRes && apiRes.sources && Array.isArray(apiRes.sources) && apiRes.sources.length > 0 ? apiRes.sources : null,
                  sourcesData: apiRes && apiRes.sources_data ? apiRes.sources_data : null
                };
              }
              return m;
            }));
          } else {
            setMessages(prev => (Array.isArray(prev) ? prev : []).map(m => {
              if (m.id === aiMsgId) {
                const finalizedSteps = Array.isArray(m.steps) 
                  ? m.steps.map(s => s.status === 'running' ? { ...s, status: 'done' } : s)
                  : [];
                return { ...m, isStreaming: false, steps: finalizedSteps };
              }
              return m;
            }));
          }
        }
      });

      if (isVoice) {
        handleToggleSpeak(aiMessage.id, aiMessage.text);
      }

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

  // Handle voice tasks triggered via "Hey RETEH" wake word
  useEffect(() => {
    const handleVoiceTaskEvent = (e) => {
      const task = e.detail?.task;
      if (task) {
        sessionStorage.removeItem('reteh_pending_voice_task');
        handleSend(null, task, true);
      }
    };

    // Check for any pending voice task stored before ChatView mounted
    const pendingTask = sessionStorage.getItem('reteh_pending_voice_task');
    if (pendingTask) {
      sessionStorage.removeItem('reteh_pending_voice_task');
      setTimeout(() => {
        handleSend(null, pendingTask, true);
      }, 150);
    }

    window.addEventListener('reteh-voice-task', handleVoiceTaskEvent);
    return () => window.removeEventListener('reteh-voice-task', handleVoiceTaskEvent);
  }, [activeConvId, selectedModel, webSearchActive, taskModeActive, activeProject, attachedFile]);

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
        multiple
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
            (() => {
              const getConvGroup = (c) => {
                if (c && c.group) return c.group;
                const ts = c?.updated_at || c?.created_at;
                if (!ts) return 'Today';
                const nowSec = Date.now() / 1000;
                const diff = Math.max(0, nowSec - ts);
                if (diff < 86400) return 'Today';
                if (diff < 172800) return 'Yesterday';
                if (diff < 604800) return 'Previous 7 Days';
                if (diff < 2592000) return 'Previous 30 Days';
                return 'Earlier';
              };

              const timeGroups = ['Today', 'Yesterday', 'Previous 7 Days', 'Previous 30 Days', 'Earlier'];
              return timeGroups.map(groupName => {
                const groupItems = (conversations || [])
                  .filter(c => c && getConvGroup(c) === groupName)
                  .filter(c => !historySearchQuery.trim() || (
                    (c.title && c.title.toLowerCase().includes(historySearchQuery.toLowerCase())) ||
                    (c.preview && c.preview.toLowerCase().includes(historySearchQuery.toLowerCase())) ||
                    (c.formatted_date && c.formatted_date.toLowerCase().includes(historySearchQuery.toLowerCase()))
                  ));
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
            });
          })())}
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

        {/* In-Chat Search Bar (Ctrl+F) */}
        {inChatSearchOpen && (
          <div
            className="in-chat-search-bar"
            style={{
              position: 'absolute',
              top: '16px',
              right: '24px',
              zIndex: 40,
              background: '#16161a',
              border: '1px solid var(--border-glow)',
              borderRadius: '12px',
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.85)',
              animation: 'fadeIn 0.15s ease'
            }}
          >
            <Search size={14} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Find in chat... (Esc to close)"
              value={inChatSearchQuery}
              onChange={(e) => setInChatSearchQuery(e.target.value)}
              autoFocus
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                width: '180px'
              }}
            />
            {inChatSearchQuery && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {messages.filter(m => (m.text || '').toLowerCase().includes(inChatSearchQuery.toLowerCase())).length} found
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setInChatSearchOpen(false);
                setInChatSearchQuery('');
              }}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '2px' }}
              title="Close Search"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Chat Feed */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {messages.length === 0 && !isThinking ? (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '840px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', position: 'relative', padding: '20px' }}>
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

              {/* Central Floating Input Capsule (ChatGPT Card Layout) */}
              <form
                onSubmit={handleSend}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleFileSelect({ target: { files: e.dataTransfer.files } });
                  }
                }}
                className="floating-input-capsule"
                style={{
                  width: '100%',
                  position: 'relative',
                  padding: '12px 14px 10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  borderRadius: '24px',
                  background: 'rgba(18, 18, 22, 0.85)',
                  border: '1px solid var(--border-glow)',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(139, 92, 246, 0.15)',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
                }}
              >
                {slashMenuOpen && (
                  <SlashCommandsPopover
                    skills={availableSkills}
                    filter={slashFilter}
                    selectedIndex={selectedSkillIdx}
                    onSelect={handleSelectSkill}
                    onClose={() => setSlashMenuOpen(false)}
                  />
                )}

                {/* ChatGPT Top File Attachment Thumbnail(s) Carousel */}
                {renderAttachmentThumbnail()}

                {/* Main Textarea */}
                <textarea
                  ref={heroInputRef}
                  rows={1}
                  placeholder={attachedFiles.length > 0 ? `Ask RETEH about ${attachedFiles.length > 1 ? 'these files' : 'this file'}... (Type / for skills, Shift+Enter for new line)` : "Ask RETEH anything... (Type / for skills, Shift+Enter for new line)"}
                  value={inputMsg}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: 'var(--text-primary)',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    lineHeight: '1.45',
                    padding: '2px 4px',
                    resize: 'none',
                    overflowY: 'auto',
                    minHeight: '26px',
                    maxHeight: '180px',
                    wordBreak: 'break-word',
                    overflowWrap: 'break-word',
                    boxSizing: 'border-box'
                  }}
                />

                {/* Bottom Action Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: '2px' }}>
                  {/* Left Toolbar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <ComposerActionMenu
                      isOpen={isActionMenuOpen}
                      onToggle={() => setIsActionMenuOpen(!isActionMenuOpen)}
                      onUploadClick={() => fileInputRef.current?.click()}
                      webSearchActive={webSearchActive}
                      onToggleWebSearch={() => setWebSearchActive(!webSearchActive)}
                      taskModeActive={taskModeActive}
                      onToggleTaskMode={() => setTaskModeActive(!taskModeActive)}
                      onScreenAnalyze={handleCaptureScreen}
                      onTriggerGithubPrompt={handleTriggerGithubPrompt}
                      githubStatus={githubStatus}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.currentTarget.blur();
                        fileInputRef.current?.click();
                      }}
                      className={`capsule-icon-btn ${attachedFiles.length > 0 ? 'active' : ''}`}
                      title={attachedFiles.length > 0 ? `${attachedFiles.length} file(s) attached — Click to add more` : "Attach Files"}
                    >
                      <Paperclip size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWebSearchActive(!webSearchActive)}
                      className={`capsule-icon-btn ${webSearchActive ? 'active' : ''}`}
                      title="Toggle Live Web Search"
                    >
                      <Globe size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTriggerGithubPrompt('/github repos')}
                      className={`capsule-icon-btn ${githubStatus?.connected ? 'active' : ''}`}
                      title={githubStatus?.connected ? `GitHub: @${githubStatus?.user?.login} (Click to list repositories)` : "GitHub (Not Connected)"}
                      style={{ color: githubStatus?.connected ? '#4ade80' : undefined }}
                    >
                      <GitBranch size={18} />
                    </button>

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

                    {taskModeActive && (
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '12px',
                        background: 'rgba(234, 179, 8, 0.18)',
                        border: '1px solid rgba(234, 179, 8, 0.4)',
                        color: '#facc15',
                        fontSize: '0.8rem',
                        flexShrink: 0
                      }}>
                        <Sparkles size={13} />
                        <span>Task Mode</span>
                        <button
                          type="button"
                          onClick={() => setTaskModeActive(false)}
                          style={{ background: 'transparent', border: 'none', color: '#facc15', cursor: 'pointer', display: 'flex', padding: 0 }}
                          title="Turn off Task Mode"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right Toolbar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {voiceActive && (
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '12px',
                        background: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.5)',
                        color: '#f87171',
                        fontSize: '0.8rem',
                        flexShrink: 0
                      }}>
                        <Mic size={13} className="spin-slow" />
                        <span>Listening...</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleVoiceInput}
                      className={`capsule-icon-btn ${voiceActive ? 'active' : ''}`}
                      title={voiceActive ? "Listening... Click to stop" : "Voice Input (Speech-to-Text)"}
                      style={{
                        color: voiceActive ? '#ef4444' : undefined,
                        background: voiceActive ? 'rgba(239, 68, 68, 0.2)' : undefined,
                        border: voiceActive ? '1px solid rgba(239, 68, 68, 0.5)' : undefined
                      }}
                    >
                      <Mic size={18} />
                    </button>

                    {isThinking ? (
                      <button
                        type="button"
                        onClick={handleStopGeneration}
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          background: 'rgba(239, 68, 68, 0.2)',
                          border: '1px solid rgba(239, 68, 68, 0.45)',
                          color: '#f87171',
                          cursor: 'pointer',
                          boxShadow: '0 0 12px rgba(239, 68, 68, 0.35)',
                          transition: 'all 0.2s ease'
                        }}
                        title="Stop Generating"
                      >
                        <Square size={13} fill="#f87171" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!inputMsg.trim() && attachedFiles.length === 0}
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
                    )}
                  </div>
                </div>
              </form>

              {/* Hero Composer Sub-bar */}
              <ComposerSubbar
                selectedModel={selectedModel}
                onSelectModel={(m) => setSelectedModel(m)}
                activeProject={activeProject}
                onSelectProject={(p) => {
                  setActiveProject(p);
                  localStorage.setItem('reteh_active_project', p);
                }}
                projectsList={projectsList}
                taskModeActive={taskModeActive}
                onToggleTaskMode={() => setTaskModeActive(!taskModeActive)}
                onTriggerGithubPrompt={handleTriggerGithubPrompt}
                githubStatus={githubStatus}
              />
            </div>
          ) : (
            <div style={{ width: '100%', maxWidth: '840px', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '28px', flex: 1 }}>
              {messages.map((msg, idx) => {
                const isUser = msg.sender === 'user' || msg.role === 'user';
                const isSearchMatch = inChatSearchQuery.trim() && (msg.text || '').toLowerCase().includes(inChatSearchQuery.toLowerCase());
                return (
                  <div 
                    key={msg.id} 
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isUser ? 'flex-end' : 'flex-start',
                      width: '100%',
                      gap: '8px',
                      borderRadius: '16px',
                      boxShadow: isSearchMatch ? '0 0 0 2px #c084fc, 0 4px 20px rgba(192, 132, 252, 0.35)' : undefined,
                      transition: 'box-shadow 0.2s ease',
                      padding: isSearchMatch ? '6px' : '0'
                    }}
                  >
                    {isUser ? (
                      editingMsgId === msg.id ? (
                        <div style={{
                          width: '100%',
                          maxWidth: '85%',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          background: 'rgba(20, 20, 28, 0.95)',
                          backdropFilter: 'blur(16px)',
                          border: '1px solid rgba(168, 85, 247, 0.45)',
                          borderRadius: '16px',
                          padding: '14px 16px',
                          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(168, 85, 247, 0.15)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Edit2 size={13} />
                              Edit prompt
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Press ↵ to save • Esc to cancel
                            </span>
                          </div>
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
                            rows={3}
                            style={{
                              width: '100%',
                              minHeight: '75px',
                              padding: '10px 14px',
                              borderRadius: '12px',
                              background: 'rgba(10, 10, 14, 0.9)',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              color: 'var(--text-primary)',
                              fontFamily: 'inherit',
                              fontSize: '0.94rem',
                              lineHeight: 1.5,
                              outline: 'none',
                              resize: 'vertical',
                              boxSizing: 'border-box'
                            }}
                            autoFocus
                          />
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontSize: '0.8rem',
                                background: 'rgba(255, 255, 255, 0.06)',
                                color: 'var(--text-muted)',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer',
                                fontWeight: 500,
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)'}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedUserMsg(msg.id)}
                              className="btn btn-primary"
                              style={{
                                padding: '6px 16px',
                                borderRadius: '8px',
                                fontSize: '0.8rem',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              Save & Submit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', maxWidth: '85%' }}>
                          {(() => {
                            const msgAttachments = (Array.isArray(msg.attachments) && msg.attachments.length > 0)
                              ? msg.attachments
                              : (msg.attachment ? [msg.attachment] : []);
                            if (msgAttachments.length === 0) return null;

                            const imageAttachments = msgAttachments.filter(a => a.isImage && a.dataUrl);
                            const docAttachments = msgAttachments.filter(a => !a.isImage);

                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end', width: '100%' }}>
                                {/* Image Attachments Grid/Row */}
                                {imageAttachments.length > 0 && (
                                  <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px',
                                    justifyContent: 'flex-end',
                                    marginTop: '2px'
                                  }}>
                                    {imageAttachments.map((imgAtt, idx) => (
                                      <div
                                        key={imgAtt.id || idx}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => window.open(imgAtt.dataUrl, '_blank')}
                                      >
                                        <img
                                          src={imgAtt.dataUrl}
                                          alt={imgAtt.name}
                                          style={{
                                            maxWidth: imageAttachments.length > 1 ? '160px' : '320px',
                                            maxHeight: '160px',
                                            borderRadius: '12px',
                                            border: '1px solid var(--border-glow)',
                                            objectFit: 'cover',
                                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
                                          }}
                                          title={`Click to view full image: ${imgAtt.name}`}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Document Attachments List */}
                                {docAttachments.map((docAtt, idx) => (
                                  <div
                                    key={docAtt.id || idx}
                                    onClick={() => {
                                      setActiveDocId(docAtt.id || 'doc-1');
                                      setIsDocSidebarOpen(true);
                                    }}
                                    className="doc-file-card"
                                    style={{
                                      cursor: 'pointer',
                                      background: 'rgba(255, 255, 255, 0.08)',
                                      border: '1px solid rgba(255, 255, 255, 0.12)',
                                      borderRadius: '14px',
                                      padding: '8px 14px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '12px',
                                      maxWidth: '380px',
                                      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
                                      transition: 'background 0.2s ease, border-color 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                                  >
                                    {docAtt.name?.toLowerCase().endsWith('.pdf') ? (
                                      <div style={{
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '8px',
                                        background: 'rgba(239, 68, 68, 0.16)',
                                        border: '1px solid rgba(239, 68, 68, 0.35)',
                                        color: '#ef4444',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                        fontWeight: 800,
                                        fontSize: '0.62rem',
                                        letterSpacing: '0.5px'
                                      }}>
                                        PDF
                                      </div>
                                    ) : (
                                      <div style={{
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '8px',
                                        background: 'rgba(168, 85, 247, 0.15)',
                                        border: '1px solid rgba(168, 85, 247, 0.3)',
                                        color: '#c084fc',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                      }}>
                                        <FileText size={18} />
                                      </div>
                                    )}
                                    <div style={{ overflow: 'hidden', flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={docAtt.name}>
                                        {docAtt.name}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '1px' }}>
                                        <span>{docAtt.name?.toLowerCase().endsWith('.pdf') ? 'PDF' : (docAtt.type || 'Document')}</span>
                                        {docAtt.size && (
                                          <>
                                            <span>•</span>
                                            <span>{docAtt.size}</span>
                                          </>
                                        )}
                                        {docAtt.pageCount && (
                                          <>
                                            <span>•</span>
                                            <span>{docAtt.pageCount} pages</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    <button className="btn-icon" title="Inspect Document" style={{ flexShrink: 0, padding: '4px' }}>
                                      <Eye size={15} color="#a78bfa" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}

                          {/* Only show the user text bubble if user actually typed a prompt message */}
                          {(msg.hasTypedText || (msg.text && !msg.text.startsWith('Please analyze the attached'))) && (
                            <div className="user-msg-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexDirection: 'row-reverse', width: '100%', justifyContent: 'flex-start' }}>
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
                                {renderFormattedMessage(msg.text, handleOpenArtifact)}
                              </div>

                              <div className="user-msg-actions" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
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
                                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.18)'}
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
                                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.18)'}
                                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                                >
                                  {copiedUserMsgId === msg.id ? <Check size={13} color="#4ade80" /> : <Copy size={13} />}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Decoupled Version Pager: visible whenever msg.versions && msg.versions.length > 1 */}
                          {msg.versions && msg.versions.length > 1 && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              background: 'rgba(255, 255, 255, 0.06)',
                              borderRadius: '12px',
                              padding: '2px 8px',
                              border: '1px solid var(--border-color)',
                              alignSelf: 'flex-end',
                              marginTop: '2px',
                              userSelect: 'none'
                            }}>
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
                                <ChevronLeft size={13} />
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
                                <ChevronRight size={13} />
                              </button>
                            </div>
                          )}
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
                          {(() => {
                            const { thinking, isStreamingThinking, cleanText } = extractThinking(msg.text);
                            return (
                              <>
                                {msg.steps && msg.steps.length > 0 && (
                                  <ActivityIndicator steps={msg.steps} isStreaming={msg.isStreaming} />
                                )}
                                {(thinking || isStreamingThinking || msg.thinking) && (
                                  <ThinkingAccordion
                                    thinking={thinking || msg.thinking}
                                    isStreaming={isStreamingThinking || msg.isStreamingThinking}
                                    duration={msg.thinkingDuration}
                                  />
                                )}
                                {cleanText ? renderFormattedMessage(cleanText, handleOpenArtifact) : (msg.isStreaming && !isStreamingThinking ? (
                                  <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.9rem' }}>
                                    Formulating response...
                                  </span>
                                ) : null)}
                                {msg.isStreaming && (
                                  <span style={{
                                    display: 'inline-block',
                                    width: '7px',
                                    height: '15px',
                                    background: 'var(--accent-purple, #a78bfa)',
                                    marginLeft: '4px',
                                    verticalAlign: 'text-bottom',
                                    borderRadius: '2px',
                                    boxShadow: '0 0 8px rgba(167, 139, 250, 0.6)',
                                    animation: 'pulse 1s infinite ease-in-out'
                                  }} />
                                )}
                              </>
                            );
                          })()}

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

                    {/* Generated Files Pills / Cards (for files generated by RETEH) */}
                    {(msg.sender === 'ai' || msg.role === 'assistant') && Array.isArray(msg.generated_files) && msg.generated_files.length > 0 && (
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        marginTop: '12px',
                        marginBottom: '6px',
                        width: '100%',
                        maxWidth: '520px'
                      }}>
                        <div style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: '#a78bfa',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          <Sparkles size={12} color="#c084fc" />
                          <span>Generated Files (Saved in Memory & Workspace)</span>
                        </div>
                        {msg.generated_files.map((file, fIdx) => (
                          <div
                            key={file.name || fIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '9px 13px',
                              background: 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(139, 92, 246, 0.25)',
                              borderRadius: '12px',
                              gap: '12px',
                              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <div style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '8px',
                                background: 'rgba(139, 92, 246, 0.15)',
                                border: '1px solid rgba(139, 92, 246, 0.35)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}>
                                <FileText size={16} color="#c084fc" />
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                <span style={{
                                  fontWeight: 600,
                                  fontSize: '0.84rem',
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {file.name}
                                </span>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                  {file.size || 'Saved'} • {file.path || `./workspace/${file.name}`}
                                </span>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={() => handleDownloadWorkspaceFile(file.name, file.path)}
                                className="btn btn-secondary"
                                style={{
                                  padding: '5px 10px',
                                  fontSize: '0.74rem',
                                  borderRadius: '8px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  background: 'rgba(255, 255, 255, 0.07)',
                                  border: '1px solid rgba(255, 255, 255, 0.15)'
                                }}
                                title={`Download ${file.name} to your computer`}
                              >
                                <Download size={12} />
                                <span>Download</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Message Actions Bar (for AI responses) */}
                    {msg.sender === 'ai' && (() => {
                      const pairedUserMsg = (() => {
                        for (let i = idx - 1; i >= 0; i--) {
                          if (messages[i].sender === 'user' || messages[i].role === 'user') {
                            return messages[i];
                          }
                        }
                        return null;
                      })();

                      return (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          marginTop: '10px',
                          paddingTop: '8px',
                          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                          flexWrap: 'wrap'
                        }}>
                          {pairedUserMsg && pairedUserMsg.versions && pairedUserMsg.versions.length > 1 && (
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                              background: 'rgba(255, 255, 255, 0.06)',
                              borderRadius: '8px',
                              padding: '2px 6px',
                              border: '1px solid var(--border-color)',
                              marginRight: '4px',
                              userSelect: 'none'
                            }}>
                              <button
                                type="button"
                                disabled={(pairedUserMsg.activeVersionIndex || 0) <= 0}
                                onClick={() => handleSwitchUserMsgVersion(pairedUserMsg.id, (pairedUserMsg.activeVersionIndex || 0) - 1)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: (pairedUserMsg.activeVersionIndex || 0) > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                                  cursor: (pairedUserMsg.activeVersionIndex || 0) > 0 ? 'pointer' : 'default',
                                  display: 'flex',
                                  alignItems: 'center',
                                  padding: '2px',
                                  opacity: (pairedUserMsg.activeVersionIndex || 0) > 0 ? 1 : 0.3
                                }}
                                title="Previous generation branch"
                              >
                                <ChevronLeft size={13} />
                              </button>

                              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 600, padding: '0 4px' }}>
                                {(pairedUserMsg.activeVersionIndex !== undefined ? pairedUserMsg.activeVersionIndex : pairedUserMsg.versions.length - 1) + 1} / {pairedUserMsg.versions.length}
                              </span>

                              <button
                                type="button"
                                disabled={(pairedUserMsg.activeVersionIndex || 0) >= pairedUserMsg.versions.length - 1}
                                onClick={() => handleSwitchUserMsgVersion(pairedUserMsg.id, (pairedUserMsg.activeVersionIndex || 0) + 1)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: (pairedUserMsg.activeVersionIndex || 0) < pairedUserMsg.versions.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)',
                                  cursor: (pairedUserMsg.activeVersionIndex || 0) < pairedUserMsg.versions.length - 1 ? 'pointer' : 'default',
                                  display: 'flex',
                                  alignItems: 'center',
                                  padding: '2px',
                                  opacity: (pairedUserMsg.activeVersionIndex || 0) < pairedUserMsg.versions.length - 1 ? 1 : 0.3
                                }}
                                title="Next generation branch"
                              >
                                <ChevronRight size={13} />
                              </button>
                            </div>
                          )}

                          <button
                            onClick={() => handleCopyAiMsg(msg.id, msg.text)}
                            className="btn-msg-action"
                            title="Copy response markdown"
                          >
                            {copiedAiMsgId === msg.id ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                            <span>{copiedAiMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <button
                            onClick={() => handleRegenerate(idx)}
                            className="btn-msg-action"
                            title="Retry / Regenerate response"
                          >
                            <RefreshCw size={13} />
                            <span>Retry</span>
                          </button>

                          <button
                            onClick={() => handleContinueResponse()}
                            className="btn-msg-action"
                            title="Continue response"
                          >
                            <Play size={13} />
                            <span>Continue</span>
                          </button>

                          <button
                            onClick={() => handleSaveToProject(msg)}
                            className="btn-msg-action"
                            title="Save response to active project"
                          >
                            <FolderPlus size={13} />
                            <span>Save to Project</span>
                          </button>

                          <button
                            onClick={() => handleShareResponse(msg.text)}
                            className="btn-msg-action"
                            title="Share / Export response"
                          >
                            <Share2 size={13} />
                            <span>Share</span>
                          </button>

                          <button
                            onClick={() => handleToggleSpeak(msg.id, msg.text)}
                            className={`btn-msg-action ${speakingMsgId === msg.id ? 'active' : ''}`}
                            title={speakingMsgId === msg.id ? "Stop voice playback" : "Read aloud with Edge-TTS"}
                            style={{
                              color: speakingMsgId === msg.id ? '#f43f5e' : 'inherit',
                              borderColor: speakingMsgId === msg.id ? 'rgba(244, 63, 94, 0.4)' : 'inherit'
                            }}
                          >
                            {speakingMsgId === msg.id ? <VolumeX size={13} color="#f43f5e" /> : <Volume2 size={13} color="#c084fc" />}
                            <span>{speakingMsgId === msg.id ? 'Stop' : 'Read Aloud'}</span>
                          </button>

                          {/* More ⋮ Dropdown Menu */}
                          <div style={{ position: 'relative' }}>
                            <button
                              onClick={() => setActiveMsgMenuId(activeMsgMenuId === msg.id ? null : msg.id)}
                              className="btn-msg-action"
                              title="More options"
                            >
                              <MoreVertical size={13} />
                            </button>

                            {activeMsgMenuId === msg.id && (
                              <div className="glass-card" style={{
                                position: 'absolute',
                                bottom: '100%',
                                left: 0,
                                marginBottom: '6px',
                                minWidth: '190px',
                                padding: '6px',
                                borderRadius: '10px',
                                background: 'rgba(20, 20, 26, 0.95)',
                                border: '1px solid var(--border-glow)',
                                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
                                zIndex: 25,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px'
                              }}>
                                <button
                                  onClick={() => handleExplainSimpler(msg.text)}
                                  className="dropdown-item-btn"
                                >
                                  <Sparkles size={13} color="#a78bfa" /> Explain in simpler terms
                                </button>
                                <button
                                  onClick={() => handleExportMd(msg.text)}
                                  className="dropdown-item-btn"
                                >
                                  <Download size={13} color="#60a5fa" /> Export as Markdown (.md)
                                </button>
                                <button
                                  onClick={() => handlePinMessage(msg.id)}
                                  className="dropdown-item-btn"
                                >
                                  <Pin size={13} color="#f59e0b" /> {msg.isPinned ? 'Unpin message' : 'Pin to session'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}

              {isThinking && !messages.some(m => m.isStreaming) && (() => {
                const lastUserMsg = messages.length > 0 ? [...messages].reverse().find(m => m.sender === 'user' || m.role === 'user') : null;
                const rawText = (lastUserMsg ? lastUserMsg.text : inputMsg || '').trim();
                const lower = rawText.toLowerCase();

                // Explicit complex flags
                const hasAttachment = Boolean(attachedFile || (lastUserMsg && lastUserMsg.attachment));
                const isExplicitComplexMode = Boolean(taskModeActive || webSearchActive || hasAttachment);

                // Keywords indicating problematic, research, web, coding, or complex questions
                const hasComplexKeywords = /\b(analyze|analysis|research|investigate|troubleshoot|debug|compare|difference|explain in detail|how to|architecture|implement|step by step|optimize|security|audit|algorithm|formula|calculate|evaluate|solve|fix|error|issue|problem|write a code|write a function)\b/i.test(lower);
                const isLongQuery = rawText.split(/\s+/).filter(Boolean).length >= 10 || rawText.length >= 60;

                const isComplex = isExplicitComplexMode || hasComplexKeywords || isLongQuery;

                return (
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

                    {isComplex ? (
                      /* Multi-step Agent Workspace Stepper for complex / research / problematic / web questions */
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        padding: '14px 18px',
                        borderRadius: '16px',
                        background: 'rgba(22, 22, 28, 0.85)',
                        border: '1px solid var(--border-glow)',
                        maxWidth: '460px',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="thinking-dot" style={{ background: '#a78bfa' }}></span>
                            <span style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                              RETEH is working
                            </span>
                          </div>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {selectedModel}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399' }}>
                            <CheckCircle2 size={14} />
                            <span>Understanding request & retrieving memory context</span>
                          </div>
                          
                          {webSearchActive ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa' }}>
                              <RefreshCw size={14} className="spin-slow" />
                              <span className="thinking-shimmer">Searching live web sources for fresh data...</span>
                            </div>
                          ) : hasAttachment ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c084fc' }}>
                              <RefreshCw size={14} className="spin-slow" />
                              <span className="thinking-shimmer">Analyzing uploaded document structure...</span>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#a78bfa' }}>
                              <RefreshCw size={14} className="spin-slow" />
                              <span className="thinking-shimmer">Reasoning & executing response plan...</span>
                            </div>
                          )}

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', border: '1.5px solid var(--text-muted)', marginLeft: '1px' }}></div>
                            <span>Formulating executive response</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Minimal, sleek indicator for simple everyday questions */
                      <div style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid var(--border-glow)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                      }}>
                        <span className="thinking-shimmer" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                          RETEH is thinking
                        </span>
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                          <span className="thinking-dot"></span>
                          <span className="thinking-dot"></span>
                          <span className="thinking-dot"></span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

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
          <div style={{ padding: '12px 24px 16px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <form
              onSubmit={handleSend}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleFileSelect({ target: { files: e.dataTransfer.files } });
                }
              }}
              className="floating-input-capsule"
              style={{
                width: '100%',
                maxWidth: '840px',
                position: 'relative',
                padding: '12px 14px 10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                borderRadius: '24px',
                background: 'rgba(18, 18, 22, 0.85)',
                border: '1px solid var(--border-glow)',
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(139, 92, 246, 0.15)',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
              }}
            >
              {slashMenuOpen && (
                <SlashCommandsPopover
                  skills={availableSkills}
                  filter={slashFilter}
                  selectedIndex={selectedSkillIdx}
                  onSelect={handleSelectSkill}
                  onClose={() => setSlashMenuOpen(false)}
                />
              )}

              {/* ChatGPT Top File Attachment Thumbnail(s) Carousel */}
              {renderAttachmentThumbnail()}

              {/* Main Textarea */}
              <textarea
                ref={bottomInputRef}
                rows={1}
                placeholder={attachedFiles.length > 0 ? `Ask RETEH about ${attachedFiles.length > 1 ? 'these files' : 'this file'}... (Type / for skills, Shift+Enter for new line)` : "Type a message... (Type / for skills, Shift+Enter for new line)"}
                value={inputMsg}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  lineHeight: '1.45',
                  padding: '2px 4px',
                  resize: 'none',
                  overflowY: 'auto',
                  minHeight: '26px',
                  maxHeight: '180px',
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  boxSizing: 'border-box'
                }}
              />

              {/* Bottom Action Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: '2px' }}>
                {/* Left Toolbar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <ComposerActionMenu
                    isOpen={isActionMenuOpen}
                    onToggle={() => setIsActionMenuOpen(!isActionMenuOpen)}
                    onUploadClick={() => fileInputRef.current?.click()}
                    webSearchActive={webSearchActive}
                    onToggleWebSearch={() => setWebSearchActive(!webSearchActive)}
                    taskModeActive={taskModeActive}
                    onToggleTaskMode={() => setTaskModeActive(!taskModeActive)}
                    onScreenAnalyze={handleCaptureScreen}
                    onTriggerGithubPrompt={handleTriggerGithubPrompt}
                    githubStatus={githubStatus}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.blur();
                      fileInputRef.current?.click();
                    }}
                    className={`capsule-icon-btn ${attachedFiles.length > 0 ? 'active' : ''}`}
                    title={attachedFiles.length > 0 ? `${attachedFiles.length} file(s) attached — Click to add more` : "Attach Files"}
                  >
                    <Paperclip size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWebSearchActive(!webSearchActive)}
                    className={`capsule-icon-btn ${webSearchActive ? 'active' : ''}`}
                    title="Toggle Live Web Search"
                  >
                    <Globe size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerGithubPrompt('/github repos')}
                    className={`capsule-icon-btn ${githubStatus?.connected ? 'active' : ''}`}
                    title={githubStatus?.connected ? `GitHub: @${githubStatus?.user?.login} (Click to list repositories)` : "GitHub (Not Connected)"}
                    style={{ color: githubStatus?.connected ? '#4ade80' : undefined }}
                  >
                    <GitBranch size={18} />
                  </button>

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

                  {taskModeActive && (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '3px 10px',
                      borderRadius: '12px',
                      background: 'rgba(234, 179, 8, 0.18)',
                      border: '1px solid rgba(234, 179, 8, 0.4)',
                      color: '#facc15',
                      fontSize: '0.8rem',
                      flexShrink: 0
                    }}>
                      <Sparkles size={13} />
                      <span>Task Mode</span>
                      <button
                        type="button"
                        onClick={() => setTaskModeActive(false)}
                        style={{ background: 'transparent', border: 'none', color: '#facc15', cursor: 'pointer', display: 'flex', padding: 0 }}
                        title="Turn off Task Mode"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Toolbar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {voiceActive && (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '3px 10px',
                      borderRadius: '12px',
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#f87171',
                      fontSize: '0.8rem',
                      flexShrink: 0
                    }}>
                      <Mic size={13} className="spin-slow" />
                      <span>Listening...</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleVoiceInput}
                    className={`capsule-icon-btn ${voiceActive ? 'active' : ''}`}
                    title={voiceActive ? "Listening... Click to stop" : "Voice Input (Speech-to-Text)"}
                    style={{
                      color: voiceActive ? '#ef4444' : undefined,
                      background: voiceActive ? 'rgba(239, 68, 68, 0.2)' : undefined,
                      border: voiceActive ? '1px solid rgba(239, 68, 68, 0.5)' : undefined
                    }}
                  >
                    <Mic size={18} />
                  </button>

                  {isThinking ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        background: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.45)',
                        color: '#f87171',
                        cursor: 'pointer',
                        boxShadow: '0 0 12px rgba(239, 68, 68, 0.35)',
                        transition: 'all 0.2s ease'
                      }}
                      title="Stop Generating"
                    >
                      <Square size={13} fill="#f87171" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={!inputMsg.trim() && attachedFiles.length === 0}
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
                  )}
                </div>
              </div>
            </form>

            {/* Bottom Composer Sub-bar */}
            <ComposerSubbar
              selectedModel={selectedModel}
              onSelectModel={(m) => setSelectedModel(m)}
              activeProject={activeProject}
              onSelectProject={(p) => {
                setActiveProject(p);
                localStorage.setItem('reteh_active_project', p);
              }}
              projectsList={projectsList}
              taskModeActive={taskModeActive}
              onToggleTaskMode={() => setTaskModeActive(!taskModeActive)}
              onTriggerGithubPrompt={handleTriggerGithubPrompt}
              githubStatus={githubStatus}
            />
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

      {isArtifactCanvasOpen && activeArtifact && (
        <ArtifactCanvas
          isOpen={isArtifactCanvasOpen}
          artifact={activeArtifact}
          onClose={() => setIsArtifactCanvasOpen(false)}
          onUpdateCode={(newCode) => {
            setActiveArtifact(prev => prev ? { ...prev, code: newCode } : prev);
          }}
        />
      )}

    </div>
  );
}

