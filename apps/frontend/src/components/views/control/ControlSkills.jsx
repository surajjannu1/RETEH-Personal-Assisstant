import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Search, 
  Plus, 
  Settings, 
  Trash2, 
  ArrowRight, 
  Globe, 
  Code, 
  FileText, 
  Database, 
  Terminal, 
  Store, 
  ChevronDown, 
  X, 
  Check, 
  Zap, 
  Brain, 
  Wrench, 
  Sliders,
  Info,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  Cpu,
  Play,
  RotateCcw,
  Copy,
  AlertCircle,
  ExternalLink,
  Edit3
} from 'lucide-react';

const SKILLS_STORAGE_KEY = 'reteh_skills_inventory';

// Icon resolver for skills
const getSkillIcon = (name, cat) => {
  const n = (name || '').toLowerCase();
  const c = (cat || '').toLowerCase();
  if (n.includes('python') || n.includes('code') || n.includes('dev')) return Code;
  if (n.includes('web') || n.includes('scraper') || n.includes('search')) return Globe;
  if (n.includes('pdf') || n.includes('document') || n.includes('doc')) return FileText;
  if (n.includes('sql') || n.includes('database') || n.includes('query')) return Database;
  if (n.includes('github') || n.includes('workflow') || n.includes('dispatcher')) return Terminal;
  if (n.includes('email') || n.includes('summar') || n.includes('text')) return Sparkles;
  if (c.includes('database')) return Database;
  if (c.includes('search')) return Globe;
  if (c.includes('documents')) return FileText;
  if (c.includes('productivity')) return Sparkles;
  return Code;
};

// 7 Predefined mock skills required by specification
const INITIAL_SKILLS = [
  { 
    id: 'skill-1', 
    name: 'Python Code Executor', 
    desc: 'Executes Python 3 code snippets in an isolated, secure sandbox environment.', 
    cat: 'Dev Tools', 
    status: 'Enabled', 
    version: 'v1.2.0',
    execution: '30s Python Sandbox', 
    executionType: 'Python Sandbox',
    timeout: 30,
    lastUsed: '2m ago', 
    inputParams: 'code (string, required): Python snippet to execute in container sandbox',
    expectedOutput: 'stdout (string), stderr (string), exit_code (number), execution_time (ms)',
    instructions: 'Execute user-provided Python 3 code in an isolated container sandbox. Strip dangerous operating system calls and emit structured JSON execution logs.' 
  },
  { 
    id: 'skill-2', 
    name: 'Web Scraper & Content Parser', 
    desc: 'Extracts clean structured text, markdown, and metadata from target public URLs.', 
    cat: 'Search', 
    status: 'Enabled', 
    version: 'v2.0.1',
    execution: '15s HTTP Client', 
    executionType: 'HTTP Web Client',
    timeout: 15,
    lastUsed: '15m ago', 
    inputParams: 'url (string, required): Target public URL to crawl and scrape',
    expectedOutput: 'title (string), markdown_content (string), word_count (number), status_code (number)',
    instructions: 'Fetch target web pages using clean HTTP client, strip script/style tags, parse HTML DOM, and return clean GitHub-flavored markdown with extracted headings.' 
  },
  { 
    id: 'skill-3', 
    name: 'PDF Document Reader', 
    desc: 'Parses PDF documents, extracts text contents, and generates structured summaries.', 
    cat: 'Documents', 
    status: 'Enabled', 
    version: 'v1.4.0',
    execution: '20s Native Parser', 
    executionType: 'Native Parser',
    timeout: 20,
    lastUsed: '1h ago', 
    inputParams: 'file_path (string, required): Local or uploaded PDF document path',
    expectedOutput: 'document_summary (string), pages_count (number), extracted_tables (array)',
    instructions: 'Extract text layout and tabular figures from PDF stream, summarize key bullet points, and index section headings into structured JSON.' 
  },
  { 
    id: 'skill-4', 
    name: 'SQL Query Assistant', 
    desc: 'Generates optimized SQL queries and provides execution plan analysis.', 
    cat: 'Database', 
    status: 'Enabled', 
    version: 'v1.3.2',
    execution: '10s PostgreSQL Driver', 
    executionType: 'SQL Runner',
    timeout: 10,
    lastUsed: '3h ago', 
    inputParams: 'schema_context (string): Database DDL/tables, natural_query (string): User intent',
    expectedOutput: 'sql_query (string), explanation (string), recommended_indexes (array)',
    instructions: 'Target PostgreSQL dialect by default. Optimize joins, indexes, avoid Cartesian products, and write efficient CTEs with security checks against SQL injection.' 
  },
  { 
    id: 'skill-5', 
    name: 'GitHub Workflow Dispatcher', 
    desc: 'Triggers CI/CD GitHub action workflows and monitors repository status.', 
    cat: 'Dev Tools', 
    status: 'Enabled', 
    version: 'v1.1.0',
    execution: '25s GitHub API', 
    executionType: 'API Dispatcher',
    timeout: 25,
    lastUsed: '5h ago', 
    inputParams: 'repo (string): Owner/repo, workflow_id (string): Target yaml file, ref (string): Branch',
    expectedOutput: 'dispatch_status (string), run_url (string), run_id (number)',
    instructions: 'Interface with GitHub REST v3 API to dispatch repository workflow runs, inspect check suite statuses, and stream deployment build logs.' 
  },
  { 
    id: 'skill-6', 
    name: 'Custom Email Formatter', 
    desc: 'Transforms text notifications into responsive, styled HTML email templates.', 
    cat: 'Productivity', 
    status: 'Enabled', 
    version: 'v1.0.3',
    execution: '5s Template Engine', 
    executionType: 'Template Engine',
    timeout: 5,
    lastUsed: '1d ago', 
    inputParams: 'recipient_name (string), subject (string), message_body (string)',
    expectedOutput: 'html_template (string), plain_text_fallback (string)',
    instructions: 'Apply RETEH purple brand palette with inline CSS for cross-client responsive email rendering. Ensure WCAG AAA contrast and clean layout.' 
  },
  { 
    id: 'skill-7', 
    name: 'Text Summarization', 
    desc: 'Condenses lengthy articles, transcripts, and notes into concise executive briefs.', 
    cat: 'Productivity', 
    status: 'Enabled', 
    version: 'v1.5.0',
    execution: '15s Prompt Pipeline', 
    executionType: 'Prompt Instruction',
    timeout: 15,
    lastUsed: '2d ago', 
    inputParams: 'source_text (string, required): Longform text or notes, max_bullets (number, optional)',
    expectedOutput: 'executive_summary (string), key_takeaways (array of strings), read_time_saved (string)',
    instructions: 'Analyze input text for core thesis, extract pivotal quantitative arguments, and output bulleted executive brief without hallucinated claims.' 
  }
];

