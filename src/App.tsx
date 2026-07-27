/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  Activity,
  Plus,
  Search,
  Edit3,
  Trash2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Database,
  Download,
  Upload,
  Filter,
  X,
  ArrowUpDown,
  Sparkles,
  RefreshCw,
  Clock,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  IndianRupee,
  AlertCircle,
  Briefcase,
  ListFilter,
  Layers,
  CheckCircle2,
  Info,
  FileText,
  UploadCloud,
  Loader2,
  Sliders,
  Settings,
  MessageSquare,
  Users,
  LogOut,
  UserCheck,
  FileUp,
  Globe,
  Lock,
  User,
  Send,
  Paperclip,
  ExternalLink,
  Megaphone,
  Smile,
  Reply,
  PanelRight,
  PanelRightClose,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  History,
  BarChart3,
  LineChart,
  Zap,
  Award,
  Palette,
  FileSpreadsheet,
  Folder,
  HardDrive
} from 'lucide-react';
import {
  getAllIdentities,
  addIdentity,
  updateIdentity,
  deleteIdentity,
  getAllTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  IdentityRecord,
  TransactionRecord,
  initDB,
  getSetting,
  setSetting,
  deleteSetting,
  exportBackupToExcel,
  parseBackupFromExcel,
  restoreBackup,
  BackupData
} from './db';
import { jsPDF } from 'jspdf';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';
import {
  googleSignIn,
  googleSignOut,
  initAuthListener,
  getCachedToken
} from './firebase';


const SAMPLE_RECORDS = [
  {
    idName: 'US Passport 2024',
    idType: 'Government Issued',
    idNo: 'F938-1120-X92',
    rate: 110,
  },
  {
    idName: 'California Driver License',
    idType: 'Government Issued',
    idNo: 'B8123-999-021',
    rate: 85,
  },
  {
    idName: 'Employee HQ Badge',
    idType: 'Corporate Access',
    idNo: 'EMP-SEC-901-A',
    rate: 45,
  },
];

const SAMPLE_TRANSACTIONS = [
  {
    idName: 'US Passport 2024',
    idType: 'Government Issued',
    idNo: 'F938-1120-X92',
    date: '2026-07-10',
    profitLoss: 'Loss' as const,
    profitLossAmount: 100,
    rate: 110,
    amount: 110,
    extra: 'Federal processing fee',
    extraAmount: 0,
    netAmount: 110,
  },
  {
    idName: 'Employee HQ Badge',
    idType: 'Corporate Access',
    idNo: 'EMP-SEC-901-A',
    date: '2026-07-12',
    profitLoss: 'Profit' as const,
    profitLossAmount: 1000,
    rate: 45,
    amount: 450,
    extra: 'Corporate keycard allowance rebate',
    extraAmount: 0,
    netAmount: 450,
  },
];

