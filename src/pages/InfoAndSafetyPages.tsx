import React, { useState, useEffect } from 'react';
import {
  Terminal,
  CheckCircle2,
  XCircle,
  Play,
  AlertTriangle,
  Server,
  Globe,
  DollarSign,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  HardDrive,
  Cpu,
  Download,
  FileCode2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

// ==========================================
// 1. APK SAFETY & DOWNLOAD INFORMATION (/apk-safety)
// ==========================================
export const ApkSafetyPage: React.FC = () => {
  const { theme, navigate, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title: 'APK Safety, SHA-256 Verification & Split APK Guide – Brother Store',
      description:
        'Learn how Brother Store verifies Android APK signatures, computes server-side SHA-256 checksums, quarantines unscanned uploads, and handles Split APKs (.xapk).',
      canonicalPath: '/apk-safety',
    });
  }, [updatePageSeo]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10 animate-smooth-enter">
      <div className="space-y-3 border-b border-slate-800/70 pb-6">
        <div className="text-xs font-mono uppercase tracking-wider text-emerald-500">
          Application Security &amp; Package Integrity
        </div>
        <h1 className="text-3xl font-bold tracking-tight font-display">
          APK Safety, SHA-256 Verification &amp; Installation Guide
        </h1>
        <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
          Brother Store never claims an APK is safe solely because its filename or checksum is formatted properly. Every package undergoes binary header inspection, manifest verification, and quarantine gating before release.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-apk-hash-verifier'))}
            className="px-5 py-2.5 rounded-xl neon-explore-btn text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Launch Cryptographic APK Signature Verifier</span>
          </button>
        </div>
      </div>

      {/* 4 Core Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            title: '01. Server-Side SHA-256 Cryptographic Digests',
            body: 'When an administrator or authorized publisher uploads a release to private quarantine storage, our backend calculates the 64-character SHA-256 hash directly from the raw binary bytes. You can compare this digest locally before installing.',
            color: 'text-emerald-400',
          },
          {
            title: '02. ZIP Magic-Byte & AndroidManifest Inspection',
            body: 'Uploads are inspected at the byte level for valid ZIP/APK headers (PK\\x03\\x04), presence of AndroidManifest.xml and classes.dex, package identifier matching, and absence of Zip-Slip path traversal sequences (../).',
            color: 'text-cyan-400',
          },
          {
            title: '03. Quarantine-First Malware Scanning Policy',
            body: 'All newly uploaded binaries land in an isolated quarantine path. When VirusTotal v3 or ClamAV is configured, files are scanned automatically. Crucially, Brother Store NEVER marks an unscanned file as malware-free — unscanned uploads display an explicit Unverified Warning banner.',
            color: 'text-violet-400',
          },
          {
            title: '04. Ephemeral Signed Object Storage URLs',
            body: 'Download buttons never expose permanent bucket paths or storage credentials. Clicking download requests a rate-limited, 180-second HMAC/S3 presigned URL bound to that specific release.',
            color: 'text-amber-400',
          },
        ].map((card, i) => (
          <div
            key={i}
            className={`p-6 rounded-2xl border smooth-card space-y-2 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h2 className={`text-base font-bold font-display ${card.color}`}>
              {card.title}
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              {card.body}
            </p>
          </div>
        ))}
      </div>

      {/* Package Formats Comparison: APK vs Split XAPK vs AAB */}
      <section
        className={`p-6 sm:p-8 rounded-2xl border space-y-5 ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-xl font-bold font-display">
          Understanding Android Package Formats (.apk vs .xapk vs .aab)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="py-3 pr-4">Format</th>
                <th className="py-3 px-4">Direct Installable?</th>
                <th className="py-3 pl-4">Required Installation Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              <tr>
                <td className="py-3.5 pr-4 font-mono font-semibold text-emerald-400">
                  Standard APK (.apk)
                </td>
                <td className="py-3.5 px-4 text-emerald-400">
                  Yes (Direct Android PackageInstaller)
                </td>
                <td className="py-3.5 pl-4 text-slate-300">
                  Open the downloaded .apk file on Android 8.0+ and approve &ldquo;Install unknown apps&rdquo; for your browser or file manager.
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 font-mono font-semibold text-cyan-400">
                  Split APK Archive (.xapk / .apks)
                </td>
                <td className="py-3.5 px-4 text-amber-400">
                  Requires Split Installer (SAI)
                </td>
                <td className="py-3.5 pl-4 text-slate-300">
                  Contains modular base.apk + architecture (arm64-v8a) and DPI resource splits. Install using{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/app/speedx-package-inspector')}
                    className="text-emerald-400 underline font-semibold"
                  >
                    Brother Package Inspector
                  </button>{' '}
                  or a standard Split APK Installer.
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 font-mono font-semibold text-red-400">
                  Android App Bundle (.aab)
                </td>
                <td className="py-3.5 px-4 text-red-400 font-semibold">
                  No (Blocked from Direct User Download)
                </td>
                <td className="py-3.5 pl-4 text-slate-300">
                  Publishing format for developer consoles only. Cannot be installed directly on Android devices without conversion via Google’s bundletool.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Command-Line Checksum Verification Guide */}
      <section
        className={`p-6 rounded-2xl border space-y-3 ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-bold font-display">
          <Terminal className="w-4 h-4 text-emerald-500" />
          <span>How to Verify an APK SHA-256 Checksum Locally</span>
        </div>
        <p className="text-xs text-slate-400">
          Compare the output of the command below against the 64-character SHA-256 hash displayed on the Brother Store app details page:
        </p>
        <pre className="p-4 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
{`# Linux / macOS / Termux on Android:
sha256sum brother-package-inspector-v1.9.4.apk

# Windows PowerShell:
Get-FileHash .\\brother-package-inspector-v1.9.4.apk -Algorithm SHA256`}
        </pre>
      </section>
    </div>
  );
};

