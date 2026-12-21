import React, { useState, useEffect, useCallback } from 'react';
import {
  HardDrive,
  Mail,
  Table2,
  Search,
  RefreshCw,
  Trash2,
  Send,
  FolderPlus,
  Upload,
  ExternalLink,
  LogOut,
  FileSpreadsheet,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Inbox,
  Plus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useApp } from '../context/AppContext.tsx';
import {
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  clearWorkspaceAccessToken,
  signOutWorkspace,
} from '../lib/workspaceAuth.ts';
import { GoogleSignInButton } from '../components/GoogleSignInButton.tsx';
import { WorkspaceConfirmDialog } from '../components/WorkspaceConfirmDialog.tsx';

type WorkspaceTab = 'drive' | 'gmail' | 'sheets';

interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface GmailMessageSummary {
  id: string;
  threadId?: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  sheets: Array<{ sheetId: number; title: string }>;
}

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  danger?: boolean;
  action: (() => Promise<void>) | null;
}

function formatDriveSize(bytes?: string): string {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function headerValue(headers: Array<{ name: string; value: string }> | undefined, name: string): string {
  if (!headers) return '';
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const WorkspacePage: React.FC = () => {
  const { theme, lang, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('drive');
  const [statusBanner, setStatusBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Confirm Dialog
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    action: null,
  });
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Drive State
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  // Gmail State
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailQuery, setGmailQuery] = useState('');
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');

  // Sheets State
  const [spreadsheets, setSpreadsheets] = useState<DriveFileItem[]>([]);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [selectedSheetMeta, setSelectedSheetMeta] = useState<SheetMetadata | null>(null);
  const [selectedTabName, setSelectedTabName] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [sheetValuesLoading, setSheetValuesLoading] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('Brother Store Catalog Export');

  useEffect(() => {
    updatePageSeo({
      title: 'Google Workspace Hub (Drive, Gmail & Sheets) – Brother Store',
      description: 'Connect your Google account to manage Google Drive backups, Gmail messages, and Google Sheets catalog exports.',
      canonicalPath: '/workspace',
      noindex: true,
    });
  }, [updatePageSeo]);

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleUnauthorized = useCallback((msg?: string) => {
    clearWorkspaceAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(msg || 'Your Google session expired. Please sign in again to continue.');
  }, []);

  const workspaceFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      if (!token) {
        throw new Error('Not signed in to Google Workspace.');
      }
      const headers = new Headers(options.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        handleUnauthorized();
        throw new Error('Session expired (401). Please sign in again.');
      }
      return res;
    },
    [token, handleUnauthorized]
  );

  // --- Google Drive API ---
  const loadDriveFiles = useCallback(
    async (search = '') => {
      if (!token) return;
      setDriveLoading(true);
      setDriveError(null);
      try {
        const trimmed = search.trim();
        const qParts = ['trashed = false'];
        if (trimmed) {
          qParts.push(`name contains '${trimmed.replace(/'/g, "\\'")}'`);
        }
        const params = new URLSearchParams({
          pageSize: '25',
          orderBy: 'modifiedTime desc',
          fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
          q: qParts.join(' and '),
        });
        const res = await workspaceFetch(`https://www.googleapis.com/drive/v3/files?${params}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || 'Failed to load Google Drive files.');
        }
        setDriveFiles(Array.isArray(data.files) ? data.files : []);
      } catch (err: any) {
        setDriveError(err.message || 'Unable to load Drive files.');
      } finally {
        setDriveLoading(false);
      }
    },
    [token, workspaceFetch]
  );

  // --- Gmail API ---
  const loadGmailMessages = useCallback(
    async (q = '') => {
      if (!token) return;
      setGmailLoading(true);
      setGmailError(null);
      try {
        const params = new URLSearchParams({ maxResults: '15' });
        if (q.trim()) params.set('q', q.trim());
        const listRes = await workspaceFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params}`
        );
        const listData = await listRes.json();
        if (!listRes.ok) {
          throw new Error(listData.error?.message || 'Failed to list Gmail messages.');
        }
        const refs: Array<{ id: string }> = Array.isArray(listData.messages)
          ? listData.messages.slice(0, 12)
          : [];
        if (refs.length === 0) {
          setGmailMessages([]);
          return;
        }
        const detailed = await Promise.all(
          refs.map(async (ref) => {
            const msgRes = await workspaceFetch(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${ref.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
            );
            if (!msgRes.ok) return null;
            const msgData = await msgRes.json();
            return {
              id: msgData.id,
              threadId: msgData.threadId,
              subject: headerValue(msgData.payload?.headers, 'Subject') || '(No Subject)',
              from: headerValue(msgData.payload?.headers, 'From') || 'Unknown sender',
              date: headerValue(msgData.payload?.headers, 'Date') || '',
              snippet: msgData.snippet || '',
            } as GmailMessageSummary;
          })
        );
        setGmailMessages(detailed.filter(Boolean) as GmailMessageSummary[]);
      } catch (err: any) {
        setGmailError(err.message || 'Unable to load Gmail messages.');
      } finally {
        setGmailLoading(false);
      }
    },
    [token, workspaceFetch]
  );

  // --- Google Sheets API ---
  const loadSpreadsheets = useCallback(async () => {
    if (!token) return;
    setSheetsLoading(true);
    setSheetsError(null);
    try {
      const params = new URLSearchParams({
        pageSize: '20',
        orderBy: 'modifiedTime desc',
        fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
        q: "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
      });
      const res = await workspaceFetch(`https://www.googleapis.com/drive/v3/files?${params}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to load Google Sheets list.');
      }
      setSpreadsheets(Array.isArray(data.files) ? data.files : []);
    } catch (err: any) {
      setSheetsError(err.message || 'Unable to load spreadsheets.');
    } finally {
      setSheetsLoading(false);
    }
  }, [token, workspaceFetch]);

  const loadSheetValues = useCallback(
    async (spreadsheetId: string, tabTitle: string) => {
      setSheetValuesLoading(true);
      setSheetsError(null);
      try {
        const range = encodeURIComponent(`'${tabTitle.replace(/'/g, "''")}'!A1:H25`);
        const res = await workspaceFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || 'Failed to read sheet values.');
        }
        setSheetRows(Array.isArray(data.values) ? data.values : []);
      } catch (err: any) {
        setSheetsError(err.message || 'Unable to read spreadsheet values.');
      } finally {
        setSheetValuesLoading(false);
      }
    },
    [workspaceFetch]
  );

  const openSpreadsheet = useCallback(
    async (spreadsheetId: string) => {
      setSheetValuesLoading(true);
      setSheetsError(null);
      setSheetRows([]);
      try {
        const res = await workspaceFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title)`
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || 'Failed to inspect spreadsheet metadata.');
        }
        const tabs = (data.sheets || []).map((s: any) => ({
          sheetId: s.properties?.sheetId ?? 0,
          title: s.properties?.title || 'Sheet1',
        }));
        const meta: SheetMetadata = {
          spreadsheetId: data.spreadsheetId,
          title: data.properties?.title || 'Untitled Spreadsheet',
          sheets: tabs,
        };
        setSelectedSheetMeta(meta);
        if (tabs.length > 0) {
          setSelectedTabName(tabs[0].title);
          await loadSheetValues(meta.spreadsheetId, tabs[0].title);
        } else {
          setSelectedTabName('');
        }
      } catch (err: any) {
        setSheetsError(err.message || 'Unable to open spreadsheet.');
      } finally {
        setSheetValuesLoading(false);
      }
    },
    [workspaceFetch, loadSheetValues]
  );

  useEffect(() => {
    if (!token || needsAuth) return;
    if (activeTab === 'drive' && driveFiles.length === 0 && !driveLoading) {
      loadDriveFiles();
    } else if (activeTab === 'gmail' && gmailMessages.length === 0 && !gmailLoading) {
      loadGmailMessages();
    } else if (activeTab === 'sheets' && spreadsheets.length === 0 && !sheetsLoading) {
      loadSpreadsheets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, token, needsAuth]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await signInWithGoogleWorkspace();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
    } catch (err: any) {
      setAuthNotice(
        err?.message || 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutWorkspace();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setGmailMessages([]);
    setSpreadsheets([]);
    setSelectedSheetMeta(null);
    setSheetRows([]);
  };

  const runConfirmedAction = async () => {
    if (!confirmState.action) return;
    setConfirmBusy(true);
    setStatusBanner(null);
    try {
      await confirmState.action();
    } catch (err: any) {
      setStatusBanner({ kind: 'error', text: err?.message || 'Operation failed.' });
    } finally {
      setConfirmBusy(false);
      setConfirmState((prev) => ({ ...prev, open: false, action: null }));
    }
  };

  // --- Confirmed Mutating Actions ---
  const requestCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    setConfirmState({
      open: true,
      title: 'Create folder in Google Drive?',
      description: `A new folder named "${name}" will be created in your Google Drive root.`,
      confirmLabel: 'Create Folder',
      danger: false,
      action: async () => {
        const res = await workspaceFetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            mimeType: 'application/vnd.google-apps.folder',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'Folder creation failed.');
        setNewFolderName('');
        setStatusBanner({ kind: 'success', text: `Created folder "${name}" in Google Drive.` });
        await loadDriveFiles(driveSearch);
      },
    });
  };

  const requestBackupCatalogToDrive = () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const fileName = `brother-store-catalog-${stamp}.json`;
    setConfirmState({
      open: true,
      title: 'Upload catalog backup to Google Drive?',
      description: `This will fetch the current public catalog from Brother Store and upload "${fileName}" to your Google Drive.`,
      confirmLabel: 'Upload Backup',
      danger: false,
      action: async () => {
        const catRes = await fetch('/api/apps?limit=50');
        if (!catRes.ok) throw new Error('Could not fetch catalog data from Brother Store.');
        const catalogJson = await catRes.text();
        const metadata = { name: fileName, mimeType: 'application/json' };
        const boundary = '-------brother_store_boundary_' + Date.now();
        const body =
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
          `${JSON.stringify(metadata)}\r\n` +
          `--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
          `${catalogJson}\r\n--${boundary}--`;
        const upRes = await workspaceFetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
          {
            method: 'POST',
            headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
            body,
          }
        );
        const data = await upRes.json();
        if (!upRes.ok) throw new Error(data.error?.message || 'Upload to Drive failed.');
        setStatusBanner({ kind: 'success', text: `Uploaded "${fileName}" to Google Drive.` });
        await loadDriveFiles(driveSearch);
      },
    });
  };

  const requestDeleteDriveFile = (file: DriveFileItem) => {
    setConfirmState({
      open: true,
      title: 'Delete file from Google Drive?',
      description: `This will permanently delete "${file.name}" from your Google Drive. This action cannot be undone.`,
      details: [file.name, `ID: ${file.id}`],
      confirmLabel: 'Delete File',
      danger: true,
      action: async () => {
        const res = await workspaceFetch(`https://www.googleapis.com/drive/v3/files/${file.id}`, {
          method: 'DELETE',
        });
        if (!res.ok && res.status !== 204) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error?.message || 'Failed to delete file.');
        }
        setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
        setStatusBanner({ kind: 'success', text: `Deleted "${file.name}".` });
      },
    });
  };

  const requestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailTo.trim() || !mailSubject.trim() || !mailBody.trim()) return;
    setConfirmState({
      open: true,
      title: 'Send email via Gmail?',
      description: 'Review the recipient and subject before sending this message from your Gmail account.',
      details: [`To: ${mailTo.trim()}`, `Subject: ${mailSubject.trim()}`],
      confirmLabel: 'Send Email',
      danger: false,
      action: async () => {
        const rawMime = [
          `To: ${mailTo.trim()}`,
          `Subject: ${mailSubject.trim()}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
          '',
          mailBody,
        ].join('\r\n');
        const res = await workspaceFetch(
          'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ raw: toBase64Url(rawMime) }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'Failed to send email.');
        setMailTo('');
        setMailSubject('');
        setMailBody('');
        setStatusBanner({ kind: 'success', text: 'Email sent via Gmail.' });
        await loadGmailMessages(gmailQuery);
      },
    });
  };

  const requestTrashGmailMessage = (msg: GmailMessageSummary) => {
    setConfirmState({
      open: true,
      title: 'Move email to Trash?',
      description: 'This message will be moved to your Gmail Trash folder.',
      details: [`Subject: ${msg.subject}`, `From: ${msg.from}`],
      confirmLabel: 'Move to Trash',
      danger: true,
      action: async () => {
        const res = await workspaceFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/trash`,
          { method: 'POST' }
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error?.message || 'Failed to move message to Trash.');
        }
        setGmailMessages((prev) => prev.filter((m) => m.id !== msg.id));
        setStatusBanner({ kind: 'success', text: `Moved "${msg.subject}" to Trash.` });
      },
    });
  };

  const requestExportCatalogToSheet = () => {
    const title = newSheetTitle.trim() || 'Brother Store Catalog Export';
    setConfirmState({
      open: true,
      title: 'Create Google Sheet with catalog data?',
      description: `A new spreadsheet titled "${title}" will be created in your Google Drive and populated with the current Brother Store app catalog.`,
      confirmLabel: 'Create & Export',
      danger: false,
      action: async () => {
        const appsRes = await fetch('/api/apps?limit=50');
        if (!appsRes.ok) throw new Error('Could not fetch catalog apps.');
        const appsData = await appsRes.json();
        const items: any[] = Array.isArray(appsData.items) ? appsData.items : [];

        const createRes = await workspaceFetch('https://sheets.googleapis.com/v4/spreadsheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            properties: { title },
          }),
        });
        const created = await createRes.json();
        if (!createRes.ok) {
          throw new Error(created.error?.message || 'Failed to create spreadsheet.');
        }
        const spreadsheetId: string = created.spreadsheetId;
        const firstTabTitle: string =
          created.sheets?.[0]?.properties?.title || 'Sheet1';

        const values = [
          ['Name', 'Package Name', 'Type', 'Version', 'Downloads', 'Verified Rating', 'Updated'],
          ...items.map((a) => [
            String(a.name || ''),
            String(a.packageName || ''),
            String(a.appType || ''),
            String(a.latestRelease?.versionName || ''),
            String(a.downloadCount ?? 0),
            a.verifiedRating != null && Number.isFinite(Number(a.verifiedRating))
              ? Number(a.verifiedRating).toFixed(1)
              : 'N/A',
            String(a.updatedAt || '').slice(0, 10),
          ]),
        ];
        const range = encodeURIComponent(`'${firstTabTitle.replace(/'/g, "''")}'!A1`);
        const updateRes = await workspaceFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ values }),
          }
        );
        if (!updateRes.ok) {
          const errData = await updateRes.json().catch(() => ({}));
          throw new Error(errData.error?.message || 'Created spreadsheet, but writing rows failed.');
        }
        setStatusBanner({
          kind: 'success',
          text: `Exported ${items.length} apps to "${title}".`,
        });
        await loadSpreadsheets();
        await openSpreadsheet(spreadsheetId);
      },
    });
  };

  if (isCheckingAuth) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
        <span className={isDark ? 'text-slate-200 text-sm' : 'text-slate-700 text-sm'}>
          Checking Google Workspace connection...
        </span>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
        <div
          className={`rounded-3xl border p-6 sm:p-10 text-center space-y-6 shadow-2xl ${
            isDark
              ? 'bg-[#0B1120]/95 border-violet-500/35 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <HardDrive className="w-6 h-6" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Mail className="w-6 h-6" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Table2 className="w-6 h-6" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display">
              {lang === 'bn'
                ? 'Google Workspace হাব কানেক্ট করুন'
                : 'Connect Google Workspace'}
            </h1>
            <p
              className={`text-sm max-w-xl mx-auto leading-relaxed ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {lang === 'bn'
                ? 'আপনার Google অ্যাকাউন্ট দিয়ে নিরাপদে সাইন ইন করুন যাতে Google Drive ব্যাকআপ, Gmail মেসেজ ম্যানেজমেন্ট এবং Google Sheets ক্যাটালগ এক্সপোর্ট সরাসরি ব্যবহার করতে পারেন।'
                : 'Sign in with Google to access your live Google Drive files, read and send Gmail messages, and inspect or export catalog spreadsheets in Google Sheets.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
            {[
              {
                title: 'Google Drive',
                desc: 'Browse files, create folders, upload catalog JSON backups, and delete files with confirmation.',
                icon: HardDrive,
                color: 'text-blue-400',
              },
              {
                title: 'Gmail',
                desc: 'Read recent inbox emails, send new messages, and move messages to Trash after review.',
                icon: Mail,
                color: 'text-rose-400',
              },
              {
                title: 'Google Sheets',
                desc: 'Open live spreadsheets, inspect actual tabs/rows, and export the Brother Store catalog.',
                icon: Table2,
                color: 'text-emerald-400',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isDark
                      ? 'bg-[#070B16] border-slate-800 text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${item.color}`} />
                  <div className="font-bold text-sm">{item.title}</div>
                  <p className={isDark ? 'text-slate-300 leading-relaxed' : 'text-slate-600 leading-relaxed'}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {authNotice && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs font-medium flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="flex flex-col items-center gap-3 pt-1">
            <GoogleSignInButton
              onClick={handleLogin}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
            />
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Access tokens stay in memory only and are cleared automatically when you sign out.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark
            ? 'bg-[#0B1120]/95 border-violet-500/30 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900 shadow-sm'
        }`}
      >
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold font-display">
            Google Workspace Hub
          </h1>
          <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Connected as <strong className="font-mono">{user?.email || user?.displayName}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors ${
            isDark
              ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'drive' as const, label: 'Google Drive', icon: HardDrive, activeClass: 'bg-blue-600 text-white border-blue-500' },
          { id: 'gmail' as const, label: 'Gmail', icon: Mail, activeClass: 'bg-rose-600 text-white border-rose-500' },
          { id: 'sheets' as const, label: 'Google Sheets', icon: Table2, activeClass: 'bg-emerald-600 text-white border-emerald-500' },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatusBanner(null);
              }}
              className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? tab.activeClass
                  : isDark
                  ? 'bg-[#0B1120] border-slate-800 text-slate-200 hover:border-slate-600'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {statusBanner && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            statusBanner.kind === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
          }`}
        >
          {statusBanner.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* DRIVE TAB */}
      {activeTab === 'drive' && (
        <div
          className={`rounded-2xl border p-4 sm:p-6 space-y-5 ${
            isDark
              ? 'bg-[#0B1120]/95 border-slate-800 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadDriveFiles(driveSearch);
              }}
              className="flex items-center gap-2 flex-1 max-w-lg"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={driveSearch}
                  onChange={(e) => setDriveSearch(e.target.value)}
                  placeholder="Search Drive files..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-blue-400 ${
                    isDark
                      ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                  }`}
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => loadDriveFiles(driveSearch)}
                aria-label="Refresh Drive files"
                className={`p-2 rounded-xl border cursor-pointer ${
                  isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${driveLoading ? 'animate-spin' : ''}`} />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New folder name..."
                className={`px-3 py-2 rounded-xl border text-xs w-44 focus:outline-none focus:border-blue-400 ${
                  isDark
                    ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                }`}
              />
              <button
                type="button"
                disabled={!newFolderName.trim()}
                onClick={requestCreateFolder}
                className="px-3 py-2 rounded-xl border border-blue-500/40 bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Folder</span>
              </button>
              <button
                type="button"
                onClick={requestBackupCatalogToDrive}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Backup Catalog JSON</span>
              </button>
            </div>
          </div>

          {driveError && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center justify-between gap-2">
              <span>{driveError}</span>
              <button
                type="button"
                onClick={() => loadDriveFiles(driveSearch)}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {driveLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-12 rounded-xl animate-pulse ${
                    isDark ? 'bg-slate-800/70' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          ) : driveFiles.length === 0 ? (
            <div className={`text-center py-10 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              No Google Drive files matched your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                    <th className="py-2.5 pr-3">Name</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Modified</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {driveFiles.map((file) => (
                    <tr
                      key={file.id}
                      className={`border-b ${isDark ? 'border-slate-800/70' : 'border-slate-100'}`}
                    >
                      <td className="py-3 pr-3 font-medium max-w-xs truncate">{file.name}</td>
                      <td className={`py-3 px-3 font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {formatDriveSize(file.size)}
                      </td>
                      <td className={`py-3 px-3 font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {file.modifiedTime ? file.modifiedTime.slice(0, 10) : '—'}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-500/30 text-blue-400 hover:bg-blue-500/10 font-bold"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Open</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => requestDeleteDriveFile(file)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* GMAIL TAB */}
      {activeTab === 'gmail' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Inbox */}
          <div
            className={`lg:col-span-7 rounded-2xl border p-4 sm:p-5 space-y-4 ${
              isDark
                ? 'bg-[#0B1120]/95 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Inbox className="w-4 h-4 text-rose-400" />
                <span>Inbox</span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadGmailMessages(gmailQuery);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={gmailQuery}
                  onChange={(e) => setGmailQuery(e.target.value)}
                  placeholder="Filter (e.g. is:unread)"
                  className={`px-3 py-1.5 rounded-lg border text-xs w-40 focus:outline-none focus:border-rose-400 ${
                    isDark
                      ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => loadGmailMessages(gmailQuery)}
                  aria-label="Refresh Gmail"
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${gmailLoading ? 'animate-spin' : ''}`} />
                </button>
              </form>
            </div>

            {gmailError && (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center justify-between gap-2">
                <span>{gmailError}</span>
                <button
                  type="button"
                  onClick={() => loadGmailMessages(gmailQuery)}
                  className="font-bold underline cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {gmailLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`h-16 rounded-xl animate-pulse ${
                      isDark ? 'bg-slate-800/70' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            ) : gmailMessages.length === 0 ? (
              <div className={`text-center py-10 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No emails found for this query.
              </div>
            ) : (
              <div className="space-y-2.5">
                {gmailMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-xl border space-y-1.5 ${
                      isDark
                        ? 'bg-[#070B16] border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{msg.subject}</div>
                        <div className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {msg.from}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => requestTrashGmailMessage(msg)}
                        aria-label="Move to trash"
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {msg.snippet && (
                      <p className={`text-[11px] line-clamp-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {msg.snippet}
                      </p>
                    )}
                    {msg.date && (
                      <div className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {msg.date}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Compose */}
          <form
            onSubmit={requestSendEmail}
            className={`lg:col-span-5 rounded-2xl border p-4 sm:p-5 space-y-3 h-fit ${
              isDark
                ? 'bg-[#0B1120]/95 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <Send className="w-4 h-4 text-emerald-400" />
              <span>Compose Email</span>
            </div>
            <input
              type="email"
              required
              value={mailTo}
              onChange={(e) => setMailTo(e.target.value)}
              placeholder="Recipient email (to@example.com)"
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 ${
                isDark
                  ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                  : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
              }`}
            />
            <input
              type="text"
              required
              value={mailSubject}
              onChange={(e) => setMailSubject(e.target.value)}
              placeholder="Subject"
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 ${
                isDark
                  ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                  : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
              }`}
            />
            <textarea
              required
              rows={6}
              value={mailBody}
              onChange={(e) => setMailBody(e.target.value)}
              placeholder="Write your message..."
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 resize-y ${
                isDark
                  ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                  : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
              }`}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Review &amp; Send Email</span>
            </button>
          </form>
        </div>
      )}

      {/* SHEETS TAB */}
      {activeTab === 'sheets' && (
        <div
          className={`rounded-2xl border p-4 sm:p-6 space-y-5 ${
            isDark
              ? 'bg-[#0B1120]/95 border-slate-800 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Spreadsheets</span>
              <button
                type="button"
                onClick={loadSpreadsheets}
                aria-label="Refresh spreadsheets"
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sheetsLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newSheetTitle}
                onChange={(e) => setNewSheetTitle(e.target.value)}
                placeholder="Spreadsheet title"
                className={`px-3 py-2 rounded-xl border text-xs w-56 focus:outline-none focus:border-emerald-400 ${
                  isDark
                    ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                }`}
              />
              <button
                type="button"
                onClick={requestExportCatalogToSheet}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Export Catalog to New Sheet</span>
              </button>
            </div>
          </div>

          {sheetsError && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center justify-between gap-2">
              <span>{sheetsError}</span>
              <button
                type="button"
                onClick={loadSpreadsheets}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {sheetsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-16 rounded-xl animate-pulse ${
                    isDark ? 'bg-slate-800/70' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          ) : spreadsheets.length === 0 ? (
            <div className={`text-center py-8 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              No Google Sheets found in your Drive yet. Use &ldquo;Export Catalog to New Sheet&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {spreadsheets.map((sheet) => {
                const isSelected = selectedSheetMeta?.spreadsheetId === sheet.id;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => openSpreadsheet(sheet.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : isDark
                        ? 'border-slate-800 bg-[#070B16] hover:border-slate-600'
                        : 'border-slate-200 bg-slate-50 hover:border-emerald-400'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{sheet.name}</div>
                    <div className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Modified {sheet.modifiedTime ? sheet.modifiedTime.slice(0, 10) : '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selectedSheetMeta && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                isDark ? 'bg-[#070B16] border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold">{selectedSheetMeta.title}</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedSheetMeta.sheets.map((tab) => (
                    <button
                      key={tab.sheetId}
                      type="button"
                      onClick={() => {
                        setSelectedTabName(tab.title);
                        loadSheetValues(selectedSheetMeta.spreadsheetId, tab.title);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        selectedTabName === tab.title
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : isDark
                          ? 'border-slate-700 text-slate-300'
                          : 'border-slate-300 text-slate-700'
                      }`}
                    >
                      {tab.title}
                    </button>
                  ))}
                </div>
              </div>

              {sheetValuesLoading ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Loading cells...</span>
                </div>
              ) : sheetRows.length === 0 ? (
                <div className={`py-6 text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  This tab has no data in A1:H25.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <tbody>
                      {sheetRows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={`border-b ${
                            rIdx === 0
                              ? isDark
                                ? 'bg-slate-800/70 font-bold border-slate-700'
                                : 'bg-slate-200/70 font-bold border-slate-300'
                              : isDark
                              ? 'border-slate-800'
                              : 'border-slate-200'
                          }`}
                        >
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-2.5 py-2 whitespace-nowrap max-w-[200px] truncate">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <WorkspaceConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        details={confirmState.details}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        busy={confirmBusy}
        isDark={isDark}
        onConfirm={runConfirmedAction}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false, action: null }))}
      />
    </div>
  );
};

export default WorkspacePage;
