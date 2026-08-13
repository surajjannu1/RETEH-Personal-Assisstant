import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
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
  ChevronRight
} from 'lucide-react';

export default function ChatView() {
  const { accentId, themeMode } = useTheme();

  const [activeConvId, setActiveConvId] = useState('conv-1');
  const [inputMsg, setInputMsg] = useState('');
  
  // Action Icon States
  const [webSearchActive, setWebSearchActive] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [attachActive, setAttachActive] = useState(false);
  const [screenAnalyzeActive, setScreenAnalyzeActive] = useState(false);

  // Sidebars collapse states
  const [isHistoryCollapsed, setIsHistoryCollapsed] = useState(false);
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false);

  // Active document and tab state
  const [activeDocId, setActiveDocId] = useState('doc-1');
  const [docTab, setDocTab] = useState('preview'); // 'preview' | 'analysis' | 'text'
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copied, setCopied] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'user',
      text: 'Help me analyze my resume and suggest improvements to make it ATS friendly.',
      time: '10:30 AM'
    },
    {
      id: 2,
      sender: 'ai',
      text: "I'd be happy to help you optimize your resume for ATS and make it more impactful. Here's what I'll do:\n\n✓ Analyze structure and formatting\n✓ Review content and keywords\n✓ Suggest improvements\n✓ Ensure ATS compatibility\n\nPlease upload your resume and I'll get started.",
      time: '10:30 AM',
      attachment: { id: 'doc-1', name: 'Suraj_Resume.pdf', size: '456 KB' }
    },
    {
      id: 3,
      sender: 'ai',
      text: "Resume analysis complete! Click below or open the Document Viewer to inspect the breakdown.",
      time: '10:32 AM',
      reportCard: {
        docId: 'doc-1',
        score: '82 / 100',
        strengths: 7,
        improvements: 5,
        missingKeywords: 6,
        atsStatus: 'Passed (18/21)'
      }
    }
  ]);

  const conversations = [
    { id: 'conv-1', group: 'Today', title: 'Help me analyze my resume', preview: "I'll review your resume and suggest...", time: '10:30 AM' },
    { id: 'conv-2', group: 'Today', title: 'Research on Agentic AI', preview: 'Here is a comprehensive overview...', time: '9:15 AM' },
    { id: 'conv-3', group: 'Today', title: 'Optimize my workflow', preview: 'I have analyzed your current...', time: '8:45 AM' },
    { id: 'conv-4', group: 'Today', title: 'Python script for data analysis', preview: 'Here is the optimized script...', time: '8:20 AM' },
    { id: 'conv-5', group: 'Yesterday', title: 'Summarize meeting notes', preview: '📝 Summary of today meeting...', time: 'Yesterday' },
    { id: 'conv-6', group: 'Yesterday', title: 'Fix Docker compose issue', preview: 'The issue is caused by...', time: 'Yesterday' },
    { id: 'conv-7', group: 'Previous 7 Days', title: 'YouTube video ideas', preview: 'Here are 10 high-retention ideas...', time: '3 days ago' },
    { id: 'conv-8', group: 'Previous 7 Days', title: 'Explain quantum computing', preview: 'Quantum computing is a type...', time: '4 days ago' },
  ];

  const documents = {
    'doc-1': {
      id: 'doc-1',
      name: 'Suraj_Resume.pdf',
      size: '456 KB',
      type: 'PDF Document',
      updated: 'May 18, 2025',
      score: '82 / 100',
      header: 'Suraj Jannu',
      title: 'Senior Full Stack & AI Engineer',
      contact: 'suraj@example.com • Bengaluru, India • github.com/surajjannu1',
      summary: 'Dynamic and results-driven Senior Software Engineer with over 5 years of hands-on experience building scalable web applications, agentic AI tools, and enterprise workflow solutions.',
      skills: ['React', 'JavaScript', 'TypeScript', 'Python', 'Node.js', 'PyTorch', 'LangChain', 'Docker', 'Vite', 'PostgreSQL'],
      experience: [
        { role: 'Senior Software Engineer', company: 'Tech Solutions', period: '2023 - Present', desc: 'Architected agentic desktop assistant reducing repetitive workflows by 40%. Led front-end state management using React and design tokens.' },
        { role: 'Full Stack Engineer', company: 'AI Labs', period: '2021 - 2023', desc: 'Built high-throughput API services processing 2M+ daily requests. Integrated RAG vector search pipelines for intelligent document search.' }
      ],
      education: 'B.Tech in Computer Science & Engineering — 8.8 CGPA',
      analysis: {
        strengths: [
          'Strong experience with modern AI stacks (LangChain, PyTorch)',
          'Clear quantified accomplishments in work experience',
          'ATS-compliant single column formatting'
        ],
        improvements: [
          'Add specific metrics for CI/CD deployment lead times',
          'Expand on database query optimization results'
        ],
        missingKeywords: ['Kubernetes', 'GraphQL', 'CI/CD Pipeline', 'Redis', 'Unit Testing', 'Microservices'],
        atsStatus: 'Passed 18 of 21 automated parser checks'
      },
      rawText: `Suraj Jannu
Senior Full Stack & AI Engineer
Email: suraj@example.com | Location: Bengaluru, India
GitHub: github.com/surajjannu1 | Portfolio: reteh.dev

PROFESSIONAL SUMMARY
Dynamic and results-driven Senior Software Engineer with over 5 years of hands-on experience building scalable web applications, agentic AI tools, and enterprise workflow solutions.

TECHNICAL SKILLS
Languages: JavaScript (ES6+), TypeScript, Python, SQL, HTML5, CSS3
Frameworks & Libraries: React, Next.js, Node.js, Express, PyTorch, LangChain
Tools & Infrastructure: Docker, Git, Linux, Vite, PostgreSQL, Redis, REST APIs

EXPERIENCE
Senior Software Engineer - Tech Solutions (2023 - Present)
- Architected agentic desktop assistant reducing repetitive workflows by 40%.
- Led front-end architecture using React, Vite, and modular CSS design tokens.

Full Stack Engineer - AI Labs (2021 - 2023)
- Built high-throughput API services processing 2M+ daily requests.
- Integrated RAG vector search pipelines for intelligent document search.

EDUCATION
B.Tech in Computer Science and Engineering (2017 - 2021)`
    }
  };

  const currentDoc = documents[activeDocId] || documents['doc-1'];

  const handleSend = (e) => {
    e?.preventDefault();
    if (!inputMsg.trim()) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: inputMsg,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    const prompt = inputMsg;
    setInputMsg('');

    // Simulate AI response
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: `I'm processing your request regarding "${prompt}". Let me gather insights and provide you with actionable recommendations.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }, 1000);
  };

  const copyRawText = () => {
    navigator.clipboard.writeText(currentDoc.rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeConv = conversations.find(c => c.id === activeConvId) || conversations[0];

  return (
    <div style={{ flex: 1, display: 'flex', height: '100%', overflow: 'hidden' }}>
      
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
            <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: '0.8rem' }}>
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
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.8rem', width: '100%' }}
          />
        </div>

        {/* Conversations List */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {['Today', 'Yesterday', 'Previous 7 Days'].map(groupName => {
            const groupItems = conversations.filter(c => c.group === groupName);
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
                        onClick={() => setActiveConvId(c.id)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-md)',
                          background: isActive ? 'var(--accent-gradient)' : 'transparent',
                          border: isActive ? 'none' : '1px solid transparent',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: isActive ? 600 : 500, fontSize: '0.85rem', color: isActive ? (accentId === 'mono' ? '#18181b' : '#ffffff') : 'var(--text-primary)' }}>
                            {c.title}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: isActive ? (accentId === 'mono' ? '#3f3f46' : 'rgba(255, 255, 255, 0.7)') : 'var(--text-muted)' }}>{c.time}</span>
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
          })}
        </div>
      </div>

      {/* Center Main Chat Conversation Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-dark)', minWidth: 0 }}>
        
        {/* Chat Control Bar / Header */}
        <div style={{
          height: '50px',
          padding: '0 16px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(13, 15, 26, 0.4)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isHistoryCollapsed && (
              <button 
                onClick={() => setIsHistoryCollapsed(false)} 
                className="btn-icon" 
                title="Expand Chat History"
                style={{ padding: '6px' }}
              >
                <PanelLeftOpen size={16} />
              </button>
            )}
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {activeConv ? activeConv.title : 'Conversation'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge badge-purple" style={{ fontSize: '0.7rem' }}>Model: Llama 3.1</span>
            <button
              onClick={() => setIsDocSidebarOpen(!isDocSidebarOpen)}
              className="btn"
              style={{
                padding: '6px 12px',
                fontSize: '0.8rem',
                background: isDocSidebarOpen ? 'var(--badge-bg)' : 'rgba(255, 255, 255, 0.05)',
                border: isDocSidebarOpen ? '1px solid var(--border-glow)' : '1px solid var(--border-color)',
                color: isDocSidebarOpen ? 'var(--badge-text)' : 'var(--text-secondary)'
              }}
              title={isDocSidebarOpen ? "Collapse Document Viewer" : "Open Document Viewer"}
            >
              {isDocSidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
              <span>Document Viewer</span>
            </button>
          </div>
        </div>

        {/* Chat Feed */}
        <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {messages.map(msg => (
            <div 
              key={msg.id} 
              style={{
                display: 'flex',
                gap: '14px',
                justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              {msg.sender === 'ai' && (
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'var(--accent-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  color: accentId === 'mono' ? '#18181b' : '#ffffff',
                  boxShadow: 'var(--shadow-glow)',
                  flexShrink: 0
                }}>
                  RETEH
                </div>
              )}

              <div style={{
                maxWidth: '650px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}>
                <div style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-lg)',
                  background: msg.sender === 'user' ? 'var(--accent-gradient)' : 'var(--bg-card)',
                  border: msg.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                  color: msg.sender === 'user' 
                    ? (accentId === 'mono' ? '#18181b' : '#ffffff') 
                    : 'var(--text-primary)',
                  fontSize: '0.9rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line'
                }}>
                  {msg.text}
                </div>

                {/* Attachment if present - Clickable to open Document Sidebar */}
                {msg.attachment && (
                  <div 
                    onClick={() => {
                      setActiveDocId(msg.attachment.id || 'doc-1');
                      setIsDocSidebarOpen(true);
                    }}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid var(--border-glow)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '280px',
                      cursor: 'pointer',
                      transition: 'transform 0.15s ease, background 0.15s ease'
                    }}
                    className="glass-card"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ padding: '8px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                        <FileText size={18} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{msg.attachment.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{msg.attachment.size} • Click to inspect</div>
                      </div>
                    </div>
                    <button className="btn-icon" title="Inspect Document"><Eye size={16} color="var(--accent-primary)" /></button>
                  </div>
                )}

                {/* Report Card if present - Clickable to open Document Sidebar */}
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

                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{msg.time}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Input Area */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)' }}>
          <form onSubmit={handleSend} className="glass-card" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <textarea
              rows={2}
              placeholder="Type your message..."
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                resize: 'none'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button 
                  type="button" 
                  onClick={() => setAttachActive(!attachActive)} 
                  className={`btn-icon ${attachActive ? 'active' : ''}`} 
                  title="Attach file"
                >
                  <Paperclip size={18} />
                </button>
                <button 
                  type="button" 
                  onClick={() => setWebSearchActive(!webSearchActive)} 
                  className={`btn-icon ${webSearchActive ? 'active' : ''}`} 
                  title="Web search toggle"
                >
                  <Globe size={18} />
                </button>
                <button type="button" className="btn-icon" title="Image input"><Image size={18} /></button>
                <button type="button" className="btn-icon" title="Code snippet"><Code size={18} /></button>
                
                <button 
                  type="button" 
                  onClick={() => setScreenAnalyzeActive(!screenAnalyzeActive)}
                  className="btn" 
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    borderRadius: 'var(--radius-full)',
                    background: screenAnalyzeActive ? 'var(--accent-gradient)' : 'var(--badge-bg)',
                    color: screenAnalyzeActive ? '#ffffff' : 'var(--badge-text)',
                    border: screenAnalyzeActive ? 'none' : '1px solid var(--border-glow)'
                  }}
                >
                  <Monitor size={14} /> Analyze Screen
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  type="button" 
                  onClick={() => setVoiceActive(!voiceActive)} 
                  className={`btn-icon ${voiceActive ? 'active' : ''}`}
                  title="Voice input"
                >
                  <Mic size={18} />
                </button>
                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>
                  <Send size={16} />
                </button>
              </div>
            </div>
          </form>
        </div>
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
                {currentDoc.name}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {currentDoc.type} • {currentDoc.size}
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
            { id: 'analysis', label: 'ATS Analysis', icon: BarChart3 },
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
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>{currentDoc.header}</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4f46e5', marginTop: '2px' }}>{currentDoc.title}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>{currentDoc.contact}</div>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>
                    Summary
                  </div>
                  <div style={{ color: '#334155', fontSize: '0.75rem' }}>{currentDoc.summary}</div>
                </div>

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

                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.5px' }}>
                    Work Experience
                  </div>
                  {currentDoc.experience.map((exp, idx) => (
                    <div key={idx} style={{ marginBottom: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.75rem', color: '#0f172a' }}>
                        <span>{exp.role} — {exp.company}</span>
                        <span style={{ color: '#64748b', fontSize: '0.65rem' }}>{exp.period}</span>
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '2px' }}>{exp.desc}</div>
                    </div>
                  ))}
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>
                    Education
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>{currentDoc.education}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ATS ANALYSIS */}
          {docTab === 'analysis' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Score Header Card */}
              <div className="glass-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.15))' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Overall ATS Score</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>{currentDoc.score}</div>
                </div>
                <div className="badge badge-green" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                  <CheckCircle2 size={14} style={{ marginRight: '4px' }} /> Highly Compatible
                </div>
              </div>

              {/* Strengths */}
              <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} /> Key Strengths ({currentDoc.analysis.strengths.length})
                </span>
                <ul style={{ paddingLeft: '20px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {currentDoc.analysis.strengths.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ul>
              </div>

              {/* Missing Keywords */}
              <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} /> Missing Keywords to Add ({currentDoc.analysis.missingKeywords.length})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                  {currentDoc.analysis.missingKeywords.map((kw, i) => (
                    <span key={i} className="badge badge-purple" style={{ fontSize: '0.75rem' }}>+ {kw}</span>
                  ))}
                </div>
              </div>

              {/* Action Improvements */}
              <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ChevronRight size={16} /> Actionable Improvements
                </span>
                <ul style={{ paddingLeft: '20px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {currentDoc.analysis.improvements.map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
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
                {currentDoc.rawText}
              </pre>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