// ==========================================
// 2. ABOUT US & AUTHORIZED SOURCES (/about)
// ==========================================
export const AboutPage: React.FC = () => {
  const { theme, navigate, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title: 'About Brother Store – Authorized Android Distribution',
      description:
        'Learn about Brother Store’s authorized publisher model, anti-piracy policy, and engineering standards.',
      canonicalPath: '/about',
    });
  }, [updatePageSeo]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-smooth-enter">
      <div className="space-y-3 border-b border-slate-800/70 pb-6">
        <div className="text-xs font-mono uppercase tracking-wider text-emerald-500">
          Institutional Overview
        </div>
        <h1 className="text-3xl font-bold tracking-tight font-display">
          About Brother Store
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          Brother Store is an independent, security-first Android application and game marketplace engineered around verifiable cryptography and explicit publisher authorization.
        </p>
      </div>

      <div
        className={`p-6 rounded-2xl border space-y-4 brand-mesh-surface ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold font-display text-emerald-500">
          Authorized App Sources Policy
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Unlike scraper aggregators, Brother Store strictly prohibits unauthorized scraping, DRM circumvention, or redistribution of paid proprietary software without rights. Every listing in our catalog originates from one of four verified channels:
        </p>
        <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 list-disc pl-5">
          <li>
            <strong>First-Party Brother Store Utilities:</strong> Applications engineered and signed directly by Brother Store (such as Brother Package Inspector and VectorCAD Pro Pocket).
          </li>
          <li>
            <strong>Authorized Administrator Releases:</strong> Audited releases uploaded by verified Brother Store administrators with full distribution provenance.
          </li>
          <li>
            <strong>Partner-Authorized Publishers:</strong> Independent studios and software vendors (such as AetherForge Interactive and Kinetix Audio Systems) who have granted explicit redistribution authorization.
          </li>
          <li>
            <strong>Open-Source &amp; Official Developer Links:</strong> Reproducible open-source Android builds (Apache-2.0 / GPLv3 / MIT) or direct links to the publisher’s official release servers when mirror redistribution rights are reserved.
          </li>
        </ul>
        <div className="pt-3">
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-4 py-2 text-xs font-semibold brand-gradient-bg text-slate-950 rounded-lg hover:opacity-95 transition-opacity"
          >
            Submit Publisher Inquiry or DMCA Notice →
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. CONTACT, DMCA TAKEDOWN & VULNERABILITY REPORTING (/contact)
// ==========================================
export const ContactAndTakedownPage: React.FC = () => {
  const { theme, searchParams, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  const [packageName, setPackageName] = useState(
    searchParams.get('package') || ''
  );
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [requesterOrganization, setRequesterOrganization] = useState('');
  const [requestType, setRequestType] = useState('copyright_dmca');
  const [ownershipProof, setOwnershipProof] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    referenceCode: string;
    message: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    updatePageSeo({
      title: 'Contact, DMCA Takedown & Security Reporting – Brother Store',
      description:
        'Submit copyright takedown requests, publisher authorization inquiries, or security vulnerability disclosures to Brother Store.',
      canonicalPath: '/contact',
    });
  }, [updatePageSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      setResult(null);

      const res = await fetch('/api/takedowns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName,
          requesterName,
          requesterEmail,
          requesterOrganization,
          requestType,
          ownershipProof,
          description,
          goodFaithDeclaration: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }
      setResult({
        referenceCode: data.referenceCode,
        message: data.message,
      });
      setDescription('');
      setOwnershipProof('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-smooth-enter">
      <div className="space-y-2 border-b border-slate-800/70 pb-6">
        <div className="text-xs font-mono uppercase tracking-wider text-emerald-500">
          Compliance, IP Protection &amp; Security Desk
        </div>
        <h1 className="text-3xl font-bold tracking-tight font-display">
          Contact, Copyright Takedown &amp; Security Reporting
        </h1>
        <p className="text-sm text-slate-400">
          Direct Contacts: <span className="font-mono text-emerald-400">dmca@brother.store</span> (Copyright/IP) ·{' '}
          <span className="font-mono text-emerald-400">security@brother.store</span> (PGP Vulnerability Disclosure)
        </p>
      </div>

      {result && (
        <div className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 space-y-2 text-xs">
          <div className="text-sm font-bold text-emerald-400">
            Report Logged in Compliance Queue — Reference: {result.referenceCode}
          </div>
          <p className="text-slate-300">{result.message}</p>
          <p className="text-slate-400 font-mono">
            Administrators can review and action this request immediately in /admin.
          </p>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`p-6 sm:p-8 rounded-2xl border space-y-5 ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold font-display">
          Formal DMCA Takedown / Security Vulnerability Submission
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Report Type *
            </label>
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value)}
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            >
              <option value="copyright_dmca">
                Copyright / DMCA Takedown Notice
              </option>
              <option value="unauthorized_redistribution">
                Unauthorized Package Redistribution
              </option>
              <option value="trademark">Trademark Infringement</option>
              <option value="security_vulnerability">
                APK Security / Malware Report
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Target Android Package Name *
            </label>
            <input
              type="text"
              required
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              placeholder="e.g. com.publisher.appname"
              className={`w-full px-3 py-2 text-xs font-mono rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Your Full Name *
            </label>
            <input
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder="Authorized Representative Name"
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Contact Email *
            </label>
            <input
              type="email"
              required
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              placeholder="legal@organization.com"
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Organization / Publisher Studio
            </label>
            <input
              type="text"
              value={requesterOrganization}
              onChange={(e) => setRequesterOrganization(e.target.value)}
              placeholder="Studio or Rights Holder Ltd."
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Proof of Ownership / Signing Certificate Fingerprint *
            </label>
            <input
              type="text"
              required
              value={ownershipProof}
              onChange={(e) => setOwnershipProof(e.target.value)}
              placeholder="Official repo URL, trademark ID, or APK key SHA-256"
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark
                  ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">
            Detailed Statement &amp; Requested Action *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the copyrighted work, unauthorized redistribution, or security vulnerability in detail..."
            className={`w-full px-3 py-2 text-xs rounded-lg border ${
              isDark
                ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 text-xs font-bold brand-gradient-bg text-slate-950 rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50"
        >
          {submitting
            ? 'Registering Report...'
            : 'Submit Formal Takedown / Security Report'}
        </button>
      </form>
    </div>
  );
};

