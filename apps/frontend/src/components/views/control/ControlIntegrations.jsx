import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Settings, 
  MoreHorizontal, 
  Compass, 
  PlusCircle, 
  Webhook, 
  Key, 
  ChevronLeft, 
  ChevronRight,
  Send,
  Radio,
  CheckCircle,
  XCircle,
  AlertCircle,
  ExternalLink,
  GitBranch,
  Star,
  RefreshCw,
  Lock,
  Globe,
  Mail,
  Calendar,
  MessageSquare,
  Smartphone,
  Bot,
  FileText
} from 'lucide-react';
import { 
  fetchIntegrations, 
  toggleIntegration, 
  sendBroadcastAlert,
  fetchGithubStatus,
  connectGithub,
  disconnectGithub,
  fetchGithubRepos,
  fetchGoogleStatus,
  connectGoogle,
  disconnectGoogle,
  fetchGmailMessages,
  fetchCalendarEvents,
  fetchDriveFiles,
  fetchChannelsStatus,
  configureChannel,
  disconnectChannel,
  simulateChannelMessage
} from '../../../services/api';

const WhatsAppIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="12" fill="#25D366"/>
    <path d="M17.5 14.4c-.3-.2-1.7-.8-2-.9-.3-.1-.5-.1-.7.2-.2.3-.8.9-1 1.1-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.7.1-.1.3-.4.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.7-.9-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.8 5.1.8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.7-.1 2.1-.9 2.4-1.7.3-.8.3-1.6.2-1.7-.1-.1-.3-.2-.6-.4z" fill="#ffffff"/>
  </svg>
);

// Brand SVG Logos
const GmailIcon = () => (
  <svg width="20" height="20" viewBox="0 45 512 410">
    <g fill="none" fillRule="evenodd">
      <g fillRule="nonzero">
        <path fill="#4285F4" d="M34.91 448.818h81.454V251L0 163.727V413.91c0 19.287 15.622 34.91 34.91 34.91z"/>
        <path fill="#34A853" d="M395.636 448.818h81.455c19.287 0 34.909-15.622 34.909-34.909V163.727L395.636 251z"/>
        <path fill="#FBBC04" d="M395.636 99.727V251L512 163.727v-46.545c0-43.142-49.25-67.782-83.782-41.891z"/>
      </g>
      <path fill="#EA4335" d="M116.364 251V99.727L256 204.455 395.636 99.727V251L256 355.727z"/>
      <path fill="#C5221F" fillRule="nonzero" d="M0 117.182v46.545L116.364 251V99.727L83.782 75.291C49.25 49.4 0 74.04 0 117.18z"/>
    </g>
  </svg>
);

const DriveIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M7.71 3.5L1.42 14.39L4.57 19.85L10.86 8.96L7.71 3.5Z" fill="#0066DA"/>
    <path d="M16.29 3.5H7.71L10.86 8.96H19.44L16.29 3.5Z" fill="#00AC47"/>
    <path d="M19.44 8.96H10.86L14.01 14.42L22.58 14.39L19.44 8.96Z" fill="#EA4335"/>
    <path d="M14.01 14.42L10.86 8.96L4.57 19.85H17.15L14.01 14.42Z" fill="#2684FC"/>
    <path d="M16.29 3.5L22.58 14.39L19.44 19.85L13.15 8.96L16.29 3.5Z" fill="#FFBA00"/>
  </svg>
);

const SlackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M6 15A2.5 2.5 0 1 0 3.5 12.5H6V15Z" fill="#E01E5A"/>
    <path d="M7.5 15A2.5 2.5 0 1 0 10 17.5V15H7.5Z" fill="#E01E5A"/>
    <path d="M9 6A2.5 2.5 0 1 0 11.5 8.5V6H9Z" fill="#36C5F0"/>
    <path d="M9 7.5A2.5 2.5 0 1 0 6.5 5H9V7.5Z" fill="#36C5F0"/>
    <path d="M18 9A2.5 2.5 0 1 0 20.5 11.5H18V9Z" fill="#2EB67D"/>
    <path d="M16.5 9A2.5 2.5 0 1 0 14 6.5V9H16.5Z" fill="#2EB67D"/>
    <path d="M15 18A2.5 2.5 0 1 0 12.5 15.5V18H15Z" fill="#ECB22E"/>
    <path d="M15 16.5A2.5 2.5 0 1 0 17.5 19H15V16.5Z" fill="#ECB22E"/>
  </svg>
);

const GithubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
  </svg>
);

const NotionIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="4" fill="var(--text-primary)" />
    <path d="M6 5.5L16.2 5.5L18 7.3V18.5L7.8 18.5L6 16.7V5.5Z" fill="var(--bg-dark)" stroke="var(--bg-dark)" strokeWidth="0.5"/>
    <path d="M8.5 7.5L15 7.5V9L11.5 14H15V16.5H8.5V15L12 10H8.5V7.5Z" fill="var(--text-primary)"/>
  </svg>
);

const GCalIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="18" height="17" rx="3" fill="#ffffff" />
    <path d="M3 8H21V18C21 19.6569 19.6569 21 18 21H6C4.34315 21 3 19.6569 3 18V8Z" fill="#4285F4"/>
    <path d="M16.5 3V6M7.5 3V6" stroke="#4285F4" strokeWidth="2" strokeLinecap="round"/>
    <text x="12" y="17" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="sans-serif">31</text>
  </svg>
);

const ZapierIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M12 2L14.5 9.5H22L16 14L18.5 21.5L12 17L5.5 21.5L8 14L2 9.5H9.5L12 2Z" fill="#FF4F00"/>
  </svg>
);

const OpenAIIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0813 4.7792-2.7582a.795.795 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.5045 4.5045 0 0 1-4.4954 4.4953zM3.6 18.3721a4.4707 4.4707 0 0 1-.5355-3.0137l.142.0859 4.7839 2.7582a.795.795 0 0 0 .7854 0l5.833-3.368-2.02-1.1686a.071.071 0 0 1-.038-.052v-5.5826l.0001-.0618a4.5045 4.5045 0 0 1 4.2982 4.2982l-.0001 5.5826a4.5045 4.5045 0 0 1-4.4954 4.4953z"/>
  </svg>
);

const PostgresIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="4" fill="#336791"/>
    <path d="M12 4C7.58 4 4 7.58 4 12C4 16.42 7.58 20 12 20C16.42 20 20 16.42 20 12C20 7.58 16.42 4 12 4ZM12 18C8.69 18 6 15.31 6 12C6 8.69 8.69 6 12 6C15.31 6 18 8.69 18 12C18 15.31 15.31 18 12 18Z" fill="#ffffff" opacity="0.9"/>
  </svg>
);

const FigmaIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M8 24C5.79086 24 4 22.2091 4 20C4 17.7909 5.79086 16 8 16H12V20C12 22.2091 10.2091 24 8 24Z" fill="#0ACF83"/>
    <path d="M4 12C4 9.79086 5.79086 8 8 8H12V16H8C5.79086 16 4 14.2091 4 12Z" fill="#A259FF"/>
    <path d="M4 4C4 1.79086 5.79086 0 8 0H12V8H8C5.79086 8 4 6.20914 4 4Z" fill="#F24E1E"/>
    <path d="M12 0H16C18.2091 0 20 1.79086 20 4C20 6.20914 18.2091 8 16 8H12V0Z" fill="#FF7262"/>
    <path d="M20 12C20 14.2091 18.2091 16 16 16C13.7909 16 12 14.2091 12 12C12 9.79086 13.7909 8 16 8C18.2091 8 20 9.79086 20 12Z" fill="#1ABCFE"/>
  </svg>
);

const TelegramIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="12" fill="#24A1DE"/>
    <path d="M5.4 11.9l11.7-4.8c.5-.2 1 .1.9.7l-2 9.4c-.1.6-.7.8-1.2.5l-3.3-2.4-1.6 1.5c-.2.2-.4.3-.7.3l.2-3.4 6.2-5.6c.3-.2-.1-.4-.4-.2l-7.7 4.9-3.3-1c-.7-.2-.7-.7.1-1z" fill="#ffffff"/>
  </svg>
);

const DiscordIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="5" fill="#5865F2"/>
    <path d="M17.5 7.5A13.4 13.4 0 0 0 14.2 6.5a.1.1 0 0 0-.1.1c-.2.4-.4.8-.5 1.1a12.4 12.4 0 0 0-3.6 0 .1.1 0 0 0-.5-1.1.1.1 0 0 0-.1-.1A13.4 13.4 0 0 0 6.5 7.5a.1.1 0 0 0 0 .1c-2.1 3.2-2.7 6.3-2.4 9.4 0 .1.1.1.2.2a13.5 13.5 0 0 0 4.1 2.1.1.1 0 0 0 .2 0c.3-.4.6-.9.8-1.4 0-.1 0-.1-.1-.2a8.9 8.9 0 0 1-1.3-.6.1.1 0 0 1 0-.2c.1-.1.2-.1.3-.2a9.6 9.6 0 0 0 8.4 0c.1.1.2.1.3.2a.1.1 0 0 1 0 .2c-.4.2-.9.4-1.3.6 0 .1-.1.1-.1.2.3.5.5 1 .8 1.4 0 .1.1.1.2 0a13.5 13.5 0 0 0 4.1-2.1.1.1 0 0 0 .2-.2c.4-3.5-.6-6.6-2.4-9.4a.1.1 0 0 0 0-.1zM9.5 14.5c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6zm5 0c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6z" fill="#ffffff"/>
  </svg>
);

const XIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const formatDriveMime = (mime) => {
  if (!mime) return 'File';
  if (mime.includes('document')) return 'Docs';
  if (mime.includes('spreadsheet')) return 'Sheets';
  if (mime.includes('presentation')) return 'Slides';
  if (mime.includes('folder')) return 'Folder';
  if (mime.includes('pdf')) return 'PDF';
  if (mime.includes('image')) return 'Image';
  if (mime.includes('text/plain')) return 'Text';
  if (mime.includes('form')) return 'Form';
  return 'File';
};