// Presets Catalog required by Section 5
const SKILL_PRESETS = [
  { 
    name: 'Python Code Assistant', 
    cat: 'Dev Tools', 
    rating: '4.9 • 24K installs', 
    version: 'v1.4.0',
    desc: 'Advanced Python sandbox assistant with static analysis, code refactoring, and test generation.', 
    execution: '30s Python Sandbox',
    executionType: 'Python Sandbox',
    timeout: 30,
    inputParams: 'code (string), action: "refactor" | "test" | "execute"',
    expectedOutput: 'result_code (string), test_suite (string), feedback (string)',
    instructions: 'Analyze AST and PEP 8 compliance. Optimize computational complexity and generate parameterized pytest test cases.' 
  },
  { 
    name: 'Web Content Summarizer', 
    cat: 'Search', 
    rating: '4.8 • 18K installs', 
    version: 'v2.1.0',
    desc: 'Crawls and produces executive intelligence briefings from news articles and web blogs.', 
    execution: '20s HTTP Client',
    executionType: 'HTTP Web Client',
    timeout: 20,
    inputParams: 'target_url (string), focus_topics (comma-separated string)',
    expectedOutput: 'briefing (string), source_citations (array)',
    instructions: 'Extract web page content, filter out ads, and synthesize factual conclusions grouped by focus topics.' 
  },
  { 
    name: 'PDF Summarization', 
    cat: 'Documents', 
    rating: '4.7 • 12K installs', 
    version: 'v1.3.0',
    desc: 'Deep multi-page PDF analyzer that extracts financial tables, charts, and section summaries.', 
    execution: '30s Native Parser',
    executionType: 'Native Parser',
    timeout: 30,
    inputParams: 'file_path (string), extract_tables (boolean)',
    expectedOutput: 'executive_summary (string), tables (array of CSV blocks)',
    instructions: 'Stream PDF pages, preserve structural headings, identify numeric financial tables, and generate high-level executive briefs.' 
  },
  { 
    name: 'SQL Query Generator', 
    cat: 'Database', 
    rating: '4.9 • 31K installs', 
    version: 'v2.0.0',
    desc: 'Translates conversational English questions directly into production-grade SQL with EXPLAIN plans.', 
    execution: '10s SQL Runner',
    executionType: 'SQL Runner',
    timeout: 10,
    inputParams: 'schema_ddl (string), user_question (string)',
    expectedOutput: 'sql (string), query_cost_estimate (string)',
    instructions: 'Construct ANSI SQL queries using appropriate indexing and CTEs. Prevent table locks and full table scans on large tables.' 
  },
  { 
    name: 'GitHub Workflow Assistant', 
    cat: 'Dev Tools', 
    rating: '4.8 • 15K installs', 
    version: 'v1.2.0',
    desc: 'Automates PR reviews, syncs GitHub Actions runs, and generates release notes.', 
    execution: '25s GitHub API',
    executionType: 'API Dispatcher',
    timeout: 25,
    inputParams: 'repo_name (string), pull_request_id (number)',
    expectedOutput: 'review_comments (array), approve_status (string)',
    instructions: 'Inspect GitHub PR diff chunks, flag security vulnerabilities, and draft changelog bullet points.' 
  },
  { 
    name: 'Email Formatter', 
    cat: 'Productivity', 
    rating: '4.6 • 9K installs', 
    version: 'v1.1.0',
    desc: 'Formats system alerts and transactional messages into dark-mode compatible HTML emails.', 
    execution: '5s Template Engine',
    executionType: 'Template Engine',
    timeout: 5,
    inputParams: 'subject (string), body (string), cta_link (string)',
    expectedOutput: 'html_body (string), plain_text (string)',
    instructions: 'Render modern HTML templates with purple neon accents, mobile responsiveness, and bulletproof Outlook tables.' 
  },
  { 
    name: 'Text Summarizer', 
    cat: 'Productivity', 
    rating: '4.9 • 42K installs', 
    version: 'v1.6.0',
    desc: 'High-speed text distillation model that outputs structured key findings and action items.', 
    execution: '15s Prompt Pipeline',
    executionType: 'Prompt Instruction',
    timeout: 15,
    inputParams: 'text (string), output_style: "bullets" | "tldr" | "action_items"',
    expectedOutput: 'summary (string), key_actions (array)',
    instructions: 'Condense unstructured text into concise bulleted takeaways while maintaining 100% fidelity to the source claims.' 
  }
];