// ==========================================
// 4. PRIVACY POLICY (/privacy) & TERMS OF SERVICE (/terms)
// ==========================================
export const LegalPage: React.FC<{ mode: 'privacy' | 'terms' }> = ({ mode }) => {
  const { theme, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title:
        mode === 'privacy'
          ? 'Privacy Policy & Download Telemetry Disclosure – Brother Store'
          : 'Terms of Service & Redistribution Policy – Brother Store',
      description:
        mode === 'privacy'
          ? 'Read how Brother Store protects user privacy, hashes IP addresses for abuse prevention, and retains security logs.'
          : 'Terms governing APK downloads, publisher attribution, and DMCA compliance on Brother Store.',
      canonicalPath: mode === 'privacy' ? '/privacy' : '/terms',
    });
  }, [mode, updatePageSeo]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-smooth-enter">
      <div className="space-y-2 border-b border-slate-800/70 pb-6">
        <div className="text-xs font-mono uppercase tracking-wider text-emerald-500">
          Legal &amp; Governance Documentation
        </div>
        <h1 className="text-3xl font-bold tracking-tight font-display">
          {mode === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
        </h1>
        <p className="text-xs text-slate-400 font-mono">
          Effective Date: October 2026 · Jurisdiction: International Compliance
        </p>
      </div>

      {mode === 'privacy' ? (
        <div
          className={`p-6 sm:p-8 rounded-2xl border space-y-5 text-xs sm:text-sm leading-relaxed ${
            isDark
              ? 'bg-[#111726] border-slate-800 text-slate-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <h2 className="text-base font-bold text-emerald-500 font-display">
            1. Minimal Data Collection &amp; Zero Public Account Tracking
          </h2>
          <p>
            Public visitors browsing and downloading packages on Brother Store are never required to create an account or submit personal contact information. We do not embed third-party behavioral advertising trackers.
          </p>

          <h2 className="text-base font-bold text-emerald-500 font-display">
            2. Explicit Disclosure of Server-Side Download Tracking
          </h2>
          <p>
            When you initiate a package download (`POST /api/downloads/session`), our server records a non-personally-identifiable entry in the `download_events` table to increment package download counters and enforce rate limits against automated denial-of-service abuse. Specifically:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>No Raw IP Addresses Stored:</strong> Your network IP address is immediately passed through a salted one-way cryptographic `SHA-256` hash (`ip_hash`) in memory before database insertion.
            </li>
            <li>
              <strong>Data Retention:</strong> Anonymized `download_events` logs are retained for 90 days for security auditing and then aggregated into total counters.
            </li>
          </ul>

          <h2 className="text-base font-bold text-emerald-500 font-display">
            3. Administrator Authentication &amp; Audit Logs
          </h2>
          <p>
            Administrative access to `/admin` uses Google OAuth via Firebase Authentication. Administrative mutations (creating apps, uploading releases, resolving takedowns) are recorded in `audit_logs` with the administrator’s verified email and timestamp for compliance accountability.
          </p>
        </div>
      ) : (
        <div
          className={`p-6 sm:p-8 rounded-2xl border space-y-5 text-xs sm:text-sm leading-relaxed ${
            isDark
              ? 'bg-[#111726] border-slate-800 text-slate-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <h2 className="text-base font-bold text-emerald-500 font-display">
            1. Authorized Redistribution &amp; Intellectual Property
          </h2>
          <p>
            Brother Store hosts only applications owned by Brother Store, uploaded by authorized administrators, permitted under signed partner agreements, or licensed under open-source licenses permitting redistribution. All trademarks and package identifiers remain the property of their respective publishers.
          </p>

          <h2 className="text-base font-bold text-emerald-500 font-display">
            2. Package Verification &amp; Disclaimer of Warranty
          </h2>
          <p>
            Every published package displays its server-computed SHA-256 checksum and scan status. Users are responsible for verifying Android compatibility (`minimum_android_version`) and reviewing warning banners on unverified builds before installation.
          </p>

          <h2 className="text-base font-bold text-emerald-500 font-display">
            3. Prohibited Conduct &amp; Rate Limiting
          </h2>
          <p>
            Automated scraping of download sessions, sharing expired signed storage tokens, or attempting to upload malformed or malicious binaries to administrative endpoints is strictly prohibited and rate-limited.
          </p>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 5. DEPLOYMENT GUIDE & LIVE AUTOMATED TEST SUITE (/deployment)
// ==========================================
export const DeploymentAndTestsPage: React.FC = () => {
  const { theme, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  const [testReport, setTestReport] = useState<any | null>(null);
  const [runningTests, setRunningTests] = useState(false);
  const [autoConfigReport, setAutoConfigReport] = useState<any | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState<string | null>(null);
  const [copiedAllEnv, setCopiedAllEnv] = useState(false);
  const [copiedPublishHtml, setCopiedPublishHtml] = useState(false);
  const [activeDeployTab, setActiveDeployTab] = useState<
    'auto_config' | 'free_hosting' | 'publish_html' | 'runbook' | 'tests'
  >('auto_config');

  useEffect(() => {
    updatePageSeo({
      title: 'Auto Configuration & Free Hosting Guide – Brother Store',
      description:
        'Zero-configuration environment variables, free domain setup (brother.store), free cloud hosting guides, and automated test suite.',
      canonicalPath: '/deployment',
    });
  }, [updatePageSeo]);

  const fetchAutoConfig = async () => {
    try {
      setLoadingConfig(true);
      const res = await fetch('/api/system/auto-config');
      if (res.ok) {
        const data = await res.json();
        setAutoConfigReport(data);
      }
    } finally {
      setLoadingConfig(false);
    }
  };

  const executeTests = async () => {
    try {
      setRunningTests(true);
      const res = await fetch('/api/tests/run');
      const data = await res.json();
      setTestReport(data);
    } finally {
      setRunningTests(false);
    }
  };

  useEffect(() => {
    fetchAutoConfig();
    executeTests();
  }, []);

  const handleCopyEnvString = (key: string, val: string) => {
    navigator.clipboard.writeText(`${key}="${val}"`);
    setCopiedEnv(key);
    setTimeout(() => setCopiedEnv(null), 2000);
  };

  const handleCopyAllEnv = () => {
    if (!autoConfigReport?.envVariables) return;
    const text = autoConfigReport.envVariables
      .map((ev: any) => `${ev.key}="${ev.value}"`)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopiedAllEnv(true);
    setTimeout(() => setCopiedAllEnv(false), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-smooth-enter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Zero-Config Engine &amp; Free Cloud Deployment</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight mt-1 font-display">
            Auto-Configured System, Free Domain &amp; Hosting Guide
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            All server credentials and database states are auto-configured for you. View, copy, or export your configuration and follow our free hosting instructions below.
          </p>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800/60">
        {[
          {
            id: 'auto_config' as const,
            label: '1. Auto-Configured Environment (অটো কনফিগারেশন)',
            icon: Cpu,
          },
          {
            id: 'free_hosting' as const,
            label: '2. Free Hosting & Domain Guide (brother.store পাবলিশ গাইড)',
            icon: Globe,
          },
          {
            id: 'publish_html' as const,
            label: '3. Website Publish HTML File (ওয়েবসাইট পাবলিশ ফাইল)',
            icon: Download,
          },
          {
            id: 'runbook' as const,
            label: '4. Full 10-Step Runbook',
            icon: Server,
          },
          {
            id: 'tests' as const,
            label: '5. Automated Test Suite',
            icon: CheckCircle2,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeDeployTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveDeployTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : isDark
                  ? 'bg-[#111726] border border-slate-800 text-slate-300 hover:text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: AUTO-CONFIGURED VARIABLES & SAVING */}
      {activeDeployTab === 'auto_config' && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border space-y-4 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>Auto-Configured Environment &amp; Secret Variables</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  আপনার কোন কিছু ম্যানুয়ালি বসাতে হবে না। সব এনভায়রনমেন্ট ভেরিয়েবল অটোমেটিক সেটআপ করা হয়েছে। নিচের লিস্ট থেকে সেভ বা কপি করে রাখুন।
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAllEnv}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors inline-flex items-center gap-1.5 shadow-sm"
                >
                  {copiedAllEnv ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>সব ভেরিয়েবল কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy All (.env format)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={fetchAutoConfig}
                  disabled={loadingConfig}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-700 hover:border-emerald-500 text-slate-300 transition-colors"
                >
                  {loadingConfig ? 'Checking...' : 'Refresh'}
                </button>
              </div>
            </div>

            {/* Auto Config Summary Strip */}
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs flex flex-wrap items-center justify-between gap-3 font-mono">
              <div className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold">Engine Status: All Configured &amp; Active</span>
              </div>
              <span className="text-slate-400">
                Security: Protected by HMAC token authentication
              </span>
            </div>

            {/* Variables Table */}
            <div
              className={`rounded-xl border divide-y overflow-hidden ${
                isDark
                  ? 'border-slate-800 divide-slate-800'
                  : 'border-slate-200 divide-slate-200'
              }`}
            >
              {(autoConfigReport?.envVariables || []).map((ev: any) => (
                <div
                  key={ev.key}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-400">{ev.key}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                        {ev.scope}
                      </span>
                    </div>
                    <div className="text-slate-300 truncate max-w-xl">
                      {ev.value}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyEnvString(ev.key, ev.value)}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-400 text-slate-300 text-[11px] inline-flex items-center gap-1 transition-colors shrink-0"
                  >
                    {copiedEnv === ev.key ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FREE 0$ DOMAIN & HOSTING TUTORIAL */}
      {activeDeployTab === 'free_hosting' && (
        <div className="space-y-8">
          {/* Bengali Introduction Card */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-4 brand-mesh-surface ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <Globe className="w-4 h-4" />
              <span>১০০% ফ্রি হোস্টিং ও ডোমেইন গাইড (Zero Cost Publishing)</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">
              কোনো টাকা খরচ ছাড়া কিভাবে brother.store ওয়েবসাইট লাইভ পাবলিশ করবেন?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              আপনার তৈরি করা এই পূর্ণাঙ্গ Android APK মার্কেটপ্লেসটি (Node.js/Express + React Vite + Persistent Git JSON CMS) আপনি বিশ্বের যেকোনো প্রান্ত থেকে লাইভ করতে পারবেন সম্পূর্ণ ফ্রিতে।
            </p>
          </div>

          {/* Section 1: Domain Options (brother.store) */}
          <section
            className={`p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-lg font-bold font-display flex items-center gap-2 text-emerald-400">
              <Globe className="w-5 h-5" />
              <span>১. brother.store ডোমেইন কিভাবে পাবেন?</span>
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <p>
                <strong>ক) সরাসরি brother.store বা কাস্টম TLD ডোমেইন:</strong><br />
                ইন্টারনেটের শীর্ষ ডোমেইন (TLD যেমন: `.store`, `.com`, `.org`, `.net`) সাধারণত রেজিস্টার করতে হয় (যেমন Namecheap, Cloudflare, বা Hostinger-এ প্রায় $১-$৩/বছর অফার চলে, বিশেষ করে `.store` ডোমেইন মাত্র $১-এ পাওয়া যায়)।
              </p>
              <p>
                <strong>খ) ১০০% ফ্রিতে ডোমেইন / হোস্টনেম পাওয়ার উপায়:</strong><br />
                যদি আপনি কোনো টাকা বা ক্রেডিট কার্ড খরচ করতে না চান, তবে আপনি সম্পূর্ণ ফ্রিতে নিচের সুন্দর সাব-ডোমেইনগুলো সরাসরি নিতে পারেন:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 font-mono text-xs text-slate-300">
                <li><strong className="text-emerald-400">brother-store.onrender.com</strong> (Render.com থেকে আজীবন ফ্রি)</li>
                <li><strong className="text-emerald-400">brother-store.vercel.app</strong> (Vercel থেকে লাইফটাইম ফ্রি)</li>
                <li><strong className="text-emerald-400">brother.duckdns.org</strong> (DuckDNS.org থেকে সম্পুর্ণ ফ্রি কাস্টম ডোমেইন)</li>
                <li><strong className="text-emerald-400">brother-store.pages.dev</strong> (Cloudflare Pages থেকে আনলিমিটেড ব্যান্ডউইথ সহ ফ্রি)</li>
              </ul>
            </div>
          </section>

          {/* Section 2: Recommended Free Platforms */}
          <section
            className={`p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-lg font-bold font-display flex items-center gap-2 text-cyan-400">
              <Server className="w-5 h-5" />
              <span>২. সেরা ৩টি ফ্রি হোস্টিং প্ল্যাটফর্ম (যেখানে ফুলস্ট্যাক চালানো যাবে)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  title: 'Render.com (সবচেয়ে সহজ)',
                  badge: '১০০% ফ্রি',
                  color: 'border-emerald-500/40',
                  steps: [
                    '১. github.com-এ আপনার কোড পুশ করুন।',
                    '২. render.com-এ ফ্রি একাউন্ট খুলে "New Web Service" চাপুন।',
                    '৩. Build Command: `npm install && npm run build`',
                    '৪. Start Command: `npm start`',
                    '৫. ব্যাস! আপনার অ্যাপ https://brother-store.onrender.com এ লাইভ হয়ে যাবে।',
                  ],
                },
                {
                  title: 'Railway.app',
                  badge: 'ফ্রি স্টার্টার $৫ ক্রেডিট',
                  color: 'border-cyan-500/40',
                  steps: [
                    '১. railway.app এ গিটহাব দিয়ে লগইন করুন।',
                    '২. "New Project" -> "Deploy from GitHub repo" দিন।',
                    '৩. Railway স্বয়ংক্রিয়ভাবে Node.js সনাক্ত করে লাইভ করে দেবে।',
                    '৪. সেটিংস থেকে কাস্টম ডোমেইন `brother.store` যোগ করুন।',
                  ],
                },
                {
                  title: 'Vercel / Cloudflare + Render Backend',
                  badge: 'দ্রুততম গ্লোবাল সিডিএন',
                  color: 'border-violet-500/40',
                  steps: [
                    '১. ফ্রন্টএন্ড Vercel-এ ডিপ্লয় করুন (খুব ফাস্ট)।',
                    '২. সার্ভার ব্যাকএন্ড Render-এ হোস্ট করুন।',
                    '৩. সম্পূর্ণ ফ্রি SSL সার্টিফিকেট যুক্ত হবে।',
                  ],
                },
              ].map((plat, idx) => (
                <div
                  key={idx}
                  className={`p-5 rounded-xl border space-y-3 ${plat.color} ${
                    isDark ? 'bg-[#0B0F17]' : 'bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm font-display">{plat.title}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400">
                      {plat.badge}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {plat.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Connecting Custom Domain */}
          <section
            className={`p-6 rounded-2xl border space-y-4 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-lg font-bold font-display flex items-center gap-2 text-amber-400">
              <Globe className="w-5 h-5" />
              <span>৩. ডোমেইন যোগ করার ৩টি সহজ স্টেপ (DNS Setup)</span>
            </h3>
            <div className="text-xs sm:text-sm text-slate-300 space-y-2 leading-relaxed">
              <p>
                আপনি যখন <strong>brother.store</strong> ডোমেইন কিনবেন (বা ফ্রি DuckDNS নেবেন), তখন হোস্টিং প্রোভাইডারের সাথে নিচের রেকর্ডগুলো যোগ করবেন:
              </p>
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B0F17] font-mono text-xs space-y-1 text-slate-300">
                <div>Type: <strong>CNAME</strong> | Name: <strong>@</strong> বা <strong>www</strong> | Value: <strong>brother-store.onrender.com</strong></div>
                <div>TTL: <strong>Auto</strong> | Proxy: <strong>Proxied (Cloudflare)</strong></div>
              </div>
              <p>
                DNS আপডেট হতে মাত্র ২ থেকে ৫ মিনিট সময় নেয়। এর পর আপনার পুরো মার্কেটপ্লেস সরাসরি <strong>https://brother.store</strong> এ চালু হয়ে যাবে!
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: STANDALONE WEBSITE PUBLISH HTML FILE */}
      {activeDeployTab === 'publish_html' && (
        <div className="space-y-6">
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-5 brand-mesh-surface ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <FileCode2 className="w-4 h-4" />
                  <span>Standalone Single-File Production Web Bundle</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  Website Publish HTML File (ওয়েবসাইট পাবলিশ ফাইল)
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  আপনার সম্পূর্ণ Brother Store ওয়েবসাইটটির একটি একক স্বয়ংসম্পূর্ণ প্রোডাকশন রেডি HTML ফাইল তৈরি করা হয়েছে। এটি ডাউনলোড করে আপনি বিশ্বের যেকোনো ওয়েব হোস্টিংয়ে সরাসরি পাবলিশ করতে পারবেন।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="/download/publish.html"
                  download="brother-store-publish.html"
                  className="px-4 py-2.5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download publish.html</span>
                </a>
                <a
                  href="/publish.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald-400 transition-colors"
                >
                  <span>Live Preview</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/system/publish-html');
                      if (res.ok) {
                        const htmlText = await res.text();
                        navigator.clipboard.writeText(htmlText);
                        setCopiedPublishHtml(true);
                        setTimeout(() => setCopiedPublishHtml(false), 2500);
                      }
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-500/40 text-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-500/10 transition-colors"
                >
                  {copiedPublishHtml ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>HTML কোড কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Full HTML Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick How-To Instructions */}
            <div className="p-5 rounded-xl border border-slate-800 bg-[#0B0F17] space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="font-semibold text-emerald-400 font-mono text-[11px] uppercase tracking-wider">
                💡 এই HTML ফাইলটি দিয়ে কিভাবে ওয়েবসাইট পাবলিশ করবেন?
              </div>
              <ul className="space-y-2 list-disc pl-5">
                <li>
                  <strong>GitHub Pages (সম্পূর্ণ ফ্রি):</strong> আপনার গিটহাব অ্যাকাউন্টে একটি রিপোজিটরি বানিয়ে এই <code className="text-emerald-400 font-mono">publish.html</code> ফাইলটিকে <code className="text-emerald-400 font-mono">index.html</code> নামে আপলোড করুন এবং Settings → Pages থেকে মেইন ব্রাঞ্চ সিলেক্ট করে সেভ করুন।
                </li>
                <li>
                  <strong>Netlify বা Cloudflare Pages:</strong> Netlify.com এ ফ্রি অ্যাকাউন্ট খুলে ফাইলটি সরাসরি ড্র্যাগ অ্যান্ড ড্রপ (Drag & Drop) করলেই সাথে সাথে আপনার ওয়েবসাইট লাইভ হয়ে যাবে!
                </li>
                <li>
                  <strong>যেকোনো cPanel / Web Hosting:</strong> আপনার হোস্টিংয়ের <code className="text-emerald-400 font-mono">public_html</code> ফোল্ডারে এই ফাইলটি আপলোড করে রিনেম করে <code className="text-emerald-400 font-mono">index.html</code> দিয়ে সেভ করুন।
                </li>
                <li>
                  <strong>ডোমেইন brother.store কানেক্ট:</strong> হোস্টিং প্রোভাইডারের Custom Domain সেকশনে <code className="text-emerald-400 font-mono">brother.store</code> বসিয়ে CNAME রেকর্ড অ্যাড করলেই আপনার কাস্টম ডোমেইনে ওয়েবসাইট চালু হয়ে যাবে!
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUTOMATED TEST SUITE */}
      {activeDeployTab === 'tests' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-500">
                Continuous Verification &amp; QA
              </div>
              <h2 className="text-2xl font-bold tracking-tight mt-1 font-display">
                Live Automated Integration Test Suite
              </h2>
            </div>
            <button
              type="button"
              disabled={runningTests}
              onClick={executeTests}
              className="px-4 py-2.5 text-xs font-bold brand-gradient-bg text-slate-950 rounded-lg hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {runningTests ? 'Running Test Suite...' : 'Re-Run All Tests'}
              </span>
            </button>
          </div>

          {testReport && (
            <div
              className={`rounded-2xl border overflow-hidden ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="p-4 sm:px-6 border-b border-slate-800/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-semibold text-emerald-400">
                    {testReport.summary?.passed || 0} /{' '}
                    {testReport.summary?.total || 0} Passing
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-xs font-mono text-slate-400">
                    Total Duration: {testReport.summary?.totalDurationMs || 0} ms
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  Executed at {new Date(testReport.executedAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="divide-y divide-slate-800/60">
                {(testReport.results || []).map((test: any) => (
                  <div
                    key={test.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {test.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                        <span className="font-mono text-emerald-400 font-semibold">
                          {test.id}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-slate-200">
                          {test.name}
                        </span>
                      </div>
                      <div className="text-slate-400 font-mono pl-6">
                        {test.assertionDetail}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-slate-400 shrink-0 pl-6 sm:pl-0">
                      {test.durationMs} ms
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: COMPLETE 10-STEP RUNBOOK */}
      {activeDeployTab === 'runbook' && (
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-emerald-500" />
            <h2 className="text-2xl font-bold font-display">
              Production Deployment &amp; Operations Guide (10-Step Runbook)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
            {
              step: '1. Frontend & Backend Hosting',
              body: 'Deploy as a unified Node.js 22+ container on Google Cloud Run, AWS ECS, or Render. Build frontend assets via `npm run build` and start the production Express + static asset server with `npm start` (`node --import tsx server.ts`) listening on `0.0.0.0:3000`.',
            },
            {
              step: '2. PostgreSQL Database Creation',
              body: 'Provision a managed PostgreSQL 15+ instance (Google Cloud SQL for PostgreSQL, AWS RDS, or Neon). Create two database principals: an admin migration user (`SQL_ADMIN_USER`) and a least-privilege runtime pool user (`SQL_USER`) with SELECT/INSERT/UPDATE/DELETE permissions.',
            },
            {
              step: '3. Database Migrations (Drizzle Kit)',
              body: 'Schema definitions live in `src/db/schema.ts` and migration configuration in `src/db/drizzle.config.ts`. Apply schema changes using Drizzle Kit (`npx drizzle-kit push --config=src/db/drizzle.config.ts`) with admin credentials, then verify `information_schema.columns`.',
            },
            {
              step: '4. S3-Compatible Private Object Storage',
              body: 'Create a private bucket (`brother-store-private-apks`) on AWS S3, Cloudflare R2, Google Cloud Storage S3-interoperability, or MinIO. Block all public bucket ACLs. Configure `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`.',
            },
            {
              step: '5. Authentication Configuration',
              body: 'Uses Firebase Authentication (Google Sign-In via `firebase-applet-config.json`) verified server-side via `firebase-admin`. Set `ADMIN_ALLOWED_EMAILS` to a comma-separated list of authorized administrator email addresses.',
            },
            {
              step: '6. Environment Variables (.env.example)',
              body: 'Copy `.env.example` to your secret manager. Required variables: `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `ADMIN_ALLOWED_EMAILS`, `DOWNLOAD_SIGNING_SECRET`, `S3_*`, and `VIRUSTOTAL_API_KEY`.',
            },
            {
              step: '7. HTTPS & Custom Domain Setup',
              body: 'Terminate TLS 1.3 at the Cloud Load Balancer or Cloud Run custom domain mapping (`brother.store`). Set `APP_URL="https://brother.store"` so canonical URLs, OpenGraph tags, and `/sitemap.xml` resolve to your production domain.',
            },
            {
              step: '8. Malware Scanning Configuration',
              body: 'Supply `VIRUSTOTAL_API_KEY` (VirusTotal v3 API) or `CLAMAV_SCAN_ENDPOINT`. Until configured, custom admin uploads are structurally verified for ZIP/DEX headers and SHA-256 hashes and marked `unverified_warning` rather than `verified_clean`.',
            },
            {
              step: '9. Logging, Monitoring, Backups & Recovery',
              body: 'Enable automated daily Cloud SQL point-in-time recovery (PITR) backups and S3 bucket object versioning. `audit_logs` records all administrative mutations; `download_events` stores salted SHA-256 IP hashes.',
            },
            {
              step: '10. Production Build & Health Checks',
              body: 'Configure container liveness and readiness probes against `GET /api/health` (returns HTTP 200 with storage and database readiness) and run `GET /api/tests/run` post-deploy to verify all security and catalog assertions.',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className={`p-5 rounded-xl border smooth-card space-y-2 ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <h3 className="text-sm font-bold text-emerald-500 font-display">
                {item.step}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
};