const formatFileSize = (bytes) => {
  if (!bytes) return '';
  const n = parseInt(bytes, 10);
  if (isNaN(n)) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

// Module-level caches to eliminate cold-mount delays across tabs
const _integrationsModuleCache = {
  githubStatus: null,
  githubRepos: null,
  githubTimestamp: 0,
  googleStatus: null,
  googleData: null,
  googleTimestamp: 0,
  channels: null,
  channelsTimestamp: 0
};
export default function ControlIntegrations() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('🚀 RETEH System Test: Omni-Channel Gateway is operational.');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  // GitHub Integration State
  const [githubStatus, setGithubStatus] = useState(null);
  const [isGithubModalOpen, setIsGithubModalOpen] = useState(false);
  const [githubTokenInput, setGithubTokenInput] = useState('');
  const [isConnectingGithub, setIsConnectingGithub] = useState(false);
  const [githubError, setGithubError] = useState(null);
  const [githubRepos, setGithubRepos] = useState([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);

  // Google Workspace Integration State
  const [googleStatus, setGoogleStatus] = useState(null);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [googleTokenInput, setGoogleTokenInput] = useState('');
  const [googleRefreshTokenInput, setGoogleRefreshTokenInput] = useState('');
  const [googleClientIdInput, setGoogleClientIdInput] = useState('');
  const [googleClientSecretInput, setGoogleClientSecretInput] = useState('');
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState(null);
  const [googleModalTab, setGoogleModalTab] = useState('overview'); // 'overview' | 'gmail' | 'calendar' | 'drive'
  const [gmailMessages, setGmailMessages] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [driveFiles, setDriveFiles] = useState([]);
  const [driveSearchQuery, setDriveSearchQuery] = useState('');
  const [isSearchingDrive, setIsSearchingDrive] = useState(false);
  const [isLoadingGoogleData, setIsLoadingGoogleData] = useState(false);

  const [channelData, setChannelData] = useState(null);

  useEffect(() => {
    loadGithubStatus();
    loadGoogleStatus();
    loadIntegrationsData();
  }, []);

  const loadGoogleStatus = async (force = false) => {
    try {
      const now = Date.now();
      if (!force && _integrationsModuleCache.googleStatus && (now - _integrationsModuleCache.googleTimestamp < 120000)) {
        setGoogleStatus(_integrationsModuleCache.googleStatus);
        if (_integrationsModuleCache.googleStatus.client_id) {
          setGoogleClientIdInput(prev => prev || _integrationsModuleCache.googleStatus.client_id);
        }
        if (_integrationsModuleCache.googleStatus.connected) {
          loadGoogleWorkspaceData(false);
        }
        return;
      }
      const res = await fetchGoogleStatus();
      setGoogleStatus(res);
      _integrationsModuleCache.googleStatus = res;
      _integrationsModuleCache.googleTimestamp = now;
      if (res && res.client_id) {
        setGoogleClientIdInput(prev => prev || res.client_id);
      }
      if (res && res.connected) {
        loadGoogleWorkspaceData(force);
      }
    } catch (err) {
      console.warn('Failed to load Google status:', err);
    }
  };

  const loadGoogleWorkspaceData = async (force = false) => {
    const now = Date.now();
    if (!force && _integrationsModuleCache.googleData && (now - _integrationsModuleCache.googleTimestamp < 180000)) {
      setGmailMessages(_integrationsModuleCache.googleData.messages || []);
      setCalendarEvents(_integrationsModuleCache.googleData.events || []);
      setDriveFiles(_integrationsModuleCache.googleData.files || []);
      return;
    }
    setIsLoadingGoogleData(true);
    try {
      const [mailRes, calRes, driveRes] = await Promise.allSettled([
        fetchGmailMessages('is:unread', 10),
        fetchCalendarEvents(null, null, 10),
        fetchDriveFiles('', 20)
      ]);
      const msgs = mailRes.status === 'fulfilled' && mailRes.value?.messages ? mailRes.value.messages : [];
      const evts = calRes.status === 'fulfilled' && calRes.value?.events ? calRes.value.events : [];
      const fls = driveRes.status === 'fulfilled' && driveRes.value?.files ? driveRes.value.files : [];

      setGmailMessages(msgs);
      setCalendarEvents(evts);
      setDriveFiles(fls);

      _integrationsModuleCache.googleData = { messages: msgs, events: evts, files: fls };
      _integrationsModuleCache.googleTimestamp = now;
    } catch (err) {
      console.warn('Failed to load Google workspace data:', err);
    } finally {
      setIsLoadingGoogleData(false);
    }
  };

  const handleSearchDrive = async (q = driveSearchQuery) => {
    setIsSearchingDrive(true);
    try {
      const res = await fetchDriveFiles(q, 20);
      if (res?.files) {
        setDriveFiles(res.files);
      }
    } catch (err) {
      console.warn('Failed to search Drive files:', err);
    } finally {
      setIsSearchingDrive(false);
    }
  };

  const handleConnectGoogle = async () => {
    setIsConnectingGoogle(true);
    setGoogleError(null);
    try {
      const payload = {
        access_token: googleTokenInput.trim() || null,
        refresh_token: googleRefreshTokenInput.trim() || null,
        client_id: googleClientIdInput.trim() || null,
        client_secret: googleClientSecretInput.trim() || null,
        email: googleEmailInput.trim() || null
      };
      const res = await connectGoogle(payload);
      if (res && res.data?.connected) {
        await loadGoogleStatus();
        setGoogleTokenInput('');
        setGoogleRefreshTokenInput('');
        setGoogleClientIdInput('');
        setGoogleClientSecretInput('');
      } else {
        setGoogleError('Connection incomplete. Please check credentials or tokens.');
      }
    } catch (err) {
      setGoogleError(err.message || 'Failed to connect Google Workspace');
    } finally {
      setIsConnectingGoogle(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    setIsConnectingGoogle(true);
    try {
      await disconnectGoogle();
      setGoogleStatus({ connected: false, email: null });
      setGmailMessages([]);
      setCalendarEvents([]);
      setDriveFiles([]);
    } catch (err) {
      console.warn('Failed to disconnect Google:', err);
    } finally {
      setIsConnectingGoogle(false);
    }
  };

  // OmniRoute Channel Modal State
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('telegram'); // 'telegram' | 'discord' | 'whatsapp'
  const [channelModalTab, setChannelModalTab] = useState('config'); // 'config' | 'simulate' | 'webhooks'
  const [tgBotToken, setTgBotToken] = useState('');
  const [dcWebhookUrl, setDcWebhookUrl] = useState('');
  const [dcBotToken, setDcBotToken] = useState('');
  const [waAccessToken, setWaAccessToken] = useState('');
  const [waPhoneId, setWaPhoneId] = useState('');
  const [waVerifyToken, setWaVerifyToken] = useState('reteh_secret_verify');
  const [isSavingChannel, setIsSavingChannel] = useState(false);
  const [channelActionMsg, setChannelActionMsg] = useState(null);

  // Simulator State
  const [simMessage, setSimMessage] = useState('Hello RETEH, give me a quick status update on my workspace.');
  const [simSender, setSimSender] = useState('Alice');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simLog, setSimLog] = useState([]);

  const handleOpenChannelModal = (channelKey) => {
    setSelectedChannel(channelKey);
    setChannelModalTab('config');
    setChannelActionMsg(null);
    setIsChannelModalOpen(true);
    loadIntegrationsData();
  };

  const handleSaveChannelConfig = async () => {
    setIsSavingChannel(true);
    setChannelActionMsg(null);
    try {
      let config = {};
      if (selectedChannel === 'telegram') {
        config = { bot_token: tgBotToken.trim() };
      } else if (selectedChannel === 'discord') {
        config = { webhook_url: dcWebhookUrl.trim(), bot_token: dcBotToken.trim() };
      } else if (selectedChannel === 'whatsapp') {
        config = {
          access_token: waAccessToken.trim(),
          phone_number_id: waPhoneId.trim(),
          verify_token: waVerifyToken.trim()
        };
      }
      const res = await configureChannel(selectedChannel, config);
      if (res && res.details) {
        setChannelData(prev => ({
          ...prev,
          [selectedChannel]: res.details
        }));
      }
      await loadIntegrationsData();
      setChannelActionMsg({ type: 'success', text: `Successfully configured ${selectedChannel.toUpperCase()} gateway!` });
    } catch (err) {
      setChannelActionMsg({ type: 'error', text: err.message || 'Failed to save channel configuration' });
    } finally {
      setIsSavingChannel(false);
    }
  };

  const handleDisconnectChannelAction = async () => {
    setIsSavingChannel(true);
    setChannelActionMsg(null);
    try {
      await disconnectChannel(selectedChannel);
      await loadIntegrationsData();
      if (selectedChannel === 'telegram') setTgBotToken('');
      if (selectedChannel === 'discord') { setDcWebhookUrl(''); setDcBotToken(''); }
      if (selectedChannel === 'whatsapp') { setWaAccessToken(''); setWaPhoneId(''); }
      setChannelActionMsg({ type: 'info', text: `${selectedChannel.toUpperCase()} disconnected.` });
    } catch (err) {
      setChannelActionMsg({ type: 'error', text: err.message || 'Failed to disconnect channel' });
    } finally {
      setIsSavingChannel(false);
    }
  };

  const handleRunSimulation = async () => {
    if (!simMessage.trim()) return;
    setIsSimulating(true);
    const userItem = {
      id: Date.now(),
      sender: simSender || 'User',
      message: simMessage,
      isUser: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setSimLog(prev => [...prev, userItem]);
    try {
      const res = await simulateChannelMessage(selectedChannel, simMessage, simSender);
      const agentItem = {
        id: Date.now() + 1,
        sender: `RETEH (${selectedChannel.toUpperCase()})`,
        message: res?.response || 'No response returned from agent orchestrator.',
        isUser: false,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setSimLog(prev => [...prev, agentItem]);
    } catch (err) {
      const errItem = {
        id: Date.now() + 1,
        sender: 'RETEH Error',
        message: `Simulation error: ${err.message}`,
        isUser: false,
        isError: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setSimLog(prev => [...prev, errItem]);
    } finally {
      setIsSimulating(false);
    }
  };

  const loadIntegrationsData = async (force = false) => {
    try {
      const now = Date.now();
      if (!force && _integrationsModuleCache.channels && (now - _integrationsModuleCache.channelsTimestamp < 120000)) {
        setChannelData(_integrationsModuleCache.channels);
        return;
      }
      const res = await fetchIntegrations();
      if (res && res.channels) {
        const channelMap = {};
        if (Array.isArray(res.channels)) {
          res.channels.forEach(ch => {
            channelMap[ch.name] = ch;
          });
        } else {
          Object.assign(channelMap, res.channels);
        }
        setChannelData(channelMap);
        _integrationsModuleCache.channels = channelMap;
        _integrationsModuleCache.channelsTimestamp = now;
      }
    } catch (err) {
      console.warn('Failed to load integrations channels:', err);
    }
  };

  const loadGithubStatus = async (force = false) => {
    try {
      const now = Date.now();
      if (!force && _integrationsModuleCache.githubStatus && (now - _integrationsModuleCache.githubTimestamp < 120000)) {
        setGithubStatus(_integrationsModuleCache.githubStatus);
        if (_integrationsModuleCache.githubStatus.connected) {
          if (_integrationsModuleCache.githubRepos) {
            setGithubRepos(_integrationsModuleCache.githubRepos);
          } else {
            loadGithubRepos();
          }
        }
        return;
      }
      const res = await fetchGithubStatus();
      setGithubStatus(res);
      _integrationsModuleCache.githubStatus = res;
      _integrationsModuleCache.githubTimestamp = now;
      if (res && res.connected) {
        loadGithubRepos(force);
      }
    } catch (err) {
      console.warn('Failed to load GitHub status:', err);
    }
  };

  const loadGithubRepos = async (force = false) => {
    if (!force && _integrationsModuleCache.githubRepos) {
      setGithubRepos(_integrationsModuleCache.githubRepos);
      return;
    }
    setIsLoadingRepos(true);
    try {
      const repos = await fetchGithubRepos(20);
      setGithubRepos(repos || []);
      _integrationsModuleCache.githubRepos = repos || [];
    } catch (err) {
      console.warn('Failed to load GitHub repos:', err);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const handleConnectGithub = async (useCli = false) => {
    setIsConnectingGithub(true);
    setGithubError(null);
    try {
      const res = await connectGithub(githubTokenInput || null, useCli);
      if (res && res.status === 'connected') {
        await loadGithubStatus();
        setGithubTokenInput('');
      }
    } catch (err) {
      setGithubError(err.message || 'Failed to connect to GitHub');
    } finally {
      setIsConnectingGithub(false);
    }
  };

  const handleDisconnectGithub = async () => {
    setIsConnectingGithub(true);
    try {
      await disconnectGithub();
      setGithubStatus({ connected: false, user: null, cli_available: githubStatus?.cli_available });
      setGithubRepos([]);
    } catch (err) {
      console.warn('Failed to disconnect GitHub:', err);
    } finally {
      setIsConnectingGithub(false);
    }
  };

  const isGithubConnected = Boolean(githubStatus?.connected);
  const isGoogleConnected = Boolean(googleStatus?.connected);
  const isTelegramActive = Boolean(channelData?.telegram?.enabled);
  const isDiscordActive = Boolean(channelData?.discord?.enabled);
  const isWhatsAppActive = Boolean(channelData?.whatsapp?.enabled);

  const integrations = [
    { 
      id: 'gmail', 
      name: 'Gmail', 
      desc: isGoogleConnected ? `Connected as ${googleStatus?.email} (Inbox & Mail Automation)` : 'Search emails, read messages, and send drafts.', 
      cat: 'Email & Messaging', 
      status: isGoogleConnected ? 'Connected' : 'Disconnected', 
      lastSynced: isGoogleConnected ? 'Active' : '—', 
      usage: isGoogleConnected ? `${gmailMessages.length || 'Active'}` : '0', 
      sparkColor: '#EA4335', 
      icon: GmailIcon 
    },
    { 
      id: 'cal', 
      name: 'Google Calendar', 
      desc: isGoogleConnected ? `Connected as ${googleStatus?.email} (Schedule & Agenda)` : 'Manage events, schedule meetings, and query appointments.', 
      cat: 'Productivity & Scheduling', 
      status: isGoogleConnected ? 'Connected' : 'Disconnected', 
      lastSynced: isGoogleConnected ? 'Active' : '—', 
      usage: isGoogleConnected ? `${calendarEvents.length || 'Active'}` : '0', 
      sparkColor: 'var(--accent-purple)', 
      icon: GCalIcon 
    },
    { 
      id: 'drive', 
      name: 'Google Drive Storage', 
      desc: isGoogleConnected ? `Connected as ${googleStatus?.email} (Cloud Drive Files)` : 'Search files, access documents, and query storage.', 
      cat: 'Cloud Storage', 
      status: isGoogleConnected ? 'Connected' : 'Disconnected', 
      lastSynced: isGoogleConnected ? 'Active' : '—', 
      usage: isGoogleConnected ? `${driveFiles.length || 'Active'}` : '0', 
      sparkColor: '#2684FC', 
      icon: DriveIcon 
    },
    { 
      id: 'github', 
      name: 'GitHub', 
      desc: isGithubConnected ? `Connected as @${githubStatus?.user?.login} (${githubStatus?.user?.name || ''})` : 'Sync repositories, issues, and code.', 
      cat: 'Developer Tools', 
      status: isGithubConnected ? 'Connected' : 'Disconnected', 
      lastSynced: isGithubConnected ? 'Active' : '—', 
      usage: isGithubConnected ? `${githubStatus?.user?.public_repos || 0}` : '0', 
      sparkColor: 'var(--accent-emerald)', 
      icon: GithubIcon 
    },
    { 
      id: 'tg', 
      name: 'Telegram Bot Gateway', 
      desc: isTelegramActive ? 'Real-time inbound command listener & broadcasts.' : 'Connect Telegram bot for mobile chatting.', 
      cat: 'Messaging Channel', 
      status: isTelegramActive ? 'Connected' : 'Disconnected', 
      lastSynced: isTelegramActive ? 'Polling Active' : '—', 
      usage: isTelegramActive ? 'Active' : '0', 
      sparkColor: 'var(--accent-primary)', 
      icon: TelegramIcon 
    },
    { 
      id: 'dc', 
      name: 'Discord Gateway', 
      desc: isDiscordActive ? 'Broadcast operational notifications & alert webhooks.' : 'Send alerts and summaries to Discord server.', 
      cat: 'Messaging Channel', 
      status: isDiscordActive ? 'Connected' : 'Disconnected', 
      lastSynced: isDiscordActive ? 'Webhook Ready' : '—', 
      usage: isDiscordActive ? 'Active' : '0', 
      sparkColor: 'var(--accent-indigo)', 
      icon: DiscordIcon 
    },
    { 
      id: 'wa', 
      name: 'WhatsApp OmniRoute Gateway', 
      desc: isWhatsAppActive ? 'Meta Cloud API & Twilio 2-way assistant messaging.' : 'Connect WhatsApp for instant mobile assistant access.', 
      cat: 'Messaging Channel', 
      status: isWhatsAppActive ? 'Connected' : 'Disconnected', 
      lastSynced: isWhatsAppActive ? 'Active' : '—', 
      usage: isWhatsAppActive ? 'Active' : '0', 
      sparkColor: '#25D366', 
      icon: WhatsAppIcon 
    }
  ];

  const connectedCount = integrations.filter(i => i.status === 'Connected').length;
  const disconnectedCount = integrations.length - connectedCount;

  const handleBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    setIsBroadcasting(true);
    setBroadcastResult(null);
    try {
      const res = await sendBroadcastAlert(broadcastMsg);
      setBroadcastResult(res);
    } catch (err) {
      setBroadcastResult({ status: 'error', error: err.message });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const filteredIntegrations = integrations.filter(item => {
    const matchesTab = 
      activeTab === 'all' ? true : 
      activeTab === 'connected' ? item.status === 'Connected' : 
      item.status === 'Disconnected';

    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.cat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Connected':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Connected</span>;
      case 'Disconnected':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Disconnected</span>;
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '16px', 
      flex: 1, 
      minHeight: 0, 
      height: '100%', 
      overflow: 'hidden' 
    }}>
      {/* Subheader */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Integrations & Channels</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Manage third-party tools and Omni-Channel gateways</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            className="btn" 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'rgba(124, 58, 237, 0.12)', 
              borderColor: 'var(--accent-purple)', 
              color: 'var(--accent-purple)',
              fontWeight: 600
            }}
            onClick={() => {
              setBroadcastResult(null);
              setIsBroadcastModalOpen(true);
            }}
          >
            <Radio size={16} /> Broadcast Alert
          </button>
          <button className="btn btn-primary"><Plus size={16} /> Add Integration</button>
        </div>
      </div>

      {/* Integrations Filter Bar + Table */}
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '14px', 
        flex: 1, 
        minHeight: 0, 
        height: '100%', 
        overflow: 'hidden' 
      }}>
          {/* Sub-tabs Nav & Filter Controls */}
          <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: '16px' }}>
              {[
                { id: 'all', label: `All Integrations (${integrations.length})` },
                { id: 'connected', label: `Connected (${connectedCount})` },
                { id: 'disconnected', label: `Disconnected (${disconnectedCount})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: activeTab === tab.id ? 600 : 400,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    paddingBottom: '2px',
                    borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Filter controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '180px' }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search integrations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
                />
              </div>

              <button className="btn" style={{ fontSize: '0.8rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Filter size={14} /> Filter
              </button>

              <button className="btn" style={{ fontSize: '0.8rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ArrowUpDown size={14} /> Sort
              </button>
            </div>
          </div>

          {/* Integrations Table Box */}
          <div className="glass-card" style={{ 
            overflow: 'hidden', 
            display: 'flex', 
            flexDirection: 'column', 
            flex: 1, 
            minHeight: 0 
          }}>
            <div style={{ 
              flex: 1, 
              minHeight: 0, 
              overflowY: 'auto', 
              overflowX: 'hidden', 
              overscrollBehavior: 'contain' 
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ 
                    position: 'sticky', 
                    top: 0, 
                    zIndex: 2, 
                    background: 'var(--bg-card)', 
                    borderBottom: '1px solid var(--border-color)', 
                    color: 'var(--text-muted)' 
                  }}>
                    <th style={{ padding: '12px 16px', fontWeight: 500 }}>Integration</th>
                    <th style={{ padding: '12px 16px', fontWeight: 500 }}>Category</th>
                    <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                    <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
              <tbody>
                {filteredIntegrations.map((item) => {
                  const Icon = item.icon;
                  const isConnected = item.status === 'Connected';
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      {/* Name & Icon */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '14px 16px' }}>
                        <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{item.cat}</span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 16px' }}>
                        {getStatusBadge(item.status)}
                      </td>


                      {/* Actions */}
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                          {(item.id === 'gmail' || item.id === 'cal' || item.id === 'drive') ? (
                            isGoogleConnected ? (
                              <button 
                                className="btn" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--border-color)' }}
                                onClick={() => {
                                  if (item.id === 'cal') setGoogleModalTab('calendar');
                                  else if (item.id === 'gmail') setGoogleModalTab('gmail');
                                  else if (item.id === 'drive') setGoogleModalTab('drive');
                                  else setGoogleModalTab('overview');
                                  setIsGoogleModalOpen(true);
                                }}
                              >
                                <Settings size={13} /> Manage
                              </button>
                            ) : (
                              <button 
                                className="btn btn-primary" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem' }}
                                onClick={() => {
                                  if (item.id === 'drive') setGoogleModalTab('drive');
                                  else if (item.id === 'gmail') setGoogleModalTab('gmail');
                                  else if (item.id === 'cal') setGoogleModalTab('calendar');
                                  else setGoogleModalTab('overview');
                                  setIsGoogleModalOpen(true);
                                }}
                              >
                                Connect
                              </button>
                            )
                          ) : (item.id === 'github' || item.id === 3) ? (
                            isConnected ? (
                              <button 
                                className="btn" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--border-color)' }}
                                onClick={() => setIsGithubModalOpen(true)}
                              >
                                <Settings size={13} /> Manage
                              </button>
                            ) : (
                              <button 
                                className="btn btn-primary" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem' }}
                                onClick={() => setIsGithubModalOpen(true)}
                              >
                                Connect
                              </button>
                            )
                          ) : (item.id === 'tg' || item.id === 'dc' || item.id === 'wa') ? (
                            isConnected ? (
                              <button 
                                className="btn" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--border-color)' }}
                                onClick={() => handleOpenChannelModal(item.id === 'tg' ? 'telegram' : item.id === 'dc' ? 'discord' : 'whatsapp')}
                              >
                                <Settings size={13} /> Manage
                              </button>
                            ) : (
                              <button 
                                className="btn btn-primary" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem' }}
                                onClick={() => handleOpenChannelModal(item.id === 'tg' ? 'telegram' : item.id === 'dc' ? 'discord' : 'whatsapp')}
                              >
                                Connect
                              </button>
                            )
                          ) : isConnected ? (
                            <button className="btn-icon" title="Settings">
                              <Settings size={15} />
                            </button>
                          ) : (
                            <button className="btn btn-primary" style={{ padding: '4px 12px', fontSize: '0.75rem' }}>
                              Connect
                            </button>
                          )}
                          <button className="btn-icon">
                            <MoreHorizontal size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Broadcast Alert Modal */}
      {isBroadcastModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(124, 58, 237, 0.15)',
                  color: 'var(--accent-purple)'
                }}>
                  <Radio size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Omni-Channel Broadcast</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Push live alerts directly to Telegram and Discord channels
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsBroadcastModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Target Channels Status */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '10px',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <TelegramIcon />
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Telegram Bot</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                    Polling Gateway
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <DiscordIcon />
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Discord Webhook</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                    Webhook Channel
                  </div>
                </div>
              </div>
            </div>

            {/* Message Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Broadcast Message
              </label>
              <textarea
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Enter alert message to send across all channels..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'inherit'
                }}
              />
              {/* Quick Preset Buttons */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                {[
                  '🚀 System Test: All services online',
                  '✅ Workflow Execution Completed',
                  '⚠️ Warning: High CPU resource usage',
                ].map((txt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setBroadcastMsg(txt)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '0.72rem',
                      color: 'var(--text-muted)',
                      cursor: 'pointer'
                    }}
                  >
                    {txt.slice(0, 24)}...
                  </button>
                ))}
              </div>
            </div>

            {/* Result Display */}
            {broadcastResult && (
              <div style={{
                padding: '12px',
                borderRadius: '10px',
                background: broadcastResult.status === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                border: `1px solid ${broadcastResult.status === 'error' ? '#ef4444' : 'var(--accent-emerald)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontSize: '0.82rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                  {broadcastResult.status === 'error' ? (
                    <XCircle size={16} color="#ef4444" />
                  ) : (
                    <CheckCircle size={16} color="var(--accent-emerald)" />
                  )}
                  <span>
                    {broadcastResult.status === 'error' ? 'Broadcast Failed' : 'Broadcast Dispatched Successfully!'}
                  </span>
                </div>
                {broadcastResult.results && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <div>• Telegram: {broadcastResult.results.telegram?.status || 'dispatched'}</div>
                    <div>• Discord: {broadcastResult.results.discord?.status || 'dispatched'}</div>
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button 
                type="button"
                className="btn"
                onClick={() => setIsBroadcastModalOpen(false)}
                disabled={isBroadcasting}
              >
                Close
              </button>
              <button 
                type="button"
                className="btn btn-primary"
                onClick={handleBroadcast}
                disabled={isBroadcasting || !broadcastMsg.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {isBroadcasting ? (
                  <>Sending...</>
                ) : (
                  <>
                    <Send size={15} /> Send Broadcast
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GitHub Integration Modal */}
      {isGithubModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '640px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <GithubIcon />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>GitHub Integration</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Sync repositories, query pull requests, and enable autonomous codebase awareness.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsGithubModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Error Alert */}
            {githubError && (
              <div style={{
                padding: '12px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid #ef4444',
                color: '#ef4444',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <XCircle size={16} />
                <span>{githubError}</span>
              </div>
            )}

            {isGithubConnected ? (
              /* CONNECTED VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* User Card */}
                <div style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {githubStatus?.user?.avatar_url ? (
                      <img 
                        src={githubStatus.user.avatar_url} 
                        alt={githubStatus.user.login} 
                        style={{ width: '48px', height: '48px', borderRadius: '50%', border: '2px solid var(--accent-emerald)' }}
                      />
                    ) : (
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--badge-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GithubIcon />
                      </div>
                    )}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                          {githubStatus?.user?.name || githubStatus?.user?.login}
                        </h4>
                        <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: 'var(--accent-emerald)', fontSize: '0.7rem' }}>
                          • Connected
                        </span>
                      </div>
                      <a 
                        href={githubStatus?.user?.html_url || `https://github.com/${githubStatus?.user?.login}`} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}
                      >
                        @{githubStatus?.user?.login} <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{githubStatus?.user?.public_repos || 0}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Public Repos</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{githubStatus?.user?.followers || 0}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Followers</div>
                    </div>
                  </div>
                </div>

                {/* Repositories Explorer Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <GitBranch size={16} color="var(--accent-primary)" /> Repositories ({githubRepos.length})
                  </h4>
                  <button 
                    onClick={loadGithubRepos}
                    disabled={isLoadingRepos}
                    className="btn"
                    style={{ fontSize: '0.75rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <RefreshCw size={12} className={isLoadingRepos ? 'spinning' : ''} /> Refresh
                  </button>
                </div>

                {/* Repositories List */}
                <div style={{
                  maxHeight: '260px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  paddingRight: '4px'
                }}>
                  {isLoadingRepos && githubRepos.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Fetching repositories...
                    </div>
                  ) : githubRepos.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No repositories found.
                    </div>
                  ) : (
                    githubRepos.map(repo => (
                      <div key={repo.id} style={{
                        padding: '12px',
                        borderRadius: '8px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <a 
                              href={repo.html_url} 
                              target="_blank" 
                              rel="noreferrer" 
                              style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', textDecoration: 'none' }}
                            >
                              {repo.name}
                            </a>
                            <span className="badge" style={{ fontSize: '0.65rem', padding: '2px 6px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              {repo.private ? <Lock size={10} /> : <Globe size={10} />}
                              {repo.private ? 'Private' : 'Public'}
                            </span>
                            {repo.language && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                • {repo.language}
                              </span>
                            )}
                          </div>
                          {repo.description && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {repo.description}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '12px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Star size={12} color="#f59e0b" /> {repo.stargazers_count}
                          </span>
                          <a 
                            href={repo.html_url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="btn-icon" 
                            style={{ padding: '6px' }}
                            title="Open on GitHub"
                          >
                            <ExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                  <button 
                    onClick={handleDisconnectGithub}
                    disabled={isConnectingGithub}
                    className="btn"
                    style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)', fontSize: '0.8rem' }}
                  >
                    Disconnect GitHub
                  </button>
                  <button 
                    onClick={() => setIsGithubModalOpen(false)}
                    className="btn btn-primary"
                    style={{ fontSize: '0.8rem', padding: '6px 18px' }}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* DISCONNECTED / CONNECT FORM VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Option 1: Auto-detect from GitHub CLI */}
                {githubStatus?.cli_available && (
                  <div style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: 'rgba(124, 58, 237, 0.08)',
                    border: '1px solid var(--accent-purple)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        Local GitHub CLI Detected (Recommended)
                      </strong>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                      An active login session was found on your machine via <code>gh auth token</code>. You can connect instantly with 1-click.
                    </p>
                    <button 
                      onClick={() => handleConnectGithub(true)}
                      disabled={isConnectingGithub}
                      className="btn btn-primary"
                      style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}
                    >
                      {isConnectingGithub ? 'Connecting...' : '⚡ Auto-Connect via GitHub CLI'}
                    </button>
                  </div>
                )}

                {/* Option 2: Enter Personal Access Token */}
                <div style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Personal Access Token (Classic or Fine-Grained)
                  </label>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    Generate a token in GitHub Settings &gt; Developer settings &gt; Personal access tokens with <code>repo</code> and <code>read:user</code> scopes.
                  </p>
                  <input 
                    type="password"
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    value={githubTokenInput}
                    onChange={(e) => setGithubTokenInput(e.target.value)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                    <button 
                      type="button" 
                      className="btn" 
                      onClick={() => setIsGithubModalOpen(false)}
                    >
                      Cancel
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-primary"
                      disabled={isConnectingGithub || !githubTokenInput.trim()}
                      onClick={() => handleConnectGithub(false)}
                    >
                      {isConnectingGithub ? 'Verifying...' : 'Connect Token'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Google Workspace Modal */}
      {isGoogleModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '640px',
            background: '#131316',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '85vh',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(66, 133, 244, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <DriveIcon />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                    Google Workspace Integration
                  </h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                    Connect Gmail, Google Calendar, and Drive to RETEH
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsGoogleModalOpen(false)}
                className="btn-icon" 
                style={{ padding: '6px' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {googleError && (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <AlertCircle size={16} />
                  <span>{googleError}</span>
                </div>
              )}

              {isGoogleConnected ? (
                /* CONNECTED VIEW */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* Account Badge Card */}
                  <div style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{googleStatus?.email}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Gmail, Calendar, and Drive are verified & active
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => loadGoogleWorkspaceData(true)}
                      disabled={isLoadingGoogleData}
                      className="btn-icon" 
                      title="Refresh Google Data"
                    >
                      <RefreshCw size={14} className={isLoadingGoogleData ? "animate-spin" : ""} />
                    </button>
                  </div>

                  {/* Navigation Tabs */}
                  <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    {[
                      { id: 'overview', label: 'Services Overview' },
                      { id: 'gmail', label: `Gmail (${gmailMessages.length})` },
                      { id: 'calendar', label: `Calendar (${calendarEvents.length})` },
                      { id: 'drive', label: `Google Drive (${driveFiles.length})` },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setGoogleModalTab(tab.id)}
                        style={{
                          background: googleModalTab === tab.id ? 'rgba(255,255,255,0.08)' : 'transparent',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 12px',
                          color: googleModalTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab 1: Overview */}
                  {googleModalTab === 'overview' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                      <div 
                        className="glass-card" 
                        style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                        onClick={() => setGoogleModalTab('gmail')}
                        title="View Gmail Messages"
                      >
                        <GmailIcon />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gmail Inbox</span>
                        <strong style={{ fontSize: '1.1rem' }}>{gmailMessages.length} unread</strong>
                      </div>
                      <div 
                        className="glass-card" 
                        style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                        onClick={() => setGoogleModalTab('calendar')}
                        title="View Calendar Events"
                      >
                        <Calendar size={18} color="#34d399" />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Calendar Events</span>
                        <strong style={{ fontSize: '1.1rem' }}>{calendarEvents.length} upcoming</strong>
                      </div>
                      <div 
                        className="glass-card" 
                        style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                        onClick={() => setGoogleModalTab('drive')}
                        title="View Google Drive Files"
                      >
                        <DriveIcon />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Google Drive</span>
                        <strong style={{ fontSize: '1.1rem' }}>{driveFiles.length} files</strong>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Gmail */}
                  {googleModalTab === 'gmail' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                      {gmailMessages.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          No unread emails found.
                        </div>
                      ) : (
                        gmailMessages.map(m => (
                          <div key={m.id} style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                              <span style={{ color: 'var(--text-primary)' }}>{m.subject || '(No Subject)'}</span>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.date ? m.date.slice(0, 16) : ''}</span>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--accent-primary)' }}>From: {m.from}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {m.snippet}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Tab 3: Calendar */}
                  {googleModalTab === 'calendar' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                      {calendarEvents.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          No upcoming events on primary calendar.
                        </div>
                      ) : (
                        calendarEvents.map(ev => (
                          <div key={ev.id} style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>{ev.summary}</div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                {ev.start ? ev.start.replace('T', ' ').slice(0, 16) : ''} {ev.location ? `• ${ev.location}` : ''}
                              </div>
                            </div>
                            {ev.htmlLink && (
                              <a href={ev.htmlLink} target="_blank" rel="noreferrer" className="btn-icon" title="View in Google Calendar">
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Tab 4: Google Drive */}
                  {googleModalTab === 'drive' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {/* Search & Filter Bar */}
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                          <Search size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                          <input 
                            type="text"
                            placeholder="Filter or search Drive documents..."
                            value={driveSearchQuery}
                            onChange={(e) => setDriveSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSearchDrive(driveSearchQuery);
                            }}
                            style={{
                              width: '100%',
                              padding: '8px 10px 8px 30px',
                              borderRadius: '6px',
                              background: 'rgba(255,255,255,0.03)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              fontSize: '0.78rem'
                            }}
                          />
                        </div>
                        <button 
                          type="button" 
                          className="btn" 
                          onClick={() => handleSearchDrive(driveSearchQuery)}
                          disabled={isSearchingDrive}
                          style={{ fontSize: '0.75rem', padding: '0 12px' }}
                        >
                          {isSearchingDrive ? 'Searching...' : 'Search'}
                        </button>
                        {driveSearchQuery && (
                          <button 
                            type="button" 
                            className="btn" 
                            onClick={() => {
                              setDriveSearchQuery('');
                              handleSearchDrive('');
                            }}
                            style={{ fontSize: '0.75rem', padding: '0 8px' }}
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Drive Files List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
                        {driveFiles.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            {isSearchingDrive ? 'Searching Drive...' : 'No files found on Google Drive.'}
                          </div>
                        ) : (
                          driveFiles.map(file => (
                            <div key={file.id} style={{
                              padding: '10px 12px',
                              borderRadius: '8px',
                              background: 'rgba(255,255,255,0.02)',
                              border: '1px solid var(--border-color)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '12px'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '6px',
                                  background: 'rgba(38, 132, 252, 0.1)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <FileText size={16} color="#2684FC" />
                                </div>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    color: 'var(--text-primary)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}>
                                    {file.name}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    <span style={{
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: 'rgba(255,255,255,0.05)',
                                      border: '1px solid rgba(255,255,255,0.08)',
                                      color: 'var(--accent-primary)',
                                      fontWeight: 500
                                    }}>
                                      {formatDriveMime(file.mimeType)}
                                    </span>
                                    {file.modifiedTime && (
                                      <span>Updated {file.modifiedTime.slice(0, 10)}</span>
                                    )}
                                    {file.size && (
                                      <span>• {formatFileSize(file.size)}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {file.webViewLink && (
                                <a 
                                  href={file.webViewLink} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn-icon" 
                                  title="Open in Google Drive"
                                  style={{ flexShrink: 0 }}
                                >
                                  <ExternalLink size={13} />
                                </a>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Footer Disconnect */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                    <button 
                      onClick={handleDisconnectGoogle}
                      disabled={isConnectingGoogle}
                      className="btn"
                      style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)', fontSize: '0.8rem' }}
                    >
                      {isConnectingGoogle ? 'Disconnecting...' : 'Disconnect Google'}
                    </button>
                    <button 
                      onClick={() => setIsGoogleModalOpen(false)}
                      className="btn btn-primary"
                      style={{ fontSize: '0.8rem', padding: '6px 18px' }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                /* DISCONNECTED CONNECT VIEW */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.12), rgba(52, 168, 83, 0.08))',
                    border: '1px solid rgba(66, 133, 244, 0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#fff' }}>Connect with Google OAuth 2.0</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Authorize RETEH to access Gmail, Google Calendar, and Drive with minimal secure scopes.
                        </div>
                      </div>
                      <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-muted)' }}>
                        • Disconnected
                      </span>
                    </div>

                    {(!googleStatus?.has_credentials && !googleStatus?.client_id) && (
                      <div style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        background: 'rgba(234, 179, 8, 0.12)',
                        border: '1px solid rgba(234, 179, 8, 0.3)',
                        color: '#fbbf24',
                        fontSize: '0.78rem',
                        lineHeight: 1.4
                      }}>
                        ⚠️ <strong>OAuth Setup Required:</strong> Please set <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> in your <code>.env</code> file or enter them in the form below before signing in.
                      </div>
                    )}

                    <a
                      href="http://localhost:8000/api/integrations/google/login"
                      className="btn"
                      style={{
                        background: '#4285F4',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        padding: '11px 22px',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        boxShadow: '0 4px 16px rgba(66, 133, 244, 0.35)',
                        marginTop: '4px'
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24">
                        <path fill="#ffffff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#ffffff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#ffffff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#ffffff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                      </svg>
                      Connect Google Account
                    </a>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      Available Services After Connecting:
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                      <div style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.8rem', color: '#EA4335' }}>
                          <GmailIcon /> Gmail
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                          Read messages, search unread inbox, and draft emails with explicit confirmation.
                        </div>
                      </div>

                      <div style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.8rem', color: '#4285F4' }}>
                          <Calendar size={14} /> Calendar
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                          Query schedule, list upcoming meetings, check availability, and schedule events.
                        </div>
                      </div>

                      <div style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.8rem', color: '#34A853' }}>
                          <DriveIcon /> Drive
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                          Locate files, search documents, and read content with safe read-only access.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Optional Developer Advanced Section */}
                  <details style={{ fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <summary style={{ outline: 'none', userSelect: 'none', color: 'var(--text-secondary)' }}>
                      Enter OAuth Credentials or Manual Token
                    </summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px', padding: '12px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', marginBottom: '4px', color: 'var(--text-muted)' }}>Google OAuth Client ID:</div>
                        <input 
                          type="text"
                          placeholder="e.g. 123456789-xyz.apps.googleusercontent.com"
                          value={googleClientIdInput}
                          onChange={(e) => setGoogleClientIdInput(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            background: 'rgba(0,0,0,0.4)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.78rem'
                          }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', marginBottom: '4px', color: 'var(--text-muted)' }}>Google OAuth Client Secret:</div>
                        <input 
                          type="password"
                          placeholder="e.g. GOCSPX-..."
                          value={googleClientSecretInput}
                          onChange={(e) => setGoogleClientSecretInput(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            background: 'rgba(0,0,0,0.4)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.78rem'
                          }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', marginBottom: '4px', color: 'var(--text-muted)' }}>Optional Manual Access Token (ya29...):</div>
                        <input 
                          type="password"
                          placeholder="Bearer access token"
                          value={googleTokenInput}
                          onChange={(e) => setGoogleTokenInput(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            background: 'rgba(0,0,0,0.4)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.78rem'
                          }}
                        />
                      </div>
                      <button 
                        type="button" 
                        className="btn btn-primary" 
                        disabled={isConnectingGoogle || (!googleClientIdInput.trim() && !googleTokenInput.trim())}
                        onClick={handleConnectGoogle}
                        style={{ alignSelf: 'flex-end', fontSize: '0.75rem', padding: '6px 14px', marginTop: '4px' }}
                      >
                        {isConnectingGoogle ? 'Saving...' : 'Save Credentials'}
                      </button>
                    </div>
                  </details>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                    <button 
                      type="button" 
                      className="btn" 
                      onClick={() => setIsGoogleModalOpen(false)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OmniRoute Channel Management & Simulator Modal */}
      {isChannelModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '680px',
            background: '#131316',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '88vh',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: selectedChannel === 'telegram' ? 'rgba(36, 161, 222, 0.15)' : selectedChannel === 'discord' ? 'rgba(88, 101, 242, 0.15)' : 'rgba(37, 211, 102, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {selectedChannel === 'telegram' ? <TelegramIcon /> : selectedChannel === 'discord' ? <DiscordIcon /> : <WhatsAppIcon />}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    OmniRoute — {selectedChannel === 'telegram' ? 'Telegram Bot' : selectedChannel === 'discord' ? 'Discord Gateway' : 'WhatsApp Cloud API'}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Bidirectional mobile messaging & agent interaction
                  </span>
                </div>
              </div>
              <button 
                className="btn-icon" 
                onClick={() => setIsChannelModalOpen(false)}
                style={{ borderRadius: '50%', padding: '6px' }}
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Channel Switcher Bar */}
            <div style={{
              display: 'flex',
              gap: '8px',
              padding: '12px 24px',
              background: 'rgba(255,255,255,0.02)',
              borderBottom: '1px solid var(--border-color)'
            }}>
              {[
                { id: 'telegram', name: 'Telegram', active: isTelegramActive, icon: TelegramIcon },
                { id: 'discord', name: 'Discord', active: isDiscordActive, icon: DiscordIcon },
                { id: 'whatsapp', name: 'WhatsApp', active: isWhatsAppActive, icon: WhatsAppIcon },
              ].map(ch => {
                const isCur = selectedChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedChannel(ch.id);
                      setChannelActionMsg(null);
                    }}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: isCur ? '1px solid var(--accent-primary)' : '1px solid transparent',
                      background: isCur ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                      color: isCur ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <span>{ch.name}</span>
                    <span style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: ch.active ? '#10B981' : 'rgba(255,255,255,0.2)'
                    }} />
                  </button>
                );
              })}
            </div>

            {/* Modal Subtabs */}
            <div style={{
              display: 'flex',
              borderBottom: '1px solid var(--border-color)',
              padding: '0 24px',
              background: 'rgba(0,0,0,0.2)'
            }}>
              {[
                { id: 'config', label: 'Configuration & Keys' },
                { id: 'simulate', label: 'Live Test / Simulator' },
                { id: 'webhooks', label: 'Webhook Endpoints' },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChannelModalTab(t.id)}
                  style={{
                    padding: '12px 16px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    color: channelModalTab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                    borderBottom: channelModalTab === t.id ? '2px solid var(--accent-primary)' : '2px solid transparent'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {channelActionMsg && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: channelActionMsg.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : channelActionMsg.type === 'error' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(255,255,255,0.05)',
                  color: channelActionMsg.type === 'success' ? '#10B981' : channelActionMsg.type === 'error' ? '#EF4444' : 'var(--text-primary)',
                  border: `1px solid ${channelActionMsg.type === 'success' ? '#10B981' : channelActionMsg.type === 'error' ? '#EF4444' : 'var(--border-color)'}`
                }}>
                  {channelActionMsg.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                  <span>{channelActionMsg.text}</span>
                </div>
              )}

              {/* Tab: Config */}
              {channelModalTab === 'config' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {selectedChannel === 'telegram' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'rgba(36, 161, 222, 0.08)',
                        border: '1px solid rgba(36, 161, 222, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Telegram Bot Status</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {isTelegramActive ? 'Active and polling for incoming messages' : 'Not configured — awaiting bot token'}
                          </div>
                        </div>
                        <span className="badge" style={{
                          background: isTelegramActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          color: isTelegramActive ? '#10B981' : 'var(--text-muted)'
                        }}>
                          • {isTelegramActive ? 'Connected' : 'Disconnected'}
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                          Telegram Bot Token (from @BotFather)
                        </label>
                        <input
                          type="password"
                          value={tgBotToken}
                          onChange={(e) => setTgBotToken(e.target.value)}
                          placeholder="e.g. 123456789:ABCdefGHIjklMNOpqrsTUVwxyz..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.82rem',
                            outline: 'none',
                            fontFamily: 'monospace'
                          }}
                        />
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                          Token is stored locally in <code>workspace/channels_config.json</code> (excluded from Git).
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedChannel === 'discord' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'rgba(88, 101, 242, 0.08)',
                        border: '1px solid rgba(88, 101, 242, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Discord Gateway Status</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {isDiscordActive ? 'Ready for outbound webhook broadcasts & alerts' : 'Not configured — provide Webhook URL'}
                          </div>
                        </div>
                        <span className="badge" style={{
                          background: isDiscordActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          color: isDiscordActive ? '#10B981' : 'var(--text-muted)'
                        }}>
                          • {isDiscordActive ? 'Connected' : 'Disconnected'}
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                          Discord Webhook URL
                        </label>
                        <input
                          type="text"
                          value={dcWebhookUrl}
                          onChange={(e) => setDcWebhookUrl(e.target.value)}
                          placeholder="https://discord.com/api/webhooks/..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.82rem',
                            outline: 'none',
                            fontFamily: 'monospace'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                          Discord Bot Token (Optional for 2-way bot chat)
                        </label>
                        <input
                          type="password"
                          value={dcBotToken}
                          onChange={(e) => setDcBotToken(e.target.value)}
                          placeholder="Bot token from Discord Developer Portal..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.82rem',
                            outline: 'none',
                            fontFamily: 'monospace'
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {selectedChannel === 'whatsapp' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'rgba(37, 211, 102, 0.08)',
                        border: '1px solid rgba(37, 211, 102, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>WhatsApp Cloud API Status</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {isWhatsAppActive ? 'Ready for mobile WhatsApp assistant interactions' : 'Not configured — provide Meta Cloud API tokens'}
                          </div>
                        </div>
                        <span className="badge" style={{
                          background: isWhatsAppActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          color: isWhatsAppActive ? '#10B981' : 'var(--text-muted)'
                        }}>
                          • {isWhatsAppActive ? 'Connected' : 'Disconnected'}
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                          Meta System User Access Token
                        </label>
                        <input
                          type="password"
                          value={waAccessToken}
                          onChange={(e) => setWaAccessToken(e.target.value)}
                          placeholder="EAAB..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.82rem',
                            outline: 'none',
                            fontFamily: 'monospace'
                          }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                            Phone Number ID
                          </label>
                          <input
                            type="text"
                            value={waPhoneId}
                            onChange={(e) => setWaPhoneId(e.target.value)}
                            placeholder="e.g. 10987654321..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              background: 'rgba(0,0,0,0.3)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              fontSize: '0.82rem',
                              outline: 'none',
                              fontFamily: 'monospace'
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                            Verify Token
                          </label>
                          <input
                            type="text"
                            value={waVerifyToken}
                            onChange={(e) => setWaVerifyToken(e.target.value)}
                            placeholder="reteh_secret_verify"
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              background: 'rgba(0,0,0,0.3)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              fontSize: '0.82rem',
                              outline: 'none'
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Save & Disconnect Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={handleDisconnectChannelAction}
                      disabled={isSavingChannel}
                      style={{ color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.3)', fontSize: '0.8rem' }}
                    >
                      Disconnect Channel
                    </button>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setIsChannelModalOpen(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSaveChannelConfig}
                        disabled={isSavingChannel}
                      >
                        {isSavingChannel ? 'Saving...' : 'Save & Connect'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Simulator */}
              {channelModalTab === 'simulate' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                  <div style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: 'rgba(99, 102, 241, 0.08)',
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)'
                  }}>
                    💡 <strong>OmniRoute Agent Simulator</strong>: Test sending messages from {selectedChannel.toUpperCase()} directly into RETEH without requiring a public webhook domain.
                  </div>

                  {/* Chat Log Window */}
                  <div style={{
                    flex: 1,
                    minHeight: '220px',
                    maxHeight: '300px',
                    overflowY: 'auto',
                    padding: '14px',
                    borderRadius: '10px',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    {simLog.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', padding: '40px 0' }}>
                        No simulation messages sent yet. Type a query below to interact with the RETEH assistant!
                      </div>
                    ) : (
                      simLog.map(item => (
                        <div
                          key={item.id}
                          style={{
                            alignSelf: item.isUser ? 'flex-end' : 'flex-start',
                            maxWidth: '85%',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            background: item.isUser ? 'var(--accent-primary)' : item.isError ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.06)',
                            color: 'var(--text-primary)',
                            fontSize: '0.82rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            border: item.isError ? '1px solid #EF4444' : 'none'
                          }}
                        >
                          <div style={{ fontSize: '0.7rem', opacity: 0.75, display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                            <span>{item.sender}</span>
                            <span>{item.time}</span>
                          </div>
                          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{item.message}</div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Simulator Input Box */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input
                        type="text"
                        value={simSender}
                        onChange={(e) => setSimSender(e.target.value)}
                        placeholder="Sender name"
                        style={{
                          width: '120px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.82rem',
                          outline: 'none'
                        }}
                      />
                      <input
                        type="text"
                        value={simMessage}
                        onChange={(e) => setSimMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !isSimulating && handleRunSimulation()}
                        placeholder={`Message RETEH via ${selectedChannel}...`}
                        style={{
                          flex: 1,
                          padding: '8px 14px',
                          borderRadius: '8px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.82rem',
                          outline: 'none'
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={isSimulating || !simMessage.trim()}
                        onClick={handleRunSimulation}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <Send size={14} />
                        {isSimulating ? 'Processing...' : 'Send'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Webhooks */}
              {channelModalTab === 'webhooks' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Copy these webhook endpoints to configure live interactive ingress for RETEH:
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                      { channel: 'Telegram Bot Webhook', method: 'POST', path: '/api/channels/telegram/webhook', tip: 'Use setWebhook method in Telegram Bot API' },
                      { channel: 'Discord Inbound Interactions', method: 'POST', path: '/api/channels/discord/inbound', tip: 'Forward interaction payload or custom bot events' },
                      { channel: 'WhatsApp Cloud API Webhook', method: 'GET / POST', path: '/api/channels/whatsapp/webhook', tip: 'Configure in Meta Developers Portal with verify token' },
                    ].map((w, idx) => (
                      <div key={idx} style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.82rem' }}>{w.channel}</span>
                          <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', fontSize: '0.7rem' }}>
                            {w.method}
                          </span>
                        </div>
                        <code style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          fontSize: '0.78rem',
                          color: '#A78BFA'
                        }}>
                          http://localhost:8000{w.path}
                        </code>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{w.tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