// Helper to simulate skill execution with mock demonstration logic
const simulateSkillExecution = (skill, sampleInput) => {
  const name = (skill.name || '').toLowerCase();
  const inputStr = typeof sampleInput === 'string' ? sampleInput : JSON.stringify(sampleInput);

  if (name.includes('python')) {
    return {
      success: true,
      statusCode: 200,
      duration: '142ms',
      output: `[Simulated Mock Execution - Isolated Python 3.12 Sandbox]\n> Running input code...\n> Stdout:\nHello from RETEH Python Sandbox!\nResult: 42 (computed in 0.002s)\nMemory Peak: 14.8 MB\n> Stderr: [None]\n> Return Code: 0`
    };
  }

  if (name.includes('scraper') || name.includes('search')) {
    return {
      success: true,
      statusCode: 200,
      duration: '318ms',
      output: `[Simulated Mock Execution - HTTP Client Crawl]\n> Target: ${inputStr || 'https://example.com/api'}\n> Status: 200 OK (Content-Type: text/html)\n> Extracted Title: "AI Architecture & Plugins Standard"\n> Cleaned Markdown: Successfully parsed 1,480 words.\n> Outbound links indexed: 12 links.`
    };
  }

  if (name.includes('pdf') || name.includes('document')) {
    return {
      success: true,
      statusCode: 200,
      duration: '420ms',
      output: `[Simulated Mock Execution - Native PDF Parser]\n> Parsed Document: ${inputStr || 'sample_specs.pdf'}\n> Page Count: 8 pages\n> Extracted Tables: 2 financial summary grids\n> Key Findings: 100% text fidelity achieved without OCR errors.`
    };
  }

  if (name.includes('sql') || name.includes('database')) {
    return {
      success: true,
      statusCode: 200,
      duration: '85ms',
      output: `[Simulated Mock Execution - SQL Engine]\n-- Query generated for input: "${inputStr || 'Top active users'}"\nSELECT u.id, u.username, COUNT(a.id) AS action_count\nFROM users u\nJOIN activities a ON u.id = a.user_id\nWHERE u.is_active = true\nGROUP BY u.id, u.username\nORDER BY action_count DESC\nLIMIT 10;\n-- Execution Plan: Index Scan using idx_users_active (Cost: 0.04ms)`
    };
  }

  if (name.includes('github') || name.includes('workflow')) {
    return {
      success: true,
      statusCode: 200,
      duration: '190ms',
      output: `[Simulated Mock Execution - GitHub REST v3]\n> Dispatching workflow for ref: "${inputStr || 'main'}"\n> Status: 204 No Content (Dispatched successfully)\n> Workflow Run ID: #849102\n> Tracking URL: https://github.com/reteh-ai/engine/actions/runs/849102`
    };
  }

  if (name.includes('email')) {
    return {
      success: true,
      statusCode: 200,
      duration: '64ms',
      output: `[Simulated Mock Execution - Template Engine]\n> Generated HTML Email:\n<div style="background:#0a0a0c; color:#ffffff; padding:24px; font-family:sans-serif; border-radius:12px; border:1px solid #7c3aed;">\n  <h2 style="color:#c084fc; margin-top:0;">RETEH Notification</h2>\n  <p>${inputStr || 'Your scheduled agent workflow completed successfully.'}</p>\n  <a href="#" style="background:#7c3aed; color:#fff; padding:8px 16px; border-radius:6px; text-decoration:none; display:inline-block;">Open Dashboard</a>\n</div>`
    };
  }

  // Default text summarizer or general skill
  return {
    success: true,
    statusCode: 200,
    duration: '110ms',
    output: `[Simulated Mock Execution - Prompt Pipeline]\n> Input length: ${inputStr.length} characters\n> Executive Summary:\n  • Analyzed core objectives and validated constraints.\n  • Extracted 3 high-impact takeaways from provided context.\n  • Verification status: Validated against declared parameters.`
  };
};