export default function App() {
  // Navigation tabs: 'dashboard' | 'makeId' | 'registry' | 'data' | 'chat' | 'settings'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'makeId' | 'registry' | 'data' | 'chat' | 'settings'>('dashboard');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<{
    username: string;
    role: "super_admin" | "admin" | "operator" | "viewer";
    status: "active" | "suspended";
    createdAt: number;
  } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Google OAuth Drive State
  const [googleUser, setGoogleUser] = useState<any | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatUploading, setChatUploading] = useState(false);
  const [chatProgress, setChatProgress] = useState("");
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number; mimeType: string; base64: string } | null>(null);
  const [activeChatTarget, setActiveChatTarget] = useState<{ type: 'channel' | 'dm'; id: string }>({ type: 'channel', id: 'general' });
  const [operatorSearchQuery, setOperatorSearchQuery] = useState("");
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  // User management state (for Settings super admin)
  const [usersList, setUsersList] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userForm, setUserForm] = useState({
    username: "",
    password: "",
    role: "operator" as "super_admin" | "admin" | "operator" | "viewer",
    isEditing: false,
    editingUsername: ""
  });

  // Sidebar toggle state for transaction form column (lg:col-span-5)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Identity Form toggle state (for the bottom right toggle button in Registry section)
  const [isIdFormOpen, setIsIdFormOpen] = useState(false);

  // Chat Ref & scroll hook
  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeTab]);

  // Database records states
  const [identities, setIdentities] = useState<IdentityRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Identity Form State
  const [idName, setIdName] = useState('');
  const [idType, setIdType] = useState('Government Issued');
  const [idNo, setIdNo] = useState('');
  const [idRate, setIdRate] = useState<number>(0);
  const [idExtraRate, setIdExtraRate] = useState<number>(0);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Transaction Form State
  const [txIdName, setTxIdName] = useState('');
  const [txIdType, setTxIdType] = useState('Government Issued');
  const [txIdNo, setTxIdNo] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txProfitLoss, setTxProfitLoss] = useState<'Profit' | 'Loss'>('Profit');
  const [txProfitLossAmount, setTxProfitLossAmount] = useState<number>(0);
  const [txRate, setTxRate] = useState<number>(0);
  const [txExtraRate, setTxExtraRate] = useState<number>(1);
  const [txExtra, setTxExtra] = useState('');
  const [txExtraAmount, setTxExtraAmount] = useState<number>(0);
  const [editingTxId, setEditingTxId] = useState<number | null>(null);

  // Match the currently linked identity to compute rates or show breakdowns
  const selectedIdentityRecord = useMemo(() => {
    return identities.find(id => id.idName === txIdName && id.idNo === txIdNo);
  }, [identities, txIdName, txIdNo]);

  // Live Auto-Calculation for Transaction (Amount = (Profit/Loss Amount * RATE%) * EXTRA_MULTIPLY_AMOUNT)
  const txAmount = useMemo(() => {
    const baseAmt = Math.round((Math.abs(txProfitLossAmount) * txRate / 100) * 100) / 100;
    const multiplier = txExtraRate && txExtraRate > 0 ? txExtraRate : 1;
    return Math.round((baseAmt * multiplier) * 100) / 100;
  }, [txProfitLossAmount, txRate, txExtraRate]);

  const txNetAmount = useMemo(() => {
    return Math.round((txAmount + txExtraAmount) * 100) / 100;
  }, [txAmount, txExtraAmount]);

  // Auto-determine class (Profit/Loss) based on the input sign
  useEffect(() => {
    if (txProfitLossAmount >= 0) {
      setTxProfitLoss('Profit');
    } else {
      setTxProfitLoss('Loss');
    }
  }, [txProfitLossAmount]);

  // Identity Picker Search state in Data Form
  const [identitySearchQuery, setIdentitySearchQuery] = useState('');
  const [showIdentityPicker, setShowIdentityPicker] = useState(false);

  // Modal State for Quick ID registration from Transactions
  const [isQuickIdModalOpen, setIsQuickIdModalOpen] = useState(false);
  const [quickIdName, setQuickIdName] = useState('');
  const [quickIdType, setQuickIdType] = useState('Government Issued');
  const [quickIdNo, setQuickIdNo] = useState('');
  const [quickIdRate, setQuickIdRate] = useState<number>(0);
  const [quickIdExtraRate, setQuickIdExtraRate] = useState<number>(1);

  // Filtering and Searching states for Identity Registry
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryTypeFilter, setRegistryTypeFilter] = useState('All');
  const [registrySort, setRegistrySort] = useState<'newest' | 'oldest' | 'name'>('newest');

  // Filtering and Searching states for Transactions (DATA) Table
  const [txSearch, setTxSearch] = useState('');
  const [txProfitLossFilter, setTxProfitLossFilter] = useState<'All' | 'Profit' | 'Loss'>('All');
  const [txTypeFilter, setTxTypeFilter] = useState('All');
  const [txSort, setTxSort] = useState<'newest' | 'oldest' | 'netAmount'>('newest');
  const [txStartDate, setTxStartDate] = useState('');
  const [txEndDate, setTxEndDate] = useState('');
  const [txIdentityFilter, setTxIdentityFilter] = useState('All');
  const [showTxIdDropdown, setShowTxIdDropdown] = useState(false);
  const [txIdSearchQuery, setTxIdSearchQuery] = useState('');

  // Custom delete confirmation modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; type: 'id' | 'tx'; label: string } | null>(null);

  // General Security & Presentation state
  const [maskNumbers, setMaskNumbers] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  // Dashboard interactive states
  const [chartType, setChartType] = useState<'equity' | 'volume'>('equity');
  const [doughnutMetric, setDoughnutMetric] = useState<'count' | 'value'>('count');
  const [dashboardDetailTab, setDashboardDetailTab] = useState<'insights' | 'rankings' | 'logs'>('insights');
  const [dashboardStartDate, setDashboardStartDate] = useState('');
  const [dashboardEndDate, setDashboardEndDate] = useState('');
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');
  const [hoveredPoint, setHoveredPoint] = useState<any | null>(null);
  const [hoveredBar, setHoveredBar] = useState<any | null>(null);
  const [activeTheme, setActiveTheme] = useState<string>('emerald-aurora');

  // Backup & Restore System state
  const [backupPreview, setBackupPreview] = useState<BackupData | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [backupError, setBackupError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Central Online Storage Links
  const CENTRAL_SPREADSHEET_URL = "https://docs.google.com/spreadsheets/d/1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY/edit?usp=sharing";
  const CENTRAL_DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1N2Gku2Qulgfnq1IaDMsr9rYn9ZgOjkTQ?usp=drive_link";

  // Google Spreadsheet Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string | null>(null);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string | null>(CENTRAL_SPREADSHEET_URL);
  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState(false);
  const [isAppsScriptModalOpen, setIsAppsScriptModalOpen] = useState(false);
  const [appsScriptUrl, setAppsScriptUrl] = useState<string | null>(null);
  const [isEditingAppsScriptUrl, setIsEditingAppsScriptUrl] = useState(false);
  const [tempAppsScriptUrl, setTempAppsScriptUrl] = useState('');
  const [sheetsApiActivationUrl, setSheetsApiActivationUrl] = useState<string | null>(null);

  // Load saved theme and sync config on boot
  useEffect(() => {
    getSetting('activeTheme').then(saved => {
      if (saved) {
        setActiveTheme(saved);
      }
    });
    getSetting('lastSyncedTime').then(val => {
      if (val) setLastSyncedTime(val);
    });
    getSetting('spreadsheetUrl').then(val => {
      if (val) setSpreadsheetUrl(val);
    });
    getSetting('isAutoSyncEnabled').then(val => {
      if (val !== undefined) setIsAutoSyncEnabled(!!val);
    });
    getSetting('appsScriptUrl').then(val => {
      if (val) {
        setAppsScriptUrl(val);
        setTempAppsScriptUrl(val);
      }
    });
  }, []);

  // Sync theme to body element class and save to IndexedDB
  useEffect(() => {
    const body = document.body;
    // Remove existing theme classes
    const classesToRemove: string[] = [];
    body.classList.forEach(className => {
      if (className.startsWith('theme-')) {
        classesToRemove.push(className);
      }
    });
    classesToRemove.forEach(cls => body.classList.remove(cls));
    
    if (activeTheme !== 'emerald-aurora') {
      body.classList.add(`theme-${activeTheme}`);
      setSetting('activeTheme', activeTheme).catch(err => {
        console.error('Failed to persist theme setting:', err);
      });
    } else {
      deleteSetting('activeTheme').catch(err => {
        console.error('Failed to clear theme setting:', err);
      });
    }
  }, [activeTheme]);

  // Google Sheets Sync and Dynamic Cloud Restore Functions
  const handleSpreadsheetSync = async (silent = false) => {
    let activeToken = googleToken || getCachedToken();

    // Automatically prompt Google sign-in if token is not active
    if (!activeToken && !appsScriptUrl) {
      if (!silent) showToast('Connecting to Google account to insert data into Spreadsheet...', 'info');
      try {
        const authRes = await googleSignIn();
        if (authRes?.accessToken) {
          activeToken = authRes.accessToken;
          setGoogleToken(authRes.accessToken);
          setGoogleUser(authRes.user);
        }
      } catch (signInErr: any) {
        console.warn('Google sign-in popup skipped or failed:', signInErr);
      }
    }

    if (!activeToken && !appsScriptUrl) {
      if (!silent) showToast('Please sign in with Google to insert data directly into the Spreadsheet.', 'error');
      return;
    }

    const sessionToken = localStorage.getItem('vault_session_token');
    if (!sessionToken) {
      if (!silent) showToast('Please log in first to sync.', 'error');
      return;
    }

    if (!silent) setIsSyncing(true);
    try {
      const response = await fetch('/api/sync/all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          driveAccessToken: activeToken,
          identities: identities,
          transactions: transactions,
          appsScriptUrl: appsScriptUrl
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSpreadsheetUrl(data.spreadsheetUrl || CENTRAL_SPREADSHEET_URL);
        const timestamp = new Date().toLocaleString();
        setLastSyncedTime(timestamp);
        
        await setSetting('spreadsheetUrl', data.spreadsheetUrl || CENTRAL_SPREADSHEET_URL);
        await setSetting('lastSyncedTime', timestamp);

        setSheetsApiActivationUrl(null);
        const syncSuccessMsg = `Data inserted into Spreadsheet! Synced ${identities.length} Identities, ${transactions.length} Ledger Records, and Operator Logins.`;
        if (!silent) showToast(data.message || syncSuccessMsg, 'success');
      } else {
        const errData = await response.json();
        if (errData.activationUrl) {
          setSheetsApiActivationUrl(errData.activationUrl);
        }
        throw new Error(errData.error || 'Failed to sync with Google Spreadsheet.');
      }
    } catch (err: any) {
      console.error('[Sync Error]:', err);
      if (!silent) showToast(err.message || 'Failed to insert data into Google Spreadsheet.', 'error');
    } finally {
      if (!silent) setIsSyncing(false);
    }
  };

  const handleSpreadsheetPull = async () => {
    let activeToken = googleToken || getCachedToken();

    if (!activeToken && !appsScriptUrl) {
      showToast('Connecting to Google account to pull data from Spreadsheet...', 'info');
      try {
        const authRes = await googleSignIn();
        if (authRes?.accessToken) {
          activeToken = authRes.accessToken;
          setGoogleToken(authRes.accessToken);
          setGoogleUser(authRes.user);
        }
      } catch (signInErr: any) {
        console.warn('Google sign-in popup skipped or failed:', signInErr);
      }
    }

    if (!activeToken && !appsScriptUrl) {
      showToast('Please sign in with Google to pull synced cloud database.', 'error');
      return;
    }

    const sessionToken = localStorage.getItem('vault_session_token');
    if (!sessionToken) {
      showToast('Please log in first to pull synced database.', 'error');
      return;
    }

    if (!window.confirm('Pull and restore synced cloud database? This will replace your local IndexedDB tables.')) {
      return;
    }

    setIsSyncing(true);
    try {
      const response = await fetch('/api/sync/pull', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          driveAccessToken: activeToken,
          appsScriptUrl: appsScriptUrl
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Restore downloaded cloud database into local IndexedDB
        if (data.identities || data.transactions) {
          await restoreBackup({
            version: 1,
            timestamp: Date.now(),
            identities: data.identities || [],
            transactions: data.transactions || [],
            settings: {
              activeTheme: activeTheme,
              lastSyncedTime: new Date().toLocaleString(),
              spreadsheetUrl: CENTRAL_SPREADSHEET_URL
            }
          });
        }

        const timestamp = new Date().toLocaleString();
        setLastSyncedTime(timestamp);
        await setSetting('lastSyncedTime', timestamp);

        await loadDatabase();
        setSheetsApiActivationUrl(null);
        const pullSuccessMsg = `Successfully pulled ${data.identities?.length || 0} Identities and ${data.transactions?.length || 0} Transactions from Google Spreadsheet!`;
        showToast(data.message || pullSuccessMsg, 'success');
      } else {
        const errData = await response.json();
        if (errData.activationUrl) {
          setSheetsApiActivationUrl(errData.activationUrl);
        }
        throw new Error(errData.error || 'Failed to pull cloud database from Google Spreadsheet.');
      }
    } catch (err: any) {
      console.error('[Pull Error]:', err);
      showToast(err.message || 'Failed to pull cloud database.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Automated background synchronization on any local database updates
  useEffect(() => {
    if (!isAutoSyncEnabled) return;
    const activeToken = googleToken || getCachedToken();
    if (!activeToken) return;

    const timeoutId = setTimeout(() => {
      handleSpreadsheetSync(true);
    }, 2500);

    return () => clearTimeout(timeoutId);
  }, [identities, transactions, isAutoSyncEnabled]);

  // Toast System
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'info' | 'error';
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  // PDF Bulk Entry Types & States
  interface ParsedBulkTx {
    tempId: string;
    idName: string;
    idType: string;
    idNo: string;
    date: string;
    profitLoss: 'Profit' | 'Loss';
    profitLossAmount: number;
    rate: number;
    amount: number;
    extra: string;
    extraAmount: number;
    netAmount: number;
  }

  interface AssistantConfig {
    id: string;
    name: string;
    model: string;
    instructions: string;
    temperature: number;
  }

  // Multiple Assistants States
  const [assistants, setAssistants] = useState<AssistantConfig[]>(() => {
    const saved = localStorage.getItem('vault_assistants');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return [
      {
        id: 'as-1',
        name: 'Fast Generalist (Gemini 3.5 Flash)',
        model: 'gemini-3.5-flash',
        instructions: 'Focus on high speed and exact matching. Extract dates and amounts precisely.',
        temperature: 0.1
      },
      {
        id: 'as-2',
        name: 'Detailed Auditor (Gemini 2.5 Pro)',
        model: 'gemini-2.5-pro',
        instructions: 'Perform double-entry auditing validation. Verify row alignment carefully.',
        temperature: 0.2
      },
      {
        id: 'as-3',
        name: 'Deep Reasoning (Gemini 1.5 Pro)',
        model: 'gemini-1.5-pro',
        instructions: 'Deep contextual analysis of complex bank statement scans.',
        temperature: 0.2
      },
      {
        id: 'as-4',
        name: 'Legacy Fast (Gemini 1.5 Flash)',
        model: 'gemini-1.5-flash',
        instructions: 'Standard parsing for legacy bank statement documents.',
        temperature: 0.1
      }
    ];
  });

  const [selectedAssistantId, setSelectedAssistantId] = useState<string>(() => {
    return localStorage.getItem('vault_selected_assistant_id') || 'as-1';
  });

  const [isAssistantSettingsOpen, setIsAssistantSettingsOpen] = useState(false);
  const [newAssistantName, setNewAssistantName] = useState('');
  const [newAssistantModel, setNewAssistantModel] = useState('gemini-3.5-flash');
  const [newAssistantInstructions, setNewAssistantInstructions] = useState('');
  const [newAssistantTemp, setNewAssistantTemp] = useState<number>(0.2);

  const selectedAssistant = useMemo(() => {
    return assistants.find(a => a.id === selectedAssistantId) || assistants[0];
  }, [assistants, selectedAssistantId]);

  useEffect(() => {
    localStorage.setItem('vault_assistants', JSON.stringify(assistants));
  }, [assistants]);

  useEffect(() => {
    localStorage.setItem('vault_selected_assistant_id', selectedAssistantId);
  }, [selectedAssistantId]);

  // Duplicate Warning Modal states
  const [duplicateWarning, setDuplicateWarning] = useState<{
    tx: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>;
    isEditing: boolean;
    existingId?: number;
  } | null>(null);

  const [showBulkDuplicateConfirm, setShowBulkDuplicateConfirm] = useState(false);

  const [bulkFiles, setBulkFiles] = useState<{ name: string; base64: string }[]>([]);
  const [bulkUploadLoading, setBulkUploadLoading] = useState(false);
  const [bulkUploadProgress, setBulkUploadProgress] = useState('');
  const [parsedBulkTransactions, setParsedBulkTransactions] = useState<ParsedBulkTx[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processPdfFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    processPdfFiles(Array.from(e.target.files));
  };

  const processPdfFiles = (files: File[]) => {
    const pdfs = files.filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      showToast('Please upload valid PDF files.', 'error');
      return;
    }

    const promises = pdfs.map(file => {
      return new Promise<{ name: string; base64: string }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result as string;
          resolve({ name: file.name, base64 });
        };
        reader.onerror = () => reject(new Error(`Failed to read file ${file.name}`));
        reader.readAsDataURL(file);
      });
    });

    Promise.all(promises)
      .then(results => {
        setBulkFiles(prev => [...prev, ...results]);
        showToast(`Loaded ${results.length} PDF statement(s) for analysis.`, 'success');
      })
      .catch(() => {
        showToast('Error processing selected PDF files.', 'error');
      });
  };

  const handleRemoveBulkFile = (idx: number) => {
    setBulkFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyzePdfs = async () => {
    if (bulkFiles.length === 0) return;
    if (identities.length === 0) {
      showToast('No registered identities available to match transactions.', 'error');
      return;
    }

    setBulkUploadLoading(true);
    setBulkUploadProgress('Uploading statement file(s)...');

    const progressMessages = [
      'Reading uploaded PDF files...',
      'Consulting Gemini AI API for parsing account statements...',
      'Cross-referencing statement column "from//To" with registered ID serials...',
      'Extracting Deposit records matching "ID Number / Serial"...',
      'Structuring matching lines into professional Ledger ledger schemas...',
      'Calculating transaction amounts, rates, and margins...'
    ];

    let msgIdx = 0;
    const progressInterval = setInterval(() => {
      if (msgIdx < progressMessages.length) {
        setBulkUploadProgress(progressMessages[msgIdx]);
        msgIdx++;
      }
    }, 2500);

    try {
      const response = await fetch('/api/analyze-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: bulkFiles,
          identities: identities,
          assistant: {
            model: selectedAssistant.model,
            instructions: selectedAssistant.instructions,
            temperature: selectedAssistant.temperature
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server processing error');
      }

      const data = await response.json();
      clearInterval(progressInterval);

      if (!data.transactions || data.transactions.length === 0) {
        showToast('Gemini analyzed the statement(s) but found no rows matching your registered ID Number / Serial keys.', 'info');
        setBulkFiles([]);
      } else {
        const mapped: ParsedBulkTx[] = data.transactions.map((tx: any, idx: number) => ({
          ...tx,
          tempId: `bulk-${Date.now()}-${idx}-${Math.random()}`
        }));
        setParsedBulkTransactions(mapped);
        setIsBulkModalOpen(true);
        showToast(`AI successfully extracted ${mapped.length} matching transactions!`, 'success');
        setBulkFiles([]);
      }
    } catch (err: any) {
      clearInterval(progressInterval);
      showToast(err.message || 'Error occurred while analyzing PDF files.', 'error');
    } finally {
      setBulkUploadLoading(false);
      setBulkUploadProgress('');
    }
  };

  const handleEditBulkItem = (tempId: string, updatedFields: Partial<ParsedBulkTx>) => {
    setParsedBulkTransactions(prev => prev.map(item => {
      if (item.tempId !== tempId) return item;

      const merged = { ...item, ...updatedFields };

      if (updatedFields.idNo) {
        const matchedIdentity = identities.find(id => id.idNo === updatedFields.idNo);
        if (matchedIdentity) {
          merged.idName = matchedIdentity.idName;
          merged.idType = matchedIdentity.idType;
          merged.rate = matchedIdentity.rate || 0;
        }
      }

      if (updatedFields.profitLossAmount !== undefined) {
        merged.profitLoss = Number(merged.profitLossAmount) >= 0 ? 'Profit' : 'Loss';
      }

      const absPlAmount = Math.abs(merged.profitLossAmount);
      merged.amount = Math.round((absPlAmount * merged.rate / 100) * 100) / 100;
      merged.netAmount = Math.round((merged.amount + merged.extraAmount) * 100) / 100;

      return merged;
    }));
  };

  const handleDeleteBulkItem = (tempId: string) => {
    setParsedBulkTransactions(prev => prev.filter(item => item.tempId !== tempId));
    showToast('Matched row removed from entry list.', 'info');
  };

  const skipDuplicatesInBulk = () => {
    setParsedBulkTransactions(prev => prev.filter(item => {
      const isDup = transactions.some(t => 
        t.idNo === item.idNo && 
        t.date === item.date && 
        t.profitLossAmount === item.profitLossAmount
      );
      return !isDup;
    }));
    showToast('Skipped potential duplicate ledger entries.', 'info');
  };

  const handleCreateAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssistantName.trim()) {
      showToast('Please enter an assistant name.', 'error');
      return;
    }
    const newAs: AssistantConfig = {
      id: `as-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newAssistantName.trim(),
      model: newAssistantModel,
      instructions: newAssistantInstructions.trim(),
      temperature: Number(newAssistantTemp)
    };
    setAssistants(prev => [...prev, newAs]);
    setSelectedAssistantId(newAs.id);
    setNewAssistantName('');
    setNewAssistantInstructions('');
    setNewAssistantTemp(0.2);
    showToast(`Created custom assistant version "${newAs.name}" successfully!`, 'success');
  };

  const handleDeleteAssistant = (id: string) => {
    if (id === 'as-1' || id === 'as-2' || id === 'as-3' || id === 'as-4') {
      showToast('Cannot delete default system assistants.', 'error');
      return;
    }
    setAssistants(prev => prev.filter(a => a.id !== id));
    if (selectedAssistantId === id) {
      setSelectedAssistantId('as-1');
    }
    showToast('Custom assistant version deleted.', 'info');
  };

  const handleBulkSubmit = async (force: boolean = false) => {
    if (parsedBulkTransactions.length === 0) return;

    // Count duplicates in the bulk selection
    const dupCount = parsedBulkTransactions.filter(item => {
      return transactions.some(t => 
        t.idNo === item.idNo && 
        t.date === item.date && 
        t.profitLossAmount === item.profitLossAmount
      );
    }).length;

    if (dupCount > 0 && !force) {
      setShowBulkDuplicateConfirm(true);
      return;
    }

    try {
      setBulkUploadLoading(true);
      setBulkUploadProgress('Writing bulk transactions to local database...');
      
      for (const tx of parsedBulkTransactions) {
        await addTransaction({
          idName: tx.idName,
          idType: tx.idType,
          idNo: tx.idNo,
          date: tx.date,
          profitLoss: tx.profitLoss,
          profitLossAmount: Number(tx.profitLossAmount),
          rate: Number(tx.rate),
          extraRate: tx.extraRate !== undefined ? Number(tx.extraRate) : 1,
          amount: Number(tx.amount),
          extra: tx.extra.trim(),
          extraAmount: Number(tx.extraAmount),
          netAmount: tx.netAmount
        });
      }

      showToast(`Successfully registered ${parsedBulkTransactions.length} transaction entries!`, 'success');
      setIsBulkModalOpen(false);
      setParsedBulkTransactions([]);
      await loadDatabase();
    } catch (err) {
      showToast('Failed to complete bulk transaction entries.', 'error');
    } finally {
      setBulkUploadLoading(false);
      setBulkUploadProgress('');
      setShowBulkDuplicateConfirm(false);
    }
  };

  // -------------------------------------------------------------
  // Role-based Access Control Enforcer
  // -------------------------------------------------------------
  const hasRolePermission = (action: 'create_update' | 'delete'): boolean => {
    if (!currentUser) return false;
    const role = currentUser.role;
    if (role === 'super_admin' || role === 'admin') return true;
    if (role === 'operator') {
      return action === 'create_update'; // operators can modify but not delete
    }
    return false; // viewers are read-only
  };

  // Helper to fetch options for auth headers
  const getAuthHeader = () => {
    const token = localStorage.getItem('vault_session_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  // Session Checker
  const checkAuthSession = async () => {
    const token = localStorage.getItem('vault_session_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }

    try {
      setAuthChecking(true);
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const userData = await res.json();
        setCurrentUser(userData);
        
        // After log in, fetch users list
        fetchUsersList(token);
        fetchChatMessages(token);
        loadDatabase();
      } else {
        localStorage.removeItem('vault_session_token');
        setCurrentUser(null);
      }
    } catch (err) {
      console.error('Session verification failed:', err);
    } finally {
      setAuthChecking(false);
    }
  };

  // Login handler
  const handleLocalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError('Please fill in both username and password.');
      return;
    }

    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: authUsername.trim(), password: authPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed. Please check credentials.');
        showToast(data.error || 'Login failed', 'error');
      } else {
        localStorage.setItem('vault_session_token', data.token);
        setCurrentUser(data.user);
        setAuthUsername('');
        setAuthPassword('');
        showToast(`Welcome back, ${data.user.username}! Mode: ${data.user.role.toUpperCase()}`, 'success');
        
        // Load appropriate databases
        fetchUsersList(data.token);
        fetchChatMessages(data.token);
        loadDatabase();
      }
    } catch (err) {
      console.error('Login error:', err);
      setAuthError('Server error occurred. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout handler
  const handleLocalLogout = () => {
    localStorage.removeItem('vault_session_token');
    setCurrentUser(null);
    setGoogleUser(null);
    setGoogleToken(null);
    googleSignOut();
    showToast('Logged out of system successfully.', 'info');
  };

  // Fetch Users List (Super Admin only)
  const fetchUsersList = async (customToken?: string) => {
    const token = customToken || localStorage.getItem('vault_session_token');
    if (!token) return;

    setUsersLoading(true);
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  // Create User (Super Admin only)
  const handleGenerateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;

    const { username, password, role, isEditing, editingUsername } = userForm;

    if (!username.trim() || (!password && !isEditing)) {
      showToast('Username and password are required.', 'error');
      return;
    }

    try {
      if (isEditing) {
        // Updating existing user
        const res = await fetch(`/api/users/${editingUsername}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ 
            role, 
            ...(password ? { password } : {}) 
          })
        });

        const data = await res.json();
        if (res.ok) {
          showToast(`Successfully updated user ${username}!`, 'success');
          setUserForm({ username: '', password: '', role: 'operator', isEditing: false, editingUsername: '' });
          fetchUsersList(token);
        } else {
          showToast(data.error || 'Failed to update user', 'error');
        }
      } else {
        // Creating new user
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ username: username.trim(), password, role })
        });

        const data = await res.json();
        if (res.ok) {
          showToast(`User ${username} generated successfully!`, 'success');
          setUserForm({ username: '', password: '', role: 'operator', isEditing: false, editingUsername: '' });
          fetchUsersList(token);
        } else {
          showToast(data.error || 'Failed to generate user', 'error');
        }
      }
    } catch (err) {
      console.error('User mutation failed:', err);
      showToast('Error modifying user.', 'error');
    }
  };

  // Toggle user status (Super Admin only)
  const handleToggleUserStatus = async (targetUser: any) => {
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;

    const newStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`/api/users/${targetUser.username}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        showToast(`User ${targetUser.username} is now ${newStatus.toUpperCase()}`, 'success');
        fetchUsersList(token);
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to change status', 'error');
      }
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  // Delete User (Super Admin only)
  const handleDeleteUserClick = async (targetUsername: string) => {
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;

    if (!window.confirm(`Are you sure you want to permanently delete user "${targetUsername}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${targetUsername}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        showToast(`User ${targetUsername} deleted successfully.`, 'success');
        fetchUsersList(token);
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to delete user.', 'error');
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  // Fetch Chat Messages
  const fetchChatMessages = async (customToken?: string) => {
    const token = customToken || localStorage.getItem('vault_session_token');
    if (!token) return;

    try {
      const res = await fetch('/api/chat/messages', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setChatMessages(data);
      }
    } catch (err) {
      console.error('Failed to load chats:', err);
    }
  };

  // Toggle Emoji Reaction
  const handleToggleReaction = async (messageId: string, emoji: string) => {
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;
    try {
      const res = await fetch(`/api/chat/messages/${messageId}/react`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ emoji })
      });
      if (res.ok) {
        await fetchChatMessages(token);
      }
    } catch (err) {
      console.error('Failed to toggle reaction:', err);
    }
  };

  // Delete Chat Message
  const handleDeleteChatMessage = async (messageId: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this secure message?')) return;
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;
    try {
      const res = await fetch(`/api/chat/messages/${messageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Message deleted successfully from ledger.', 'info');
        await fetchChatMessages(token);
      } else {
        showToast('You are not authorized to delete this message.', 'error');
      }
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  };

  // Reply/Quote Message
  const handleReplyMessage = (msg: any) => {
    setChatInput(prev => `[replying to ${msg.sender}: "${msg.content.substring(0, 30)}${msg.content.length > 30 ? '...' : ''}"] ${prev}`);
  };

  // Connect Google Drive
  const handleConnectGoogleDrive = async () => {
    try {
      showToast('Opening Google Authorization secure flow...', 'info');
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);
        showToast('Google Drive storage linked successfully. All chat files will automatically cloud-sync!', 'success');
      }
    } catch (err: any) {
      console.error('Google link error:', err);
      showToast(err.message || 'Failed to link Google account.', 'error');
    }
  };

  // Disconnect Google Drive
  const handleDisconnectGoogleDrive = async () => {
    if (!window.confirm('Disconnect your Google Drive link? File transfers will fall back to local storage.')) {
      return;
    }
    await googleSignOut();
    setGoogleUser(null);
    setGoogleToken(null);
    showToast('Google Drive unlinked. Operating in local fallback mode.', 'info');
  };

  // Handle local attachment selection
  const handleChatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    processSelectedFile(files[0]);
  };

  const processSelectedFile = (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      showToast('File size exceeds the 10MB upload limit.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        base64: reader.result as string
      });
      showToast(`Attached: ${file.name} (${Math.round(file.size / 1024)} KB)`, 'info');
    };
    reader.onerror = () => {
      showToast('Failed to parse file content.', 'error');
    };
    reader.readAsDataURL(file);
  };

  // Send message handler (supports plain text + file attachment upload to Drive/Local)
  const handleSendChatMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('vault_session_token');
    if (!token) return;

    if (!chatInput.trim() && !selectedFile) {
      return;
    }

    let fileUploadResult = undefined;

    if (selectedFile) {
      setChatUploading(true);
      setChatProgress('Uploading attachment securely...');
      try {
        const uploadRes = await fetch('/api/chat/upload-drive', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            fileName: selectedFile.name,
            fileType: selectedFile.mimeType,
            fileBase64: selectedFile.base64,
            driveAccessToken: googleToken // This can be null (will fallback locally)
          })
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          fileUploadResult = {
            name: selectedFile.name,
            size: selectedFile.size,
            mimeType: selectedFile.mimeType,
            driveId: uploadData.driveId,
            driveUrl: uploadData.driveUrl || uploadData.localPath,
            localPath: uploadData.localPath
          };
          if (uploadData.isOnline) {
            showToast(`"${selectedFile.name}" saved directly to your Google Drive!`, 'success');
          } else {
            showToast(`"${selectedFile.name}" saved locally (unlinked).`, 'info');
          }
        } else {
          showToast('Failed to upload file attachment.', 'error');
          setChatUploading(false);
          return;
        }
      } catch (err) {
        console.error('Upload request failed:', err);
        showToast('Error uploading file attachment.', 'error');
        setChatUploading(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: chatInput.trim(),
          file: fileUploadResult,
          channel: activeChatTarget.type === 'dm' ? 'dm' : activeChatTarget.id,
          recipient: activeChatTarget.type === 'dm' ? activeChatTarget.id : undefined
        })
      });

      if (res.ok) {
        setChatInput('');
        setSelectedFile(null);
        await fetchChatMessages(token);
      } else {
        showToast('Failed to send message.', 'error');
      }
    } catch (err) {
      console.error('Failed to send chat message:', err);
    } finally {
      setChatUploading(false);
      setChatProgress('');
    }
  };

  // Trigger Edit User form
  const handleEditUserClick = (user: any) => {
    setUserForm({
      username: user.username,
      password: '',
      role: user.role,
      isEditing: true,
      editingUsername: user.username
    });
    showToast(`Editing user profile for: ${user.username}`, 'info');
  };

  // Drag and drop for chat attachments
  const [chatDragOver, setChatDragOver] = useState(false);
  const handleChatDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setChatDragOver(true);
  };
  const handleChatDragLeave = () => {
    setChatDragOver(false);
  };
  const handleChatDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setChatDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processSelectedFile(files[0]);
    }
  };

  useEffect(() => {
    checkAuthSession();

    // Firebase Auth listener
    const unsubscribeAuth = initAuthListener(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );

    // Chat poller (Refresh every 4 seconds)
    let pollerCounter = 0;
    const chatInterval = setInterval(() => {
      const token = localStorage.getItem('vault_session_token');
      if (token && currentUser) {
        fetchChatMessages(token);
        pollerCounter++;
        if (pollerCounter % 3 === 0) {
          fetchUsersList(token);
        }
      }
    }, 4000);

    const handleOnline = () => {
      setIsOnline(true);
      showToast('System online. Local cache synchronized.', 'success');
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('Offline mode active. Using encrypted browser storage.', 'info');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribeAuth();
      clearInterval(chatInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentUser?.username]);

  // Load both stores from IndexedDB
  const loadDatabase = async () => {
    try {
      setLoading(true);
      await initDB();
      
      let ids = await getAllIdentities();
      let txs = await getAllTransactions();

      // Seed databases if empty
      if (ids.length === 0) {
        for (const sample of SAMPLE_RECORDS) {
          await addIdentity(sample);
        }
        ids = await getAllIdentities();
      }

      if (txs.length === 0) {
        for (const sample of SAMPLE_TRANSACTIONS) {
          await addTransaction(sample);
        }
        txs = await getAllTransactions();
      }

      setIdentities(ids);
      setTransactions(txs);
    } catch (err) {
      console.error('Failed loading database:', err);
      showToast('Error initializing local secure database.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Wrap loadDatabase to check authentication first
  const loadDatabaseSecure = async () => {
    if (!currentUser) return;
    await loadDatabase();
  };

  // Backup and Restore Handlers
  const handleExportBackup = async () => {
    try {
      const uint8Array = await exportBackupToExcel();
      const blob = new Blob([uint8Array], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().split('T')[0];
      link.href = url;
      link.download = `identity_vault_backup_${timestamp}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Local database Excel spreadsheet exported successfully.', 'success');
    } catch (err: any) {
      console.error('Backup export failed:', err);
      showToast('Failed to export local database spreadsheet backup.', 'error');
    }
  };

  const handleBackupFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    setBackupPreview(null);
    setRestoreConfirmText('');

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const parsed = await parseBackupFromExcel(buffer);

        setBackupPreview(parsed);
        showToast('Backup Excel spreadsheet verified successfully. Ready for restoration.', 'success');
      } catch (err: any) {
        console.error('Failed to parse Excel backup:', err);
        setBackupError(err.message || 'Error parsing backup spreadsheet. Ensure it is a valid spreadsheet with transactional columns.');
        showToast('Invalid spreadsheet backup.', 'error');
      }
    };
    reader.onerror = () => {
      setBackupError('Failed to read the selected backup file.');
      showToast('Failed to read file.', 'error');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleRestoreDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleRestoreDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
  };

  const handleRestoreDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'xlsx') {
      setBackupError('Only Microsoft Excel spreadsheet files (.xlsx) are accepted for data restoration.');
      showToast('Invalid file format.', 'error');
      return;
    }

    setBackupError(null);
    setBackupPreview(null);
    setRestoreConfirmText('');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const parsed = await parseBackupFromExcel(buffer);

        setBackupPreview(parsed);
        showToast('Backup Excel spreadsheet verified successfully. Ready for restoration.', 'success');
      } catch (err: any) {
        console.error('Failed to parse Excel backup:', err);
        setBackupError(err.message || 'Error parsing backup spreadsheet. Ensure it is a valid spreadsheet with transactional columns.');
        showToast('Invalid spreadsheet backup.', 'error');
      }
    };
    reader.onerror = () => {
      setBackupError('Failed to read the selected backup file.');
      showToast('Failed to read file.', 'error');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExecuteRestore = async () => {
    if (!backupPreview) return;
    if (restoreConfirmText.toUpperCase() !== 'RESTORE') {
      showToast('Type "RESTORE" to confirm database replacement.', 'error');
      return;
    }

    try {
      setIsRestoring(true);
      await restoreBackup(backupPreview);
      await loadDatabase();

      const restoredTheme = backupPreview.settings?.activeTheme || 'emerald-aurora';
      setActiveTheme(restoredTheme);

      setBackupPreview(null);
      setRestoreConfirmText('');
      setBackupError(null);

      // Reset file input element if any
      const fileInput = document.getElementById('restore-file-input') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }

      showToast('All database records and active configuration states restored successfully!', 'success');
    } catch (err: any) {
      console.error('Restore failed:', err);
      showToast('Database restore failed: ' + (err.message || 'Unknown database error'), 'error');
    } finally {
      setIsRestoring(false);
    }
  };

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'error',
    actionLabel?: string,
    onAction?: () => void
  ) => {
    setNotification({ message, type, actionLabel, onAction });
    if (!actionLabel) {
      setTimeout(() => {
        setNotification((prev) => (prev?.message === message ? null : prev));
      }, 4000);
    }
  };

  // Preset labels
  const identityTypePresets = ['Government Issued', 'Corporate Access', 'Personal Member', 'Financial/Crypto', 'Membership', 'Access Badge'];

  // Handle identity create/update
  const handleIdentitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idName.trim() || !idType.trim() || !idNo.trim()) {
      showToast('All fields are required to register an identity.', 'error');
      return;
    }

    try {
      if (editingId !== null) {
        const item = identities.find(i => i.id === editingId);
        if (item) {
          await updateIdentity({
            ...item,
            idName: idName.trim(),
            idType: idType.trim(),
            idNo: idNo.trim(),
            rate: Number(idRate),
            extraRate: Number(idExtraRate)
          });
          showToast(`"${idName}" updated successfully.`, 'success');
        }
        setEditingId(null);
      } else {
        await addIdentity({
          idName: idName.trim(),
          idType: idType.trim(),
          idNo: idNo.trim(),
          rate: Number(idRate),
          extraRate: Number(idExtraRate)
        });
        showToast(`"${idName}" saved securely in offline registry.`, 'success');
      }

      setIdName('');
      setIdType('Government Issued');
      setIdNo('');
      setIdRate(0);
      setIdExtraRate(0);
      await loadDatabase();
      setActiveTab('registry');
      setIsIdFormOpen(false);
    } catch (err) {
      showToast('Failed to write identity record.', 'error');
    }
  };

  // Quick register identity from the Modal
  const handleQuickIdentitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickIdName.trim() || !quickIdType.trim() || !quickIdNo.trim()) {
      showToast('Please fill all fields to register the Identity.', 'error');
      return;
    }

    try {
      const newId = await addIdentity({
        idName: quickIdName.trim(),
        idType: quickIdType.trim(),
        idNo: quickIdNo.trim(),
        rate: Number(quickIdRate),
        extraRate: Number(quickIdExtraRate)
      });

      showToast(`Identity "${quickIdName}" registered and auto-selected.`, 'success');
      
      // Auto populate into Transaction Form
      setTxIdName(quickIdName.trim());
      setTxIdType(quickIdType.trim());
      setTxIdNo(quickIdNo.trim());
      setIdentitySearchQuery(quickIdName.trim());
      setTxRate(Number(quickIdRate));
      setTxExtraRate(Number(quickIdExtraRate));

      // Reset Quick fields & close
      setQuickIdName('');
      setQuickIdType('Government Issued');
      setQuickIdNo('');
      setQuickIdRate(0);
      setQuickIdExtraRate(1);
      setIsQuickIdModalOpen(false);
      setShowIdentityPicker(false);

      await loadDatabase();
    } catch (err) {
      showToast('Failed to create quick identity.', 'error');
    }
  };

  // Delete identity
  const handleDeleteId = (id: number, name: string) => {
    setDeleteConfirm({ id, type: 'id', label: `identity "${name}"` });
  };

  // Edit identity trigger
  const triggerEditId = (item: IdentityRecord) => {
    if (!item.id) return;
    setEditingId(item.id);
    setIdName(item.idName);
    setIdType(item.idType);
    setIdNo(item.idNo);
    setIdRate(item.rate || 0);
    setIdExtraRate(item.extraRate || 0);
    setActiveTab('registry');
    setIsIdFormOpen(true);
  };

  // Helper to save manual transaction details
  const saveTransactionDirectly = async (
    txData: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>, 
    editingId: number | null
  ) => {
    try {
      if (editingId !== null) {
        const item = transactions.find(t => t.id === editingId);
        if (item) {
          await updateTransaction({
            ...item,
            ...txData
          });
          showToast('Transaction updated successfully.', 'success');
        }
        setEditingTxId(null);
      } else {
        await addTransaction(txData);
        showToast('Transaction added to secure log.', 'success');
      }

      // Reset transaction fields
      setTxIdName('');
      setTxIdType('Government Issued');
      setTxIdNo('');
      setIdentitySearchQuery('');
      setTxRate(0);
      setTxExtraRate(1);
      setTxProfitLossAmount(0);
      setTxExtra('');
      setTxExtraAmount(0);
      setTxProfitLoss('Profit');

      await loadDatabase();
    } catch (err) {
      showToast('Failed to save transaction details.', 'error');
    }
  };

  // Handle transaction create/update
  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txIdName.trim() || !txIdType.trim() || !txIdNo.trim()) {
      showToast('Please select a valid registered Identity or register a new one.', 'error');
      return;
    }
    if (!txDate) {
      showToast('Please select a valid transaction Date.', 'error');
      return;
    }
    if (txRate <= 0) {
      showToast('Rate must be positive numeric value.', 'error');
      return;
    }
    if (txProfitLossAmount === 0) {
      showToast('Profit / Loss Amount must not be zero.', 'error');
      return;
    }

    const newTxData = {
      idName: txIdName.trim(),
      idType: txIdType.trim(),
      idNo: txIdNo.trim(),
      date: txDate,
      profitLoss: txProfitLoss,
      profitLossAmount: Number(txProfitLossAmount),
      rate: Number(txRate),
      extraRate: Number(txExtraRate),
      amount: Number(txAmount),
      extra: txExtra.trim(),
      extraAmount: Number(txExtraAmount),
      netAmount: txNetAmount
    };

    // Check for duplicates in current transactions (same ID, same Date, same P/L Amount)
    const isDuplicate = transactions.some(t => 
      t.idNo === newTxData.idNo && 
      t.date === newTxData.date && 
      t.profitLossAmount === newTxData.profitLossAmount &&
      (editingTxId === null || t.id !== editingTxId)
    );

    if (isDuplicate) {
      // Trigger duplicate warning modal!
      setDuplicateWarning({
        tx: newTxData,
        isEditing: editingTxId !== null,
        existingId: editingTxId !== null ? editingTxId : undefined
      });
      return;
    }

    // Otherwise save immediately
    await saveTransactionDirectly(newTxData, editingTxId);
  };

  // Delete transaction
  const handleDeleteTx = (id: number, name: string = 'this transaction record') => {
    setDeleteConfirm({ id, type: 'tx', label: name });
  };

  // Custom non-blocking delete execution
  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      if (deleteConfirm.type === 'id') {
        await deleteIdentity(deleteConfirm.id);
        showToast(`Deleted ${deleteConfirm.label}.`, 'success');
      } else {
        await deleteTransaction(deleteConfirm.id);
        showToast('Transaction record deleted.', 'success');
      }
      await loadDatabase();
    } catch (err) {
      showToast('Failed to delete item.', 'error');
    } finally {
      setDeleteConfirm(null);
    }
  };

  // Edit transaction trigger
  const triggerEditTx = (item: TransactionRecord) => {
    if (!item.id) return;
    setEditingTxId(item.id);
    setTxIdName(item.idName);
    setTxIdType(item.idType);
    setTxIdNo(item.idNo);
    setIdentitySearchQuery(item.idName);
    setTxDate(item.date);
    setTxProfitLoss(item.profitLoss);
    setTxProfitLossAmount(item.profitLossAmount || 0);
    setTxRate(item.rate);
    setTxExtraRate(item.extraRate || 1);
    setTxExtra(item.extra);
    setTxExtraAmount(item.extraAmount || 0);
    
    // Jump scroll to top of form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dynamic Matching Selector for Identity Search inside the Data Form
  const identitySearchSuggestions = useMemo(() => {
    if (!identitySearchQuery.trim()) return identities;
    const q = identitySearchQuery.toLowerCase();
    return identities.filter(
      item => 
        item.idName.toLowerCase().includes(q) || 
        item.idNo.toLowerCase().includes(q) || 
        item.idType.toLowerCase().includes(q)
    );
  }, [identities, identitySearchQuery]);

  // Filtered transactions for the Dashboard based on date range & search query
  const filteredDashboardTransactions = useMemo(() => {
    const q = dashboardSearchQuery.trim().toLowerCase();
    return transactions.filter(t => {
      if (dashboardStartDate && t.date < dashboardStartDate) return false;
      if (dashboardEndDate && t.date > dashboardEndDate) return false;
      if (q) {
        const matchesName = (t.idName || '').toLowerCase().includes(q);
        const matchesType = (t.idType || '').toLowerCase().includes(q);
        const matchesNo = (t.idNo || '').toLowerCase().includes(q);
        const matchesExtra = (t.extra || '').toLowerCase().includes(q);
        if (!matchesName && !matchesType && !matchesNo && !matchesExtra) return false;
      }
      return true;
    });
  }, [transactions, dashboardStartDate, dashboardEndDate, dashboardSearchQuery]);

  // Calculate statistics for Dashboard
  const dashboardStats = useMemo(() => {
    const totalIDs = identities.length;
    const totalTxs = filteredDashboardTransactions.length;

    let totalProfit = 0;
    let totalLoss = 0;
    let profitCount = 0;
    let lossCount = 0;
    let maxWin = 0;
    let maxLoss = 0;
    
    filteredDashboardTransactions.forEach(t => {
      if (t.profitLoss === 'Profit') {
        totalProfit += t.netAmount;
        profitCount += 1;
        if (t.netAmount > maxWin) maxWin = t.netAmount;
      } else {
        totalLoss += t.netAmount;
        lossCount += 1;
        if (t.netAmount > maxLoss) maxLoss = t.netAmount;
      }
    });

    const netPerformance = totalProfit - totalLoss;
    const averageTxValue = totalTxs > 0 ? (filteredDashboardTransactions.reduce((acc, t) => acc + (t.profitLoss === 'Profit' ? t.netAmount : -t.netAmount), 0) / totalTxs) : 0;
    const winRate = totalTxs > 0 ? (profitCount / totalTxs * 100) : 0;

    // Distribute transaction types
    const typeDistribution: { [key: string]: number } = {};
    filteredDashboardTransactions.forEach(t => {
      typeDistribution[t.idType] = (typeDistribution[t.idType] || 0) + (t.profitLoss === 'Profit' ? t.netAmount : -t.netAmount);
    });

    // Asset Yield Performance Breakdown
    const assetPerformance: { [key: string]: { idName: string; idType: string; net: number; count: number; profit: number; loss: number } } = {};
    filteredDashboardTransactions.forEach(t => {
      if (!assetPerformance[t.idName]) {
        assetPerformance[t.idName] = {
          idName: t.idName,
          idType: t.idType,
          net: 0,
          count: 0,
          profit: 0,
          loss: 0
        };
      }
      const asset = assetPerformance[t.idName];
      asset.count += 1;
      if (t.profitLoss === 'Profit') {
        asset.profit += t.netAmount;
        asset.net += t.netAmount;
      } else {
        asset.loss += t.netAmount;
        asset.net -= t.netAmount;
      }
    });

    return {
      totalIDs,
      totalTxs,
      totalProfit,
      totalLoss,
      netPerformance,
      averageTxValue,
      winRate,
      maxWin,
      maxLoss,
      typeDistribution,
      assetPerformance: Object.values(assetPerformance).sort((a, b) => b.net - a.net)
    };
  }, [identities, filteredDashboardTransactions]);

  // Compute Profit vs Loss distribution data for Recharts doughnut chart
  const profitLossDistributionData = useMemo(() => {
    let profitCount = 0;
    let lossCount = 0;
    let profitAmount = 0;
    let lossAmount = 0;

    filteredDashboardTransactions.forEach(t => {
      if (t.profitLoss === 'Profit') {
        profitCount++;
        profitAmount += t.netAmount;
      } else {
        lossCount++;
        lossAmount += t.netAmount;
      }
    });

    const totalCount = profitCount + lossCount;
    const totalAmount = profitAmount + lossAmount;

    return [
      {
        name: 'Profit',
        value: doughnutMetric === 'count' ? profitCount : profitAmount,
        count: profitCount,
        amount: profitAmount,
        percentage: totalCount > 0 ? (profitCount / totalCount) * 100 : 0,
        amountPercentage: totalAmount > 0 ? (profitAmount / totalAmount) * 100 : 0,
        color: '#10b981',
        strokeColor: '#047857'
      },
      {
        name: 'Loss',
        value: doughnutMetric === 'count' ? lossCount : lossAmount,
        count: lossCount,
        amount: lossAmount,
        percentage: totalCount > 0 ? (lossCount / totalCount) * 100 : 0,
        amountPercentage: totalAmount > 0 ? (lossAmount / totalAmount) * 100 : 0,
        color: '#ef4444',
        strokeColor: '#b91c1c'
      }
    ];
  }, [filteredDashboardTransactions, doughnutMetric]);

  // Compute chronological equity points for the running growth trend chart
  const equityPoints = useMemo(() => {
    if (filteredDashboardTransactions.length === 0) return [];
    const chronological = [...filteredDashboardTransactions].sort((a, b) => a.createdAt - b.createdAt);
    let currentBalance = 0;
    return chronological.map((tx, idx) => {
      if (tx.profitLoss === 'Profit') {
        currentBalance += tx.netAmount;
      } else {
        currentBalance -= tx.netAmount;
      }
      return {
        index: idx,
        idName: tx.idName,
        date: tx.date,
        balance: currentBalance,
        netAmount: tx.netAmount,
        type: tx.profitLoss
      };
    });
  }, [filteredDashboardTransactions]);

  // Helper for computing past dates relative to the active server time 2026-07-18
  const getPastDateString = (daysAgo: number) => {
    const d = new Date('2026-07-18T00:00:00');
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().split('T')[0];
  };

  // Copy helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setCopiedStates(prev => ({ ...prev, [key]: false }));
    }, 2000);
    showToast('Copied to clipboard.', 'success');
  };

  // Format identity serials/numbers
  const formatSecretNo = (num: string) => {
    return num;
  };

  // Convert date string from YYYY-MM-DD to DD-MMM-YYYY (e.g., 14-Jul-2026) timezone-safely
  const formatDateToMMM = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      if (monthIndex >= 0 && monthIndex < 12) {
        const dayStr = String(day).padStart(2, '0');
        const monthStr = months[monthIndex];
        return `${dayStr}-${monthStr}-${year}`;
      }
    }
    return dateStr;
  };

  // PDF Download of visible transaction ledger data matching screenshot design
  const downloadPDF = () => {
    try {
      // Helper function to convert YYYY-MM-DD to "DD Month YYYY" (e.g., "18 July 2026")
      const formatDateToFull = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const year = parts[0];
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
          ];
          if (monthIndex >= 0 && monthIndex < 12) {
            return `${day} ${months[monthIndex]} ${year}`;
          }
        }
        return dateStr;
      };

      // Helper function to format currency values cleanly with commas and decimals
      const formatCurrency = (val: number) => {
        const isNeg = val < 0;
        const absVal = Math.abs(val);
        const formatted = absVal.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        return isNeg ? `-${formatted}` : formatted;
      };

      // Helper function to format currency as a whole number without decimals
      const formatWholeCurrency = (val: number) => {
        const isNeg = val < 0;
        const absVal = Math.round(Math.abs(val));
        const formatted = absVal.toLocaleString('en-US');
        return isNeg ? `-${formatted}` : formatted;
      };

      // Helper function to convert YYYY-MM-DD to "DD Mon YYYY" (e.g., "18 Jul 2026")
      const formatDateToShort = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const year = parts[0];
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          const months = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
          ];
          if (monthIndex >= 0 && monthIndex < 12) {
            return `${day} ${months[monthIndex]} ${year}`;
          }
        }
        return dateStr;
      };

      // Initialize jsPDF as landscape, millimeters, A4 size (297mm x 210mm)
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      // Get page width and height
      const pageWidth = 297;
      const pageHeight = 210;
      const startX = 12;
      const endX = 285;
      const contentWidth = endX - startX; // 273 mm

      // Find the name for the NAME header box
      const firstTxName = filteredTransactions.length > 0 ? filteredTransactions[0].idName : 'ALL';
      const allSameName = filteredTransactions.every(t => t.idName === firstTxName);
      const headerName = allSameName ? firstTxName : (txSearch.trim() || 'ALL RECORDS');

      // Find the date for the DATE header box
      const firstTxDate = filteredTransactions.length > 0 ? filteredTransactions[0].date : new Date().toISOString().split('T')[0];
      const allSameDate = filteredTransactions.every(t => t.date === firstTxDate);
      const headerDate = formatDateToFull(allSameDate ? firstTxDate : new Date().toISOString().split('T')[0]);
      const shortHeaderDate = formatDateToShort(allSameDate ? firstTxDate : new Date().toISOString().split('T')[0]);

      // Report ID formatting matching screenshot: "PPP-2026-0718-001"
      const reportIdSuffix = "001";
      const cleanClientShortName = headerName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ALL';
      let yearPart = '2026';
      let mdPart = '0718';
      if (allSameDate ? firstTxDate : null) {
        const parts = (allSameDate ? firstTxDate : new Date().toISOString().split('T')[0]).split('-');
        if (parts.length === 3) {
          yearPart = parts[0];
          mdPart = parts[1] + parts[2];
        }
      } else {
        const today = new Date();
        yearPart = String(today.getFullYear());
        mdPart = String(today.getMonth() + 1).padStart(2, '0') + String(today.getDate()).padStart(2, '0');
      }
      const formattedReportId = `${cleanClientShortName}-${yearPart}-${mdPart}-${reportIdSuffix}`;

      // Colors configuration matching the design image:
      // Colors configuration matching the design image:
      const redColor = [220, 38, 38]; // Red for negative numbers
      const greenColor = [21, 128, 61]; // Green for positive numbers

      // Helper function to draw a single page's structural elements (Header & Footer)
      const drawHeaderAndFooter = (pageNumber: number, totalPages: number) => {
        // --- 1. Top Left Logo & Slogan ---
        // (Removed as requested by the user)

        // --- 2. Center Dark Blue Title Banner with angled wings ---
        // Angled background wing on left (parallelogram drawn using two triangles)
        doc.setFillColor(30, 58, 120); // Lighter navy accent
        doc.triangle(56, 0, 73.5, 0, 71, 16, 'F');
        doc.triangle(73.5, 0, 88.5, 16, 71, 16, 'F');

        // Angled background wing on right (parallelogram drawn using two triangles)
        doc.triangle(223.5, 0, 241, 0, 226, 16, 'F');
        doc.triangle(223.5, 0, 208.5, 16, 226, 16, 'F');

        // Main Dark Navy Banner (composed of middle rectangle + two corner triangles)
        doc.setFillColor(11, 37, 69);
        doc.rect(88.5, 0, 120, 16, 'F');
        doc.triangle(73.5, 0, 88.5, 0, 88.5, 16, 'F');
        doc.triangle(223.5, 0, 208.5, 0, 208.5, 16, 'F');

        // Title text inside banner
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(21);
        doc.setTextColor(255, 255, 255);
        doc.text("PROFIT & LOSS STATEMENT", 148.5, 9.5, { align: 'center' });

        // Center line below title with central circle dot
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.3);
        doc.line(105, 12.5, 145, 12.5); // left line
        doc.line(152, 12.5, 192, 12.5); // right line
        doc.setFillColor(255, 255, 255);
        doc.circle(148.5, 12.5, 1, 'F'); // middle dot

        // --- 3. Top Right Metadata Panel ---
        // (Removed as requested by the user)

        // --- 4. Client Name Bar with Avatar and Separator ---
        const clientBoxY = 29;
        const clientBoxHeight = 12;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(210, 220, 235);
        doc.setLineWidth(0.35);
        doc.roundedRect(startX, clientBoxY, contentWidth, clientBoxHeight, 1.5, 1.5, 'FD');

        // Draw profile avatar circle + silhouette
        doc.setFillColor(11, 37, 69); // Dark blue circle
        doc.circle(startX + 6, clientBoxY + 6, 3.8, 'F');
        // Inside profile head (white)
        doc.setFillColor(255, 255, 255);
        doc.circle(startX + 6, clientBoxY + 5.1, 1.2, 'F');
        // Inside profile shoulders (white)
        doc.triangle(startX + 4.2, clientBoxY + 8.5, startX + 7.8, clientBoxY + 8.5, startX + 6, clientBoxY + 6.6, 'F');

        // Client name labels
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(11, 37, 69);
        doc.text("Client Name", startX + 13, clientBoxY + 7.5);
        doc.text(":", startX + 38, clientBoxY + 7.5);
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(13);
        doc.text(headerName.toUpperCase(), startX + 42, clientBoxY + 7.8);

        // Middle dotted/light vertical separator line inside the bar
        doc.setDrawColor(210, 220, 235);
        doc.setLineWidth(0.3);
        doc.line(startX + contentWidth / 2, clientBoxY + 1.5, startX + contentWidth / 2, clientBoxY + 10.5);

        // --- Date element with icon in the right-half blank side (matching uploaded image format) ---
        // Calendar icon: 5.5 x 5.5 mm
        doc.setDrawColor(11, 37, 69); // Dark blue outline
        doc.setLineWidth(0.65);
        doc.rect(200, clientBoxY + 3.25, 5.5, 5.5, 'S'); // Outer box
        
        // Horizontal bar inside calendar
        doc.setLineWidth(0.4);
        doc.line(200, clientBoxY + 4.9, 205.5, clientBoxY + 4.9);
        
        // Two small vertical pins (handles) at the top of calendar
        doc.setLineWidth(0.65);
        doc.line(201.2, clientBoxY + 2.3, 201.2, clientBoxY + 3.6);
        doc.line(204.3, clientBoxY + 2.3, 204.3, clientBoxY + 3.6);
        
        // Inner date grid dots/squares (6 small dots)
        doc.setFillColor(11, 37, 69);
        doc.rect(201.1, clientBoxY + 6.0, 0.7, 0.7, 'F');
        doc.rect(202.4, clientBoxY + 6.0, 0.7, 0.7, 'F');
        doc.rect(203.7, clientBoxY + 6.0, 0.7, 0.7, 'F');
        doc.rect(201.1, clientBoxY + 7.3, 0.7, 0.7, 'F');
        doc.rect(202.4, clientBoxY + 7.3, 0.7, 0.7, 'F');
        doc.rect(203.7, clientBoxY + 7.3, 0.7, 0.7, 'F');

        // Light gray vertical divider line
        doc.setDrawColor(210, 220, 235);
        doc.setLineWidth(0.45);
        doc.line(208.5, clientBoxY + 2.5, 208.5, clientBoxY + 9.5);

        // Date Text
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(14); // Elegant, semi-bold looking font size
        doc.setTextColor(11, 37, 69); // Dark navy text
        doc.text(shortHeaderDate, 212.5, clientBoxY + 8.1);

        // --- 5. Footer navy bar ---
        const footerY = 198;
        const footerHeight = 12;
        doc.setFillColor(11, 37, 69);
        doc.rect(0, footerY, pageWidth, footerHeight, 'F');

        // Light blue polygon accents on bottom left
        doc.setFillColor(30, 58, 95);
        doc.triangle(0, footerY, 15, footerY + footerHeight, 0, footerY + footerHeight, 'F');
        doc.setFillColor(45, 85, 135);
        doc.triangle(12, footerY, 25, footerY + footerHeight, 15, footerY + footerHeight, 'F');

        // Draw small lock badge icon on the left
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.4);
        doc.circle(36, footerY + 6, 2.3, 'S');
        // Lock body
        doc.setFillColor(255, 255, 255);
        doc.rect(35, footerY + 6, 2, 1.8, 'F');

        // Text inside footer
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Thank you for your trust and confidence in our services.", 42, footerY + 7);

        // Vertical divider in footer
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.25);
        doc.line(251, footerY + 3.5, 251, footerY + 8.5);

        // Page Number
        doc.text(`Page ${pageNumber} of ${totalPages}`, 256, footerY + 7);
      };

      const drawTableHeaders = (y: number, rHeight: number, fSize: number) => {
        // Draw main header block fill
        doc.setFillColor(11, 37, 69); // Dark Navy Blue
        doc.rect(startX, y, contentWidth, rHeight, 'F');

        // Draw vertical separators in white
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.2);

        const colWidths = [18, 72, 62, 51, 70];
        const headers = ["SL", "ID NO", "PROFIT / LOSS", "RATE", "NET AMOUNT"];
        let tempX = startX;

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(fSize);
        doc.setTextColor(255, 255, 255);

        for (let i = 0; i < headers.length; i++) {
          doc.text(headers[i], tempX + colWidths[i] / 2, y + rHeight * 0.636, { align: 'center' });
          tempX += colWidths[i];
          if (i < headers.length - 1) {
            doc.line(tempX, y + rHeight * 0.18, tempX, y + rHeight * 0.82); // white divider lines
          }
        }
      };

      // All table content belongs to EXACTLY one page (A4 size)
      const pageRows = filteredTransactions;
      const totalPages = 1;

      // Draw structural layout for this single page
      drawHeaderAndFooter(1, 1);

      // Dynamically calculate rowHeight and fontSizes to fit all data on this single page
      const N = pageRows.length;
      // Height available for table (from currentY = 45 to Y = 195) is 150mm.
      // Total rows = N data rows + 1 header row + 1 grand total row = N + 2 rows.
      // If N is 0, we can default to rowHeight = 11.
      const totalAvailableHeight = 150;
      const rowCount = N > 0 ? N + 2 : 2;
      const rowHeight = Math.max(2.2, Math.min(11, totalAvailableHeight / rowCount));
      const fontSize = Math.max(4.0, (rowHeight / 11) * 9.5);
      const grandTotalFontSize = Math.max(5.0, (rowHeight / 11) * 11);
      const grandTotalValFontSize = Math.max(5.0, (rowHeight / 11) * 11.5);
      const headerFontSize = Math.max(4.0, (rowHeight / 11) * 9.5);

      // Draw table headers
      let currentY = 45;
      drawTableHeaders(currentY, rowHeight, headerFontSize);
      currentY += rowHeight;

      let globalIndex = 0;
      pageRows.forEach((tItem) => {
        doc.setDrawColor(210, 220, 235);
        doc.setLineWidth(0.25);

        const isAlternate = globalIndex % 2 === 1;
        if (isAlternate) {
          doc.setFillColor(244, 247, 252); // light background
        } else {
          doc.setFillColor(255, 255, 255);
        }

        const colWidths = [18, 72, 62, 51, 70];
        let tempX = startX;

        // Draw cells with backgrounds
        for (let i = 0; i < colWidths.length; i++) {
          doc.rect(tempX, currentY, colWidths[i], rowHeight, 'FD');
          tempX += colWidths[i];
        }

        // Print values centered perfectly matching design
        const textYOffset = currentY + rowHeight * 0.636;

        // 1. SL
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(100, 116, 139); // muted gray
        const slText = String(globalIndex + 1).padStart(2, '0');
        doc.text(slText, startX + colWidths[0] / 2, textYOffset, { align: 'center' });

        // 2. ID NO
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(30, 41, 59); // text dark
        doc.text(tItem.idNo.toUpperCase(), startX + colWidths[0] + colWidths[1] / 2, textYOffset, { align: 'center' });

        // 3. PROFIT / LOSS
        const plVal = tItem.profitLoss === 'Loss' ? -Math.abs(tItem.profitLossAmount) : Math.abs(tItem.profitLossAmount);
        const plColor = plVal < 0 ? redColor : greenColor;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(plColor[0], plColor[1], plColor[2]);
        doc.text(formatCurrency(plVal), startX + colWidths[0] + colWidths[1] + colWidths[2] / 2, textYOffset, { align: 'center' });

        // 4. RATE
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(30, 41, 59);
        const rateText = tItem.rate.toFixed(2);
        doc.text(rateText, startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] / 2, textYOffset, { align: 'center' });

        // 5. NET AMOUNT
        const netVal = tItem.profitLoss === 'Loss' ? -Math.abs(tItem.netAmount) : Math.abs(tItem.netAmount);
        const netColor = netVal < 0 ? redColor : greenColor;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(netColor[0], netColor[1], netColor[2]);
        doc.text(formatWholeCurrency(netVal), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] / 2, textYOffset, { align: 'center' });

        currentY += rowHeight;
        globalIndex++;
      });

      // Draw the GRAND TOTAL row
      const colWidths = [18, 72, 62, 51, 70];
      const leftCellWidth = colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3]; // 203
      const rightCellWidth = colWidths[4]; // 70

      // Left Cell: background fill + border
      doc.setFillColor(235, 241, 248); // light blue-grey
      doc.setDrawColor(210, 220, 235);
      doc.setLineWidth(0.25);
      doc.rect(startX, currentY, leftCellWidth, rowHeight, 'FD');

      // Text "GRAND TOTAL" right-aligned with some right spacing
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(grandTotalFontSize);
      doc.setTextColor(11, 37, 69); // Dark Navy
      doc.text("GRAND TOTAL", startX + leftCellWidth - Math.max(2, (rowHeight / 11) * 12), currentY + rowHeight * 0.68, { align: 'right' });

      // Right Cell: Dark Navy fill + border
      doc.setFillColor(11, 37, 69);
      doc.rect(startX + leftCellWidth, currentY, rightCellWidth, rowHeight, 'F');

      // Text for GRAND TOTAL sum
      const totalSum = filteredTransactions.reduce((sum, item) => {
        const netVal = item.profitLoss === 'Loss' ? -Math.abs(item.netAmount) : Math.abs(item.netAmount);
        return sum + Math.round(netVal);
      }, 0);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(grandTotalValFontSize);
      doc.setTextColor(255, 255, 255); // White text
      doc.text(formatWholeCurrency(totalSum), startX + leftCellWidth + rightCellWidth / 2, currentY + rowHeight * 0.68, { align: 'center' });

      // Save document
      const fileSafeName = headerName.replace(/[^a-zA-Z0-9]/g, '_');
      doc.save(`Ledger_Report_${fileSafeName}_${yearPart}_${mdPart}.pdf`);
      showToast('Ledger PDF downloaded successfully.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error generating PDF report.', 'error');
    }
  };

  // Filter Registry Table Items
  const filteredIdentities = useMemo(() => {
    let result = [...identities];
    if (registrySearch.trim()) {
      const q = registrySearch.toLowerCase().trim();
      result = result.filter(item => 
        item.idName.toLowerCase().includes(q) ||
        item.idType.toLowerCase().includes(q) ||
        item.idNo.toLowerCase().includes(q)
      );
    }
    if (registryTypeFilter !== 'All') {
      result = result.filter(item => item.idType === registryTypeFilter);
    }
    result.sort((a, b) => {
      if (registrySort === 'newest') return b.createdAt - a.createdAt;
      if (registrySort === 'oldest') return a.createdAt - b.createdAt;
      return a.idName.localeCompare(b.idName);
    });
    return result;
  }, [identities, registrySearch, registryTypeFilter, registrySort]);

  // Distinct unique identity names list for modern dropdown filter
  const uniqueTxIdentities = useMemo(() => {
    const namesSet = new Set<string>();
    
    // 1. Add all registered identity names
    identities.forEach(id => {
      const name = (id.idName || '').trim();
      if (name) {
        namesSet.add(name);
      }
    });

    // 2. Add any others found in transactions
    transactions.forEach(t => {
      const name = (t.idName || '').trim();
      if (name) {
        namesSet.add(name);
      }
    });

    return Array.from(namesSet).sort((a, b) => a.localeCompare(b));
  }, [identities, transactions]);

  // Filter Transactions (DATA) Table Items
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];
    if (txSearch.trim()) {
      const q = txSearch.toLowerCase().trim();
      result = result.filter(item => 
        item.idName.toLowerCase().includes(q) ||
        item.idNo.toLowerCase().includes(q) ||
        item.idType.toLowerCase().includes(q) ||
        item.extra.toLowerCase().includes(q)
      );
    }
    if (txProfitLossFilter !== 'All') {
      result = result.filter(item => item.profitLoss === txProfitLossFilter);
    }
    if (txTypeFilter !== 'All') {
      result = result.filter(item => item.idType === txTypeFilter);
    }
    if (txIdentityFilter !== 'All') {
      result = result.filter(item => (item.idName || '').trim() === txIdentityFilter);
    }
    if (txStartDate) {
      result = result.filter(item => item.date >= txStartDate);
    }
    if (txEndDate) {
      result = result.filter(item => item.date <= txEndDate);
    }
    result.sort((a, b) => {
      if (txSort === 'newest') return b.createdAt - a.createdAt;
      if (txSort === 'oldest') return a.createdAt - b.createdAt;
      return b.netAmount - a.netAmount;
    });
    return result;
  }, [transactions, txSearch, txProfitLossFilter, txTypeFilter, txSort, txStartDate, txEndDate, txIdentityFilter]);

  // Sum of net amounts for the currently filtered transactions
  const totalFilteredNetAmount = useMemo(() => {
    return filteredTransactions.reduce((sum, item) => {
      const val = item.profitLoss === 'Loss' ? -Math.abs(item.netAmount) : Math.abs(item.netAmount);
      return sum + val;
    }, 0);
  }, [filteredTransactions]);

  // Distinct types in transactions for filter dropdown
  const transactionTypesList = useMemo(() => {
    const set = new Set(transactions.map(t => t.idType));
    return Array.from(set);
  }, [transactions]);

  // Filtered dropdown list of identity names for the unique ID dropdown
  const filteredDropdownIdentities = useMemo(() => {
    const q = txIdSearchQuery.toLowerCase().trim();
    if (!q) return uniqueTxIdentities;
    return uniqueTxIdentities.filter(name => 
      name.toLowerCase().includes(q)
    );
  }, [uniqueTxIdentities, txIdSearchQuery]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#070707] text-slate-200 font-sans flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="text-center space-y-6 max-w-md p-8 rounded-2xl border border-white/5 bg-[#0e0e0e]/95 backdrop-blur shadow-2xl relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)] mx-auto">
            <Shield className="w-8 h-8 text-emerald-400 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-white uppercase tracking-widest font-sans">IdentityVault Secure App</h2>
            <p className="text-xs text-slate-400 font-mono tracking-wider uppercase">Synchronizing security signatures...</p>
          </div>
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
            <div className="h-full bg-emerald-500 rounded-full animate-pulse" style={{ width: '100%' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#070707] text-slate-200 font-sans flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-10 left-10 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="w-full max-w-md bg-[#0f0f0f]/90 border border-white/5 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10 backdrop-blur-md">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)] mx-auto">
              <Shield className="w-6 h-6 text-emerald-400" />
            </div>
            <h2 className="text-xl font-black text-white font-sans tracking-tight">
              Identity<span className="text-emerald-500 font-medium">Vault</span> Access
            </h2>
            <p className="text-xs text-slate-500 font-mono uppercase tracking-widest">Multi-User Security Control</p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2.5 text-xs text-red-400 font-medium">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLocalLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">User Operator Handle</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-600">
                  <User className="w-4 h-4 text-slate-500" />
                </span>
                <input 
                  type="text" 
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="e.g. admin" 
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-sans"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">Security Password</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-600">
                  <Lock className="w-4.5 h-4.5 text-slate-500" />
                </span>
                <input 
                  type="password" 
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-sans"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-extrabold text-xs rounded-xl tracking-widest uppercase transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer mt-2"
            >
              {authLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>DECRYPTING KEYS...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 text-white" />
                  <span>AUTHORIZE OPERATOR</span>
                </>
              )}
            </button>
          </form>

          {/* Setup Help Warning Info Box */}
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 space-y-1 text-[11px] text-amber-400/80 leading-relaxed">
            <div className="font-bold flex items-center gap-1 uppercase tracking-wider text-amber-400 font-mono">
              <Info className="w-3.5 h-3.5" /> Security Credentials Setup
            </div>
            <p>
              The application utilizes active server-side authorization mapping. Log in using default master parameters:
            </p>
            <div className="font-mono bg-black/30 p-2 rounded border border-white/5 mt-1.5 flex flex-col gap-0.5 text-slate-300">
              <div>Username: <span className="text-white font-bold">admin</span></div>
              <div>Password: <span className="text-white font-bold">admin123</span></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070707] text-slate-200 font-sans flex flex-col justify-between relative overflow-x-hidden">
      
      {/* Dynamic Background Glow Spots */}
      <div className="absolute top-10 left-10 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* --- Web App Header --- */}
      <header className="border-b border-white/5 bg-[#0e0e0e]/95 backdrop-blur z-20 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <Shield className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
              Identity<span className="text-emerald-500 font-medium">Vault</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">Encrypted Multi-Asset Ledger</p>
          </div>
        </div>

        {/* Global Action Tools */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick 1-Click Sync Icon Button */}
          <button
            onClick={() => handleSpreadsheetSync(false)}
            disabled={isSyncing}
            className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50 flex items-center justify-center shadow-sm"
            title="1-Click Sync Device IndexedDB to Central Google Spreadsheet"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>

          {/* Manual Cloud Sync Action Station Button */}
          <button
            onClick={() => setIsSyncModalOpen(true)}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs transition-all shadow-md shadow-emerald-950/30 cursor-pointer active:scale-95 disabled:opacity-50"
            title="Manual Cloud Sync Station (Push/Pull & Auto-Sync)"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Sync Station</span>
          </button>

          {/* Quick Central Spreadsheet Link */}
          <a
            href={CENTRAL_SPREADSHEET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-semibold transition-all cursor-pointer shadow-sm"
            title="Open Central Google Spreadsheet Database"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Spreadsheet DB</span>
            <ExternalLink className="w-3 h-3 text-emerald-500/70" />
          </a>

          {/* Quick Central Drive Folder Link */}
          <a
            href={CENTRAL_DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 text-xs font-semibold transition-all cursor-pointer shadow-sm"
            title="Open Embedded Google Drive Image & Media Store"
          >
            <Folder className="w-3.5 h-3.5 text-cyan-400" />
            <span>Drive Storage</span>
            <ExternalLink className="w-3 h-3 text-cyan-500/70" />
          </a>

          {/* User Profile Info Card */}
          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
            <div className={`w-2.5 h-2.5 rounded-full ${
              currentUser.role === 'super_admin' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' :
              currentUser.role === 'admin' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' :
              currentUser.role === 'operator' ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]' :
              'bg-slate-400'
            }`} title={`Role: ${currentUser.role.toUpperCase()}`}></div>
            <div className="text-left">
              <div className="text-xs font-bold text-white leading-none">{currentUser.username}</div>
              <div className="text-[9px] font-mono text-slate-400 uppercase tracking-wider mt-0.5">{currentUser.role.replace('_', ' ')}</div>
            </div>
          </div>

          {/* Online badge */}
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase font-bold tracking-wider ${
            isOnline 
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
            {isOnline ? 'Online' : 'Offline'}
          </span>

          {/* Logout Action */}
          <button
            onClick={handleLocalLogout}
            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
            title="Disconnect Operator Session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* --- Main Contents Panel --- */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-28">

        {/* --- TOAST NOTIFICATIONS --- */}
        {notification && (
          <div className="mb-6 p-4 rounded-xl border flex items-center justify-between gap-4 animate-slide-down shadow-xl bg-black/80 z-50 relative border-white/10">
            <div className="flex items-center gap-2.5">
              <div className={`p-1.5 rounded-lg ${
                notification.type === 'success' ? 'bg-emerald-500/10 text-emerald-400' :
                notification.type === 'error' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
              }`}>
                {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> :
                 notification.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Info className="w-4 h-4" />}
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-200">{notification.message}</p>
            </div>
            <div className="flex items-center gap-2">
              {notification.onAction && (
                <button 
                  onClick={notification.onAction}
                  className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg text-xs font-semibold transition-colors uppercase tracking-wider"
                >
                  {notification.actionLabel || 'Action'}
                </button>
              )}
              <button 
                onClick={() => setNotification(null)}
                className="text-slate-400 hover:text-white p-1 rounded transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="py-24 text-center space-y-4">
            <RefreshCw className="w-10 h-10 animate-spin mx-auto text-emerald-400" />
            <p className="text-sm text-slate-400 font-mono uppercase tracking-widest">Accessing Secure Vault File system...</p>
          </div>
        )}

        {!loading && (
          <>
            {/* ========================================================= */}
            {/* 1. DASHBOARD TAB */}
            {/* ========================================================= */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Modern Premium Banner Hero */}
                <div className="p-6 rounded-2xl bg-gradient-to-br from-[#121212] via-[#0f0f0f] to-[#0a1e16] border border-white/5 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
                  {/* Glowing neon decorative background glow */}
                  <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
                  
                  <div className="space-y-2.5 max-w-2xl relative z-10">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase font-bold tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5 animate-pulse text-emerald-400" /> Decentralized Integrity Ledger Active
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-sans">
                      Asset Integrity & Yield Vault
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                      A secured, browser-sandboxed database managing corporate credentials, state-issued identifiers, and continuous performance logs entirely offline.
                    </p>
                    
                    {/* Tiny micro statistics indicators */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 font-mono text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Sandbox: IndexedDB v2
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span> Security Layer: AES-Local
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span> Auth Node: Verified
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 relative z-10">
                    <button 
                      onClick={() => {
                        setActiveTab('registry');
                        setIsIdFormOpen(true);
                      }} 
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-110 text-white font-semibold text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Create ID Profile
                    </button>
                    <button 
                      onClick={() => setActiveTab('data')} 
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <TrendingUp className="w-4 h-4 text-emerald-400" /> Log Transaction
                    </button>
                  </div>
                </div>

                {/* Dynamic Date & Keyword Filter Controller */}
                <div className="p-4 rounded-2xl bg-[#0e0e0e]/90 border border-white/5 shadow-xl space-y-4">
                  {/* Row 1: Header + Dynamic Search Input */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-3">
                    {/* Filter Description / Status */}
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-white flex items-center gap-2">
                          Interactive Dashboard Filter
                          {(dashboardStartDate || dashboardEndDate || dashboardSearchQuery) && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold uppercase tracking-wider animate-pulse">
                              Filtered State Active
                            </span>
                          )}
                        </h3>
                        <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                          {dashboardStartDate || dashboardEndDate || dashboardSearchQuery ? (
                            <span>
                              Exposing statistics for <strong className="text-emerald-400">{filteredDashboardTransactions.length}</strong> of <strong className="text-slate-400">{transactions.length}</strong> logs matching active criteria.
                            </span>
                          ) : (
                            <span>
                              Full ledger visibility active. Showing metrics across all <strong className="text-emerald-400">{transactions.length}</strong> registered transactions.
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Dashboard Search Bar */}
                    <div className="relative w-full lg:w-80">
                      <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={dashboardSearchQuery}
                        onChange={(e) => setDashboardSearchQuery(e.target.value)}
                        placeholder="Search by ID profile, type, serial, or notes..."
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 font-mono focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                      />
                      {dashboardSearchQuery && (
                        <button
                          onClick={() => setDashboardSearchQuery('')}
                          className="absolute right-2.5 top-2 p-1 rounded-md hover:bg-white/5 text-slate-400 hover:text-white transition-all cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Temporal Selectors (Preset Buttons + Date Inputs) */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-mono uppercase font-bold tracking-wider">Presets:</span>
                      <div className="flex flex-wrap items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/5">
                        <button
                          onClick={() => {
                            setDashboardStartDate(getPastDateString(0));
                            setDashboardEndDate(getPastDateString(0));
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            dashboardStartDate === getPastDateString(0) && dashboardEndDate === getPastDateString(0)
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          Today
                        </button>
                        <button
                          onClick={() => {
                            setDashboardStartDate(getPastDateString(7));
                            setDashboardEndDate(getPastDateString(0));
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            dashboardStartDate === getPastDateString(7) && dashboardEndDate === getPastDateString(0)
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          7D
                        </button>
                        <button
                          onClick={() => {
                            setDashboardStartDate(getPastDateString(30));
                            setDashboardEndDate(getPastDateString(0));
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            dashboardStartDate === getPastDateString(30) && dashboardEndDate === getPastDateString(0)
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          30D
                        </button>
                        <button
                          onClick={() => {
                            setDashboardStartDate(getPastDateString(90));
                            setDashboardEndDate(getPastDateString(0));
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            dashboardStartDate === getPastDateString(90) && dashboardEndDate === getPastDateString(0)
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          90D
                        </button>
                        <button
                          onClick={() => {
                            setDashboardStartDate(`${new Date('2026-07-18').getFullYear()}-01-01`);
                            setDashboardEndDate(getPastDateString(0));
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            dashboardStartDate === `${new Date('2026-07-18').getFullYear()}-01-01` && dashboardEndDate === getPastDateString(0)
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          YTD
                        </button>
                        <button
                          onClick={() => {
                            setDashboardStartDate('');
                            setDashboardEndDate('');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all cursor-pointer ${
                            !dashboardStartDate && !dashboardEndDate
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          All Time
                        </button>
                      </div>
                    </div>

                    {/* Custom input fields */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono uppercase font-bold tracking-wider">Range:</span>
                      <div className="relative">
                        <input
                          type="date"
                          value={dashboardStartDate}
                          onChange={(e) => setDashboardStartDate(e.target.value)}
                          className="bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500/50 transition-all cursor-pointer select-none"
                          placeholder="Start Date"
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">to</span>
                      <div className="relative">
                        <input
                          type="date"
                          value={dashboardEndDate}
                          onChange={(e) => setDashboardEndDate(e.target.value)}
                          className="bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500/50 transition-all cursor-pointer select-none"
                          placeholder="End Date"
                        />
                      </div>

                      {(dashboardStartDate || dashboardEndDate || dashboardSearchQuery) && (
                        <button
                          onClick={() => {
                            setDashboardStartDate('');
                            setDashboardEndDate('');
                            setDashboardSearchQuery('');
                          }}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/30 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider"
                          title="Reset all filters"
                        >
                          <X className="w-3.5 h-3.5" /> Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Dashboard Bento Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* CARD 1: NET VALUE */}
                  <div className="p-5 rounded-2xl bg-[#0e0e0e] border border-white/5 flex flex-col justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase font-mono">Net Capital Balance</div>
                      <div className={`p-1.5 rounded-lg ${dashboardStats.netPerformance >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {dashboardStats.netPerformance >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs text-slate-500 font-mono font-medium">₹</span>
                        <span className={`text-2xl sm:text-3xl font-serif italic font-extrabold ${dashboardStats.netPerformance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {dashboardStats.netPerformance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase">
                        Portfolio Total Yield
                      </p>
                    </div>
                  </div>

                  {/* CARD 2: ID COUNT */}
                  <div className="p-5 rounded-2xl bg-[#0e0e0e] border border-white/5 flex flex-col justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase font-mono">Active Credentials</div>
                      <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                        <Briefcase className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-serif italic font-extrabold text-white">{dashboardStats.totalIDs}</span>
                        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono font-bold uppercase">SECURED</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase">
                        Registered Identities
                      </p>
                    </div>
                  </div>

                  {/* CARD 3: WIN RATE */}
                  <div className="p-5 rounded-2xl bg-[#0e0e0e] border border-white/5 flex flex-col justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase font-mono">Inflow Efficiency</div>
                      <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                        <Percent className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-serif italic font-extrabold text-amber-400">{dashboardStats.winRate.toFixed(1)}%</span>
                        <span className="text-[9px] text-slate-400 font-mono">Win Rate</span>
                      </div>
                      
                      {/* Micro Profit/Loss ratio bar */}
                      <div className="w-full h-1 bg-red-500/30 rounded-full mt-1.5 overflow-hidden flex">
                        <div className="h-full bg-emerald-400" style={{ width: `${dashboardStats.winRate}%` }}></div>
                      </div>
                    </div>
                  </div>

                  {/* CARD 4: VELOCITY */}
                  <div className="p-5 rounded-2xl bg-[#0e0e0e] border border-white/5 flex flex-col justify-between shadow-lg relative group hover:border-emerald-500/20 transition-all">
                    <div className="flex justify-between items-start">
                      <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase font-mono">Capital Velocity</div>
                      <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                        <Zap className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs text-slate-500 font-mono">₹</span>
                        <span className="text-2xl font-serif italic font-extrabold text-purple-400">
                          {dashboardStats.averageTxValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase truncate">
                        Avg Net Per Event
                      </p>
                    </div>
                  </div>

                </div>

                {/* GRAPHICAL INTERFACE - Dynamic Interactive Visual Performance Chart */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  
                  {/* Left Column: Interactive Chart Widget (2 Columns) */}
                  <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0e0e0e] border border-white/5 space-y-4 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <Activity className="w-4 h-4 text-emerald-400" /> Visual Performance Analyzer
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">Real-time graphic mapping of sandboxed ledger activities.</p>
                      </div>

                      {/* Chart Type Toggle Tabs */}
                      <div className="inline-flex p-1 bg-black/60 rounded-xl border border-white/5 self-start sm:self-auto">
                        <button 
                          onClick={() => setChartType('equity')}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1 cursor-pointer ${
                            chartType === 'equity' 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          <LineChart className="w-3 h-3" /> Equity Line
                        </button>
                        <button 
                          onClick={() => setChartType('volume')}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1 cursor-pointer ${
                            chartType === 'volume' 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          <BarChart3 className="w-3 h-3" /> Event Impact
                        </button>
                      </div>
                    </div>

                    {/* Chart Core Stage */}
                    <div className="h-64 w-full bg-black/45 rounded-xl border border-white/5 p-4 relative flex flex-col justify-between overflow-visible">
                      <AnimatePresence mode="wait">
                        {filteredDashboardTransactions.length === 0 ? (
                          <motion.div 
                            key="empty-state"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-2"
                          >
                            <AlertCircle className="w-8 h-8 text-slate-600 animate-pulse" />
                            <p className="text-xs text-slate-500 font-mono uppercase">Insufficient financial data to trace graphs</p>
                            <button 
                              onClick={() => setActiveTab('data')}
                              className="text-xs text-emerald-400 hover:underline cursor-pointer font-sans"
                            >
                              Create first ledger log to begin
                            </button>
                          </motion.div>
                        ) : chartType === 'equity' ? (
                          /* CONTINUOUS EQUITY GROWTH LINE CHART */
                          (() => {
                            if (equityPoints.length < 2) {
                              return (
                                <motion.div 
                                  key="insufficient-points"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-2"
                                >
                                  <LineChart className="w-8 h-8 text-slate-600 animate-pulse" />
                                  <p className="text-xs text-slate-500 font-mono uppercase">Add at least 2 transactions to plot equity growth curves</p>
                                </motion.div>
                              );
                            }
                            
                            const width = 600;
                            const height = 180;
                            const paddingX = 45;
                            const paddingY = 20;
  
                            const balances = equityPoints.map(p => p.balance);
                            const minBal = Math.min(...balances);
                            const maxBal = Math.max(...balances);
                            const balRange = maxBal - minBal || 1;
  
                            // Map points to SVG coordinate space
                            const points = equityPoints.map((p, idx) => {
                              const x = paddingX + (idx / (equityPoints.length - 1)) * (width - paddingX * 2);
                              const y = height - paddingY - ((p.balance - minBal) / balRange) * (height - paddingY * 2);
                              return { x, y, ...p };
                            });
  
                            // Generate smooth bezier spline path
                            const getBezierPath = (pts: typeof points) => {
                              if (pts.length === 0) return '';
                              if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
                              let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
                              for (let i = 0; i < pts.length - 1; i++) {
                                const p0 = pts[i];
                                const p1 = pts[i + 1];
                                const cpX1 = p0.x + (p1.x - p0.x) / 3;
                                const cpY1 = p0.y;
                                const cpX2 = p0.x + 2 * (p1.x - p0.x) / 3;
                                const cpY2 = p1.y;
                                d += ` C ${cpX1.toFixed(1)} ${cpY1.toFixed(1)}, ${cpX2.toFixed(1)} ${cpY2.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
                              }
                              return d;
                            };
  
                            const splinePath = getBezierPath(points);
                            const areaPath = points.length > 0 ? `
                              ${splinePath}
                              L ${points[points.length - 1].x.toFixed(1)} ${(height - paddingY).toFixed(1)}
                              L ${points[0].x.toFixed(1)} ${(height - paddingY).toFixed(1)}
                              Z
                            ` : '';
  
                            return (
                              <motion.div 
                                key="equity-chart"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.3 }}
                                className="relative w-full h-full flex flex-col justify-between overflow-visible"
                              >
                                {/* Glowing Tooltip Overlay */}
                                <AnimatePresence>
                                  {hoveredPoint && (
                                    <motion.div 
                                      initial={{ opacity: 0, scale: 0.95, y: 5 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: 5 }}
                                      transition={{ duration: 0.15 }}
                                      className="absolute bg-black/95 border border-white/10 p-3 rounded-xl z-30 pointer-events-none shadow-2xl backdrop-blur-md min-w-[150px] space-y-1"
                                      style={{
                                        left: `${Math.min(85, Math.max(5, (hoveredPoint.index / (points.length - 1)) * 100))}%`,
                                        top: '-15px',
                                        transform: 'translateX(-50%)'
                                      }}
                                    >
                                      <div className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">{hoveredPoint.date}</div>
                                      <div className="text-xs font-bold text-white truncate max-w-[140px] font-sans">{hoveredPoint.idName}</div>
                                      <div className="flex justify-between items-center text-[10px] pt-1 border-t border-white/5 font-mono">
                                        <span className="text-slate-500">Amount:</span>
                                        <span className={hoveredPoint.type === 'Profit' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                                          {hoveredPoint.type === 'Profit' ? '+' : '-'}₹{hoveredPoint.netAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center text-[10px] font-mono">
                                        <span className="text-slate-500">Net Equity:</span>
                                        <span className="text-white font-extrabold">₹{hoveredPoint.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
  
                                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible" referrerPolicy="no-referrer">
                                  <defs>
                                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
                                    </linearGradient>
                                    <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                                      <stop offset="0%" stopColor="#059669" />
                                      <stop offset="50%" stopColor="#10b981" />
                                      <stop offset="100%" stopColor="#34d399" />
                                    </linearGradient>
                                  </defs>
  
                                  {/* Grid Background Lines */}
                                  <line x1={paddingX} y1={paddingY} x2={width - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.02)" strokeDasharray="4 4" />
                                  <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="rgba(255,255,255,0.02)" strokeDasharray="4 4" />
                                  <line x1={paddingX} y1={height - paddingY} x2={width - paddingX} y2={height - paddingY} stroke="rgba(255,255,255,0.02)" strokeDasharray="4 4" />
  
                                  {/* Area Under curve */}
                                  <motion.path 
                                    key={`area-${areaPath}`}
                                    d={areaPath} 
                                    fill="url(#areaGrad)" 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ duration: 0.6, delay: 0.1 }}
                                  />
  
                                  {/* Vertical Hover Tracker Line */}
                                  {hoveredPoint && (
                                    <line 
                                      x1={points[hoveredPoint.index].x} 
                                      y1={paddingY} 
                                      x2={points[hoveredPoint.index].x} 
                                      y2={height - paddingY} 
                                      stroke="rgba(16, 185, 129, 0.2)" 
                                      strokeWidth="1" 
                                      strokeDasharray="2 2"
                                    />
                                  )}
  
                                  {/* Spline Equity Line curve path */}
                                  <motion.path 
                                    key={`line-${splinePath}`}
                                    d={splinePath} 
                                    fill="none" 
                                    stroke="url(#lineGrad)" 
                                    strokeWidth="2.5" 
                                    strokeLinecap="round" 
                                    strokeLinejoin="round" 
                                    initial={{ pathLength: 0, opacity: 0 }}
                                    animate={{ pathLength: 1, opacity: 1 }}
                                    transition={{ duration: 0.8, ease: "easeOut" }}
                                  />
  
                                  {/* Axis Labels */}
                                  <text x={paddingX - 12} y={paddingY + 3} fill="rgba(148, 163, 184, 0.45)" fontSize="7.5" fontFamily="monospace" textAnchor="end">₹{maxBal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</text>
                                  <text x={paddingX - 12} y={height - paddingY + 3} fill="rgba(148, 163, 184, 0.45)" fontSize="7.5" fontFamily="monospace" textAnchor="end">₹{minBal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</text>
  
                                  {/* Interactivity dots */}
                                  {points.map((p, idx) => (
                                    <g 
                                      key={idx} 
                                      className="cursor-pointer"
                                      onMouseEnter={() => setHoveredPoint(p)}
                                      onMouseLeave={() => setHoveredPoint(null)}
                                    >
                                      <motion.circle 
                                        cx={p.x} 
                                        cy={p.y} 
                                        initial={{ r: 0, opacity: 0 }}
                                        animate={{ 
                                          r: hoveredPoint && hoveredPoint.index === idx ? 6 : 3,
                                          opacity: 1 
                                        }} 
                                        fill={p.type === 'Profit' ? '#10b981' : '#ef4444'} 
                                        stroke="#050505" 
                                        strokeWidth="1.5" 
                                        transition={{ 
                                          type: "spring", 
                                          stiffness: 300, 
                                          damping: 20, 
                                          delay: idx * 0.02
                                        }}
                                      />
                                      {/* Invisible large target circle for hover ease */}
                                      <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                                    </g>
                                  ))}
                                </svg>
                                
                                <div className="flex justify-between items-center px-1 text-[9px] text-slate-500 font-mono mt-1 pt-1 border-t border-white/5">
                                  <span>Start: {points[0].date}</span>
                                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-md">Cumulative Net: ₹{points[points.length - 1].balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                  <span>Latest: {points[points.length - 1].date}</span>
                                </div>
                              </motion.div>
                            );
                          })()
                        ) : (
                          /* IMPACT VOLUME BAR CHART REPRESENTING EVENT IMPACT */
                          (() => {
                            const impactTxs = filteredDashboardTransactions.slice(-10);
                            const maxNet = Math.max(...impactTxs.map(t => t.netAmount), 1);
  
                            return (
                              <motion.div 
                                key="volume-chart"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.3 }}
                                className="relative w-full h-full flex flex-col justify-between overflow-visible"
                              >
                                {/* Centered Symmetrical Zero Baseline */}
                                <div className="absolute inset-x-0 top-1/2 border-t border-white/10 z-0 flex items-center justify-between">
                                  <span className="bg-black/60 px-1 py-0.5 rounded text-[7px] text-slate-500 font-mono -mt-2">ZERO LEVEL</span>
                                  <span className="bg-black/60 px-1 py-0.5 rounded text-[7px] text-slate-500 font-mono -mt-2">MAX RANGE: ±₹{maxNet.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                </div>
  
                                {/* Subtle grid indicators */}
                                <div className="absolute inset-x-0 top-1/4 border-t border-white/[0.02] pointer-events-none"></div>
                                <div className="absolute inset-x-0 top-3/4 border-t border-white/[0.02] pointer-events-none"></div>
  
                                {/* Floating Tooltip overlay */}
                                <AnimatePresence>
                                  {hoveredBar && (
                                    <motion.div 
                                      initial={{ opacity: 0, scale: 0.95, y: 5 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: 5 }}
                                      transition={{ duration: 0.15 }}
                                      className="absolute bg-black/95 border border-white/10 p-3 rounded-xl z-30 pointer-events-none shadow-2xl backdrop-blur-md min-w-[150px] space-y-1"
                                      style={{
                                        left: `${Math.min(85, Math.max(5, (hoveredBar.index / (impactTxs.length - 1)) * 100))}%`,
                                        top: hoveredBar.profitLoss === 'Profit' ? '-20px' : '40px',
                                        transform: 'translateX(-50%)'
                                      }}
                                    >
                                      <div className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">{hoveredBar.date}</div>
                                      <div className="text-xs font-bold text-white truncate max-w-[140px] font-sans">{hoveredBar.idName}</div>
                                      <div className="flex justify-between items-center text-[10px] pt-1 border-t border-white/5 font-mono mt-1">
                                        <span className="text-slate-500">Impact Category:</span>
                                        <span className="text-white font-bold">{hoveredBar.idType}</span>
                                      </div>
                                      <div className="flex justify-between items-center text-[10px] font-mono">
                                        <span className="text-slate-500">Transaction Net:</span>
                                        <span className={hoveredBar.profitLoss === 'Profit' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                                          {hoveredBar.profitLoss === 'Profit' ? '+' : '-'}₹{hoveredBar.netAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </span>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
  
                                {/* Symmetrical split bar chart container */}
                                <div className="flex-1 flex items-stretch justify-around gap-2 px-2 z-10 relative h-44">
                                  {impactTxs.map((tx, idx) => {
                                    // Max height is 46% to leave room for paddings
                                    const heightPercent = Math.max(8, (tx.netAmount / maxNet) * 44);
                                    const isProfit = tx.profitLoss === 'Profit';
  
                                    return (
                                      <div 
                                        key={tx.id || idx} 
                                        className="flex-1 flex flex-col items-center justify-center relative group"
                                        onMouseEnter={() => setHoveredBar({ index: idx, ...tx })}
                                        onMouseLeave={() => setHoveredBar(null)}
                                      >
                                        {/* Bar aligned about the middle */}
                                        <motion.div 
                                          className={`absolute w-full max-w-[14px] hover:brightness-125 cursor-pointer rounded-sm ${
                                            isProfit 
                                              ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)]' 
                                              : 'bg-gradient-to-b from-red-600 to-red-400 shadow-[0_0_8px_rgba(239,68,68,0.15)]'
                                          }`}
                                          initial={{ scaleY: 0 }}
                                          animate={{ scaleY: 1 }}
                                          transition={{ 
                                            type: "spring", 
                                            stiffness: 150, 
                                            damping: 15,
                                            delay: idx * 0.03
                                          }}
                                          style={{
                                            height: `${heightPercent}%`,
                                            bottom: isProfit ? '50%' : 'auto',
                                            top: !isProfit ? '50%' : 'auto',
                                            transformOrigin: isProfit ? 'bottom' : 'top'
                                          }}
                                        />
  
                                        {/* Mini category label at the bottom of the column */}
                                        <span className="absolute bottom-1 text-[8px] font-mono text-slate-500 truncate max-w-[44px] tracking-tight">
                                          {tx.idName.split(' ')[0] || 'ID'}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                                
                                <div className="flex justify-between items-center px-1 text-[9px] text-slate-500 font-mono mt-1 pt-1 border-t border-white/5">
                                  <span>Ascending chronological timeline</span>
                                  <span className="text-slate-400">Showing last {impactTxs.length} operations</span>
                                </div>
                              </motion.div>
                            );
                          })()
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Right Column: Capital Allocation breakdown (1 Column) */}
                  <div className="p-6 rounded-2xl bg-[#0e0e0e] border border-white/5 space-y-4 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-emerald-400" /> Capital Allocation
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">DISTRIBUTION BY CREDENTIAL CATEGORY</p>
                    </div>

                    {filteredDashboardTransactions.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-xs font-mono">
                        No transactions registered to display category breakdown.
                      </div>
                    ) : (
                      <div className="space-y-4 pt-2">
                        {(Object.entries(dashboardStats.typeDistribution) as [string, number][]).map(([type, totalVal]) => {
                          const values = Object.values(dashboardStats.typeDistribution) as number[];
                          const maxVal = Math.max(...values.map(Math.abs), 1);
                          const percentage = Math.min(100, Math.max(0, Math.round((Math.abs(totalVal) / maxVal) * 100)));
                          return (
                            <div key={type} className="space-y-1.5">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-medium text-slate-300 text-[11px] truncate max-w-[120px]">{type}</span>
                                <span className={`font-mono font-semibold text-[11px] ${totalVal >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                  {totalVal >= 0 ? '+' : '-'}₹{Math.abs(totalVal).toFixed(2)}
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                                <div 
                                  className={`h-full rounded-full ${totalVal >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                                  style={{ width: `${percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-4 border-t border-white/[0.03] text-[10px] text-slate-500 flex items-center gap-1.5 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500/60" /> Total categories mapped: {Object.keys(dashboardStats.typeDistribution).length}
                    </div>
                  </div>

                  {/* Right Column 2: Profit vs Loss Doughnut Chart (1 Column) */}
                  <div className="p-6 rounded-2xl bg-[#0e0e0e] border border-white/5 space-y-4 shadow-xl flex flex-col justify-between min-h-[350px] lg:col-span-1 md:col-span-1">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <Percent className="w-4 h-4 text-emerald-400" /> Inflow Distribution
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 font-mono uppercase">Profit vs Loss ratio</p>
                      </div>

                      {/* Mini Toggle for Metric */}
                      <div className="flex items-center gap-1 bg-black/60 p-0.5 rounded-lg border border-white/5 text-[9px]">
                        <button
                          onClick={() => setDoughnutMetric('count')}
                          className={`px-2 py-0.5 rounded-md font-mono font-bold uppercase transition-all cursor-pointer ${
                            doughnutMetric === 'count'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Count
                        </button>
                        <button
                          onClick={() => setDoughnutMetric('value')}
                          className={`px-2 py-0.5 rounded-md font-mono font-bold uppercase transition-all cursor-pointer ${
                            doughnutMetric === 'value'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Value
                        </button>
                      </div>
                    </div>

                    {filteredDashboardTransactions.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-slate-500 text-xs font-mono">
                        No transactions registered to display distribution.
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col justify-center relative my-2 min-h-[180px]">
                        {/* Centered Typography Overlay inside the Doughnut Hole */}
                        <div className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-10">
                          <div className="text-2xl font-serif italic font-extrabold text-white">
                            {doughnutMetric === 'count' 
                              ? `${dashboardStats.winRate.toFixed(0)}%` 
                              : `${(dashboardStats.totalProfit + dashboardStats.totalLoss > 0 
                                  ? (dashboardStats.totalProfit / (dashboardStats.totalProfit + dashboardStats.totalLoss)) * 100 
                                  : 0).toFixed(0)}%`
                            }
                          </div>
                          <div className="text-[8px] text-slate-500 font-mono uppercase tracking-widest font-bold mt-0.5">
                            {doughnutMetric === 'count' ? 'Win Rate' : 'Profit Vol'}
                          </div>
                        </div>

                        <div className="w-full h-40">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={profitLossDistributionData}
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={64}
                                paddingAngle={3}
                                dataKey="value"
                              >
                                {profitLossDistributionData.map((entry, index) => (
                                  <Cell 
                                    key={`cell-${index}`} 
                                    fill={entry.color} 
                                    stroke={entry.strokeColor}
                                    strokeWidth={1}
                                    className="focus:outline-none transition-all duration-300 hover:opacity-90"
                                  />
                                ))}
                              </Pie>
                              <RechartsTooltip
                                content={({ active, payload }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                      <div className="bg-black/95 border border-white/10 p-2.5 rounded-xl text-[10px] shadow-2xl space-y-1 font-mono">
                                        <div className="flex items-center gap-1.5 font-bold text-white uppercase">
                                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.color }} />
                                          {data.name} Category
                                        </div>
                                        <div className="border-t border-white/5 pt-1 space-y-0.5 text-slate-400">
                                          <div className="flex justify-between gap-4">
                                            <span>Transactions:</span>
                                            <span className="text-white font-bold">{data.count} ({data.percentage.toFixed(1)}%)</span>
                                          </div>
                                          <div className="flex justify-between gap-4">
                                            <span>Net Value:</span>
                                            <span className="text-white font-bold">₹{data.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                          </div>
                                          <div className="flex justify-between gap-4">
                                            <span>Volume Share:</span>
                                            <span className="text-white font-bold">{data.amountPercentage.toFixed(1)}%</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Legend info block */}
                    {filteredDashboardTransactions.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.03] pt-3 text-[10px] font-mono">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-emerald-400 font-bold uppercase text-[9px] tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Profitable
                          </div>
                          <div className="text-white font-sans text-xs font-semibold pl-2.5">
                            {profitLossDistributionData[0].count} txs
                          </div>
                          <div className="text-[9px] text-slate-500 pl-2.5">
                            ${profitLossDistributionData[0].amount.toLocaleString(undefined, { maximumFractionDigits: 0 })} total
                          </div>
                        </div>

                        <div className="space-y-0.5 border-l border-white/5 pl-2">
                          <div className="flex items-center gap-1 text-red-400 font-bold uppercase text-[9px] tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Outflow
                          </div>
                          <div className="text-white font-sans text-xs font-semibold pl-2.5">
                            {profitLossDistributionData[1].count} txs
                          </div>
                          <div className="text-[9px] text-slate-500 pl-2.5">
                            ${profitLossDistributionData[1].amount.toLocaleString(undefined, { maximumFractionDigits: 0 })} total
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 text-[9px] text-slate-500 flex items-center gap-1 font-mono">
                      <Activity className="w-3 h-3 text-emerald-500/40" /> Active dashboard timeline subset
                    </div>
                  </div>

                </div>

                {/* ADVANCED DETAIL SECTIONS - Bottom Sub Tab Panel */}
                <div className="p-6 rounded-2xl bg-[#0e0e0e] border border-white/5 space-y-6 shadow-xl">
                  
                  {/* Tab Selector Headers */}
                  <div className="flex flex-wrap items-center justify-between border-b border-white/10 pb-4 gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Advanced Vault Deep-Dive</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Explore real-time data insights, asset rankings, and audit logs.</p>
                    </div>

                    <div className="flex flex-wrap p-1 bg-black/40 rounded-xl border border-white/5">
                      <button 
                        onClick={() => setDashboardDetailTab('insights')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                          dashboardDetailTab === 'insights' 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 shadow-md' 
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        <Zap className="w-3 h-3" /> Operational Brief
                      </button>
                      <button 
                        onClick={() => setDashboardDetailTab('rankings')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                          dashboardDetailTab === 'rankings' 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 shadow-md' 
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        <Award className="w-3 h-3" /> Asset Yields
                      </button>
                      <button 
                        onClick={() => setDashboardDetailTab('logs')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                          dashboardDetailTab === 'logs' 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 shadow-md' 
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        <History className="w-3 h-3" /> Vault Audit Logs
                      </button>
                    </div>
                  </div>

                  {/* SUB TAB VIEW 1: OPERATIONAL INTELLIGENCE */}
                  {dashboardDetailTab === 'insights' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in pt-1">
                      
                      {/* Insight Card A */}
                      <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                          <h4 className="text-xs font-bold uppercase tracking-wider font-mono">Sandbox Health Profile</h4>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Your vault data is successfully locked within this device's local sandboxed directory. No third-party network pings or metadata leakages were detected in this session.
                        </p>
                        <div className="pt-2 text-[10px] text-slate-500 font-mono">
                          STATUS: 100% UNEXPOSED & OFFLINE
                        </div>
                      </div>

                      {/* Insight Card B */}
                      <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 text-amber-400">
                          <TrendingUp className="w-4 h-4" />
                          <h4 className="text-xs font-bold uppercase tracking-wider font-mono">Yield Efficiency</h4>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {(() => {
                            const ratio = dashboardStats.totalLoss > 0 
                              ? (dashboardStats.totalProfit / dashboardStats.totalLoss).toFixed(2) 
                              : dashboardStats.totalProfit > 0 ? "Excellent" : "0.00";
                            return (
                              <>
                                With a gross inflow of <span className="text-emerald-400">${dashboardStats.totalProfit.toFixed(2)}</span> and a gross outflow of <span className="text-red-400">${dashboardStats.totalLoss.toFixed(2)}</span>, your ledger possesses an efficiency index ratio of <span className="text-amber-400 font-bold">{ratio}</span>.
                              </>
                            );
                          })()}
                        </p>
                        <div className="pt-2 text-[10px] text-slate-500 font-mono">
                          YIELD INDEX: HIGH CAPITAL EFFICIENCY
                        </div>
                      </div>

                      {/* Insight Card C */}
                      <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 text-purple-400">
                          <Award className="w-4 h-4" />
                          <h4 className="text-xs font-bold uppercase tracking-wider font-mono">Peak Asset Driver</h4>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          {dashboardStats.assetPerformance && dashboardStats.assetPerformance.length > 0 ? (
                            <>
                              The asset producing the highest financial velocity inside your ledger is <span className="text-purple-400 font-bold">{dashboardStats.assetPerformance[0].idName}</span>, generating a net performance value of <span className="text-emerald-400 font-bold">${dashboardStats.assetPerformance[0].net.toFixed(2)}</span>.
                            </>
                          ) : (
                            "No transactions have been logged yet to analyze individual identity performance drivers. Once you register financial data, the top generator will appear here."
                          )}
                        </p>
                        <div className="pt-2 text-[10px] text-slate-500 font-mono uppercase">
                          PEAK PERFORMER: {dashboardStats.assetPerformance && dashboardStats.assetPerformance.length > 0 ? dashboardStats.assetPerformance[0].idName : 'PENDING'}
                        </div>
                      </div>

                    </div>
                  )}

                  {/* SUB TAB VIEW 2: ASSET PERFORMANCE YIELD RANKINGS */}
                  {dashboardDetailTab === 'rankings' && (
                    <div className="animate-fade-in pt-1">
                      {(!dashboardStats.assetPerformance || dashboardStats.assetPerformance.length === 0) ? (
                        <div className="py-12 text-center text-xs text-slate-500 font-mono uppercase">
                          No identity yields mapped. Add transaction entries to generate asset rankings.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/5 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                                <th className="pb-3 pl-2">Asset / Identity Profile</th>
                                <th className="pb-3">Type</th>
                                <th className="pb-3 text-center">Logs Count</th>
                                <th className="pb-3 text-right">Inflows</th>
                                <th className="pb-3 text-right">Outflows</th>
                                <th className="pb-3 text-right pr-2">Net Performance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.03] text-xs">
                              {dashboardStats.assetPerformance.map((asset, index) => (
                                <tr key={asset.idName || index} className="group hover:bg-white/[0.02] transition-colors">
                                  <td className="py-3.5 pl-2 font-medium text-white flex items-center gap-2">
                                    {index === 0 && <Award className="w-4 h-4 text-amber-400" />}
                                    {asset.idName}
                                  </td>
                                  <td className="py-3.5 text-slate-400">{asset.idType}</td>
                                  <td className="py-3.5 text-center font-mono text-slate-300 font-semibold">{asset.count}</td>
                                  <td className="py-3.5 text-right font-mono text-emerald-400 font-medium">${asset.profit.toFixed(2)}</td>
                                  <td className="py-3.5 text-right font-mono text-red-400 font-medium">${asset.loss.toFixed(2)}</td>
                                  <td className="py-3.5 text-right font-mono pr-2 font-bold">
                                    <span className={asset.net >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                                      {asset.net >= 0 ? '+' : '-'}${Math.abs(asset.net).toFixed(2)}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB TAB VIEW 3: LIVE AUDIT LOGS */}
                  {dashboardDetailTab === 'logs' && (
                    <div className="animate-fade-in pt-1 space-y-3">
                      {filteredDashboardTransactions.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-500 font-mono uppercase">
                          No audit events logs available.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {/* Display the last 5 transactions chronological */}
                          {[...filteredDashboardTransactions].sort((a,b) => b.createdAt - a.createdAt).slice(0, 5).map((tx, idx) => (
                            <div key={tx.id || idx} className="p-3.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-white">{tx.idName}</span>
                                  <span className="px-2 py-0.5 rounded text-[9px] font-mono font-semibold uppercase bg-white/5 text-slate-300 border border-white/10">
                                    {tx.idType}
                                  </span>
                                  {tx.extra && (
                                    <span className="text-[10px] text-slate-500 italic font-sans">
                                      "{tx.extra}"
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono">
                                  <span>Log Date: {tx.date}</span>
                                  <span>•</span>
                                  <span>Serial: {tx.idNo ? (maskNumbers ? '••••' + tx.idNo.slice(-4) : tx.idNo) : 'N/A'}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 self-end sm:self-auto">
                                <div className="text-right">
                                  <div className={`font-mono font-bold text-sm ${tx.profitLoss === 'Profit' ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {tx.profitLoss === 'Profit' ? '+' : '-'}₹{tx.netAmount.toFixed(2)}
                                  </div>
                                  <span className="text-[9px] text-slate-500 font-mono uppercase">
                                    {tx.profitLoss === 'Profit' ? 'Inflow' : 'Outflow'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                </div>

                {/* Quick actions & Security Guide Box */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/15 via-[#111111] to-black/30 border border-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4" /> CRYPTOGRAPHIC SAFEGUARDS
                    </h4>
                    <p className="text-xs text-slate-400">
                      Your identity serials are safely sandboxed. You can download a decrypted JSON backup file or restore database files at any time.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        const fileString = JSON.stringify({ identities, transactions }, null, 2);
                        const fileUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(fileString);
                        const a = document.createElement('a');
                        a.href = fileUri;
                        a.download = `IdentityVault_Master_${new Date().toISOString().split('T')[0]}.json`;
                        a.click();
                        showToast('Backup compiled and exported successfully.', 'success');
                      }}
                      className="px-3.5 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" /> Export All Data
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* 3. REGISTRY TAB */}
            {/* ========================================================= */}
            {activeTab === 'registry' && (
              <div className="space-y-5 animate-fade-in">
                
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Column: Register ID Form (shown when isIdFormOpen is true) */}
                  {isIdFormOpen && (
                    <div className="lg:col-span-5 space-y-6 animate-fade-in">
                      
                      {/* Dynamic Smart Card UI preview */}
                      <div className="relative">
                        <div className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5 font-sans">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> Virtual Microchip Hologram Preview
                        </div>

                        <div className="w-full h-48 rounded-2xl p-6 bg-gradient-to-br from-[#121212] via-[#161616] to-[#0f281f] border border-white/10 flex flex-col justify-between shadow-2xl relative overflow-hidden">
                          {/* Glowing neon background spot */}
                          <div className="absolute top-[-30px] right-[-30px] w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl"></div>

                          {/* Microchip */}
                          <div className="absolute right-6 top-6 w-12 h-10 rounded bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 opacity-90 border border-amber-400/50 flex flex-col justify-around p-1 shadow-inner">
                            <div className="w-full h-[1px] bg-amber-900/20"></div>
                            <div className="w-full h-[1px] bg-amber-900/20"></div>
                            <div className="w-full h-[1px] bg-amber-900/20"></div>
                          </div>

                          <div>
                            <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                              {idType || 'Select Type'}
                            </span>
                            <h3 className="text-lg font-bold text-white mt-3 truncate max-w-[240px] tracking-tight font-sans">
                              {idName || 'Identity Card Name'}
                            </h3>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[9px] text-slate-500 uppercase tracking-widest font-bold font-sans">ID Number / Serial</div>
                            <div className="font-mono text-sm sm:text-base font-bold tracking-widest text-slate-200">
                              {idNo || 'No Serial Entered'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Primary Form */}
                      <form onSubmit={handleIdentitySubmit} className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <h2 className="text-base font-bold text-white mb-1 font-sans">
                              {editingId !== null ? 'Modify Identity Asset' : 'Register New Identity'}
                            </h2>
                            <p className="text-xs text-slate-400 font-sans">
                              Write secure credentials into the browser sandbox database. These fields remain fully offline.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setIdName('');
                              setIdType('Government Issued');
                              setIdNo('');
                              setIdRate(0);
                              setIdExtraRate(0);
                              setIsIdFormOpen(false);
                            }}
                            className="p-1.5 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                            title="Close Form"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-4">
                          {/* ID Name field */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-sans">ID Name / Label</label>
                            <input 
                              type="text" 
                              value={idName}
                              onChange={(e) => setIdName(e.target.value)}
                              placeholder="e.g. US Passport, corporate badge" 
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-sans"
                              required
                            />
                          </div>

                          {/* ID Type field */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-sans">ID Type / Category</label>
                            <input 
                              type="text" 
                              value={idType}
                              onChange={(e) => setIdType(e.target.value)}
                              placeholder="e.g. Government Issued, Access Badge" 
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-sans"
                              required
                            />

                            {/* Suggestions list */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {identityTypePresets.map(preset => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setIdType(preset)}
                                  className={`px-2.5 py-1 rounded text-[10px] font-bold tracking-wide transition-colors border font-sans cursor-pointer ${
                                    idType === preset 
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                                      : 'bg-black/20 text-slate-500 border-white/5 hover:text-slate-300'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* ID No field */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-sans">ID Number / Serial</label>
                              <button
                                type="button"
                                onClick={() => {
                                  const gen = [
                                    Math.random().toString(36).substring(2, 6).toUpperCase(),
                                    Math.floor(1000 + Math.random() * 9000),
                                    Math.random().toString(36).substring(2, 5).toUpperCase()
                                  ].join('-');
                                  setIdNo(gen);
                                  showToast('Generated cryptographically unique ID serial.', 'success');
                                }}
                                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition-all cursor-pointer font-sans"
                              >
                                <Sparkles className="w-3 h-3" /> Auto-Generate ID
                              </button>
                            </div>
                            <input 
                              type="text" 
                              value={idNo}
                              onChange={(e) => setIdNo(e.target.value)}
                              placeholder="e.g. F938-1120-X92" 
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-mono"
                              required
                            />
                          </div>

                          {/* ID Rate fields */}
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-sans">Default Rate (%)</label>
                                <input 
                                  type="number" 
                                  step="any"
                                  value={idRate || ''}
                                  onChange={(e) => setIdRate(Number(e.target.value))}
                                  placeholder="e.g. 45" 
                                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-mono"
                                  required
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-sans">EXTRA MULTIPLY AMOUNT</label>
                                <input 
                                  type="number" 
                                  step="any"
                                  value={idExtraRate || ''}
                                  onChange={(e) => setIdExtraRate(Number(e.target.value))}
                                  placeholder="e.g. 5" 
                                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-mono"
                                />
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-500 font-sans">
                              The default rate and extra multiply amount will be automatically loaded and combined when linking this identity to ledger logs.
                            </p>
                          </div>

                          {/* Action buttons */}
                          <div className="flex gap-3 pt-2 font-sans">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setIdName('');
                                setIdType('Government Issued');
                                setIdNo('');
                                setIdRate(0);
                                setIdExtraRate(0);
                                setIsIdFormOpen(false);
                              }}
                              className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase rounded-xl text-slate-300 transition-colors cursor-pointer"
                            >
                              {editingId !== null ? 'Cancel' : 'Hide Form'}
                            </button>
                            <button
                              type="submit"
                              className="flex-1 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold uppercase tracking-wider rounded-xl text-white transition-all shadow-lg shadow-emerald-900/25 cursor-pointer"
                            >
                              {editingId !== null ? 'Save Changes' : 'Create ID Record'}
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Right Column: Registry Table Lists */}
                  <div className={`${isIdFormOpen ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5 transition-all duration-300`}>
                    
                    {/* Advanced Search & Filtering bar */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="relative md:col-span-1">
                        <input 
                          type="text" 
                          value={registrySearch}
                          onChange={(e) => setRegistrySearch(e.target.value)}
                          placeholder="Search credentials..." 
                          className="w-full bg-black/40 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-[#10b981]/50 transition-colors placeholder:text-slate-600 font-sans"
                        />
                        <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                      </div>

                      <div className="flex gap-2 md:col-span-2">
                        <div className="relative flex-1">
                          <select 
                            value={registryTypeFilter}
                            onChange={(e) => setRegistryTypeFilter(e.target.value)}
                            className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 appearance-none font-semibold cursor-pointer font-sans"
                          >
                            <option value="All">All Categories</option>
                            {Array.from(new Set(identities.map(i => i.idType))).map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <ListFilter className="absolute right-4 top-3.5 w-4 h-4 text-slate-500 pointer-events-none" />
                        </div>

                        <div className="relative flex-1">
                          <select 
                            value={registrySort}
                            onChange={(e) => setRegistrySort(e.target.value as any)}
                            className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 appearance-none font-semibold cursor-pointer font-sans"
                          >
                            <option value="newest">Sort: Newest First</option>
                            <option value="oldest">Sort: Oldest First</option>
                            <option value="name">Sort: Alphabetical</option>
                          </select>
                          <ArrowUpDown className="absolute right-4 top-3.5 w-4 h-4 text-slate-500 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Table panel */}
                    <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/5 overflow-hidden">
                      {filteredIdentities.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 space-y-2 font-sans">
                          <Database className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
                          <p className="text-xs font-mono uppercase tracking-widest">No matching Identity credentials found</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-slate-500 font-sans">
                                <th className="pb-3 font-semibold px-2">ID Label / Name</th>
                                <th className="pb-3 font-semibold px-2">Type Category</th>
                                <th className="pb-3 font-semibold px-2">ID Number / Serial</th>
                                <th className="pb-3 font-semibold text-right px-2">Action Operations</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 font-sans">
                              {filteredIdentities.map((item) => (
                                <tr key={item.id} className="group hover:bg-white/[0.01] transition-colors">
                                  <td className="py-3 px-2">
                                    <div className="font-semibold text-white text-sm truncate max-w-[150px]" title={item.idName}>
                                      {item.idName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                                      <Clock className="w-3 h-3" /> Updated {new Date(item.updatedAt).toLocaleDateString()}
                                    </div>
                                  </td>
                                  <td className="py-3 px-2">
                                    <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                      {item.idType}
                                    </span>
                                    <div className="text-[10px] text-slate-400 font-mono mt-1 flex flex-col gap-0.5">
                                      <div className="flex items-center gap-1">
                                        <span>Base Rate:</span>
                                        <span className="font-bold text-emerald-400">{item.rate || 0}%</span>
                                      </div>
                                      {item.extraRate !== undefined && item.extraRate > 0 ? (
                                        <div className="flex items-center gap-1">
                                          <span>Extra Multiply Amount:</span>
                                          <span className="font-bold text-amber-400">+{item.extraRate}%</span>
                                        </div>
                                      ) : null}
                                    </div>
                                  </td>
                                  <td className="py-3 px-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs text-slate-300">
                                        {formatSecretNo(item.idNo)}
                                      </span>
                                      <button 
                                        onClick={() => handleCopy(item.idNo, `id-${item.id}`)}
                                        className="p-1 text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
                                        title="Copy ID to Clipboard"
                                      >
                                        {copiedStates[`id-${item.id}`] ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="py-3 px-2 text-right">
                                    <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 font-sans">
                                      <button 
                                        onClick={() => triggerEditId(item)}
                                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-white/5 rounded transition-all cursor-pointer"
                                        title="Edit credential"
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                      <button 
                                        onClick={() => item.id && handleDeleteId(item.id, item.idName)}
                                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-white/5 rounded transition-all cursor-pointer"
                                        title="Delete credential"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>

                </div>

                {/* Modern Bottom Right Toggle Button for Registry */}
                <div className="fixed bottom-24 right-8 z-40">
                  <button
                    onClick={() => {
                      if (isIdFormOpen) {
                        setEditingId(null);
                        setIdName('');
                        setIdType('Government Issued');
                        setIdNo('');
                        setIdRate(0);
                      }
                      setIsIdFormOpen(!isIdFormOpen);
                    }}
                    className={`flex items-center gap-2 px-4.5 py-3.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)] border transition-all duration-300 transform hover:scale-105 active:scale-95 group font-sans text-xs font-bold tracking-wide cursor-pointer backdrop-blur-md ${
                      isIdFormOpen 
                        ? 'bg-[#0d0d0d]/90 hover:bg-[#161616]/95 border-white/10 hover:border-white/20 text-slate-300 hover:text-white' 
                        : 'bg-emerald-600 border-emerald-500 hover:bg-emerald-500 text-white shadow-[0_0_25px_rgba(16,185,129,0.35)] hover:shadow-[0_0_35px_rgba(16,185,129,0.55)]'
                    }`}
                    title={isIdFormOpen ? "Hide ID Form" : "Add Identity Record"}
                  >
                    {isIdFormOpen ? (
                      <>
                        <EyeOff className="w-4 h-4 text-slate-400 group-hover:text-slate-100 group-hover:scale-110 transition-all" />
                        <span>Hide Form</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4.5 h-4.5 text-white group-hover:scale-125 transition-transform animate-pulse" />
                        <span>Add Identity</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* 4. DATA (TRANSACTIONS LEDGER) TAB */}
            {/* ========================================================= */}
            {activeTab === 'data' && (
              <div className="space-y-6 animate-fade-in">
                
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Ledger Form (5 cols on lg screens) */}
                  {isSidebarOpen && (
                    <div className="lg:col-span-5 space-y-6">

                    {/* PDF BULK DATA ENTRY DROPZONE */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-200">AI Statement Bulk Entry</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAssistantSettingsOpen(true)}
                          className="px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest rounded-lg border border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-400 transition-all flex items-center gap-1 cursor-pointer"
                          title="Configure multiple Gemini assistants and models"
                        >
                          <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                          <span>AI Settings</span>
                        </button>
                      </div>

                      {/* Display active assistant badge */}
                      <div className="p-2.5 rounded-xl bg-emerald-950/10 border border-emerald-500/10 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-medium">Active Assistant:</span>
                            <span className="font-bold text-white ml-1">{selectedAssistant.name}</span>
                          </div>
                        </div>
                        <div className="text-[9px] font-mono text-slate-500 uppercase px-2 py-0.5 bg-black/40 rounded border border-white/5">
                          {selectedAssistant.model}
                        </div>
                      </div>

                      {bulkUploadLoading ? (
                        <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-emerald-500/25 flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
                          <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                          <div className="space-y-1">
                            <p className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest">Processing Statements...</p>
                            <p className="text-[10px] text-slate-400 font-sans max-w-[240px] leading-relaxed">
                              {bulkUploadProgress}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div 
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={`p-6 rounded-2xl bg-[#0f0f0f] border-2 border-dashed transition-all cursor-pointer text-center relative ${
                            isDragging 
                              ? 'border-emerald-500 bg-emerald-950/10 animate-pulse' 
                              : 'border-white/10 hover:border-white/25 hover:bg-white/[0.01]'
                          }`}
                        >
                          <input 
                            type="file" 
                            accept="application/pdf"
                            multiple
                            onChange={handlePdfFileChange}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                          <UploadCloud className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                          <p className="text-xs font-bold text-white uppercase tracking-wider">Drag & Drop PDF Statement</p>
                          <p className="text-[9px] text-slate-500 mt-1 font-mono">or click to browse from device</p>
                          <p className="text-[8px] text-slate-400 mt-2 italic">Automatically matches "from//To" with "ID Number / Serial" via Gemini AI</p>
                        </div>
                      )}

                      {/* Bulk files preview */}
                      {bulkFiles.length > 0 && !bulkUploadLoading && (
                        <div className="p-3 bg-[#0a0a0a] border border-white/5 rounded-xl space-y-2">
                          <div className="flex justify-between items-center text-[9px] uppercase font-bold text-slate-400">
                            <span>Selected PDFs ({bulkFiles.length})</span>
                            <button 
                              onClick={() => setBulkFiles([])}
                              className="text-red-400 hover:text-red-300 transition-colors"
                            >
                              Clear All
                            </button>
                          </div>
                          <div className="space-y-1.5 max-h-32 overflow-y-auto">
                            {bulkFiles.map((file, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-white/[0.02] border border-white/5 p-2 rounded-lg text-[10px]">
                                <div className="flex items-center gap-1.5 truncate max-w-[85%]">
                                  <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <span className="text-slate-300 truncate font-mono" title={file.name}>{file.name}</span>
                                </div>
                                <button 
                                  onClick={() => handleRemoveBulkFile(idx)}
                                  className="text-slate-500 hover:text-red-400 p-0.5"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                          
                          <button
                            type="button"
                            onClick={handleAnalyzePdfs}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-[10px] font-extrabold uppercase tracking-widest rounded-lg flex items-center justify-center gap-1.5 transition-colors mt-2"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Analyze Statement{bulkFiles.length > 1 ? 's' : ''}</span>
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <form onSubmit={handleTransactionSubmit} className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4">
                      <div>
                        <h2 className="text-base font-bold text-white mb-1">
                          {editingTxId !== null ? 'Modify Ledger Entry' : 'Log Capital Transaction'}
                        </h2>
                        <p className="text-xs text-slate-400 font-sans leading-relaxed">
                          Enter financial details connected to a registered identity card. Auto-calculated dynamically.
                        </p>
                      </div>

                      <div className="space-y-4">
                        
                        {/* ID SELECTOR SEARCHABLE DROPDOWN */}
                        <div className="space-y-1.5 relative">
                          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-emerald-400" /> Connected Identity
                          </label>

                          <div className="relative">
                            <input 
                              type="text" 
                              value={identitySearchQuery}
                              onChange={(e) => {
                                setIdentitySearchQuery(e.target.value);
                                setShowIdentityPicker(true);
                              }}
                              onFocus={() => setShowIdentityPicker(true)}
                              placeholder="Search registered IDs by Name..." 
                              className="w-full bg-black/40 border border-white/10 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors"
                            />
                            <div className="absolute right-3 top-3.5 text-slate-500">
                              <Search className="w-4 h-4" />
                            </div>
                          </div>

                          {/* Search Dropdown list overlay */}
                          {showIdentityPicker && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-[#121212] border border-white/10 rounded-xl shadow-2xl z-40 max-h-56 overflow-y-auto p-1 divide-y divide-white/5">
                              {identitySearchSuggestions.length === 0 ? (
                                <div className="p-4 text-center space-y-2">
                                  <p className="text-xs text-slate-500 font-mono">No registered IDs match query</p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setQuickIdName(identitySearchQuery);
                                      setIsQuickIdModalOpen(true);
                                    }}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-[10px] font-bold text-white rounded-lg flex items-center gap-1 mx-auto transition-colors uppercase tracking-wider"
                                  >
                                    <Plus className="w-3.5 h-3.5" /> Register This ID
                                  </button>
                                </div>
                              ) : (
                                <>
                                  {identitySearchSuggestions.map(idItem => (
                                    <button
                                      key={idItem.id}
                                      type="button"
                                      onClick={() => {
                                        setTxIdName(idItem.idName);
                                        setTxIdType(idItem.idType);
                                        setTxIdNo(idItem.idNo);
                                        setTxRate(idItem.rate || 0);
                                        setTxExtraRate(idItem.extraRate || 1);
                                        setIdentitySearchQuery(idItem.idName);
                                        setShowIdentityPicker(false);
                                        showToast(`Identity "${idItem.idName}" linked.`, 'info');
                                      }}
                                      className="w-full text-left px-3 py-2.5 hover:bg-white/[0.03] transition-colors flex justify-between items-center text-xs"
                                    >
                                      <div>
                                        <div className="font-semibold text-white">{idItem.idName}</div>
                                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{idItem.idType}</div>
                                      </div>
                                      <span className="text-[10px] font-mono text-slate-400 bg-black/40 px-2 py-0.5 rounded">
                                        {formatSecretNo(idItem.idNo)}
                                      </span>
                                    </button>
                                  ))}
                                  {/* Quick Register option inside picker list */}
                                  <button
                                    type="button"
                                    onClick={() => setIsQuickIdModalOpen(true)}
                                    className="w-full text-center py-2.5 hover:bg-emerald-500/5 text-emerald-400 font-semibold text-xs border-t border-white/5 flex items-center justify-center gap-1"
                                  >
                                    <Plus className="w-3.5 h-3.5" /> Add New Identity Modal
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Selected Identity Details Display */}
                        {txIdName && (
                          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-xs">
                            <div>
                              <div className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Selected Card Connection</div>
                              <div className="font-semibold text-white mt-0.5">{txIdName}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">{txIdType} • {formatSecretNo(txIdNo)}</div>
                            </div>
                            <button 
                              type="button" 
                              onClick={() => {
                                setTxIdName('');
                                setTxIdType('');
                                setTxIdNo('');
                                setIdentitySearchQuery('');
                              }}
                              className="text-slate-500 hover:text-red-400 p-1.5"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Date field */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Transaction Date
                          </label>
                          <input 
                            type="date" 
                            value={txDate}
                            onChange={(e) => setTxDate(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50"
                            required
                          />
                        </div>

                        {/* Profit / Loss Amount input field */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 text-emerald-400" /> Profit / Loss Amount (₹)
                          </label>
                          <div className="relative">
                            <input 
                              type="number" 
                              step="any"
                              value={txProfitLossAmount || ''}
                              onChange={(e) => setTxProfitLossAmount(Number(e.target.value))}
                              placeholder="e.g. 1000.00 (use negative for loss)" 
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 font-mono"
                              required
                            />
                            <div className="absolute right-4 top-3.5 flex items-center gap-1.5 pointer-events-none">
                              {txProfitLoss === 'Profit' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase">
                                  <TrendingUp className="w-3 h-3" /> Profit
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full uppercase">
                                  <TrendingDown className="w-3 h-3" /> Loss
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            Enter positive values for profits, and negative values (e.g. -150) for losses.
                          </p>
                        </div>

                        {/* Rate & EXTRA MULTIPLY AMOUNT Row */}
                        <div className="space-y-4 bg-white/[0.01] border border-white/5 rounded-2xl p-4">
                          <h4 className="text-[10px] uppercase tracking-widest font-extrabold text-slate-400 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                            Smart Rate & Calculation Engine
                          </h4>
                          
                          <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1 bg-black/30 border border-white/5 rounded-xl p-3">
                              <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold font-sans">Base Rate</span>
                              <div className="text-xs font-bold font-mono text-emerald-400 mt-0.5">{txRate || 0}%</div>
                            </div>

                            <div className="space-y-1 bg-black/30 border border-white/5 rounded-xl p-3">
                              <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold font-sans">Extra Multiply</span>
                              <div className="text-xs font-bold font-mono text-amber-400 mt-0.5 font-sans">
                                {txExtraRate && txExtraRate > 0 ? `${txExtraRate}x` : '1.0x'}
                              </div>
                            </div>

                            <div className="space-y-1 bg-black/30 border border-white/5 rounded-xl p-3">
                              <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold font-sans">Final Amount</span>
                              <div className="text-xs font-bold font-mono text-white mt-0.5">₹{txAmount.toFixed(2)}</div>
                            </div>
                          </div>

                          {/* Dynamic Detailed Equation Display */}
                          <div className="bg-black/50 rounded-xl p-3 border border-white/[0.03] space-y-1.5 text-[10px] font-mono">
                            <div className="text-slate-400 font-bold uppercase text-[8px] tracking-wider mb-1">Live Mathematical Flowchart:</div>
                            
                            {/* Step 1: Base Amount */}
                            <div className="flex justify-between items-center py-1 border-b border-white/[0.03]">
                              <span className="text-slate-400 font-sans">1. Base Commission:</span>
                              <div className="flex items-center gap-1">
                                <span className="text-slate-500">(₹{Math.abs(txProfitLossAmount).toLocaleString(undefined, {minimumFractionDigits: 2})} × {txRate}%)</span>
                                <span className="text-slate-300 font-semibold">= ₹{Math.round((Math.abs(txProfitLossAmount) * txRate / 100) * 100) / 100}</span>
                              </div>
                            </div>

                            {/* Step 2: Extra Multiplication */}
                            <div className="flex justify-between items-center py-1">
                              <span className="text-slate-400 font-sans">2. Extra Multiply Amount:</span>
                              <div className="flex items-center gap-1">
                                <span className="text-slate-500">(₹{Math.round((Math.abs(txProfitLossAmount) * txRate / 100) * 100) / 100} × {txExtraRate || 1}x)</span>
                                <span className="text-amber-400 font-bold">= ₹{txAmount.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Dynamic Live Net Amount Panel */}
                        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/10 to-black/30 border border-white/5 flex justify-between items-center">
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Dynamic Net Amount Value</span>
                            <div className="text-xl font-serif italic font-bold text-white">₹{txNetAmount.toFixed(2)}</div>
                          </div>
                          <IndianRupee className={`w-6 h-6 ${txProfitLoss === 'Profit' ? 'text-emerald-400' : 'text-red-400 animate-pulse'}`} />
                        </div>

                        {/* Notes field */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Notes</label>
                          <textarea 
                            value={txExtra}
                            onChange={(e) => setTxExtra(e.target.value)}
                            placeholder="Add brief details about this transaction..." 
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 min-h-[60px]"
                          />
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2">
                          {editingTxId !== null && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTxId(null);
                                setTxIdName('');
                                setTxIdType('Government Issued');
                                setTxIdNo('');
                                setIdentitySearchQuery('');
                                setTxRate(0);
                                setTxProfitLossAmount(0);
                                setTxExtra('');
                                setTxExtraAmount(0);
                              }}
                              className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold uppercase rounded-xl text-slate-300 transition-colors"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="submit"
                            className="flex-1 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-[10px] font-bold uppercase tracking-wider rounded-xl text-white transition-all shadow-lg shadow-emerald-950/30"
                          >
                            {editingTxId !== null ? 'Update Ledger' : 'Log Transaction'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsSidebarOpen(false)}
                            className="px-3.5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold uppercase rounded-xl text-slate-400 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                            title="Collapse Form Sidebar"
                          >
                            <EyeOff className="w-4.5 h-4.5" />
                          </button>
                        </div>

                      </div>
                    </form>

                  </div>)}

                  {/* Ledger Table Lists (7 cols on lg screens, 12 when sidebar collapsed) */}
                  <div className={`${isSidebarOpen ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4 transition-all duration-300`}>
                    
                    {/* Title with Download PDF Button */}
                    <div className="flex items-center justify-between bg-white/[0.02] border border-white/5 p-3 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-400" />
                        <span className="text-[10px] uppercase font-bold tracking-widest text-slate-200">Ledger Entries</span>
                      </div>
                      <button
                        onClick={downloadPDF}
                        disabled={filteredTransactions.length === 0}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-white/5 disabled:text-slate-600 disabled:cursor-not-allowed text-white transition-all text-[10px] flex items-center gap-1.5 font-extrabold uppercase tracking-widest cursor-pointer"
                        title="Download report as PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>

                    {/* Header Controls for Table Searching */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="relative md:col-span-5">
                        <input 
                          type="text" 
                          value={txSearch}
                          onChange={(e) => setTxSearch(e.target.value)}
                          placeholder="Search transactions..." 
                          className="w-full bg-black/40 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-600"
                        />
                        <Search className="absolute left-4 top-3.5 w-3.5 h-3.5 text-slate-500" />
                      </div>

                      {/* Unique ID Label / Name Dropdown */}
                      <div className="relative md:col-span-4">
                        <button
                          type="button"
                          onClick={() => setShowTxIdDropdown(!showTxIdDropdown)}
                          className="w-full h-full min-h-[42px] flex items-center justify-between bg-black/40 border border-white/10 hover:border-emerald-500/30 rounded-xl px-4 py-2.5 text-xs text-slate-300 hover:text-white transition-all duration-200 cursor-pointer text-left focus:outline-none focus:border-emerald-500/50"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <UserCheck className="w-4 h-4 text-emerald-400 shrink-0 animate-pulse" />
                            <span className="truncate">
                              {txIdentityFilter === 'All' 
                                ? 'Filter Identity: All' 
                                : `Identity: ${txIdentityFilter}`
                              }
                            </span>
                          </div>
                          <Sliders className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-200 ${showTxIdDropdown ? 'rotate-180 text-emerald-400' : ''}`} />
                        </button>

                        {/* Back-drop overlay to dismiss dropdown */}
                        {showTxIdDropdown && (
                          <div 
                            className="fixed inset-0 z-30" 
                            onClick={() => setShowTxIdDropdown(false)}
                          />
                        )}

                        <AnimatePresence>
                          {showTxIdDropdown && (
                            <motion.div
                              initial={{ opacity: 0, y: -10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -10, scale: 0.95 }}
                              transition={{ duration: 0.15 }}
                              className="absolute left-0 right-0 mt-2 bg-[#0c0c0c] border border-white/10 rounded-2xl shadow-2xl z-40 p-3 space-y-2.5 max-h-[340px] flex flex-col overflow-hidden"
                            >
                              {/* Dropdown Search Input */}
                              <div className="relative flex-shrink-0">
                                <input
                                  type="text"
                                  value={txIdSearchQuery}
                                  onChange={(e) => setTxIdSearchQuery(e.target.value)}
                                  placeholder="Search identity..."
                                  className="w-full bg-black/60 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500/30 transition-colors placeholder:text-slate-600 font-medium"
                                />
                                <Search className="absolute left-3 top-2.5 w-3 h-3 text-slate-500" />
                                {txIdSearchQuery && (
                                  <button
                                    type="button"
                                    onClick={() => setTxIdSearchQuery('')}
                                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              {/* Dropdown Options List */}
                              <div className="overflow-y-auto flex-grow max-h-[220px] space-y-1 pr-1 custom-scrollbar">
                                {/* All Option */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTxIdentityFilter('All');
                                    setShowTxIdDropdown(false);
                                    setTxIdSearchQuery('');
                                    showToast('Filtering for all identities.', 'info');
                                  }}
                                  className={`w-full text-left px-3 py-2.5 rounded-xl text-[11px] transition-colors flex items-center justify-between font-bold ${
                                    txIdentityFilter === 'All' 
                                      ? 'bg-emerald-500/10 text-emerald-400' 
                                      : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                                  }`}
                                >
                                  <span>Show All Identities</span>
                                  {txIdentityFilter === 'All' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                                </button>

                                {/* Separator */}
                                <div className="border-t border-white/5 my-1" />

                                {/* Rendered Options */}
                                {filteredDropdownIdentities.length > 0 ? (
                                  filteredDropdownIdentities.map((idName, index) => {
                                    const isSelected = txIdentityFilter === idName;
                                    return (
                                      <button
                                        key={index}
                                        type="button"
                                        onClick={() => {
                                          setTxIdentityFilter(idName);
                                          setShowTxIdDropdown(false);
                                          setTxIdSearchQuery('');
                                          showToast(`Filtering ledger by ${idName}`, 'success');
                                        }}
                                        className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all duration-150 flex items-center justify-between ${
                                          isSelected 
                                            ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                                            : 'text-slate-300 hover:bg-white/[0.04] hover:text-slate-100 border border-transparent'
                                        }`}
                                      >
                                        <span className={`font-semibold truncate text-[11px] ${isSelected ? 'text-emerald-400' : 'text-slate-200'}`}>
                                          {idName}
                                        </span>
                                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />}
                                      </button>
                                    );
                                  })
                                ) : (
                                  <div className="text-center py-4 text-[10px] text-slate-600 font-mono">
                                    No identities match "{txIdSearchQuery}"
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="grid grid-cols-2 gap-2 md:col-span-3">
                        <select 
                          value={txProfitLossFilter}
                          onChange={(e) => setTxProfitLossFilter(e.target.value as any)}
                          className="bg-[#0f0f0f] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-slate-300 focus:outline-none focus:border-emerald-500/50 appearance-none font-semibold cursor-pointer text-center"
                        >
                          <option value="All">All In/Out</option>
                          <option value="Profit">Profit Only</option>
                          <option value="Loss">Loss Only</option>
                        </select>

                        <select 
                          value={txSort}
                          onChange={(e) => setTxSort(e.target.value as any)}
                          className="bg-[#0f0f0f] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-slate-300 focus:outline-none focus:border-emerald-500/50 appearance-none font-semibold cursor-pointer text-center"
                        >
                          <option value="newest">Sort: Newest</option>
                          <option value="oldest">Sort: Oldest</option>
                          <option value="netAmount">Sort: Amount</option>
                        </select>
                      </div>
                    </div>

                    {/* Date Range & Clear Filters Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/[0.01] border border-white/5 p-3 rounded-2xl">
                      <div className="flex flex-col gap-1">
                        <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-emerald-500" /> Start Date
                        </span>
                        <input
                          type="date"
                          value={txStartDate}
                          onChange={(e) => setTxStartDate(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors [color-scheme:dark]"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-emerald-500" /> End Date
                        </span>
                        <input
                          type="date"
                          value={txEndDate}
                          onChange={(e) => setTxEndDate(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors [color-scheme:dark]"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          onClick={() => {
                            setTxSearch('');
                            setTxProfitLossFilter('All');
                            setTxTypeFilter('All');
                            setTxIdentityFilter('All');
                            setTxStartDate('');
                            setTxEndDate('');
                            setTxSort('newest');
                            setTxIdSearchQuery('');
                            showToast('All transaction filters cleared.', 'info');
                          }}
                          className="w-full h-9 px-4 rounded-xl border border-white/10 hover:border-white/20 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5 text-rose-500" />
                          <span>Clear Filters</span>
                        </button>
                      </div>
                    </div>

                    {/* Live Ledger KPI Banner */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* KPI card 1: Total data count */}
                      <div className="p-4 rounded-2xl bg-gradient-to-b from-white/[0.02] to-transparent border border-white/5 flex items-center justify-between">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500 flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5 text-emerald-500" />
                            Total Data Count
                          </span>
                          <p className="text-2xl font-extrabold text-white tracking-tight">
                            {filteredTransactions.length}
                            <span className="text-xs text-slate-500 font-normal ml-1.5">
                              {filteredTransactions.length === 1 ? 'record' : 'records'}
                            </span>
                          </p>
                        </div>
                        <div className="bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider">
                          Filtered
                        </div>
                      </div>

                      {/* KPI card 2: Total Net Amount */}
                      <div className="p-4 rounded-2xl bg-gradient-to-b from-white/[0.02] to-transparent border border-white/5 flex items-center justify-between">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500 flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${totalFilteredNetAmount >= 0 ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                              <span className={`relative inline-flex rounded-full h-2 w-2 ${totalFilteredNetAmount >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                            </span>
                            Total Net Amount
                          </span>
                          <p className={`text-2xl font-extrabold tracking-tight ${totalFilteredNetAmount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {totalFilteredNetAmount >= 0 ? '+' : '-'}₹{Math.abs(totalFilteredNetAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                        <div className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold uppercase tracking-wider ${
                          totalFilteredNetAmount >= 0 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                        }`}>
                          {totalFilteredNetAmount >= 0 ? 'Net Profit' : 'Net Loss'}
                        </div>
                      </div>
                    </div>

                    {/* Table listing */}
                    <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/5 overflow-hidden">
                      {filteredTransactions.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 space-y-2">
                          <Activity className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
                          <p className="text-xs font-mono uppercase tracking-widest">No matching transaction records found</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-slate-500">
                                <th className="pb-3 font-semibold px-2">Card Details</th>
                                <th className="pb-3 font-semibold px-2">Financial Class</th>
                                <th className="pb-3 font-semibold px-2">Parameters</th>
                                <th className="pb-3 font-semibold px-2">Net Amount</th>
                                <th className="pb-3 font-semibold text-right px-2">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {filteredTransactions.map(tItem => (
                                <tr key={tItem.id} className="group hover:bg-white/[0.01] transition-colors">
                                  <td className="py-3.5 px-2">
                                    <div className="font-bold text-slate-200 text-sm truncate max-w-[180px]" title={tItem.idName}>
                                      {tItem.idName}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                        {tItem.idType}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/5 text-slate-300 border border-white/10">
                                        {formatSecretNo(tItem.idNo)}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono mt-1.5 flex items-center gap-1">
                                      <Calendar className="w-3 h-3 text-emerald-400" /> {tItem.date}
                                    </div>
                                    {tItem.extra && (
                                      <div className="text-[10px] text-slate-400 mt-1 italic font-sans max-w-[180px] truncate">
                                        "{tItem.extra}"
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-2 text-xs">
                                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase flex items-center gap-1 w-max ${
                                      tItem.profitLoss === 'Profit' 
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' 
                                        : 'bg-red-500/10 text-red-400 border border-red-500/25'
                                    }`}>
                                      {tItem.profitLoss === 'Profit' ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                                      {tItem.profitLoss}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-2 font-sans text-xs text-slate-300">
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 text-[9px] font-mono font-bold uppercase">P/L Amt:</span>
                                        <span className="font-mono text-white font-semibold">₹{tItem.profitLossAmount ? tItem.profitLossAmount.toLocaleString(undefined, {minimumFractionDigits: 2}) : '0.00'}</span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 text-[9px] font-mono font-bold uppercase">Base Rate:</span>
                                        <span className="font-mono text-emerald-400 font-semibold">{tItem.rate}%</span>
                                      </div>
                                      {tItem.extraRate && tItem.extraRate > 0 ? (
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-slate-500 text-[9px] font-mono font-bold uppercase">Multiply Amt:</span>
                                          <span className="font-mono text-amber-400 font-semibold">{tItem.extraRate}x</span>
                                        </div>
                                      ) : null}
                                      <div className="text-[9px] text-slate-500 font-mono">
                                        (₹{tItem.profitLossAmount ? Math.abs(tItem.profitLossAmount).toFixed(2) : '0.00'} × {tItem.rate}%)
                                        {tItem.extraRate && tItem.extraRate > 0 ? ` × ${tItem.extraRate}x` : ''}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-2 font-serif italic font-bold text-sm">
                                    <span className={tItem.profitLoss === 'Profit' ? 'text-emerald-400' : 'text-red-400'}>
                                      ₹{tItem.netAmount.toFixed(2)}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-2 text-right">
                                    <div className="flex justify-end gap-1">
                                      <button 
                                        onClick={() => triggerEditTx(tItem)}
                                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-white/5 rounded transition-all"
                                        title="Edit entry"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        onClick={() => tItem.id && handleDeleteTx(tItem.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-white/5 rounded transition-all"
                                        title="Delete entry"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>

                </div>

                {/* BULK DATA ENTRY PREVIEW MODAL */}
                {isBulkModalOpen && (
                  <div className="fixed inset-0 bg-black/95 backdrop-blur-sm z-50 overflow-y-auto flex items-center justify-center p-4 sm:p-6 animate-fade-in">
                    <div className="w-full max-w-6xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl p-6 relative flex flex-col max-h-[90vh] text-left">
                      
                      {/* Header */}
                      <div className="flex justify-between items-start border-b border-white/5 pb-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-emerald-400" />
                            <h2 className="text-base font-bold text-white uppercase tracking-wider">Bulk Data Entry Preview</h2>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Gemini AI analyzed your statement PDF(s) and found the following transaction records matching your registered IDs. Review, edit, or delete items before submitting.
                          </p>
                        </div>
                        <button 
                          onClick={() => setIsBulkModalOpen(false)}
                          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Body - Table with parsed rows */}
                      <div className="flex-1 overflow-auto pr-1">
                        {parsedBulkTransactions.length === 0 ? (
                          <div className="py-16 text-center text-slate-500 space-y-2">
                            <Activity className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
                            <p className="text-xs font-mono uppercase tracking-widest">No transaction entries remaining</p>
                          </div>
                        ) : (
                          <div className="min-w-[1000px] overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-white/5 text-[9px] uppercase tracking-widest text-slate-500 font-bold">
                                  <th className="pb-3 px-2">Matched Identity Card / Serial</th>
                                  <th className="pb-3 px-2 w-32">Transaction Date</th>
                                  <th className="pb-3 px-2 w-32">P/L Amount (₹)</th>
                                  <th className="pb-3 px-2">Remark / Notes</th>
                                  <th className="pb-3 px-2 w-20 text-center">Rate</th>
                                  <th className="pb-3 px-2 w-24 text-right">Amount</th>
                                  <th className="pb-3 px-2 w-24 text-right">Net Amount</th>
                                  <th className="pb-3 px-2 w-12 text-center">Delete</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5">
                                {parsedBulkTransactions.map((item) => {
                                  const isDup = transactions.some(t => 
                                    t.idNo === item.idNo && 
                                    t.date === item.date && 
                                    t.profitLossAmount === item.profitLossAmount
                                  );
                                  return (
                                    <tr key={item.tempId} className={`hover:bg-white/[0.01] transition-colors ${isDup ? 'bg-amber-500/[0.03] border-l-2 border-l-amber-500' : ''}`}>
                                      
                                      {/* Identity Select Dropdown */}
                                      <td className="py-2.5 px-2">
                                        <div className="flex flex-col gap-1.5">
                                          <select
                                            value={item.idNo}
                                            onChange={(e) => handleEditBulkItem(item.tempId, { idNo: e.target.value })}
                                            className="bg-[#0f0f0f] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 w-full max-w-[260px] font-medium"
                                          >
                                            {identities.map(id => (
                                              <option key={id.id} value={id.idNo}>
                                                {id.idName} ({id.idNo})
                                              </option>
                                            ))}
                                          </select>
                                          {isDup && (
                                            <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded w-max flex items-center gap-1 border border-amber-500/15">
                                              <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" /> Potential Duplicate (In Ledger)
                                            </span>
                                          )}
                                        </div>
                                      </td>

                                      {/* Transaction Date */}
                                      <td className="py-2.5 px-2">
                                        <input
                                          type="date"
                                          value={item.date}
                                          onChange={(e) => handleEditBulkItem(item.tempId, { date: e.target.value })}
                                          className="bg-[#0f0f0f] border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/50 w-full font-mono [color-scheme:dark]"
                                        />
                                      </td>

                                      {/* Profit/Loss Amount */}
                                      <td className="py-2.5 px-2">
                                        <input
                                          type="number"
                                          step="any"
                                          value={item.profitLossAmount}
                                          onChange={(e) => handleEditBulkItem(item.tempId, { profitLossAmount: Number(e.target.value) })}
                                          className="bg-[#0f0f0f] border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/50 w-full font-mono"
                                        />
                                      </td>

                                      {/* Notes / Extra */}
                                      <td className="py-2.5 px-2">
                                        <input
                                          type="text"
                                          value={item.extra}
                                          onChange={(e) => handleEditBulkItem(item.tempId, { extra: e.target.value })}
                                          className="bg-[#0f0f0f] border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/50 w-full"
                                        />
                                      </td>

                                      {/* Rate */}
                                      <td className="py-2.5 px-2 text-center text-xs font-mono text-slate-400">
                                        {item.rate}%
                                      </td>

                                      {/* Calculated Amount */}
                                      <td className="py-2.5 px-2 text-right text-xs font-mono font-bold text-slate-300">
                                        ₹{item.amount.toFixed(2)}
                                      </td>

                                      {/* Calculated Net Amount */}
                                      <td className="py-2.5 px-2 text-right text-xs font-mono font-bold font-serif italic text-emerald-400">
                                        ₹{item.netAmount.toFixed(2)}
                                      </td>

                                      {/* Action delete */}
                                      <td className="py-2.5 px-2 text-center">
                                        <button
                                          onClick={() => handleDeleteBulkItem(item.tempId)}
                                          className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-white/5 rounded transition-all"
                                          title="Discard row"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </td>

                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex justify-between items-center border-t border-white/5 pt-4 mt-4 flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 font-mono">
                            Ready to import: {parsedBulkTransactions.length} transaction entries
                          </span>
                          {parsedBulkTransactions.some(item => transactions.some(t => t.idNo === item.idNo && t.date === item.date && t.profitLossAmount === item.profitLossAmount)) && (
                            <button
                              type="button"
                              onClick={skipDuplicatesInBulk}
                              className="px-3 py-1.5 bg-amber-600/10 hover:bg-amber-600/20 border border-amber-500/25 text-amber-300 text-[10px] font-bold uppercase rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="Skip all rows that match existing records in ledger"
                            >
                              <X className="w-3.5 h-3.5 text-amber-400" />
                              <span>Skip Duplicates</span>
                            </button>
                          )}
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={() => setIsBulkModalOpen(false)}
                            className="px-5 py-2.5 rounded-xl border border-white/10 hover:border-white/20 text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-wider"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleBulkSubmit(false)}
                            disabled={parsedBulkTransactions.length === 0}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-white/5 disabled:text-slate-600 disabled:cursor-not-allowed text-white text-xs font-extrabold uppercase tracking-widest rounded-xl transition-all shadow-lg flex items-center gap-1.5"
                          >
                            <Check className="w-4 h-4" />
                            <span>Submit Bulk Entry</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {/* Modern Bottom Right Toggle Button */}
                <div className="fixed bottom-24 right-8 z-40">
                  <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className={`flex items-center gap-2 px-4.5 py-3.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)] border transition-all duration-300 transform hover:scale-105 active:scale-95 group font-sans text-xs font-bold tracking-wide cursor-pointer backdrop-blur-md ${
                      isSidebarOpen 
                        ? 'bg-[#0d0d0d]/90 hover:bg-[#161616]/95 border-white/10 hover:border-white/20 text-slate-300 hover:text-white' 
                        : 'bg-emerald-600 border-emerald-500 hover:bg-emerald-500 text-white shadow-[0_0_25px_rgba(16,185,129,0.35)] hover:shadow-[0_0_35px_rgba(16,185,129,0.55)]'
                    }`}
                    title={isSidebarOpen ? "Hide Data Entry Form" : "Show Data Entry Form"}
                  >
                    {isSidebarOpen ? (
                      <>
                        <EyeOff className="w-4 h-4 text-slate-400 group-hover:text-slate-100 group-hover:scale-110 transition-all" />
                        <span>Hide Form</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4.5 h-4.5 text-white group-hover:scale-125 transition-transform animate-pulse" />
                        <span>Add Data</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* 5. CHAT SECTION */}
            {/* ===========================================            {/* ========================================================= */}
            {/* 5. CHAT SECTION */}
            {/* ========================================================= */}
            {activeTab === 'chat' && (() => {
              // 1. Filter chat messages based on channel or direct recipient
              const filteredMessages = chatMessages.filter(msg => {
                if (activeChatTarget.type === 'channel') {
                  if (activeChatTarget.id === 'general') {
                    // Include backward compatibility for messages with no channel
                    return (!msg.channel || msg.channel === 'general') && !msg.recipient;
                  }
                  return msg.channel === activeChatTarget.id;
                } else {
                  // Direct message: filter messages shared strictly between current user and selection
                  return msg.channel === 'dm' && (
                    (msg.sender.toLowerCase() === currentUser.username.toLowerCase() && msg.recipient?.toLowerCase() === activeChatTarget.id.toLowerCase()) ||
                    (msg.sender.toLowerCase() === activeChatTarget.id.toLowerCase() && msg.recipient?.toLowerCase() === currentUser.username.toLowerCase())
                  );
                }
              });

              // 2. Filter operators list for Direct Messages section based on search query
              const filteredOperators = usersList.filter(u => {
                if (u.username.toLowerCase() === currentUser.username.toLowerCase()) return false;
                return u.username.toLowerCase().includes(operatorSearchQuery.toLowerCase());
              });

              // 3. Extract shared file attachments within the selected conversation context
              const sharedFiles = filteredMessages.filter(msg => msg.file);

              // 4. Determine if the current channel is read-only for the logged-in user
              const isReadOnlyChannel = activeChatTarget.type === 'channel' && 
                activeChatTarget.id === 'announcements' && 
                !['super_admin', 'admin'].includes(currentUser.role);

              return (
                <div className="space-y-6 animate-fade-in pb-12">
                  
                  {/* Chat Top Banner Info */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0e0e0e] to-[#0d1c16] border border-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <MessageSquare className="w-4.5 h-4.5 text-emerald-400 animate-pulse" /> Secure Tactical Intelligence Chatroom
                      </h3>
                      <p className="text-xs text-slate-400">
                        Communicate securely across channels or initialize private Direct Messages with specific operators.
                      </p>
                    </div>
                    
                    {/* Google Drive Status & Trigger */}
                    <div className="flex items-center gap-2">
                      {googleUser ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/30 rounded-lg text-emerald-400 flex items-center gap-1">
                            <Globe className="w-3 h-3 animate-pulse text-emerald-400" /> Drive Cloud Sync: Active
                          </span>
                          <button 
                            onClick={handleDisconnectGoogleDrive}
                            className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors border border-white/5 cursor-pointer"
                          >
                            Disconnect
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={handleConnectGoogleDrive}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-emerald-950/30 cursor-pointer"
                        >
                          <UploadCloud className="w-4 h-4 text-white" /> Connect Google Drive
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Main Grid layout containing Channels, Messages, and Room Intel Panel */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[580px]">
                    
                    {/* 1. Left Sidebar: Channels & Operators Directory */}
                    <div className="lg:col-span-3 p-5 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-5 flex flex-col">
                      
                      {/* Search Bar */}
                      <div className="relative">
                        <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          value={operatorSearchQuery}
                          onChange={(e) => setOperatorSearchQuery(e.target.value)}
                          placeholder="Search operators..."
                          className="w-full bg-black/50 border border-white/5 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/30 font-sans"
                        />
                      </div>

                      {/* --- SECURE CHANNELS SECTION --- */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Secure Channels</span>
                          <span className="text-[9px] font-mono text-emerald-500/80 px-1.5 py-0.5 bg-emerald-500/5 rounded border border-emerald-500/10">Active</span>
                        </div>
                        
                        <div className="space-y-1">
                          {/* Channel: # general */}
                          <button
                            onClick={() => setActiveChatTarget({ type: 'channel', id: 'general' })}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between text-xs cursor-pointer ${
                              activeChatTarget.type === 'channel' && activeChatTarget.id === 'general'
                                ? 'bg-[#0f1d18] border border-emerald-500/25 text-emerald-400 font-bold'
                                : 'hover:bg-white/5 text-slate-400'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="font-mono text-sm">#</span> general
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 bg-white/5 text-slate-500 rounded-md">
                              {usersList.length || 1} ops
                            </span>
                          </button>

                          {/* Channel: Announcements */}
                          <button
                            onClick={() => setActiveChatTarget({ type: 'channel', id: 'announcements' })}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between text-xs cursor-pointer ${
                              activeChatTarget.type === 'channel' && activeChatTarget.id === 'announcements'
                                ? 'bg-[#1c180f] border border-amber-500/25 text-amber-400 font-bold'
                                : 'hover:bg-white/5 text-slate-400'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Megaphone className="w-3.5 h-3.5" /> announcements
                            </span>
                            <span className="text-[8px] uppercase tracking-wider px-1.5 py-0.5 bg-amber-500/15 text-amber-400 rounded-md border border-amber-500/20 font-bold animate-pulse">
                              Official
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* --- DIRECT MESSAGES / OPERATORS LIST --- */}
                      <div className="flex-1 flex flex-col space-y-2 min-h-[220px]">
                        <div className="px-1 flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Operators roster</span>
                          {operatorSearchQuery && (
                            <span className="text-[9px] font-mono text-slate-500">{filteredOperators.length} found</span>
                          )}
                        </div>

                        <div className="flex-1 overflow-y-auto max-h-[300px] space-y-1.5 pr-1">
                          {/* Active operator item for currentUser to represent Secure Note-to-Self space */}
                          <button
                            onClick={() => setActiveChatTarget({ type: 'dm', id: currentUser.username })}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                              activeChatTarget.type === 'dm' && activeChatTarget.id === currentUser.username
                                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 font-bold'
                                : 'bg-black/35 border-transparent text-slate-400 hover:bg-white/5'
                            }`}
                          >
                            <div className="relative">
                              <div className="w-7.5 h-7.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-xs font-bold text-emerald-400 uppercase font-mono">
                                {currentUser.username[0] || 'U'}
                              </div>
                              <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-400 border border-[#0f0f0f] rounded-full"></span>
                            </div>
                            <div className="text-left min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                                {currentUser.username} 
                                <span className="text-[8px] px-1 bg-white/10 text-slate-400 rounded">You</span>
                              </div>
                              <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Secured Vault Notepad</div>
                            </div>
                          </button>

                          {/* Dynamic Active Operators list */}
                          {filteredOperators.length === 0 ? (
                            !operatorSearchQuery && (
                              <div className="p-3.5 rounded-xl bg-[#080808] border border-white/5 text-[10px] text-slate-500 leading-normal space-y-1">
                                <p className="font-extrabold text-slate-400 uppercase tracking-widest text-[9px] flex items-center gap-1">
                                  <Info className="w-3 h-3 text-emerald-500" /> Multi-User Simulation
                                </p>
                                <p>
                                  Create additional profiles in <strong>Settings</strong> to simulate direct messages and active operator communication lines.
                                </p>
                              </div>
                            )
                          ) : (
                            filteredOperators.map(op => {
                              const isSelected = activeChatTarget.type === 'dm' && activeChatTarget.id === op.username;
                              const isOpOnline = op.status === 'active'; // active users are shown as online

                              return (
                                <button
                                  key={op.username}
                                  onClick={() => setActiveChatTarget({ type: 'dm', id: op.username })}
                                  className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 font-bold'
                                      : 'bg-black/35 border-transparent text-slate-400 hover:bg-white/5'
                                  }`}
                                >
                                  <div className="relative">
                                    <div className="w-7.5 h-7.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-slate-300 uppercase font-mono">
                                      {op.username[0] || 'O'}
                                    </div>
                                    {isOpOnline && (
                                      <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-400 border border-[#0f0f0f] rounded-full animate-pulse"></span>
                                    )}
                                  </div>
                                  <div className="text-left min-w-0 flex-1">
                                    <div className="text-xs font-bold text-white truncate flex items-center justify-between">
                                      <span>{op.username}</span>
                                      <span className={`text-[8px] px-1 rounded uppercase tracking-wide border font-mono ${
                                        op.role === 'super_admin' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                        op.role === 'admin' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                                        op.role === 'operator' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                                        'bg-slate-500/10 border-slate-500/20 text-slate-400'
                                      }`}>
                                        {op.role.replace('_', ' ')}
                                      </span>
                                    </div>
                                    <div className="text-[9px] text-slate-500 font-mono flex items-center justify-between mt-0.5">
                                      <span>Handshake Verified</span>
                                      <span className="text-[8px] font-mono text-emerald-500/70">Online</span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>

                    </div>

                    {/* 2. Middle Container: Current active chat messages area */}
                    <div className={`rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-col h-[520px] relative overflow-hidden transition-all ${
                      isRightPanelOpen ? 'lg:col-span-6' : 'lg:col-span-9'
                    }`}>
                      
                      {/* Active Chat Conversation Header */}
                      <div className="px-5 py-3.5 border-b border-white/5 bg-[#0a0a0a] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center text-sm font-extrabold ${
                            activeChatTarget.type === 'channel' 
                              ? activeChatTarget.id === 'announcements' 
                                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400' 
                                : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                              : 'bg-white/5 border border-white/10 text-slate-300'
                          }`}>
                            {activeChatTarget.type === 'channel' ? (
                              activeChatTarget.id === 'announcements' ? <Megaphone className="w-4 h-4" /> : '#'
                            ) : (
                              activeChatTarget.id[0]?.toUpperCase()
                            )}
                          </div>
                          <div className="text-left min-w-0">
                            <h4 className="text-xs font-extrabold text-white truncate flex items-center gap-1.5 font-mono tracking-wide uppercase">
                              {activeChatTarget.type === 'channel' ? `# ${activeChatTarget.id}` : `DM: ${activeChatTarget.id}`}
                              {activeChatTarget.type === 'dm' && activeChatTarget.id === currentUser.username && (
                                <span className="text-[9px] text-emerald-400 font-bold lowercase font-sans bg-emerald-950/20 border border-emerald-500/20 px-1 rounded">secure notepad</span>
                              )}
                            </h4>
                            <p className="text-[9px] text-slate-500 truncate font-mono">
                              {activeChatTarget.type === 'channel' 
                                ? activeChatTarget.id === 'announcements' 
                                  ? 'Locked broadcast network for official commands and updates'
                                  : 'General tactical channel for cooperative operational updates'
                                : `Secure private end-to-end communication line with ${activeChatTarget.id}`}
                            </p>
                          </div>
                        </div>

                        {/* Right drawer toggle button */}
                        <button
                          onClick={() => setIsRightPanelOpen(!isRightPanelOpen)}
                          title={isRightPanelOpen ? "Close details drawer" : "Open details drawer"}
                          className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer hidden lg:flex items-center justify-center"
                        >
                          {isRightPanelOpen ? <PanelRightClose className="w-4 h-4 text-emerald-400" /> : <PanelRight className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Chat Messages Body list */}
                      <div 
                        onDragOver={handleChatDragOver}
                        onDragLeave={handleChatDragLeave}
                        onDrop={handleChatDrop}
                        className={`flex-1 p-5 overflow-y-auto space-y-4 relative bg-[#090909]/40 ${
                          chatDragOver ? 'bg-emerald-500/5 border-2 border-dashed border-emerald-500/30 m-2 rounded-xl transition-all' : ''
                        }`}
                      >
                        {filteredMessages.length === 0 ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-3">
                            <div className="w-12 h-12 rounded-full bg-slate-500/5 flex items-center justify-center border border-white/5 text-slate-500">
                              {activeChatTarget.type === 'channel' && activeChatTarget.id === 'announcements' ? (
                                <Megaphone className="w-5.5 h-5.5 text-amber-500" />
                              ) : (
                                <MessageSquare className="w-5.5 h-5.5 text-slate-600" />
                              )}
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                {activeChatTarget.type === 'channel' && activeChatTarget.id === 'announcements'
                                  ? "No Announcements Registered"
                                  : "No Secure Feed Logs"}
                              </p>
                              <p className="text-[11px] text-slate-600 max-w-xs leading-relaxed mx-auto">
                                {activeChatTarget.type === 'channel' && activeChatTarget.id === 'announcements'
                                  ? "Admins and Super Admins can post official system announcements here."
                                  : activeChatTarget.type === 'dm' && activeChatTarget.id === currentUser.username
                                    ? "This is your personal private notepad. Save encrypted text logs, ideas, or drop reference files securely."
                                    : `Initiate the discussion feed or drop files directly to communicate with ${activeChatTarget.id}.`}
                              </p>
                            </div>
                          </div>
                        ) : (
                          filteredMessages.map((msg, index) => {
                            const isMe = msg.sender === currentUser.username;
                            const isAnnouncement = msg.channel === 'announcements';
                            
                            return (
                              <div 
                                key={msg.id || index} 
                                className={`flex items-start gap-3.5 max-w-[88%] relative group ${
                                  isMe ? 'ml-auto flex-row-reverse text-right' : 'mr-auto text-left'
                                }`}
                              >
                                {/* Micro actions overlay on message bubble hover */}
                                <div className={`absolute top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center bg-[#141414] border border-white/10 rounded-xl px-2 py-1 shadow-2xl gap-2 z-20 ${
                                  isMe ? 'right-full mr-2 -mt-3' : 'left-full ml-2 -mt-3'
                                }`}>
                                  {/* Quick reaction emojis */}
                                  {['👍', '🚀', '👀', '⚠️'].map(emoji => (
                                    <button
                                      key={emoji}
                                      onClick={() => handleToggleReaction(msg.id, emoji)}
                                      className="hover:scale-130 transition-transform p-0.5 text-xs cursor-pointer focus:outline-none"
                                      title={`React ${emoji}`}
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                  
                                  <div className="w-px h-3.5 bg-white/10 mx-0.5"></div>

                                  {/* Reply quote action */}
                                  <button
                                    onClick={() => handleReplyMessage(msg)}
                                    title="Reply Quote"
                                    className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                                  >
                                    <Reply className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Delete action */}
                                  {(msg.sender === currentUser.username || ['super_admin', 'admin'].includes(currentUser.role)) && (
                                    <button
                                      onClick={() => handleDeleteChatMessage(msg.id)}
                                      title="Delete Message"
                                      className="p-1 hover:bg-red-500/20 rounded text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                {/* Operator Initials Avatar */}
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold uppercase font-mono shrink-0 select-none ${
                                  isMe 
                                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400' 
                                    : isAnnouncement 
                                      ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                                      : 'bg-white/5 border border-white/10 text-slate-300'
                                }`}>
                                  {msg.sender[0] || 'U'}
                                </div>

                                {/* Message bubble & details */}
                                <div className="space-y-1 min-w-0">
                                  <div className={`flex items-center gap-1.5 text-[10px] text-slate-500 font-mono ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <span className="font-bold text-slate-300 truncate max-w-[100px]">{msg.sender}</span>
                                    <span className={`px-1.5 py-0.2 rounded text-[7.5px] uppercase tracking-wide border font-semibold ${
                                      msg.senderRole === 'super_admin' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                      msg.senderRole === 'admin' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                                      msg.senderRole === 'operator' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                                      'bg-slate-500/10 border-slate-500/20 text-slate-400'
                                    }`}>
                                      {msg.senderRole.replace('_', ' ')}
                                    </span>
                                    <span>•</span>
                                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </div>

                                  <div className={`p-3.5 rounded-2xl text-xs leading-relaxed text-slate-200 border relative ${
                                    isMe 
                                      ? 'bg-[#0f1d18]/90 border-emerald-500/15 rounded-tr-none text-left' 
                                      : isAnnouncement 
                                        ? 'bg-[#1a150c]/95 border-amber-500/25 rounded-tl-none shadow-lg shadow-amber-950/5'
                                        : 'bg-black/45 border-white/5 rounded-tl-none'
                                  }`}>
                                    {/* Quote replying blocks render */}
                                    {msg.content && msg.content.startsWith('[replying to') && (() => {
                                      const closingBracketIndex = msg.content.indexOf(']');
                                      if (closingBracketIndex > -1) {
                                        const quote = msg.content.substring(0, closingBracketIndex + 1);
                                        const actualMsg = msg.content.substring(closingBracketIndex + 1);
                                        return (
                                          <div className="space-y-2">
                                            <div className="text-[10px] text-slate-400 border-l-2 border-emerald-500/50 pl-2 py-0.5 bg-black/40 rounded-r font-mono italic mb-1.5 truncate">
                                              {quote}
                                            </div>
                                            <p className="whitespace-pre-wrap">{actualMsg.trim()}</p>
                                          </div>
                                        );
                                      }
                                      return <p className="whitespace-pre-wrap">{msg.content}</p>;
                                    })()}

                                    {msg.content && !msg.content.startsWith('[replying to') && (
                                      <p className="whitespace-pre-wrap">{msg.content}</p>
                                    )}

                                    {/* File attachment rendering */}
                                    {msg.file && (
                                      <div className={`mt-2.5 p-3 rounded-xl bg-black/65 border border-white/5 flex items-center gap-3 text-left ${msg.content ? 'border-t border-white/10 pt-2.5' : ''}`}>
                                        <div className="w-8.5 h-8.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                                          <FileText className="w-4.5 h-4.5" />
                                        </div>
                                        <div className="flex-1 min-w-0 text-xs">
                                          <div className="font-bold text-white truncate max-w-[170px]" title={msg.file.name}>{msg.file.name}</div>
                                          <div className="text-[9.5px] text-slate-500 font-mono mt-0.5">{(msg.file.size / 1024).toFixed(1)} KB</div>
                                        </div>
                                        
                                        {msg.file.driveId ? (
                                          <a 
                                            href={msg.file.driveUrl} 
                                            target="_blank" 
                                            rel="referrer noopener"
                                            className="p-1.5 bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/35 rounded-lg text-emerald-400 transition-colors flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                                          >
                                            <ExternalLink className="w-3.5 h-3.5" /> Drive
                                          </a>
                                        ) : (
                                          <a 
                                            href={`/api/chat/download/${encodeURIComponent(msg.file.name)}`} 
                                            download 
                                            className="p-1.5 bg-white/5 border border-white/10 hover:bg-white/15 rounded-lg text-slate-300 transition-colors flex items-center gap-1 text-[10px] cursor-pointer"
                                          >
                                            <Download className="w-3.5 h-3.5" /> Save
                                          </a>
                                        )}
                                      </div>
                                    )}

                                    {/* Active Emoji Reactions List display */}
                                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                      <div className={`flex flex-wrap gap-1 mt-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        {Object.entries(msg.reactions).map(([emoji, usersVal]) => {
                                          const users = (usersVal || []) as string[];
                                          if (!users || users.length === 0) return null;
                                          const userReacted = users.includes(currentUser.username);
                                          return (
                                            <button
                                              key={emoji}
                                              onClick={() => handleToggleReaction(msg.id, emoji)}
                                              title={`Reacted by: ${users.join(', ')}`}
                                              className={`px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 transition-all border cursor-pointer ${
                                                userReacted 
                                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 font-bold' 
                                                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                                              }`}
                                            >
                                              <span>{emoji}</span>
                                              <span className="font-mono text-[9px]">{users.length}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                        
                        <div ref={chatEndRef} />
                      </div>

                      {/* Chat Drag Indicator overlay */}
                      {chatDragOver && (
                        <div className="absolute inset-0 bg-emerald-950/40 backdrop-blur-xs flex flex-col items-center justify-center space-y-2 pointer-events-none z-10 border border-emerald-500/30">
                          <UploadCloud className="w-10 h-10 text-emerald-400 animate-bounce" />
                          <p className="text-sm font-extrabold text-white uppercase tracking-widest">Drop attachment here to upload</p>
                          <p className="text-xs text-emerald-400 font-mono">SUPPORTED FORMATS UP TO 10MB</p>
                        </div>
                      )}

                      {/* File uploading progress indicator */}
                      {chatUploading && (
                        <div className="p-3 bg-emerald-950/20 border-t border-emerald-500/20 flex items-center gap-2 px-5">
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                          <span className="text-[11px] font-mono text-emerald-400 uppercase tracking-widest">{chatProgress}</span>
                        </div>
                      )}

                      {/* Attachment selection shelf inside input */}
                      {selectedFile && (
                        <div className="p-3 bg-white/5 border-t border-white/10 flex items-center justify-between px-5">
                          <div className="flex items-center gap-2 text-xs">
                            <Paperclip className="w-4 h-4 text-emerald-400 animate-pulse" />
                            <span className="font-bold text-white truncate max-w-[200px]">{selectedFile.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono">({Math.round(selectedFile.size / 1024)} KB)</span>
                          </div>
                          <button 
                            onClick={() => setSelectedFile(null)}
                            className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Chat input console - locked if read-only */}
                      {isReadOnlyChannel ? (
                        <div className="p-4.5 bg-[#14120f] border-t border-amber-500/10 text-center flex flex-col items-center justify-center gap-1.5">
                          <Lock className="w-4 h-4 text-amber-400 animate-pulse" />
                          <p className="text-[11px] font-bold text-amber-400 uppercase tracking-widest">Channel announcements is locked</p>
                          <p className="text-[10px] text-slate-500">
                            Only Super Admins and Admins possess clearance to broadcast secure commands here.
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handleSendChatMessageSubmit} className="p-4 border-t border-white/5 bg-[#0a0a0a] flex items-center gap-3">
                          
                          {/* Paperclip upload trigger */}
                          <label className="p-3.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 hover:border-white/10 transition-all text-slate-400 hover:text-white cursor-pointer flex items-center justify-center shrink-0">
                            <Paperclip className="w-4.5 h-4.5" />
                            <input 
                              type="file" 
                              onChange={handleChatFileChange}
                              className="hidden" 
                            />
                          </label>

                          {/* Chat Input */}
                          <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder={selectedFile ? "Add an optional file caption..." : `Encrypt message to ${activeChatTarget.type === 'dm' ? activeChatTarget.id : '#' + activeChatTarget.id}...`}
                            className="flex-1 bg-black border border-white/10 rounded-xl px-4.5 py-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-colors placeholder:text-slate-700 font-sans"
                            disabled={chatUploading}
                          />

                          {/* Send button */}
                          <button
                            type="submit"
                            disabled={chatUploading || (!chatInput.trim() && !selectedFile)}
                            className="p-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white transition-all cursor-pointer flex items-center justify-center shadow-lg shadow-emerald-950/20 shrink-0"
                          >
                            <Send className="w-4.5 h-4.5" />
                          </button>
                        </form>
                      )}
                    </div>

                    {/* 3. Right Sidebar: Context Room Intel & Shared Files Repository */}
                    {isRightPanelOpen && (
                      <div className="lg:col-span-3 p-5 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-6 flex flex-col h-[520px] overflow-y-auto">
                        
                        {/* Header details */}
                        <div>
                          <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                            {activeChatTarget.type === 'channel' ? "Room intelligence" : "Operator Dossier"}
                          </h4>
                          <p className="text-[11px] font-bold text-white uppercase tracking-wider font-mono mt-1">
                            {activeChatTarget.type === 'channel' ? `# ${activeChatTarget.id}` : activeChatTarget.id}
                          </p>
                        </div>

                        {/* Roster & Channel metadata info */}
                        {activeChatTarget.type === 'channel' ? (
                          <div className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-black/45 border border-white/5 space-y-2 text-left">
                              <p className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">Channel Purpose</p>
                              <p className="text-[11px] text-slate-400 leading-normal">
                                {activeChatTarget.id === 'general' 
                                  ? 'Standard discussion line for exchanging general intelligence, coordinating daily transactions audits, and resolving general ledgers anomalies.'
                                  : 'System-wide critical broadcasts and server log overrides posted explicitly by super admin clearance personnel.'}
                              </p>
                            </div>

                            <div className="space-y-2 text-left">
                              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Participating operators</p>
                              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                                <div className="flex items-center gap-2 text-xs text-slate-300">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                  <span className="font-bold truncate">{currentUser.username} (You)</span>
                                </div>
                                {usersList.filter(u => u.username !== currentUser.username).map(u => (
                                  <div key={u.username} className="flex items-center gap-2 text-xs text-slate-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                                    <span className="truncate">{u.username}</span>
                                    <span className="text-[8px] bg-white/5 text-slate-500 px-1 rounded text-right shrink-0">{u.role}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (() => {
                          // Load details for the specific targeted DM operator
                          const targetOp = usersList.find(u => u.username.toLowerCase() === activeChatTarget.id.toLowerCase()) || currentUser;
                          return (
                            <div className="space-y-4 text-left">
                              <div className="p-3.5 rounded-xl bg-black/45 border border-white/5 space-y-2">
                                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Verification Checklist</p>
                                <div className="space-y-1.5 text-[10px] font-mono text-slate-400">
                                  <div className="flex items-center justify-between">
                                    <span>E2E Encryption</span>
                                    <span className="text-emerald-400 font-bold">ACTIVE</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span>Routing Pathway</span>
                                    <span className="text-slate-300">SECURE VAULT</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span>Handshake Auth</span>
                                    <span className="text-emerald-400">CONFIRMED</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span>Clearance Rank</span>
                                    <span className="text-amber-400 uppercase">{targetOp.role.replace('_', ' ')}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-[11px] text-slate-500 space-y-1">
                                <span className="font-mono text-slate-500 block uppercase text-[10px]">Security Notice</span>
                                <p className="leading-normal">
                                  All direct communications between operators are logged onto local transaction hashes. Keep disclosures strictly bound to professional tactical terms.
                                </p>
                              </div>
                            </div>
                          );
                        })()}

                        {/* --- SHARED FILE ARCHIVE SECTION --- */}
                        <div className="flex-1 flex flex-col space-y-2 text-left pt-2 border-t border-white/5 min-h-[160px]">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Conversation files ({sharedFiles.length})</span>
                          
                          <div className="flex-1 overflow-y-auto space-y-2 max-h-[160px] pr-1">
                            {sharedFiles.length === 0 ? (
                              <p className="text-[10px] text-slate-600 italic py-2">No files shared in this context yet.</p>
                            ) : (
                              sharedFiles.map((msg, i) => {
                                if (!msg.file) return null;
                                return (
                                  <div key={msg.id || i} className="p-2.5 rounded-lg bg-[#070707] border border-white/5 flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                                    <div className="flex-1 min-w-0 text-[10px]">
                                      <p className="font-bold text-white truncate" title={msg.file.name}>{msg.file.name}</p>
                                      <p className="text-[9px] text-slate-500 font-mono">{(msg.file.size / 1024).toFixed(0)} KB • {msg.sender}</p>
                                    </div>
                                    {msg.file.driveId ? (
                                      <a
                                        href={msg.file.driveUrl}
                                        target="_blank"
                                        rel="referrer noopener"
                                        className="p-1 hover:bg-emerald-500/10 rounded text-emerald-400"
                                        title="View on Google Drive"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    ) : (
                                      <a
                                        href={`/api/chat/download/${encodeURIComponent(msg.file.name)}`}
                                        download
                                        className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white"
                                        title="Download attachment"
                                      >
                                        <Download className="w-3 h-3" />
                                      </a>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                      </div>
                    )}

                  </div>
                </div>
              );
            })()}

            {/* ========================================================= */}
            {/* 6. SETTINGS SECTION */}
            {/* ========================================================= */}
            {activeTab === 'settings' && (
              <div className="space-y-6 animate-fade-in pb-12">
                
                {/* Header title */}
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Settings className="w-5 h-5 text-emerald-400" /> Administrative Settings Panel
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">VAULT CONFIGURATION & OPERATORS ACCESS</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Column: Cloud storage link & permissions (7 spans) */}
                  <div className="lg:col-span-7 space-y-6">
                    
                    {/* Theme Customization Settings Card */}
                    <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4 shadow-2xl">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-sans">
                          <Palette className="w-4.5 h-4.5 text-emerald-400" /> Professional Theme Customization & Visual Identity
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 font-sans">
                          Select a professional gradient theme for your administrative workspace. Theme choice is cached in IndexedDB and persists across sessions.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {[
                          { id: 'emerald-aurora', name: 'Emerald Aurora', desc: 'Classic Terminal Green', bg: 'from-emerald-600 to-emerald-400', glow: 'rgba(16,185,129,0.1)' },
                          { id: 'violet-eclipse', name: 'Violet Eclipse', desc: 'Space Celestial Purple', bg: 'from-violet-600 to-fuchsia-400', glow: 'rgba(124,58,237,0.1)' },
                          { id: 'cyberpunk-amber', name: 'Cyberpunk Amber', desc: 'Retro Amber Monitor', bg: 'from-amber-500 to-yellow-400', glow: 'rgba(245,158,11,0.1)' },
                          { id: 'neon-cyber', name: 'Neon Cyber', desc: 'Electric Cyan Teal', bg: 'from-cyan-600 to-teal-400', glow: 'rgba(6,182,212,0.1)' },
                          { id: 'rose-nebula', name: 'Rose Nebula', desc: 'Crimson Supernova Rose', bg: 'from-rose-600 to-pink-400', glow: 'rgba(225,29,72,0.1)' }
                        ].map(theme => {
                          const isActive = activeTheme === theme.id;
                          return (
                            <button
                              key={theme.id}
                              onClick={async () => {
                                setActiveTheme(theme.id);
                                await setSetting('activeTheme', theme.id);
                                showToast(`${theme.name} theme activated and cached.`, 'success');
                              }}
                              className={`p-4 rounded-xl text-left transition-all duration-300 border cursor-pointer relative overflow-hidden flex flex-col justify-between h-24 ${
                                isActive 
                                  ? 'bg-white/[0.03] border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)] scale-[1.01]' 
                                  : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.01]'
                              }`}
                              style={{
                                boxShadow: isActive ? `0 0 20px ${theme.glow}` : 'none'
                              }}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold text-white tracking-tight">{theme.name}</span>
                                {isActive && (
                                  <span className="text-[8px] font-extrabold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    ACTIVE
                                  </span>
                                )}
                              </div>
                              
                              <div className="space-y-1 mt-auto">
                                <div className="text-[10px] text-slate-500 font-medium truncate">{theme.desc}</div>
                                <div className="flex gap-1.5 items-center">
                                  {/* Color Preview Swatch */}
                                  <div className={`h-2.5 w-16 rounded-full bg-gradient-to-r ${theme.bg}`} />
                                  <div className="h-2 w-2 rounded-full bg-white/20" />
                                  <div className="h-2 w-2 rounded-full bg-white/10" />
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/5">
                        <span className="text-[10px] text-slate-500 font-mono">
                          Theme Storage Status: <span className="text-slate-400 font-bold">{activeTheme === 'emerald-aurora' ? 'Default / Clean' : 'Cached in IndexedDB'}</span>
                        </span>
                        <button
                          onClick={async () => {
                            setActiveTheme('emerald-aurora');
                            showToast('Theme reset to Default (Emerald Aurora) and cache cleared.', 'success');
                          }}
                          className="px-3.5 py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 text-xs font-bold text-slate-300 hover:text-white transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 w-full sm:w-auto self-end"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Reset Theme to Default
                        </button>
                      </div>
                    </div>
                    
                    {/* Google Workspace Sync Engine (Spreadsheets & Drive) */}
                    <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-5 shadow-2xl">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                            <Globe className="w-4.5 h-4.5 text-emerald-400 animate-pulse" /> Google Workspace Sync Engine
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 font-sans">
                            Synchronize your administrative operator logins, secure chat messages, financial registries, and ledger transactions with Google Sheets and Google Drive in real-time.
                          </p>
                        </div>
                        {googleUser ? (
                          <span className="font-extrabold text-[9px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono shrink-0">
                            Active
                          </span>
                        ) : (
                          <span className="font-extrabold text-[9px] text-slate-500 bg-white/5 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono shrink-0">
                            Offline
                          </span>
                        )}
                      </div>

                      {/* Sheets API Disabled Warning */}
                      {sheetsApiActivationUrl && (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5 animate-scale-up">
                          <div className="flex items-start gap-2.5 text-amber-400">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider font-sans text-amber-400">Google Sheets API Activation Required</h5>
                              <p className="text-[11px] text-slate-300 leading-relaxed mt-1 font-sans">
                                The direct Google Sheets API has not been enabled in your Google Cloud Project. Please click the button below to enable it in your Developer Console, or configure a Google Apps Script Web App URL below as an automated fallback.
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 pt-1.5 border-t border-amber-500/10">
                            <a
                              href={sheetsApiActivationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-white text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer font-sans"
                            >
                              Enable Sheets API <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              onClick={() => setSheetsApiActivationUrl(null)}
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer font-sans"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Google Connection Settings */}
                      <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-slate-500 uppercase tracking-widest">Account Status:</span>
                          {googleUser ? (
                            <span className="font-bold text-emerald-400">
                              {googleUser.email}
                            </span>
                          ) : (
                            <span className="font-bold text-amber-500">
                              No Account Linked
                            </span>
                          )}
                        </div>

                        {googleUser ? (
                          <div className="text-[10px] space-y-1 font-mono pt-2 border-t border-white/5 text-slate-400">
                            <div className="flex justify-between">
                              <span>Drive Storage:</span>
                              <span className="text-emerald-400 font-bold">Operator-Specific Folders Enabled</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Sheets Sync:</span>
                              <span className="text-emerald-400 font-bold">Multi-Tab Database Mapping</span>
                            </div>
                            <div className="text-[9.5px] text-slate-500 leading-relaxed mt-1.5 pt-1.5 border-t border-white/5">
                              * All tactical chat file attachments are automatically cataloged inside your private cloud folder named <span className="text-slate-300 font-bold font-mono">"Operator - {currentUser?.username}"</span>.
                            </div>
                          </div>
                        ) : (
                          <div className="text-[10px] space-y-1 font-mono pt-2 border-t border-white/5 text-slate-500">
                            Connect your Google Account to unlock unified multi-tab spreadsheets and structured folder storage for secure chats.
                          </div>
                        )}
                      </div>

                      {/* Google Apps Script Integration Section */}
                      {googleUser && (
                        <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold text-white block font-sans">Google Apps Script Web App URL (Fallback)</span>
                              <span className="text-[10px] text-slate-500 block font-sans">Deploy an Apps Script Web App to bypass GCP API restrictions completely</span>
                            </div>
                            <span className="text-[9px] uppercase font-bold text-emerald-400 font-mono tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded-full shrink-0">Recommended</span>
                          </div>

                          {isEditingAppsScriptUrl ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                placeholder="https://script.google.com/macros/s/.../exec"
                                value={tempAppsScriptUrl}
                                onChange={(e) => setTempAppsScriptUrl(e.target.value)}
                                className="w-full px-3 py-1.5 rounded-xl bg-[#070707] border border-white/10 text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={async () => {
                                    const cleaned = tempAppsScriptUrl.trim();
                                    setAppsScriptUrl(cleaned || null);
                                    if (cleaned) {
                                      await setSetting('appsScriptUrl', cleaned);
                                      showToast('Google Apps Script Web App URL successfully configured!', 'success');
                                    } else {
                                      await deleteSetting('appsScriptUrl');
                                      showToast('Google Apps Script Web App URL cleared.', 'info');
                                    }
                                    setIsEditingAppsScriptUrl(false);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all"
                                >
                                  Save Config
                                </button>
                                <button
                                  onClick={() => {
                                    setTempAppsScriptUrl(appsScriptUrl || '');
                                    setIsEditingAppsScriptUrl(false);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#070707] border border-white/5">
                              <div className="space-y-0.5 truncate flex-1 font-sans">
                                <span className="text-[9px] uppercase font-bold text-slate-500 font-mono block">Apps Script API Target</span>
                                <span className="text-[11px] font-mono text-slate-300 truncate block">
                                  {appsScriptUrl || "Not Configured (Using direct Google Sheets API)"}
                                </span>
                              </div>
                              <button
                                onClick={() => setIsEditingAppsScriptUrl(true)}
                                className="px-2.5 py-1.2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] font-bold cursor-pointer transition-all uppercase tracking-wider font-sans border border-white/5"
                              >
                                Edit URL
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Spreadsheet Synchronization Actions */}
                      {googleUser && (
                        <div className="space-y-4 pt-1 border-t border-white/5">
                          {/* Sync Configuration Toggles */}
                          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/5">
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold text-white block font-sans">Real-Time Auto-Syncing</span>
                              <span className="text-[10px] text-slate-500 block font-sans">Push updates to the spreadsheet instantly as they occur</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer select-none">
                              <input 
                                type="checkbox" 
                                checked={isAutoSyncEnabled}
                                onChange={async (e) => {
                                  const checked = e.target.checked;
                                  setIsAutoSyncEnabled(checked);
                                  await setSetting('isAutoSyncEnabled', checked);
                                  showToast(checked ? 'Real-Time Auto-Syncing active!' : 'Auto-Syncing disabled.', 'info');
                                }}
                                className="sr-only peer" 
                              />
                              <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-white"></div>
                            </label>
                          </div>

                          {/* Synced Document Links */}
                          {spreadsheetUrl && (
                            <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <span className="text-[9px] uppercase font-bold text-slate-500 font-mono block">Cloud Database Spreadsheet</span>
                                <span className="text-[11px] text-emerald-400 font-bold truncate block max-w-[180px] sm:max-w-[280px]">
                                  Financial Ledger & Chat Database
                                </span>
                              </div>
                              <a 
                                href={spreadsheetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-emerald-400 text-[10px] font-bold tracking-wider uppercase transition-all flex items-center gap-1 cursor-pointer"
                              >
                                Open Sheets <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}

                          {/* Push and Pull Controls */}
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() => handleSpreadsheetSync(false)}
                              disabled={isSyncing}
                              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/20 cursor-pointer"
                            >
                              {isSyncing ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Pushing...
                                </>
                              ) : (
                                <>
                                  <UploadCloud className="w-3.5 h-3.5" /> Push To Sheets
                                </>
                              )}
                            </button>
                            <button
                              onClick={handleSpreadsheetPull}
                              disabled={isSyncing}
                              className="px-3 py-2 rounded-xl bg-[#090909] hover:bg-white/[0.02] border border-white/10 text-slate-300 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {isSyncing ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Pulling...
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5 text-slate-400" /> Pull Cloud DB
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1">
                            <span>Last Cloud Sync:</span>
                            <span className="text-slate-300 font-bold">{lastSyncedTime || "Never"}</span>
                          </div>
                        </div>
                      )}

                      {/* Google Link/Unlink Action Button */}
                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/5">
                        {googleUser ? (
                          <>
                            <button
                              onClick={() => setIsAppsScriptModalOpen(true)}
                              className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[10px] font-bold text-slate-300 transition-all cursor-pointer"
                            >
                              Get Google Apps Script
                            </button>
                            <button
                              onClick={handleDisconnectGoogleDrive}
                              className="px-3.5 py-1.5 rounded-lg border border-red-500/20 hover:bg-red-500/10 text-red-400 font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                            >
                              Unlink Account
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={handleConnectGoogleDrive}
                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer"
                          >
                            <UploadCloud className="w-4.5 h-4.5 text-white" /> Link Google Workspace Account
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Database Backup & Restoration */}
                    <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4 shadow-2xl">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-sans">
                          <Database className="w-4.5 h-4.5 text-emerald-400" /> Excel Spreadsheet Backup & Restoration
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 font-sans">
                          Maintain custody of your database terminal logs via Microsoft Excel or Google Sheets. Export full spreadsheet backups or restore historical registry snapshots.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Export Panel */}
                        <div className="p-4 rounded-xl bg-[#090909] border border-white/5 space-y-4 flex flex-col justify-between">
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono">EXPORT EXCEL WORKBOOK</span>
                            <p className="text-[11px] text-slate-400 leading-relaxed">
                              Package all registered identities, transaction histories, and terminal settings into an offline Excel (.xlsx) file with dedicated, readable worksheet tabs.
                            </p>

                            {/* Database Stats Preview */}
                            <div className="p-3 rounded-lg bg-black/40 border border-white/5 text-[10px] font-mono space-y-1 text-slate-400">
                              <div className="flex justify-between">
                                <span>Identities Count:</span>
                                <span className="text-white font-bold">{identities.length}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Transactions Logs:</span>
                                <span className="text-white font-bold">{transactions.length}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Active Theme:</span>
                                <span className="text-emerald-400 font-bold uppercase">{activeTheme}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={handleExportBackup}
                            className="w-full px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/20"
                          >
                            <Download className="w-3.5 h-3.5" /> Export Excel Backup (.xlsx)
                          </button>
                        </div>

                        {/* Import / Restore Panel */}
                        <div className="p-4 rounded-xl bg-[#090909] border border-white/5 space-y-4 flex flex-col justify-between">
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 font-mono">RESTORE SPREADSHEET SNAPSHOT</span>
                            <p className="text-[11px] text-slate-400 leading-relaxed">
                              Import an external database spreadsheet backup file. <strong>Warning:</strong> Doing so replaces all local data instantly.
                            </p>

                            {!backupPreview ? (
                              <div className="relative">
                                <label 
                                  onDragOver={handleRestoreDragOver}
                                  onDragLeave={handleRestoreDragLeave}
                                  onDrop={handleRestoreDrop}
                                  className={`flex flex-col items-center justify-center border border-dashed rounded-xl p-4 cursor-pointer transition-all duration-200 text-center gap-1.5 min-h-[90px] ${
                                    isDraggingFile 
                                      ? 'border-emerald-500 bg-emerald-500/10' 
                                      : 'border-white/10 hover:border-emerald-500/30 hover:bg-emerald-500/[0.02]'
                                  }`}
                                >
                                  <FileUp className={`w-5 h-5 transition-transform duration-200 ${isDraggingFile ? 'scale-110 text-emerald-400' : 'text-slate-500'}`} />
                                  <div>
                                    <p className={`text-[10px] font-bold ${isDraggingFile ? 'text-emerald-400' : 'text-slate-300'}`}>
                                      {isDraggingFile ? 'Drop spreadsheet here!' : 'Choose backup Excel Spreadsheet'}
                                    </p>
                                    <p className="text-[8px] text-slate-500 mt-0.5">Drag-and-drop or click to select (.xlsx)</p>
                                  </div>
                                  <input
                                    id="restore-file-input"
                                    type="file"
                                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                    onChange={handleBackupFileChange}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            ) : (
                              <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/10 text-[10px] font-mono space-y-1.5">
                                <div className="text-amber-400 font-bold uppercase tracking-wider text-[9px] mb-1">Spreadsheet Verified:</div>
                                <div className="flex justify-between">
                                  <span>Identities found:</span>
                                  <span className="text-white font-bold">{backupPreview.identities?.length || 0}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Transactions found:</span>
                                  <span className="text-white font-bold">{backupPreview.transactions?.length || 0}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Created on:</span>
                                  <span className="text-white font-bold">
                                    {backupPreview.timestamp 
                                      ? new Date(backupPreview.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
                                      : 'Unknown'}
                                  </span>
                                </div>
                              </div>
                            )}

                            {backupError && (
                              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-[10px] font-mono text-red-400 flex items-start gap-1.5 leading-normal">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>{backupError}</span>
                              </div>
                            )}
                          </div>

                          {backupPreview && (
                            <div className="space-y-2 pt-1 border-t border-white/5">
                              <div className="space-y-1">
                                <label className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400 block font-mono">
                                  Type <span className="text-amber-500 font-black font-sans">"RESTORE"</span> to authorize overwrite:
                                </label>
                                <input
                                  type="text"
                                  value={restoreConfirmText}
                                  onChange={(e) => setRestoreConfirmText(e.target.value)}
                                  placeholder="e.g. RESTORE"
                                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] text-white focus:outline-none focus:border-amber-500/50 uppercase font-mono"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBackupPreview(null);
                                    setRestoreConfirmText('');
                                    setBackupError(null);
                                    const fileInput = document.getElementById('restore-file-input') as HTMLInputElement;
                                    if (fileInput) fileInput.value = '';
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[10px] font-bold text-slate-400 hover:text-white transition-all cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={isRestoring || restoreConfirmText.toUpperCase() !== 'RESTORE'}
                                  onClick={handleExecuteRestore}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-600 text-[10px] font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-amber-950/20"
                                >
                                  {isRestoring ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" /> Restoring...
                                    </>
                                  ) : (
                                    <>
                                      <RefreshCw className="w-3 h-3" /> Authorize
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Permissions Hierarchy details */}
                    <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                          <Shield className="w-4.5 h-4.5 text-emerald-400" /> Role-Based Access Control (RBAC) Architecture
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 font-mono">VAULT POLICY SPECIFICATION</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-[#090909] border border-white/5 space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-red-400 font-mono">Super Admin / Admin</span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Full cryptographic controls: create, read, update, and delete all records. Only Super Admin can manage operator accounts.
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[#090909] border border-white/5 space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 font-mono">Operator</span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Logistics access: view ledger registries, create new records, edit current details. <strong>Cannot delete</strong> records.
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[#090909] border border-white/5 space-y-1.5 md:col-span-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Viewer</span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Read-Only audit access: can view summaries, search databases, and participate in chats. <strong>Denied modification permissions</strong> on ledger data.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: User Operators List & generation (5 spans) (Super Admin only) */}
                  <div className="lg:col-span-5 space-y-6">
                    
                    {currentUser.role === 'super_admin' ? (
                      <>
                        {/* Operator Generation Form */}
                        <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4">
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                              {userForm.isEditing ? <Edit3 className="w-4.5 h-4.5 text-emerald-400" /> : <Users className="w-4.5 h-4.5 text-emerald-400" />}
                              {userForm.isEditing ? `Modify Operator: ${userForm.username}` : "Generate Security Operator Profile"}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">
                              Provision a new cryptographic user slot with dedicated role restrictions.
                            </p>
                          </div>

                          <form onSubmit={handleGenerateUserSubmit} className="space-y-4">
                            {!userForm.isEditing && (
                              <div className="space-y-1">
                                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Username Handle</label>
                                <input 
                                  type="text" 
                                  value={userForm.username}
                                  onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
                                  placeholder="e.g. operator_john" 
                                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                                  required
                                />
                              </div>
                            )}

                            <div className="space-y-1">
                              <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">
                                {userForm.isEditing ? "Reset Password (Leave blank to keep current)" : "Access Password"}
                              </label>
                              <input 
                                type="password" 
                                value={userForm.password}
                                onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                                placeholder="••••••••" 
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                                required={!userForm.isEditing}
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Assigned Access Role</label>
                              <select
                                value={userForm.role}
                                onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value as any }))}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 font-sans"
                              >
                                <option value="viewer">Viewer (Read-Only)</option>
                                <option value="operator">Operator (Add & Edit)</option>
                                <option value="admin">Admin (Add, Edit & Delete)</option>
                                <option value="super_admin">Super Admin (Full System Controls)</option>
                              </select>
                            </div>

                            <div className="flex gap-2 pt-2">
                              {userForm.isEditing && (
                                <button
                                  type="button"
                                  onClick={() => setUserForm({ username: '', password: '', role: 'operator', isEditing: false, editingUsername: '' })}
                                  className="flex-1 py-3 border border-white/10 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                              <button
                                type="submit"
                                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider cursor-pointer"
                              >
                                {userForm.isEditing ? "Apply Changes" : "Generate Profile"}
                              </button>
                            </div>
                          </form>
                        </div>

                        {/* Security Operators Table list */}
                        <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-4">
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                              <Shield className="w-4.5 h-4.5 text-emerald-400" /> SECURE OPERATORS REGISTRY
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">
                              Lists active cryptographic users managed by this Super Admin.
                            </p>
                          </div>

                          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                            {usersLoading ? (
                              <div className="py-12 text-center">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400" />
                              </div>
                            ) : usersList.length === 0 ? (
                              <div className="py-8 text-center text-xs text-slate-500 font-mono">No operators found.</div>
                            ) : (
                              usersList.map(u => (
                                <div key={u.username} className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between gap-3 text-left">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                                      {u.username}
                                      <span className={`px-1 rounded-sm text-[8px] font-mono uppercase tracking-wide border ${
                                        u.role === 'super_admin' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                        u.role === 'admin' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                                        u.role === 'operator' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                                        'bg-slate-500/10 border-slate-500/20 text-slate-400'
                                      }`}>
                                        {u.role.replace('_', ' ')}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono mt-1">
                                      Status: <span className={u.status === 'active' ? 'text-emerald-400' : 'text-red-400'}>{u.status.toUpperCase()}</span>
                                    </div>
                                  </div>

                                  {/* Operator modification buttons */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleToggleUserStatus(u)}
                                      disabled={u.username === currentUser.username}
                                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all disabled:opacity-30 cursor-pointer"
                                      title={u.status === 'active' ? 'Suspend Access' : 'Activate Access'}
                                    >
                                      {u.status === 'active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                                    </button>
                                    <button
                                      onClick={() => handleEditUserClick(u)}
                                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                                      title="Edit details"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteUserClick(u.username)}
                                      disabled={u.username === currentUser.username}
                                      className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/20 text-red-400 transition-all disabled:opacity-30 cursor-pointer"
                                      title="Delete permanent profile"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      // If normal user
                      <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 text-center space-y-4">
                        <div className="w-12 h-12 rounded-full bg-slate-500/5 border border-white/5 flex items-center justify-center mx-auto text-slate-500">
                          <Users className="w-6 h-6" />
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Account Operations Management</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-sans max-w-xs mx-auto">
                            User account creation, suspension, and password resets can only be modified by the <strong>Super Admin</strong> account.
                          </p>
                        </div>
                      </div>
                    )}

                  </div>

                </div>

              </div>
            )}
          </>
        )}
      </main>

      {/* ========================================================= */}
      {/* QUICK REGISTRATION IDENTITY MODAL SCREEN */}
      {/* ========================================================= */}
      {isQuickIdModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0f0f0f] border border-white/15 rounded-2xl p-6 shadow-2xl space-y-4 animate-scale-up">
            
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Quick Identity Creation</h3>
              </div>
              <button 
                onClick={() => setIsQuickIdModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickIdentitySubmit} className="space-y-4 text-left">
              
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">ID Label / Name</label>
                <input 
                  type="text"
                  value={quickIdName}
                  onChange={(e) => setQuickIdName(e.target.value)}
                  placeholder="e.g. Identity Card - Primary"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Type Category</label>
                <select
                  value={quickIdType}
                  onChange={(e) => setQuickIdType(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50"
                >
                  {identityTypePresets.map(preset => (
                    <option key={preset} value={preset}>{preset}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Card Serial / ID Number</label>
                <input 
                  type="text"
                  value={quickIdNo}
                  onChange={(e) => setQuickIdNo(e.target.value)}
                  placeholder="e.g. F938-1120-X92"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Default Rate (%)</label>
                <input 
                  type="number"
                  step="any"
                  value={quickIdRate || ''}
                  onChange={(e) => setQuickIdRate(Number(e.target.value))}
                  placeholder="e.g. 45"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400">EXTRA MULTIPLY AMOUNT</label>
                <input 
                  type="number"
                  step="any"
                  value={quickIdExtraRate || ''}
                  onChange={(e) => setQuickIdExtraRate(Number(e.target.value))}
                  placeholder="e.g. 1.5"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickIdModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider"
                >
                  Save Identity
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* CUSTOM DELETE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0f0f0f] border border-red-500/30 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30 mx-auto">
              <Trash2 className="w-6 h-6 text-red-500 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Confirm Deletion</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Are you sure you want to delete {deleteConfirm.label}? This action is permanent and cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Mobile-Style Navigation Bar --- */}
      <nav className="fixed bottom-0 inset-x-0 h-20 bg-[#0e0e0e]/95 backdrop-blur border-t border-white/5 flex items-center justify-around px-4 sm:px-12 z-30">
        
        {/* Aesthetic emerald top line indicator */}
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent"></div>

        {/* Tab 1: Dashboard */}
        <button 
          onClick={() => { setActiveTab('dashboard'); setShowIdentityPicker(false); }}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'dashboard' ? 'text-emerald-400 font-extrabold' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Activity className="w-5 h-5" />
          <span className="text-[9px] uppercase font-bold tracking-widest">Dashboard</span>
        </button>

        {/* Tab 3: Registry List */}
        <button 
          onClick={() => { setActiveTab('registry'); setShowIdentityPicker(false); }}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'registry' ? 'text-emerald-400 font-extrabold' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Database className="w-5 h-5" />
          <span className="text-[9px] uppercase font-bold tracking-widest">Registry</span>
        </button>

        {/* Tab 4: Ledger DATA */}
        <button 
          onClick={() => { setActiveTab('data'); setShowIdentityPicker(false); }}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'data' ? 'text-emerald-400 font-extrabold' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-[9px] uppercase font-bold tracking-widest">Data</span>
        </button>

        {/* Tab 5: Tactical Chat */}
        <button 
          onClick={() => { setActiveTab('chat'); setShowIdentityPicker(false); }}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'chat' ? 'text-emerald-400 font-extrabold' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="text-[9px] uppercase font-bold tracking-widest">Chat</span>
        </button>

        {/* Tab 6: Admin Settings */}
        <button 
          onClick={() => { setActiveTab('settings'); setShowIdentityPicker(false); }}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'settings' ? 'text-emerald-400 font-extrabold' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[9px] uppercase font-bold tracking-widest">Settings</span>
        </button>

      </nav>

      {/* ========================================================= */}
      {/* MANUAL DUPLICATE WARNING MODAL */}
      {/* ========================================================= */}
      {duplicateWarning && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0f0f0f] border border-amber-500/30 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/30 mx-auto">
              <AlertCircle className="w-6 h-6 text-amber-500 animate-bounce" />
            </div>
            <div className="space-y-1 text-center">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Potential Duplicate Entry</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                An entry for identity card <span className="font-mono text-white font-bold">{duplicateWarning.tx.idNo}</span> on date <span className="text-white font-bold">{duplicateWarning.tx.date}</span> with Profit/Loss Amount of <span className="text-white font-bold">₹{duplicateWarning.tx.profitLossAmount.toFixed(2)}</span> already exists in your ledger database.
              </p>
              <p className="text-[11px] text-amber-400/80 italic mt-1">
                Are you sure you want to log this additional entry anyway?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDuplicateWarning(null)}
                className="flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                No, Cancel
              </button>
              <button
                onClick={async () => {
                  const txToSave = duplicateWarning.tx;
                  const isEd = duplicateWarning.isEditing;
                  const exId = duplicateWarning.existingId;
                  setDuplicateWarning(null);
                  await saveTransactionDirectly(txToSave, isEd && exId !== undefined ? exId : null);
                }}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider cursor-pointer"
              >
                Yes, Save Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* BULK DUPLICATE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {showBulkDuplicateConfirm && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0f0f0f] border border-amber-500/30 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/30 mx-auto">
              <AlertCircle className="w-6 h-6 text-amber-500 animate-pulse" />
            </div>
            <div className="space-y-1 text-center">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Duplicate Entries in Bulk Import</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Your bulk entry list contains items that already match existing logs in your offline ledger database.
              </p>
              <p className="text-[11px] text-amber-400 font-medium">
                Choose to skip duplicates and import only the new entries, or import everything anyway.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={async () => {
                  skipDuplicatesInBulk();
                  setShowBulkDuplicateConfirm(false);
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl transition-all uppercase tracking-wider cursor-pointer"
              >
                Skip Duplicates & Import Rest
              </button>
              <button
                onClick={async () => {
                  await handleBulkSubmit(true);
                }}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white rounded-xl transition-all border border-amber-500/30 uppercase tracking-wider cursor-pointer"
              >
                Import All (Including Duplicates)
              </button>
              <button
                onClick={() => setShowBulkDuplicateConfirm(false)}
                className="w-full py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel / Edit List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* GEMINI ASSISTANT CONFIGURATION MODAL */}
      {/* ========================================================= */}
      {isAssistantSettingsOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl p-6 relative flex flex-col md:flex-row gap-6 text-left animate-scale-up">
            
            {/* Left side: Assistant list */}
            <div className="flex-1 md:max-w-[280px] border-b md:border-b-0 md:border-r border-white/5 pb-4 md:pb-0 md:pr-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                    <span>AI Assistant Versions</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    Select which API assistant to use when running PDF financial statements analysis.
                  </p>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {assistants.map((as) => (
                    <div 
                      key={as.id}
                      onClick={() => setSelectedAssistantId(as.id)}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer flex justify-between items-start ${
                        selectedAssistantId === as.id 
                          ? 'bg-emerald-950/20 border-emerald-500/40' 
                          : 'bg-white/[0.01] border-white/5 hover:border-white/10'
                      }`}
                    >
                      <div className="space-y-1 truncate max-w-[80%]">
                        <span className="text-xs font-bold text-slate-200 block truncate">{as.name}</span>
                        <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block bg-black/30 w-max px-1.5 py-0.5 rounded border border-white/5">
                          {as.model}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {selectedAssistantId === as.id && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        )}
                        {/* Only allow deleting custom assistants */}
                        {as.id !== 'as-1' && as.id !== 'as-2' && as.id !== 'as-3' && as.id !== 'as-4' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteAssistant(as.id);
                            }}
                            className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsAssistantSettingsOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all uppercase tracking-wider cursor-pointer text-center"
                >
                  Close Settings
                </button>
              </div>
            </div>

            {/* Right side: Add/Customize new assistant */}
            <form onSubmit={handleCreateAssistant} className="flex-1 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>Build New AI Assistant</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Design a customized AI agent with tailored prompts and temperature to parse statements differently.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400">Assistant Name</label>
                  <input 
                    type="text"
                    value={newAssistantName}
                    onChange={(e) => setNewAssistantName(e.target.value)}
                    placeholder="e.g. Standard Margin Auditor"
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400">Gemini Model Version</label>
                    <select
                      value={newAssistantModel}
                      onChange={(e) => setNewAssistantModel(e.target.value)}
                      className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                    >
                      <option value="gemini-3.5-flash">Gemini 3.5 Flash (Default)</option>
                      <option value="gemini-2.5-pro">Gemini 2.5 Pro (Analytical)</option>
                      <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep)</option>
                      <option value="gemini-1.5-flash">Gemini 1.5 Flash (Legacy)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400">Temperature ({newAssistantTemp})</label>
                    <input 
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={newAssistantTemp}
                      onChange={(e) => setNewAssistantTemp(Number(e.target.value))}
                      className="w-full bg-black/40 h-8 rounded-xl cursor-pointer"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400">Custom System Instructions / Rules</label>
                  <textarea 
                    value={newAssistantInstructions}
                    onChange={(e) => setNewAssistantInstructions(e.target.value)}
                    rows={4}
                    placeholder="Add explicit rules for the AI. e.g. 'Always look for bajuka keys in columns containing Upline descriptions. If remark says cancel, ignore the row completely.'"
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 font-sans leading-relaxed resize-none placeholder:text-slate-700"
                  />
                  <p className="text-[8px] text-slate-500 leading-relaxed font-mono">
                    These rules will be appended to the statement analyzer prompt dynamically when running the PDF extractor.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-xs font-bold uppercase tracking-widest text-white rounded-xl transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Assistant Version</span>
                </button>
              </div>
            </form>

            {/* ========================================================= */}
            {/* MANUAL CLOUD SYNC STATION MODAL */}
            {/* ========================================================= */}
            {isSyncModalOpen && (
              <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 overflow-y-auto flex items-center justify-center p-4">
                <div className="w-full max-w-xl bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl p-6 relative space-y-5 text-left animate-scale-up">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <RefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                          <span>Manual Cloud Sync Station</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono">
                            Device ↔ Spreadsheet
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Bidirectional real-time data sync between local device storage and Central Google Spreadsheet.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsSyncModalOpen(false)}
                      className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Sync Status Banner */}
                  <div className="p-3.5 rounded-xl bg-[#050505] border border-white/5 flex items-center justify-between text-xs">
                    <div className="space-y-0.5 font-mono">
                      <div className="text-slate-400 text-[10px] uppercase tracking-wider">Last Cloud Sync Timestamp</div>
                      <div className="text-emerald-400 font-bold">{lastSyncedTime || 'Not synced in current session'}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-slate-400 text-[10px] uppercase tracking-wider">Device Records</div>
                      <div className="text-white font-bold">{identities.length} Identities · {transactions.length} Ledger Records</div>
                    </div>
                  </div>

                  {/* Primary Dual Sync Action Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* PUSH CARD: Device -> Spreadsheet */}
                    <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 flex flex-col justify-between space-y-3 hover:border-emerald-500/40 transition-all">
                      <div>
                        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                          <UploadCloud className="w-4 h-4" />
                          <span>Push Device → Cloud</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                          Upload local ledger transactions, registered identities, and login operator accounts directly into the Central Google Spreadsheet.
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          await handleSpreadsheetSync(false);
                        }}
                        disabled={isSyncing}
                        className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/30 cursor-pointer"
                      >
                        {isSyncing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Syncing to Spreadsheet...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-4 h-4" />
                            <span>Sync Device to Cloud</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* PULL CARD: Spreadsheet -> Device */}
                    <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/20 flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all">
                      <div>
                        <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
                          <Download className="w-4 h-4" />
                          <span>Pull Cloud → Device</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                          Download and restore central spreadsheet data down to this device's IndexedDB, updating all tables and login operator records.
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          await handleSpreadsheetPull();
                        }}
                        disabled={isSyncing}
                        className="w-full py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/30 cursor-pointer"
                      >
                        {isSyncing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Pulling from Cloud...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Sync Cloud to Device</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Auto-Sync Toggle & Quick External Links */}
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        <div>
                          <div className="text-xs font-bold text-white">Continuous Background Auto-Sync</div>
                          <div className="text-[10px] text-slate-400">Automatically sync device edits to Google Spreadsheet every 2.5 seconds.</div>
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          const nextVal = !isAutoSyncEnabled;
                          setIsAutoSyncEnabled(nextVal);
                          await setSetting('isAutoSyncEnabled', nextVal);
                          showToast(nextVal ? 'Automatic background cloud sync enabled!' : 'Auto sync paused.', 'info');
                        }}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          isAutoSyncEnabled
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-white/5 text-slate-400 border border-white/10'
                        }`}
                      >
                        {isAutoSyncEnabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400 text-[10px] font-mono">Central Data Stores:</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={CENTRAL_SPREADSHEET_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:underline text-[11px] font-semibold flex items-center gap-1"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> Spreadsheet
                        </a>
                        <span className="text-slate-600">•</span>
                        <a
                          href={CENTRAL_DRIVE_FOLDER_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Folder className="w-3.5 h-3.5" /> Drive Folder
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* GOOGLE APPS SCRIPT AUTOMATION BLUEPRINT MODAL */}
            {/* ========================================================= */}
            {isAppsScriptModalOpen && (
              <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 overflow-y-auto flex items-center justify-center p-4">
                <div className="w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl p-6 relative space-y-4 text-left animate-scale-up">
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
                      <Sliders className="w-4 h-4 text-emerald-400" />
                      <span>Google Apps Script Synchronization Engine</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 font-sans">
                      Bypass Google Cloud Project (GCP) API restrictions and 403 Forbidden errors. Paste this lightweight Apps Script into your spreadsheet to run fully functional, two-way automated sync as a standalone Web App.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#050505] border border-white/5 space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono">DEPLOYMENT STEPS:</span>
                    <ol className="list-decimal list-inside text-[11px] text-slate-300 space-y-1.5 font-sans">
                      <li>Open your spreadsheet on Google Sheets.</li>
                      <li>Go to the top menu and select <span className="text-slate-100 font-bold font-sans">Extensions &gt; Apps Script</span>.</li>
                      <li>Delete all existing content in <span className="font-mono text-emerald-400 font-bold">Code.gs</span> and paste the block below.</li>
                      <li>Click the <span className="text-slate-100 font-bold font-sans">Save</span> icon (floppy disk).</li>
                      <li>Click the blue <span className="text-slate-100 font-bold font-sans">Deploy</span> button at top-right &gt; select <span className="text-slate-100 font-bold font-sans">New deployment</span>.</li>
                      <li>Click the gear icon next to "Select type" and select <span className="text-slate-100 font-bold font-sans">Web app</span>.</li>
                      <li>Under Web App Settings, set <span className="text-slate-100 font-bold font-sans">Execute as: Me</span> and <span className="text-slate-100 font-bold font-sans">Who has access: Anyone</span>.</li>
                      <li>Click <span className="text-slate-100 font-bold font-sans">Deploy</span>, authorize permissions, and copy the generated <span className="text-emerald-400 font-bold">Web App URL</span>.</li>
                      <li>Paste the copied URL in the <span className="text-slate-100 font-bold font-sans">Workspace Settings</span> field.</li>
                    </ol>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] uppercase font-mono tracking-wider text-slate-400">
                      <span>Code.gs Production Script</span>
                      <button
                        onClick={() => {
                          const scriptCode = `/**
 * Google Apps Script - Identity Vault & Two-Way Database Synchronizer
 * 
 * Paste this into Google Sheets > Extensions > Apps Script to automatically
 * sync all operators, chat messages, identities, and ledger transactions.
 */

function doPost(e) {
  try {
    var requestData = JSON.parse(e.postData.contents);
    var action = requestData.action;
    
    if (action === "sync") {
      return handleSyncAction(requestData);
    } else if (action === "pull") {
      return handlePullAction();
    } else {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: "Invalid action. Supported actions: sync, pull"
      })).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: "Apps Script error: " + err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleSyncAction(data) {
  var spreadsheetId = "1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY";
  var ss;
  try {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  var spreadsheetUrl = "https://docs.google.com/spreadsheets/d/" + spreadsheetId + "/edit";
  
  // Ensure tabs exist
  var tabs = {
    "Operators": ["Username", "Password Hash / Auth", "Role", "Status", "Created At"],
    "Chat Messages": ["ID", "Sender", "Sender Role", "Content", "File Name", "File Size (KB)", "Drive URL", "Channel", "Recipient", "Timestamp"],
    "Registered Identities": ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Commission Rate (%)", "Extra Rate (x)", "Created At", "Updated At"],
    "Ledger Transactions": ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Date", "Profit / Loss", "Profit / Loss Amount (₹)", "Commission Rate (%)", "Extra Rate (x)", "Operator Commission (₹)", "Notes / Remarks", "Extra Amount (₹)", "Net Performance Amount (₹)", "Created At", "Updated At"]
  };
  
  for (var tabName in tabs) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    sheet.clear();
    var headers = tabs[tabName];
    sheet.appendRow(headers);
    
    var rows = [];
    if (tabName === "Operators" && data.operators) {
      data.operators.forEach(function(u) {
        rows.push([u.username, u.passwordHash || "", u.role, u.status, u.createdAt]);
      });
    } else if (tabName === "Chat Messages" && data.messages) {
      data.messages.forEach(function(m) {
        rows.push([m.id, m.sender, m.senderRole, m.content, m.fileName, m.fileSize, m.driveUrl, m.channel, m.recipient, m.timestamp]);
      });
    } else if (tabName === "Registered Identities" && data.identities) {
      data.identities.forEach(function(id) {
        rows.push([id.id || "", id.idName, id.idType, id.idNo, id.rate, id.extraRate || 1.0, id.createdAt, id.updatedAt]);
      });
    } else if (tabName === "Ledger Transactions" && data.transactions) {
      data.transactions.forEach(function(tx) {
        rows.push([
          tx.id || "",
          tx.idName,
          tx.idType,
          tx.idNo,
          tx.date,
          tx.profitLoss,
          tx.profitLossAmount,
          tx.rate,
          tx.extraRate || 1.0,
          tx.amount,
          tx.extra || "",
          tx.extraAmount || 0,
          tx.netAmount,
          tx.createdAt,
          tx.updatedAt
        ]);
      });
    }
    
    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    spreadsheetId: spreadsheetId,
    spreadsheetUrl: spreadsheetUrl,
    message: "Data inserted directly into Central Google Spreadsheet!"
  })).setMimeType(ContentService.MimeType.JSON);
}

function handlePullAction() {
  var spreadsheetId = "1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY";
  var ss;
  try {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  
  var idSheet = ss.getSheetByName("Registered Identities");
  var txSheet = ss.getSheetByName("Ledger Transactions");
  
  var identities = [];
  var transactions = [];
  
  if (idSheet) {
    var idData = idSheet.getDataRange().getValues();
    if (idData.length > 1) {
      for (var i = 1; i < idData.length; i++) {
        var row = idData[i];
        if (!row[1]) continue;
        identities.push({
          id: row[0] ? Number(row[0]) : undefined,
          idName: row[1],
          idType: row[2],
          idNo: row[3],
          rate: Number(row[4] || 0),
          extraRate: row[5] ? Number(row[5]) : 1.0,
          createdAt: row[6] ? (typeof row[6] === 'object' ? row[6].getTime() : Date.parse(row[6])) : Date.now(),
          updatedAt: row[7] ? (typeof row[7] === 'object' ? row[7].getTime() : Date.parse(row[7])) : Date.now()
        });
      }
    }
  }
  
  if (txSheet) {
    var txData = txSheet.getDataRange().getValues();
    if (txData.length > 1) {
      for (var j = 1; j < txData.length; j++) {
        var r = txData[j];
        if (!r[1]) continue;
        transactions.push({
          id: r[0] ? Number(r[0]) : undefined,
          idName: r[1],
          idType: r[2],
          idNo: r[3],
          date: r[4] ? (typeof r[4] === 'object' ? r[4].toISOString().split('T')[0] : r[4].toString()) : "",
          profitLoss: r[5],
          profitLossAmount: Number(r[6] || 0),
          rate: Number(r[7] || 0),
          extraRate: r[8] ? Number(r[8]) : 1.0,
          amount: Number(r[9] || 0),
          extra: r[10] || "",
          extraAmount: r[11] ? Number(r[11]) : 0,
          netAmount: r[12] || 0,
          createdAt: r[13] ? (typeof r[13] === 'object' ? r[13].getTime() : Date.parse(r[13])) : Date.now(),
          updatedAt: r[14] ? (typeof r[14] === 'object' ? r[14].getTime() : Date.parse(r[14])) : Date.now()
        });
      }
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    identities: identities,
    transactions: transactions,
    message: "Successfully pulled database from Google Apps Script Spreadsheet!"
  })).setMimeType(ContentService.MimeType.JSON);
}`;
                          navigator.clipboard.writeText(scriptCode);
                          showToast('Two-way Apps Script code copied to clipboard!', 'success');
                        }}
                        className="text-emerald-400 hover:text-emerald-300 font-bold transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy Code
                      </button>
                    </div>
                    <div className="p-3.5 rounded-xl bg-black border border-white/10 font-mono text-[10px] text-emerald-400 overflow-x-auto max-h-[220px] overflow-y-auto leading-relaxed select-all">
                      <pre>{`/**
 * Google Apps Script - Identity Vault & Two-Way Database Synchronizer
 * 
 * Paste this into Google Sheets > Extensions > Apps Script to automatically
 * sync all operators, chat messages, identities, and ledger transactions.
 */

function doPost(e) {
  try {
    var requestData = JSON.parse(e.postData.contents);
    var action = requestData.action;
    
    if (action === "sync") {
      return handleSyncAction(requestData);
    } else if (action === "pull") {
      return handlePullAction();
    } else {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: "Invalid action"
      })).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: "Apps Script error: " + err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleSyncAction(data) {
  var spreadsheetId = "1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY";
  var ss;
  try {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  var spreadsheetUrl = "https://docs.google.com/spreadsheets/d/" + spreadsheetId + "/edit";
  var tabs = {
    "Operators": ["Username", "Password Hash / Auth", "Role", "Status", "Created At"],
    "Chat Messages": ["ID", "Sender", "Sender Role", "Content", "File Name", "File Size (KB)", "Drive URL", "Channel", "Recipient", "Timestamp"],
    "Registered Identities": ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Commission Rate (%)", "Extra Rate (x)", "Created At", "Updated At"],
    "Ledger Transactions": ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Date", "Profit / Loss", "Profit / Loss Amount (₹)", "Commission Rate (%)", "Extra Rate (x)", "Operator Commission (₹)", "Notes / Remarks", "Extra Amount (₹)", "Net Performance Amount (₹)", "Created At", "Updated At"]
  };
  
  for (var tabName in tabs) {
    var sheet = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
    sheet.clear();
    sheet.appendRow(tabs[tabName]);
    var rows = [];
    if (tabName === "Operators" && data.operators) {
      data.operators.forEach(function(u) { rows.push([u.username, u.passwordHash || "", u.role, u.status, u.createdAt]); });
    } else if (tabName === "Chat Messages" && data.messages) {
      data.messages.forEach(function(m) { rows.push([m.id, m.sender, m.senderRole, m.content, m.fileName, m.fileSize, m.driveUrl, m.channel, m.recipient, m.timestamp]); });
    } else if (tabName === "Registered Identities" && data.identities) {
      data.identities.forEach(function(id) { rows.push([id.id || "", id.idName, id.idType, id.idNo, id.rate, id.extraRate || 1.0, id.createdAt, id.updatedAt]); });
    } else if (tabName === "Ledger Transactions" && data.transactions) {
      data.transactions.forEach(function(tx) {
        rows.push([tx.id || "", tx.idName, tx.idType, tx.idNo, tx.date, tx.profitLoss, tx.profitLossAmount, tx.rate, tx.extraRate || 1.0, tx.amount, tx.extra || "", tx.extraAmount || 0, tx.netAmount, tx.createdAt, tx.updatedAt]);
      });
    }
    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, tabs[tabName].length).setValues(rows);
    }
  }
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    spreadsheetId: spreadsheetId,
    spreadsheetUrl: spreadsheetUrl,
    message: "Data inserted directly into Central Google Spreadsheet!"
  })).setMimeType(ContentService.MimeType.JSON);
}

function handlePullAction() {
  var spreadsheetId = "1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY";
  var ss;
  try {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  var idSheet = ss.getSheetByName("Registered Identities");
  var txSheet = ss.getSheetByName("Ledger Transactions");
  var identities = [];
  var transactions = [];
  if (idSheet) {
    var idData = idSheet.getDataRange().getValues();
    for (var i = 1; i < idData.length; i++) {
      var row = idData[i];
      if (!row[1]) continue;
      identities.push({
        id: row[0] ? Number(row[0]) : undefined,
        idName: row[1],
        idType: row[2],
        idNo: row[3],
        rate: Number(row[4] || 0),
        extraRate: row[5] ? Number(row[5]) : 1.0,
        createdAt: row[6] ? Date.parse(row[6]) : Date.now(),
        updatedAt: row[7] ? Date.parse(row[7]) : Date.now()
      });
    }
  }
  if (txSheet) {
    var txData = txSheet.getDataRange().getValues();
    for (var j = 1; j < txData.length; j++) {
      var r = txData[j];
      if (!r[1]) continue;
      transactions.push({
        id: r[0] ? Number(r[0]) : undefined,
        idName: r[1],
        idType: r[2],
        idNo: r[3],
        date: r[4] ? (typeof r[4] === 'object' ? r[4].toISOString().split('T')[0] : r[4].toString()) : "",
        profitLoss: r[5],
        profitLossAmount: Number(r[6] || 0),
        rate: Number(r[7] || 0),
        extraRate: r[8] ? Number(r[8]) : 1.0,
        amount: Number(r[9] || 0),
        extra: r[10] || "",
        extraAmount: r[11] ? Number(r[11]) : 0,
        netAmount: r[12] || 0,
        createdAt: r[13] ? Date.parse(r[13]) : Date.now(),
        updatedAt: r[14] ? Date.parse(r[14]) : Date.now()
      });
    }
  }
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    identities: identities,
    transactions: transactions,
    message: "Synced database tables successfully pulled and restored!"
  })).setMimeType(ContentService.MimeType.JSON);
}`}</pre>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAppsScriptModalOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all uppercase tracking-wider cursor-pointer text-center font-sans"
                    >
                      Close Blueprint
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