export default function ControlSkills({ setHeaderActions }) {
  // State initialization with localStorage persistence
  const [skillList, setSkillList] = useState(() => {
    try {
      const saved = localStorage.getItem(SKILLS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to load skills from localStorage:', err);
    }
    return INITIAL_SKILLS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const presetsRef = useRef(null);

  // Modal / Dialog States
  const [detailSkill, setDetailSkill] = useState(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [testModalSkill, setTestModalSkill] = useState(null);

  // Form State for Install Custom Skill
  const [installForm, setInstallForm] = useState({
    name: '',
    cat: 'Dev Tools',
    version: 'v1.0.0',
    desc: '',
    instructions: '',
    inputParams: '',
    expectedOutput: '',
    executionType: 'Prompt Instruction'
  });
  const [formError, setFormError] = useState(null);

  // Settings Edit Form State
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    cat: 'Dev Tools',
    version: 'v1.0.0',
    desc: '',
    instructions: '',
    inputParams: '',
    expectedOutput: '',
    executionType: 'Prompt Instruction',
    timeout: 30,
    status: 'Enabled'
  });

  // Test Skill Simulation State
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

  // Toast Notification State
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Persist skillList to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(skillList));
    } catch (err) {
      console.warn('Failed to save skills to localStorage:', err);
    }
  }, [skillList]);

  // Click outside listener for presets dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (presetsRef.current && !presetsRef.current.contains(e.target)) {
        setIsPresetsOpen(false);
      }
    };
    if (isPresetsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPresetsOpen]);

  // Sync Header Actions into parent top bar
  useEffect(() => {
    if (setHeaderActions) {
      setHeaderActions(
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
          {/* Skill Presets Dropdown */}
          <div ref={presetsRef} style={{ position: 'relative' }}>
            <button 
              className={`btn ${isPresetsOpen ? 'btn-primary' : ''}`}
              onClick={() => setIsPresetsOpen(prev => !prev)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <Store size={16} />
              Skill Presets
              <ChevronDown size={14} style={{ transform: isPresetsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
            </button>

            {isPresetsOpen && (
              <div 
                className="glass-card" 
                style={{ 
                  position: 'absolute', 
                  top: 'calc(100% + 8px)', 
                  right: 0, 
                  width: '380px', 
                  padding: '16px', 
                  zIndex: 100, 
                  boxShadow: 'var(--shadow-glow)', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px',
                  background: '#121217',
                  border: '1px solid var(--border-glow)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={16} color="var(--accent-primary)" />
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0 }}>Skill Presets Catalog</h4>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{SKILL_PRESETS.length} Available</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                  {SKILL_PRESETS.map((preset, idx) => {
                    const isInstalled = skillList.some(s => s.name.toLowerCase() === preset.name.toLowerCase());
                    const Icon = getSkillIcon(preset.name, preset.cat);
                    return (
                      <div key={idx} style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                          <div style={{ padding: '6px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon size={14} />
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{preset.name}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{preset.cat} • {preset.rating}</div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
                          <button 
                            className="btn"
                            onClick={() => handleCustomizePreset(preset)}
                            title="Customize before installing"
                            style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                          >
                            <Edit3 size={12} />
                          </button>

                          <button 
                            className={`btn ${isInstalled ? '' : 'btn-primary'}`} 
                            onClick={() => handleInstallPreset(preset)}
                            disabled={isInstalled}
                            style={{ padding: '5px 12px', fontSize: '0.75rem', minWidth: '70px', textAlign: 'center' }}
                          >
                            {isInstalled ? 'Installed' : 'Install'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Install Custom Skill Button */}
          <button 
            onClick={() => handleOpenInstallModal()} 
            className="btn btn-primary" 
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Plus size={16} /> Install Skill
          </button>
        </div>
      );
    }
  }, [setHeaderActions, isPresetsOpen, skillList]);

  // Open Install Modal
  const handleOpenInstallModal = (prefillData = null) => {
    setFormError(null);
    if (prefillData) {
      setInstallForm({
        name: prefillData.name || '',
        cat: prefillData.cat || 'Dev Tools',
        version: prefillData.version || 'v1.0.0',
        desc: prefillData.desc || '',
        instructions: prefillData.instructions || '',
        inputParams: prefillData.inputParams || '',
        expectedOutput: prefillData.expectedOutput || '',
        executionType: prefillData.executionType || 'Prompt Instruction'
      });
    } else {
      setInstallForm({
        name: '',
        cat: 'Dev Tools',
        version: 'v1.0.0',
        desc: '',
        instructions: '',
        inputParams: '',
        expectedOutput: '',
        executionType: 'Prompt Instruction'
      });
    }
    setIsInstallModalOpen(true);
  };

  // Customize Preset before installing
  const handleCustomizePreset = (preset) => {
    setIsPresetsOpen(false);
    handleOpenInstallModal(preset);
  };

  // Direct Install Preset
  const handleInstallPreset = (preset) => {
    const isInstalled = skillList.some(s => s.name.toLowerCase() === preset.name.toLowerCase());
    if (isInstalled) {
      showToast(`Skill "${preset.name}" is already installed.`);
      return;
    }

    const newSkill = {
      id: `skill-${Date.now()}`,
      name: preset.name,
      desc: preset.desc,
      cat: preset.cat,
      status: 'Enabled',
      version: preset.version || 'v1.0.0',
      execution: preset.execution || '30s sandbox',
      executionType: preset.executionType || 'Prompt Instruction',
      timeout: preset.timeout || 30,
      lastUsed: 'Just installed',
      inputParams: preset.inputParams || 'input (string): Sample task input',
      expectedOutput: preset.expectedOutput || 'result (string): Processed task result',
      instructions: preset.instructions || 'Execute skill task according to system prompt.'
    };

    setSkillList(prev => [newSkill, ...prev]);
    showToast(`Installed preset "${preset.name}"!`);
    setIsPresetsOpen(false);
  };

  // Submit Install Custom Skill
  const handleInstallSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    const name = installForm.name.trim();
    const version = installForm.version.trim();
    const desc = installForm.desc.trim();

    // 1. Validate required fields
    if (!name) {
      setFormError('Skill Name is required.');
      return;
    }
    if (!version) {
      setFormError('Version is required.');
      return;
    }
    if (!desc) {
      setFormError('Please provide a skill description.');
      return;
    }

    // 2. Validate version format
    const versionRegex = /^v?\d+(\.\d+)*(-[\w\.]+)?$/i;
    if (!versionRegex.test(version)) {
      setFormError('Version must follow semantic format (e.g. v1.0.0 or 1.0.0).');
      return;
    }

    // 3. Prevent duplicate skill names
    const duplicate = skillList.some(s => s.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      setFormError(`A skill named "${name}" already exists in your inventory.`);
      return;
    }

    // 4. Create new skill entry
    const newSkill = {
      id: `skill-${Date.now()}`,
      name: name,
      cat: installForm.cat,
      version: version.startsWith('v') ? version : `v${version}`,
      desc: desc,
      status: 'Enabled',
      execution: `${installForm.executionType} (30s)`,
      executionType: installForm.executionType,
      timeout: 30,
      lastUsed: 'Just created',
      inputParams: installForm.inputParams.trim() || 'payload (string, optional): Input parameters',
      expectedOutput: installForm.expectedOutput.trim() || 'output (string): Formatted skill response',
      instructions: installForm.instructions.trim() || 'Execute instructions cleanly with parameter checks.'
    };

    setSkillList(prev => [newSkill, ...prev]);
    showToast(`Skill "${newSkill.name}" created successfully!`);
    setIsInstallModalOpen(false);
  };

  // Toggle Enable / Disable Status
  const handleToggle = (id, e) => {
    if (e) e.stopPropagation();
    const target = skillList.find(s => s.id === id);
    if (!target) return;
    const newStatus = target.status === 'Enabled' ? 'Disabled' : 'Enabled';

    setSkillList(prev => prev.map(s => s.id === id ? { ...s, status: newStatus } : s));
    if (detailSkill && detailSkill.id === id) {
      setDetailSkill(prev => prev ? { ...prev, status: newStatus } : null);
    }
    if (editingSkill && editingSkill.id === id) {
      setEditingSkill(prev => prev ? { ...prev, status: newStatus } : null);
      setSettingsForm(prev => ({ ...prev, status: newStatus }));
    }
    showToast(`Skill "${target.name}" is now ${newStatus}.`);
  };

  // Delete Skill with confirmation
  const handleDelete = (id, e) => {
    if (e) e.stopPropagation();
    const target = skillList.find(s => s.id === id);
    if (!target) return;

    if (window.confirm(`Are you sure you want to remove skill "${target.name}"?`)) {
      setSkillList(prev => prev.filter(s => s.id !== id));
      if (detailSkill && detailSkill.id === id) {
        setDetailSkill(null);
      }
      if (editingSkill && editingSkill.id === id) {
        setEditingSkill(null);
        setIsSettingsModalOpen(false);
      }
      if (testModalSkill && testModalSkill.id === id) {
        setTestModalSkill(null);
      }
      showToast(`Skill "${target.name}" was deleted.`);
    }
  };

  // Open Settings Dialog
  const handleOpenSettings = (skill, e) => {
    if (e) e.stopPropagation();
    setEditingSkill(skill);
    setSettingsForm({
      name: skill.name || '',
      cat: skill.cat || 'Dev Tools',
      version: skill.version || 'v1.0.0',
      desc: skill.desc || '',
      instructions: skill.instructions || '',
      inputParams: skill.inputParams || '',
      expectedOutput: skill.expectedOutput || '',
      executionType: skill.executionType || 'Prompt Instruction',
      timeout: skill.timeout || 30,
      status: skill.status || 'Enabled'
    });
    setIsSettingsModalOpen(true);
  };

  // Save Settings Changes
  const handleSaveSettings = (e) => {
    e.preventDefault();
    if (!editingSkill) return;

    const updated = {
      ...editingSkill,
      name: settingsForm.name.trim() || editingSkill.name,
      cat: settingsForm.cat,
      version: settingsForm.version.trim() || editingSkill.version,
      desc: settingsForm.desc.trim() || editingSkill.desc,
      instructions: settingsForm.instructions.trim() || editingSkill.instructions,
      inputParams: settingsForm.inputParams.trim() || editingSkill.inputParams,
      expectedOutput: settingsForm.expectedOutput.trim() || editingSkill.expectedOutput,
      executionType: settingsForm.executionType,
      timeout: Number(settingsForm.timeout) || 30,
      execution: `${settingsForm.executionType} (${settingsForm.timeout}s)`,
      status: settingsForm.status
    };

    setSkillList(prev => prev.map(s => s.id === editingSkill.id ? updated : s));
    if (detailSkill && detailSkill.id === editingSkill.id) {
      setDetailSkill(updated);
    }
    showToast(`Settings saved for "${updated.name}".`);
    setIsSettingsModalOpen(false);
  };

  // Launch Test Skill Action
  const handleOpenTestModal = (skill, e) => {
    if (e) e.stopPropagation();
    setTestModalSkill(skill);
    setTestInput(skill.inputParams ? `// Sample input for ${skill.name}\n{\n  "query": "test run",\n  "mode": "standard"\n}` : 'Sample test parameter payload');
    setTestResult(null);
    setIsTesting(false);
  };

  // Execute Simulated Test
  const handleRunTest = () => {
    if (!testModalSkill) return;
    setIsTesting(true);
    setTestResult(null);

    setTimeout(() => {
      const res = simulateSkillExecution(testModalSkill, testInput);
      setTestResult(res);
      setIsTesting(false);
      showToast(`Test completed in ${res.duration}.`);
    }, 600);
  };

  // Categories list matching specification + dynamic custom additions
  const standardCategories = ['All', 'Dev Tools', 'Search', 'Documents', 'Database', 'Productivity'];
  const dynamicCategories = Array.from(new Set(skillList.map(s => s.cat))).filter(c => !standardCategories.includes(c));
  const categories = [...standardCategories, ...dynamicCategories];

  // Filtering by search query & category
  const filteredSkills = skillList.filter(s => {
    const matchesCategory = selectedCategory === 'All' || s.cat === selectedCategory;
    if (!matchesCategory) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.name.toLowerCase().includes(q);
      const matchDesc = s.desc.toLowerCase().includes(q);
      const matchCat = s.cat.toLowerCase().includes(q);
      const matchInstructions = s.instructions?.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat && !matchInstructions) return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', gap: '24px' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 1000,
          background: 'var(--accent-gradient)',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-glow)',
          fontSize: '0.875rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <Check size={18} />
          {toastMsg}
        </div>
      )}

      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Search Bar & Category Filter Pills */}
        <div className="glass-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search installed skills by name, description, category, or instructions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category Filter Chips with Dynamic Counts */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '4px' }}>Filter:</span>
            {categories.map((cat, idx) => {
              const count = cat === 'All' ? skillList.length : skillList.filter(s => s.cat === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-color)',
                    background: isSelected ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.03)',
                    color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{cat}</span>
                  <span style={{
                    fontSize: '0.7rem',
                    padding: '1px 5px',
                    borderRadius: '10px',
                    background: isSelected ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                    color: isSelected ? '#ffffff' : 'var(--text-muted)'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skills Table Box */}
        <div className="glass-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ maxHeight: '480px', overflowY: 'auto', overflowX: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ width: '54%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Skill</th>
                  <th style={{ width: '18%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Category</th>
                  <th style={{ width: '15%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Execution</th>
                  <th style={{ width: '13%', padding: '12px 16px', fontWeight: 500, textAlign: 'right', background: 'var(--bg-card)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSkills.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '48px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <Sparkles size={36} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          No skills found matching your query
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', maxWidth: '360px' }}>
                          Try adjusting your search terms, selecting another category, or installing curated skills from presets.
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                          <button 
                            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }} 
                            className="btn" 
                            style={{ fontSize: '0.78rem' }}
                          >
                            Reset Filters
                          </button>
                          <button 
                            onClick={() => setIsPresetsOpen(true)} 
                            className="btn btn-primary" 
                            style={{ fontSize: '0.78rem' }}
                          >
                            Browse Presets
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSkills.map((s) => {
                    const Icon = getSkillIcon(s.name, s.cat);
                    const isEnabled = s.status === 'Enabled';
                    return (
                      <tr 
                        key={s.id} 
                        onClick={() => setDetailSkill(s)}
                        style={{ 
                          borderBottom: '1px solid var(--border-color)', 
                          cursor: 'pointer',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Icon size={18} />
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</span>
                                <span 
                                  onClick={(e) => handleToggle(s.id, e)}
                                  title="Click to toggle status"
                                  className="badge" 
                                  style={{ 
                                    cursor: 'pointer',
                                    fontSize: '0.68rem',
                                    padding: '2px 8px',
                                    background: isEnabled ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.05)', 
                                    color: isEnabled ? '#4ade80' : 'var(--text-muted)',
                                    border: `1px solid ${isEnabled ? 'rgba(34, 197, 94, 0.3)' : 'var(--border-color)'}`
                                  }}
                                >
                                  • {s.status}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.35', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.desc}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{s.cat}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <span title={s.execution}>{s.execution}</span>
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => { e.stopPropagation(); setDetailSkill(s); }} 
                              title="Information & Details"
                            >
                              <Info size={15} color="var(--text-secondary)" />
                            </button>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => handleOpenSettings(s, e)} 
                              title="Skill Settings & Configuration"
                            >
                              <Settings size={15} color="var(--accent-indigo)" />
                            </button>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => handleDelete(s.id, e)} 
                              title="Delete Skill"
                            >
                              <Trash2 size={15} color="var(--accent-rose)" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Actions Column */}
      <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { 
                title: 'Browse Presets', 
                sub: 'Explore verified skill templates', 
                icon: Store, 
                action: () => setIsPresetsOpen(prev => !prev) 
              },
              { 
                title: 'Install Custom Skill', 
                sub: 'Create tailored agent capability', 
                icon: Plus, 
                action: () => handleOpenInstallModal() 
              },
              { 
                title: 'Skill Settings', 
                sub: 'Configure runtime parameters', 
                icon: Sliders, 
                action: () => {
                  if (skillList.length > 0) handleOpenSettings(skillList[0]);
                } 
              },
            ].map((qa, idx) => {
              const Icon = qa.icon;
              return (
                <div key={idx} onClick={qa.action} style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={16} color="var(--accent-indigo)" />
                    <div>
                      <div style={{ fontWeight: 600 }}>{qa.title}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
                    </div>
                  </div>
                  <ArrowRight size={14} color="var(--text-muted)" />
                </div>
              );
            })}
          </div>

          {/* Skill Status Summary Calculated Dynamically */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '10px', fontWeight: 600 }}>
              SKILL STATUS SUMMARY
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#4ade80' }}>
                  {skillList.filter(s => s.status === 'Enabled').length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Active Skills</div>
              </div>
              <div style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {skillList.length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Total Skills</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. INSTALL CUSTOM SKILL MODAL */}
      {isInstallModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={18} />
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                  Install Custom Skill
                </h3>
              </div>
              <button onClick={() => setIsInstallModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} flexShrink={0} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleInstallSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Skill Name <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <input 
                  type="text"
                  placeholder="e.g. Docker Compose Architect"
                  value={installForm.name}
                  onChange={(e) => setInstallForm({ ...installForm, name: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Category <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <select
                    value={installForm.cat}
                    onChange={(e) => setInstallForm({ ...installForm, cat: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Dev Tools" style={{ background: '#111' }}>Dev Tools</option>
                    <option value="Search" style={{ background: '#111' }}>Search</option>
                    <option value="Documents" style={{ background: '#111' }}>Documents</option>
                    <option value="Database" style={{ background: '#111' }}>Database</option>
                    <option value="Productivity" style={{ background: '#111' }}>Productivity</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Version <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <input 
                    type="text"
                    placeholder="v1.0.0"
                    value={installForm.version}
                    onChange={(e) => setInstallForm({ ...installForm, version: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Execution Type <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <select
                    value={installForm.executionType}
                    onChange={(e) => setInstallForm({ ...installForm, executionType: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Prompt Instruction" style={{ background: '#111' }}>Prompt Instruction (LLM Directives)</option>
                    <option value="Python Sandbox" style={{ background: '#111' }}>Python Sandbox (Isolated Code Exec)</option>
                    <option value="HTTP Web Client" style={{ background: '#111' }}>HTTP Web Client (Network Scraping)</option>
                    <option value="Native Parser" style={{ background: '#111' }}>Native Parser (Document Extraction)</option>
                    <option value="SQL Runner" style={{ background: '#111' }}>SQL Runner (Database Client)</option>
                    <option value="API Dispatcher" style={{ background: '#111' }}>API Dispatcher (External Hook)</option>
                    <option value="Template Engine" style={{ background: '#111' }}>Template Engine (HTML/CSS Formatter)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Description <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <input 
                  type="text"
                  placeholder="Describe the skill's specific agent capability..."
                  value={installForm.desc}
                  onChange={(e) => setInstallForm({ ...installForm, desc: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Instructions / System Directives
                </label>
                <textarea 
                  rows={3}
                  placeholder="Provide precise execution instructions, guidelines, and behavioral constraints..."
                  value={installForm.instructions}
                  onChange={(e) => setInstallForm({ ...installForm, instructions: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem',
                    outline: 'none',
                    lineHeight: 1.4
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Input Parameters (Optional)
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. query (string), timeout (sec)"
                    value={installForm.inputParams}
                    onChange={(e) => setInstallForm({ ...installForm, inputParams: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Expected Output (Optional)
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. markdown_summary, json_metrics"
                    value={installForm.expectedOutput}
                    onChange={(e) => setInstallForm({ ...installForm, expectedOutput: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setIsInstallModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Install Skill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. SKILL INFORMATION & DETAILS DIALOG */}
      {detailSkill && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {React.createElement(getSkillIcon(detailSkill.name, detailSkill.cat), { size: 22 })}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#fff' }}>
                      {detailSkill.name}
                    </h3>
                    <span className="badge" style={{ fontSize: '0.7rem' }}>{detailSkill.version || 'v1.0.0'}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Category: <span style={{ color: 'var(--text-secondary)' }}>{detailSkill.cat}</span> • Execution: {detailSkill.execution}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setDetailSkill(null)} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px', maxHeight: '65vh', overflowY: 'auto' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Description
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                  {detailSkill.desc}
                </p>
              </div>

              {/* Status and Execution Engine */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>STATUS</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <span className="badge" style={{ 
                      background: detailSkill.status === 'Enabled' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                      color: detailSkill.status === 'Enabled' ? '#4ade80' : 'var(--text-muted)'
                    }}>
                      • {detailSkill.status}
                    </span>
                    <button 
                      onClick={() => handleToggle(detailSkill.id)}
                      className="btn" 
                      style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                    >
                      {detailSkill.status === 'Enabled' ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>

                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>RUNTIME ENGINE</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-indigo)', fontWeight: 600, marginTop: '6px' }}>
                    {detailSkill.execution}
                  </div>
                </div>
              </div>

              {/* System Prompt / Skill Instructions */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  System Prompt / Skill Instructions
                </label>
                <div style={{
                  marginTop: '6px',
                  padding: '12px',
                  borderRadius: '8px',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                  lineHeight: '1.5',
                  color: 'var(--badge-text)',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '160px',
                  overflowY: 'auto'
                }}>
                  {detailSkill.instructions || 'Standard skill execution instructions.'}
                </div>
              </div>

              {/* Expected Inputs and Outputs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Parameters & Contracts
                </label>
                <div style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.78rem' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: 600, marginBottom: '2px' }}>Expected Inputs:</div>
                  <div style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{detailSkill.inputParams || 'input (string, required)'}</div>
                </div>
                <div style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.78rem' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: 600, marginBottom: '2px' }}>Expected Output:</div>
                  <div style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{detailSkill.expectedOutput || 'output (string): Standard formatted result'}</div>
                </div>
              </div>

              {/* Sandbox Isolation Safeguards */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Security & Sandbox Constraints
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.72rem',
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    <ShieldCheck size={12} color="var(--accent-primary)" />
                    Isolated Execution Sandbox
                  </span>
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.72rem',
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    <Clock size={12} color="var(--accent-primary)" />
                    Timeout Safeguard ({detailSkill.timeout || 30}s)
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(0,0,0,0.2)'
            }}>
              <button 
                onClick={(e) => handleDelete(detailSkill.id, e)}
                className="btn" 
                style={{ color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
              >
                <Trash2 size={14} /> Delete Skill
              </button>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={(e) => handleOpenTestModal(detailSkill, e)}
                  className="btn" 
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', borderColor: 'var(--accent-primary)' }}
                >
                  <Play size={14} color="var(--accent-primary)" /> Test Skill
                </button>
                <button 
                  onClick={(e) => handleOpenSettings(detailSkill, e)}
                  className="btn" 
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                >
                  <Settings size={14} /> Configure
                </button>
                <button 
                  onClick={() => setDetailSkill(null)}
                  className="btn btn-primary" 
                  style={{ fontSize: '0.8rem' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. SKILL SETTINGS & CONFIGURATION DIALOG */}
      {isSettingsModalOpen && editingSkill && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '520px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} color="var(--accent-primary)" />
                <h4 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: '#fff' }}>
                  Configure: {editingSkill.name}
                </h4>
              </div>
              <button onClick={() => setIsSettingsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Skill Name
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Description
                </label>
                <input
                  type="text"
                  value={settingsForm.desc}
                  onChange={(e) => setSettingsForm({ ...settingsForm, desc: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Status
                  </label>
                  <select
                    value={settingsForm.status}
                    onChange={(e) => setSettingsForm({ ...settingsForm, status: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem'
                    }}
                  >
                    <option value="Enabled" style={{ background: '#111' }}>Enabled</option>
                    <option value="Disabled" style={{ background: '#111' }}>Disabled</option>
                    <option value="Draft" style={{ background: '#111' }}>Draft</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Execution Timeout ({settingsForm.timeout}s)
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="180"
                    step="5"
                    value={settingsForm.timeout}
                    onChange={(e) => setSettingsForm({ ...settingsForm, timeout: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)', marginTop: '8px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Execution Type
                </label>
                <select
                  value={settingsForm.executionType}
                  onChange={(e) => setSettingsForm({ ...settingsForm, executionType: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                >
                  <option value="Prompt Instruction" style={{ background: '#111' }}>Prompt Instruction (LLM Directives)</option>
                  <option value="Python Sandbox" style={{ background: '#111' }}>Python Sandbox (Isolated Code Exec)</option>
                  <option value="HTTP Web Client" style={{ background: '#111' }}>HTTP Web Client (Network Scraping)</option>
                  <option value="Native Parser" style={{ background: '#111' }}>Native Parser (Document Extraction)</option>
                  <option value="SQL Runner" style={{ background: '#111' }}>SQL Runner (Database Client)</option>
                  <option value="API Dispatcher" style={{ background: '#111' }}>API Dispatcher (External Hook)</option>
                  <option value="Template Engine" style={{ background: '#111' }}>Template Engine (HTML/CSS Formatter)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Skill Instructions / System Directive
                </label>
                <textarea
                  rows={3}
                  value={settingsForm.instructions}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instructions: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Input Parameters
                </label>
                <input
                  type="text"
                  value={settingsForm.inputParams}
                  onChange={(e) => setSettingsForm({ ...settingsForm, inputParams: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsModalOpen(false);
                    handleOpenTestModal(editingSkill);
                  }}
                  className="btn"
                  style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Play size={13} color="var(--accent-primary)" /> Test Skill
                </button>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" onClick={() => setIsSettingsModalOpen(false)} className="btn">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. TEST SKILL SIMULATION MODAL */}
      {testModalSkill && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 1001,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '580px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Play size={16} />
                </div>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: '#fff' }}>
                    Test Skill: {testModalSkill.name}
                  </h4>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Runtime: {testModalSkill.execution}
                  </span>
                </div>
              </div>
              <button onClick={() => setTestModalSkill(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            {/* Disclaimer Banner */}
            <div style={{
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'rgba(168, 85, 247, 0.1)',
              border: '1px solid rgba(168, 85, 247, 0.25)',
              color: 'var(--accent-primary)',
              fontSize: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <ShieldCheck size={14} flexShrink={0} />
              <span>Simulated Mock Execution — Evaluates input parameters without executing arbitrary host code.</span>
            </div>

            {/* Parameter Specification */}
            <div style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>DECLARED PARAMETERS:</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                {testModalSkill.inputParams || 'input (string, required)'}
              </div>
            </div>

            {/* Test Input Text Area */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                Sample Input Payload
              </label>
              <textarea
                rows={4}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Enter sample text, parameters, or JSON payload to test..."
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 12px',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                  outline: 'none',
                  lineHeight: 1.4
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button 
                type="button" 
                onClick={() => setTestInput('// Default sample\n{\n  "demo": true\n}')} 
                className="btn" 
                style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <RotateCcw size={12} /> Reset Sample
              </button>

              <button 
                type="button"
                onClick={handleRunTest} 
                disabled={isTesting}
                className="btn btn-primary"
                style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {isTesting ? (
                  <>
                    <Zap size={14} className="spin" /> Executing in Sandbox...
                  </>
                ) : (
                  <>
                    <Play size={14} /> Run Test
                  </>
                )}
              </button>
            </div>

            {/* Simulated Test Output Display */}
            {testResult && (
              <div style={{
                marginTop: '6px',
                padding: '14px',
                borderRadius: '10px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '1px solid var(--border-glow)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80' }}>
                      Status: {testResult.statusCode} OK
                    </span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Duration: {testResult.duration}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    SIMULATED DEMO RESULT
                  </span>
                </div>

                <pre style={{
                  margin: 0,
                  padding: '10px',
                  background: 'rgba(0,0,0,0.4)',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontFamily: 'var(--font-mono)',
                  color: '#e2e8f0',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  border: '1px solid rgba(255,255,255,0.05)'
                }}>
                  {testResult.output}
                </pre>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button 
                type="button" 
                onClick={() => setTestModalSkill(null)} 
                className="btn" 
                style={{ fontSize: '0.8rem' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
