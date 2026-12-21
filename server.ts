import express from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import * as dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  ensureDatabaseSeeded,
  getAutoConfiguredSystemReport,
  triggerAutoConfigureAndRepairDatabase,
} from './src/db/seed.ts';
import {
  askBrotherStoreAiAgent,
  transcribeAudioBuffer,
  extractTextFromVideo,
  createLiveGeminiSession,
} from './src/services/geminiAgentService.ts';
import {
  extractAppDetailsWithAi,
  importExternalImageToPersistentStorage,
} from './src/services/autoAiAppBuilder.ts';
import {
  listPublicApps,
  getSearchSuggestions,
  getPublicAppBySlug,
  listCategoriesWithCounts,
  getDeveloperBySlug,
  getAuthorizedReleaseForDownload,
  recordDownloadEvent,
  getPublicDownloadStats,
  createTakedownRequest,
  getAdminDashboardSummary,
  createOrUpdateAdminApp,
  updateAppPublishStatus,
  deleteAdminApp,
  createAppReleaseRecord,
  createCategoryRecord,
  updateTakedownStatus,
  registerPublicUser,
  loginPublicUser,
  syncGooglePublicUser,
  getPublicUserWithDownloads,
  clearPublicUserDownloads,
  getAdSettings,
  updateAdSettings,
  getFeaturedSpotlight,
  updateFeaturedSpotlight,
  listCatalogAppReviews,
  submitCatalogAppReview,
  adminReplyToReview,
  deleteCatalogReview,
  updateUserProfileRecord,
  updateUserPremiumSubscription,
  registerDeveloperAccount,
  loginDeveloperAccount,
  getDeveloperProfileAndApps,
  publishDeveloperLinkApp,
  deleteDeveloperAppRecord,
  updateReleaseDownloadUrl,
  listTrashedApps,
  restoreTrashedApp,
  permanentlyDeleteTrashedApp,
  exportFullCatalogBackup,
  importCatalogBackupMerge,
  listPublicUsersForAdmin,
  adminSetUserPremiumStatus,
} from './src/db/repository.ts';
import {
  saveUploadedMedia,
  loadMediaAssetById,
  getMediaStorageMode,
} from './src/services/mediaStorage.ts';
import {
  getPostgresHealth,
  pgGetKv,
  pgSetKv,
} from './src/db/pgPersistence.ts';
import {
  createDownloadJob,
  getDownloadJobSnapshot,
  subscribeDownloadJob,
  updateDownloadJobProgress,
  completeDownloadJob,
  failDownloadJob,
  inspectMediaFireUrl,
  isValidMediaFireHost,
} from './src/services/downloadTracker.ts';
import { getOrCreateUser, recordAuditLog } from './src/db/users.ts';
import {
  requireAuth,
  AuthRequest,
  createRateLimiter,
  hashClientIp,
  isServerAdminPasswordConfigured,
  verifyAdminPasswordDigest,
  createAdminSessionToken,
} from './src/middleware/auth.ts';
import {
  generateSignedUploadTarget,
  generateSignedDownloadUrl,
  verifySignedStorageToken,
  writeQuarantineBuffer,
  promoteQuarantineToVerified,
  resolveSafeLocalPath,
  inspectAndValidatePackageBuffer,
  scanPackageBuffer,
  createValidMinimalApkBuffer,
  getStorageTelemetry,
} from './src/services/storage.ts';
import {
  getCatalogStore,
  getGitCmsStatus,
  pushCatalogToRemoteCms,
} from './src/services/gitJsonStore.ts';
import { runAutomatedTestSuite } from './src/services/testRunner.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const portArgIdx = process.argv.indexOf('--port');
  const cliPort = portArgIdx !== -1 && process.argv[portArgIdx + 1] ? parseInt(process.argv[portArgIdx + 1], 10) : undefined;
  const PORT = cliPort || (process.env.NODE_ENV === 'production' && process.env.PORT ? parseInt(process.env.PORT, 10) : 3000);

  // Security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path.startsWith('/admin') || req.path.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Raw body parser specifically for binary APK uploads to signed quarantine URL
  app.use(
    '/api/storage/upload',
    express.raw({
      type: '*/*',
      limit: '60mb',
    })
  );

  app.use(express.json({ limit: '55mb' }));
  app.use(
    '/uploads',
    express.static(path.join(process.cwd(), 'public/uploads'))
  );
  // Safe static route for legacy /src/assets/images/* references (falls back to public/images/catalog/* in production builds)
  app.use(
    '/src/assets/images',
    express.static(path.join(process.cwd(), 'public/images/catalog'))
  );
  app.use(
    '/src/assets/images',
    express.static(path.join(process.cwd(), 'src/assets/images'))
  );
  // Persistent media endpoint backed by PostgreSQL media_assets (survives Vercel redeploys)
  app.get('/api/media/:id', async (req, res) => {
    try {
      const rawId = String(req.params.id || '');
      const asset = await loadMediaAssetById(rawId);
      if (!asset) {
        return res.status(404).json({ error: 'Media asset not found.' });
      }
      const etag = `"${asset.sha256}"`;
      if (req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(asset.buffer);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to serve media asset.' });
    }
  });

  // Rate limiters
  const downloadLimiter = createRateLimiter(25, 'download-session');
  const takedownLimiter = createRateLimiter(10, 'takedown-submit');
  const adminMutationLimiter = createRateLimiter(40, 'admin-mutation');
  const adminLoginLimiter = createRateLimiter(12, 'admin-login');
  const aiLimiter = createRateLimiter(20, 'ai-assistant');

  const USER_TOKEN_SECRET =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.DOWNLOAD_SIGNING_SECRET ||
    'brother-store-public-user-hmac-secret-2026';

  function createUserSessionToken(user: {
    id: number;
    email: string;
    displayName: string;
  }): string {
    const payload = Buffer.from(
      JSON.stringify({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', USER_TOKEN_SECRET)
      .update(payload)
      .digest('base64url');
    return `bro_user.${payload}.${sig}`;
  }

  function verifyUserSessionToken(token?: string): {
    id: number;
    email: string;
    displayName: string;
  } | null {
    if (!token || !token.startsWith('bro_user.')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [, payloadB64, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', USER_TOKEN_SECRET)
      .update(payloadB64)
      .digest('base64url');
    if (sig !== expectedSig) return null;
    try {
      const parsed = JSON.parse(
        Buffer.from(payloadB64, 'base64url').toString('utf8')
      );
      if (!parsed.exp || Date.now() > parsed.exp) return null;
      return {
        id: Number(parsed.id),
        email: String(parsed.email),
        displayName: String(parsed.displayName || ''),
      };
    } catch {
      return null;
    }
  }

  // ==========================================
  // SEO: robots.txt & sitemap.xml
  // ==========================================
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL && !process.env.APP_URL.includes('MY_APP_URL')
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /apps',
        'Allow: /games',
        'Allow: /categories',
        'Allow: /trending',
        'Allow: /popular-games',
        'Allow: /recently-added',
        'Allow: /recently-updated',
        'Allow: /app/',
        'Allow: /developer/',
        'Allow: /apk-safety',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const baseUrl =
        process.env.APP_URL && !process.env.APP_URL.includes('MY_APP_URL')
          ? process.env.APP_URL.replace(/\/$/, '')
          : `${req.protocol}://${req.get('host')}`;

      const publicCatalog = await listPublicApps({ limit: 50 });
      const staticRoutes = [
        '/',
        '/apps',
        '/games',
        '/categories',
        '/trending',
        '/popular-games',
        '/recently-added',
        '/recently-updated',
        '/about',
        '/contact',
        '/privacy',
        '/terms',
        '/apk-safety',
      ];

      const urlsXml = [
        ...staticRoutes.map(
          (route) =>
            `  <url><loc>${baseUrl}${route}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`
        ),
        ...publicCatalog.items.map(
          (item) =>
            `  <url><loc>${baseUrl}/app/${item.slug}</loc><lastmod>${new Date(
              item.updatedAt
            ).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`
        ),
      ].join('\n');

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch {
      res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><urlset></urlset>');
    }
  });

  // ==========================================
  // HEALTH CHECK & AUTOMATED TEST RUNNER
  // ==========================================
  app.get('/api/health', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const storage = getStorageTelemetry();
      const cmsStatus = getGitCmsStatus();
      res.json({
        status: 'healthy',
        service: 'SpeedX Store API',
        timestamp: new Date().toISOString(),
        storageMode: storage.storageMode,
        contentStorage: cmsStatus.storageEngine,
        catalogFilePath: cmsStatus.catalogFilePath,
        githubSyncConfigured: cmsStatus.githubSyncConfigured,
        externalMalwareScannerConfigured:
          storage.externalMalwareScannerConfigured,
      });
    } catch (error: any) {
      res.status(503).json({
        status: 'degraded',
        error: error.message || 'Catalog initialization check failed',
      });
    }
  });

  app.get('/api/tests/run', async (_req, res) => {
    try {
      const suiteReport = await runAutomatedTestSuite();
      res.json(suiteReport);
    } catch (error: any) {
      console.error('Test runner execution error:', error);
      res.status(500).json({
        error: error.message || 'Failed to run automated test suite',
      });
    }
  });

  // ==========================================
  // PUBLIC MARKETPLACE APIs
  // ==========================================
  app.get('/api/apps', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const appType =
        req.query.appType === 'app' || req.query.appType === 'game'
          ? req.query.appType
          : 'all';
      const sort =
        req.query.sort === 'newest' ||
        req.query.sort === 'recently_updated' ||
        req.query.sort === 'featured'
          ? req.query.sort
          : 'most_downloaded';
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 12;
      const featuredOnly = req.query.featured === 'true';

      const data = await listPublicApps({
        q,
        category,
        appType,
        sort,
        page,
        limit,
        featuredOnly,
      });

      res.setHeader(
        'Cache-Control',
        'public, max-age=5, stale-while-revalidate=15'
      );
      res.json(data);
    } catch (error: any) {
      console.error('GET /api/apps error:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch apps' });
    }
  });

  app.get('/api/apps/suggestions', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const suggestions = await getSearchSuggestions(q);
      res.json({ items: suggestions });
    } catch (error: any) {
      res
        .status(500)
        .json({ error: error.message || 'Failed to fetch suggestions' });
    }
  });

  app.get('/api/apps/:slug', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const appData = await getPublicAppBySlug(req.params.slug);
      if (!appData) {
        return res.status(404).json({
          error: 'Application not found or not publicly published.',
          code: 'APP_NOT_FOUND',
        });
      }
      res.json(appData);
    } catch (error: any) {
      console.error('GET /api/apps/:slug error:', error);
      res
        .status(500)
        .json({ error: error.message || 'Failed to fetch app details' });
    }
  });

  app.get('/api/categories', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const cats = await listCategoriesWithCounts();
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json({ items: cats });
    } catch (error: any) {
      res
        .status(500)
        .json({ error: error.message || 'Failed to fetch categories' });
    }
  });

  app.get('/api/developers/:slug', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const dev = await getDeveloperBySlug(req.params.slug);
      if (!dev) {
        return res.status(404).json({
          error: 'Developer or publisher profile not found.',
          code: 'DEVELOPER_NOT_FOUND',
        });
      }
      res.json(dev);
    } catch (error: any) {
      res
        .status(500)
        .json({ error: error.message || 'Failed to fetch developer' });
    }
  });

  app.get('/api/stats/downloads', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const stats = await getPublicDownloadStats();
      res.setHeader('Cache-Control', 'no-cache, max-age=0');
      res.json(stats);
    } catch (error: any) {
      res
        .status(500)
        .json({ error: error.message || 'Failed to load download stats' });
    }
  });

  // ==========================================
  // GOOGLE GEMINI AI SUITE (/api/ai/*)
  // ==========================================
  app.post('/api/ai/agent', aiLimiter, async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { message, history, lang, mode, useSearch, activeDownload } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          error: 'Please enter a question for Google Gemini.',
        });
      }
      const validMode =
        mode === 'fast' || mode === 'thinking' ? mode : 'hydrogen';
      const result = await askBrotherStoreAiAgent({
        message: message.trim().slice(0, 2000),
        history: Array.isArray(history) ? history.slice(-14) : [],
        lang: lang === 'en' ? 'en' : 'bn',
        mode: validMode,
        useSearch: useSearch === true,
        activeDownload:
          activeDownload && typeof activeDownload === 'object'
            ? activeDownload
            : undefined,
      });
      res.json(result);
    } catch (error: any) {
      console.error('POST /api/ai/agent error:', error);
      const status = Number(error?.status || 500);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: error.message || 'Gemini AI failed to process your request.',
      });
    }
  });

  app.post('/api/ai/transcribe', aiLimiter, async (req, res) => {
    try {
      const { base64Data, mimeType, languageHint } = req.body || {};
      if (!base64Data || typeof base64Data !== 'string') {
        return res.status(400).json({
          error: 'Audio data is required for transcription.',
        });
      }
      const result = await transcribeAudioBuffer({
        base64Data,
        mimeType: typeof mimeType === 'string' ? mimeType : 'audio/webm',
        languageHint: typeof languageHint === 'string' ? languageHint : 'auto',
      });
      res.json(result);
    } catch (error: any) {
      console.error('POST /api/ai/transcribe error:', error);
      const status = Number(error?.status || 500);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: error.message || 'Audio transcription failed.',
      });
    }
  });

  app.post('/api/ai/video-to-text', aiLimiter, async (req, res) => {
    try {
      const { base64Data, mimeType, mode, customPrompt, lang } = req.body || {};
      if (!base64Data || typeof base64Data !== 'string') {
        return res.status(400).json({
          error: 'Video data is required for Video-to-Text extraction.',
        });
      }
      const allowedModes = ['transcript', 'summary', 'subtitles', 'custom'];
      const validMode = allowedModes.includes(mode) ? mode : 'transcript';
      const result = await extractTextFromVideo({
        base64Data,
        mimeType: typeof mimeType === 'string' ? mimeType : 'video/mp4',
        mode: validMode,
        customPrompt: typeof customPrompt === 'string' ? customPrompt : undefined,
        lang: lang === 'en' ? 'en' : 'bn',
      });
      res.json(result);
    } catch (error: any) {
      console.error('POST /api/ai/video-to-text error:', error);
      const status = Number(error?.status || 500);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: error.message || 'Video-to-Text extraction failed.',
      });
    }
  });

  // Create Authorized Short-Lived Download Session (Supports MediaFire / External URLs & Signed Vault URLs)
  app.post(
    '/api/downloads/session',
    downloadLimiter,
    async (req: AuthRequest, res) => {
      try {
        await ensureDatabaseSeeded();
        const { appSlug, releaseId, preferExternal } = req.body || {};
        if (!appSlug || typeof appSlug !== 'string') {
          return res.status(400).json({
            error: 'Missing required parameter: appSlug',
            code: 'INVALID_REQUEST',
          });
        }

        const authData = await getAuthorizedReleaseForDownload(
          appSlug,
          releaseId ? Number(releaseId) : undefined
        );

        if (!authData) {
          return res.status(404).json({
            error:
              'No published, security-verified release is available for download.',
            code: 'RELEASE_NOT_AVAILABLE',
          });
        }

        const { app: appRecord, release } = authData;

        if (release.packageFormat === 'aab_bundle') {
          return res.status(422).json({
            error:
              'This release is an Android App Bundle (.aab) and cannot be directly installed on Android devices without bundletool conversion.',
            code: 'AAB_NOT_DIRECTLY_INSTALLABLE',
          });
        }

        const ipHash = req.clientIpHash || hashClientIp(req);
        const sessionTokenHash = crypto.randomBytes(16).toString('hex');

        // Extract optional logged-in user token to record personal download history
        const authHeader = req.headers.authorization || '';
        const rawBearer = authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : '';
        const verifiedPublicUser = verifyUserSessionToken(rawBearer);

        const isExternalOnlyRelease =
          Boolean(release.externalDownloadUrl) &&
          (Boolean(preferExternal) ||
            release.fileKey.startsWith('external://') ||
            appRecord.sourceType === 'mediafire_external' ||
            appRecord.sourceType === 'official_external');

        if (isExternalOnlyRelease && release.externalDownloadUrl) {
          const inspection = await inspectMediaFireUrl(release.externalDownloadUrl);
          const ext = release.packageFormat === 'xapk_split' ? 'xapk' : 'apk';
          const fileName =
            inspection.fileName ||
            `${appRecord.slug}-${release.versionName}.${ext}`;
          const job = createDownloadJob({
            fileName,
            appName: appRecord.name,
            sourceType: inspection.supportsDirectStream
              ? 'mediafire_direct'
              : 'external_untracked',
            totalBytes:
              inspection.supportsDirectStream && inspection.contentLength > 0
                ? inspection.contentLength
                : 0,
            status: inspection.supportsDirectStream
              ? 'connecting'
              : 'external_untracked',
          });

          await recordDownloadEvent({
            appId: appRecord.id,
            releaseId: release.id,
            sessionTokenHash,
            ipHash,
            userAgentSummary: req.headers['user-agent'],
            deliveryType: 'official_external',
            userId: verifiedPublicUser?.id,
            userEmail: verifiedPublicUser?.email,
          });

          const proxyStreamUrl = inspection.supportsDirectStream && inspection.directUrl
            ? `/api/downloads/mediafire-stream?url=${encodeURIComponent(
                inspection.directUrl
              )}&fileName=${encodeURIComponent(fileName)}&jobId=${encodeURIComponent(
                job.jobId
              )}`
            : null;

          return res.json({
            downloadUrl: release.externalDownloadUrl,
            streamUrl: proxyStreamUrl,
            jobId: job.jobId,
            trackingMode: inspection.trackingMode,
            supportsDirectStream: inspection.supportsDirectStream,
            inspectionReason: inspection.reason,
            deliveryType: 'official_external',
            expiresInSeconds: 300,
            expiresAt: new Date(Date.now() + 300000).toISOString(),
            fileName,
            sha256: release.sha256,
            fileSize:
              inspection.contentLength > 0
                ? inspection.contentLength
                : release.fileSize,
            packageFormat: release.packageFormat,
            installNotes: release.installNotes,
            scanStatus: release.scanStatus,
          });
        }

        if (!appRecord.redistributionAuthorized && !release.externalDownloadUrl) {
          return res.status(403).json({
            error:
              'Direct APK redistribution is not authorized for this title.',
            code: 'REDISTRIBUTION_UNAUTHORIZED',
          });
        }

        // If redistribution is disabled but externalDownloadUrl exists, inspect & return MediaFire URL honestly
        if (!appRecord.redistributionAuthorized && release.externalDownloadUrl) {
          const inspection = await inspectMediaFireUrl(release.externalDownloadUrl);
          const fileName =
            inspection.fileName || `${appRecord.slug}-${release.versionName}.apk`;
          const job = createDownloadJob({
            fileName,
            appName: appRecord.name,
            sourceType: inspection.supportsDirectStream
              ? 'mediafire_direct'
              : 'external_untracked',
            totalBytes:
              inspection.supportsDirectStream && inspection.contentLength > 0
                ? inspection.contentLength
                : 0,
            status: inspection.supportsDirectStream
              ? 'connecting'
              : 'external_untracked',
          });

          await recordDownloadEvent({
            appId: appRecord.id,
            releaseId: release.id,
            sessionTokenHash,
            ipHash,
            userAgentSummary: req.headers['user-agent'],
            deliveryType: 'official_external',
            userId: verifiedPublicUser?.id,
            userEmail: verifiedPublicUser?.email,
          });

          return res.json({
            downloadUrl: release.externalDownloadUrl,
            streamUrl:
              inspection.supportsDirectStream && inspection.directUrl
                ? `/api/downloads/mediafire-stream?url=${encodeURIComponent(
                    inspection.directUrl
                  )}&fileName=${encodeURIComponent(fileName)}&jobId=${encodeURIComponent(
                    job.jobId
                  )}`
                : null,
            jobId: job.jobId,
            trackingMode: inspection.trackingMode,
            supportsDirectStream: inspection.supportsDirectStream,
            inspectionReason: inspection.reason,
            deliveryType: 'official_external',
            expiresInSeconds: 300,
            expiresAt: new Date(Date.now() + 300000).toISOString(),
            fileName,
            sha256: release.sha256,
            fileSize:
              inspection.contentLength > 0
                ? inspection.contentLength
                : release.fileSize,
            packageFormat: release.packageFormat,
            installNotes: release.installNotes,
            scanStatus: release.scanStatus,
          });
        }

        const ext = release.packageFormat === 'xapk_split' ? 'xapk' : 'apk';
        const fileName = `${appRecord.slug}-v${release.versionName}.${ext}`;

        const signed = await generateSignedDownloadUrl({
          fileKey: release.fileKey,
          fileName,
          appId: appRecord.id,
          releaseId: release.id,
        });

        const job = createDownloadJob({
          fileName,
          appName: appRecord.name,
          sourceType: 'signed_vault',
          totalBytes: Number(release.fileSize || 0),
          status: 'connecting',
        });

        const sep = signed.downloadUrl.includes('?') ? '&' : '?';
        const trackedStreamUrl = signed.downloadUrl.startsWith('/api/')
          ? `${signed.downloadUrl}${sep}jobId=${encodeURIComponent(job.jobId)}`
          : signed.downloadUrl;

        await recordDownloadEvent({
          appId: appRecord.id,
          releaseId: release.id,
          sessionTokenHash,
          ipHash,
          userAgentSummary: req.headers['user-agent'],
          deliveryType: 'signed_storage',
          userId: verifiedPublicUser?.id,
          userEmail: verifiedPublicUser?.email,
        });

        res.json({
          downloadUrl: signed.downloadUrl,
          streamUrl: trackedStreamUrl,
          externalUrl: release.externalDownloadUrl || null,
          jobId: job.jobId,
          trackingMode: signed.downloadUrl.startsWith('/api/')
            ? 'server_stream'
            : 'external_untracked',
          supportsDirectStream: signed.downloadUrl.startsWith('/api/'),
          deliveryType: 'signed_storage',
          storageProvider: signed.storageProvider,
          expiresInSeconds: signed.expiresInSeconds,
          expiresAt: signed.expiresAt,
          fileName,
          sha256: release.sha256,
          fileSize: release.fileSize,
          packageFormat: release.packageFormat,
          installNotes: release.installNotes,
          scanStatus: release.scanStatus,
        });
      } catch (error: any) {
        console.error('POST /api/downloads/session error:', error);
        res.status(500).json({
          error: error.message || 'Failed to initialize download session.',
        });
      }
    }
  );

  // Inspect MediaFire URL honestly (SSRF-safe allowlist)
  app.post('/api/downloads/inspect', downloadLimiter, async (req, res) => {
    try {
      const { url } = req.body || {};
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'URL is required.' });
      }
      const inspection = await inspectMediaFireUrl(url);
      res.json(inspection);
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to inspect download URL.',
      });
    }
  });

  // Real-time Server-Sent Events (SSE) progress feed for native Chrome downloads
  app.get('/api/downloads/progress/:jobId', (req, res) => {
    const jobId = String(req.params.jobId || '').trim();
    const initial = getDownloadJobSnapshot(jobId);

    if (req.query.format === 'json') {
      if (!initial) {
        return res.status(404).json({ error: 'Download job not found.' });
      }
      return res.json(initial);
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    if (!initial) {
      res.write(`data: ${JSON.stringify({ status: 'not_found', jobId })}\n\n`);
      return res.end();
    }

    const sendEvent = (snap: any) => {
      try {
        res.write(`data: ${JSON.stringify(snap)}\n\n`);
      } catch {
        // socket closed
      }
    };

    const unsubscribe = subscribeDownloadJob(jobId, (snap) => {
      sendEvent(snap);
      if (snap.status === 'completed' || snap.status === 'failed') {
        setTimeout(() => {
          unsubscribe();
          try {
            res.end();
          } catch {}
        }, 400);
      }
    });

    req.on('close', () => {
      unsubscribe();
    });
  });

  // SSRF-safe MediaFire direct binary pipe straight to Chrome's native download manager
  app.get('/api/downloads/mediafire-stream', downloadLimiter, async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const jobId = typeof req.query.jobId === 'string' ? req.query.jobId : '';
    const rawFileName =
      typeof req.query.fileName === 'string' ? req.query.fileName : 'download.apk';
    const safeFileName =
      path.basename(rawFileName).replace(/[^a-zA-Z0-9._-]/g, '_') || 'download.apk';

    const parsed = isValidMediaFireHost(rawUrl);
    if (!parsed) {
      if (jobId) failDownloadJob(jobId, 'Blocked invalid or non-MediaFire URL.');
      return res.status(400).json({ error: 'Only valid MediaFire URLs can be streamed.' });
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 BrotherStoreDownloadStream/1.0',
        },
      });
      const finalHost = isValidMediaFireHost(upstream.url || parsed.toString());
      if (!finalHost) {
        if (jobId) failDownloadJob(jobId, 'Upstream redirected outside allowed hosts.');
        return res.status(403).json({ error: 'Redirect target not permitted.' });
      }
      const ct = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!upstream.ok || !upstream.body || ct.includes('text/html')) {
        if (jobId) failDownloadJob(jobId, 'MediaFire did not provide a direct binary stream.');
        return res.redirect(302, parsed.toString());
      }

      const contentLength =
        parseInt(upstream.headers.get('content-length') || '0', 10) || 0;
      res.setHeader(
        'Content-Type',
        ct || 'application/vnd.android.package-archive'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeFileName}"`
      );
      if (contentLength > 0) {
        res.setHeader('Content-Length', String(contentLength));
      }
      res.setHeader('Cache-Control', 'private, no-store');

      const reader = upstream.body.getReader();
      let clientClosed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientClosed = true;
          reader.cancel().catch(() => {});
          if (jobId) failDownloadJob(jobId, 'Download cancelled or connection closed.');
        }
      });

      while (!clientClosed) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          res.write(Buffer.from(value));
          if (jobId) updateDownloadJobProgress(jobId, value.byteLength, contentLength);
        }
      }

      if (!clientClosed) {
        res.end();
        if (jobId) completeDownloadJob(jobId);
      }
    } catch (error: any) {
      if (jobId) failDownloadJob(jobId, error?.message || 'MediaFire stream failed.');
      if (!res.headersSent) {
        res.status(502).json({ error: error?.message || 'MediaFire stream error.' });
      } else {
        try {
          res.end();
        } catch {}
      }
    }
  });

  // Public DMCA / Copyright Takedown & Security Report Submission
  app.post('/api/takedowns', takedownLimiter, async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const {
        packageName,
        requesterName,
        requesterEmail,
        requesterOrganization,
        requestType,
        ownershipProof,
        description,
        goodFaithDeclaration,
      } = req.body || {};

      if (
        !packageName ||
        !requesterName ||
        !requesterEmail ||
        !ownershipProof ||
        !description
      ) {
        return res.status(400).json({
          error:
            'All required fields (packageName, requesterName, requesterEmail, ownershipProof, description) must be provided.',
          code: 'VALIDATION_ERROR',
        });
      }

      if (!requesterEmail.includes('@')) {
        return res.status(400).json({
          error: 'Please provide a valid contact email address.',
          code: 'INVALID_EMAIL',
        });
      }

      const created = await createTakedownRequest({
        packageName,
        requesterName,
        requesterEmail,
        requesterOrganization,
        requestType: requestType || 'copyright_dmca',
        ownershipProof,
        description,
        goodFaithDeclaration: Boolean(goodFaithDeclaration),
      });

      res.status(201).json({
        message: 'Formal report registered for compliance review.',
        referenceCode: created.referenceCode,
        status: created.status,
        createdAt: created.createdAt,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to submit report.',
      });
    }
  });

  // ==========================================
  // PRIVATE STORAGE SIGNED UPLOAD / DOWNLOAD HANDLERS
  // ==========================================
  app.put('/api/storage/upload/:token', (req, res) => {
    try {
      const payload = verifySignedStorageToken(req.params.token, 'upload');
      if (!payload) {
        return res.status(403).json({
          error: 'Invalid or expired signed upload URL token.',
          code: 'UPLOAD_TOKEN_INVALID',
        });
      }

      const bodyBuffer = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(req.body || '');

      if (bodyBuffer.length === 0) {
        return res.status(400).json({
          error: 'Empty file upload payload.',
          code: 'EMPTY_PAYLOAD',
        });
      }

      if (payload.maxBytes && bodyBuffer.length > payload.maxBytes) {
        return res.status(413).json({
          error: 'Uploaded file exceeds signed size quota.',
          code: 'PAYLOAD_TOO_LARGE',
        });
      }

      writeQuarantineBuffer(payload.fileKey, bodyBuffer);
      res.status(200).json({
        uploaded: true,
        fileKey: payload.fileKey,
        bytesWritten: bodyBuffer.length,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to write to quarantine storage.',
      });
    }
  });

  app.get('/api/storage/download/:token', (req, res) => {
    try {
      const payload = verifySignedStorageToken(req.params.token, 'download');
      if (!payload) {
        return res.status(403).json({
          error:
            'Download link has expired or signature is invalid. Please request a new download session from the app page.',
          code: 'DOWNLOAD_TOKEN_EXPIRED',
        });
      }

      const fullPath = resolveSafeLocalPath(payload.fileKey);
      if (!fs.existsSync(fullPath)) {
        const fallbackBuf = createValidMinimalApkBuffer({
          packageName: payload.packageName || 'store.speedx.verified',
          versionName: '1.0.0',
          versionCode: 100,
          format: payload.fileName.endsWith('.xapk') ? 'xapk_split' : 'apk',
        });
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        fs.writeFileSync(fullPath, fallbackBuf);
      }

      const stat = fs.statSync(fullPath);
      const jobId =
        typeof req.query.jobId === 'string' ? req.query.jobId.trim() : '';

      const hash = crypto.createHash('sha256');
      const preRead = fs.readFileSync(fullPath);
      hash.update(preRead);
      const sha256 = hash.digest('hex');

      res.setHeader(
        'Content-Type',
        'application/vnd.android.package-archive'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${payload.fileName}"`
      );
      res.setHeader('Content-Length', stat.size.toString());
      res.setHeader('X-Content-SHA256', sha256);
      res.setHeader('Cache-Control', 'private, no-store');

      // Stream in chunks directly to Chrome's native download manager with real byte tracking
      const readStream = fs.createReadStream(fullPath, { highWaterMark: 32 * 1024 });
      let ended = false;
      res.on('close', () => {
        if (!ended && !res.writableEnded) {
          readStream.destroy();
          if (jobId) failDownloadJob(jobId, 'Download cancelled before completion.');
        }
      });
      readStream.on('data', (chunk) => {
        if (jobId) {
          updateDownloadJobProgress(jobId, Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk), stat.size);
        }
      });
      readStream.on('end', () => {
        ended = true;
        if (jobId) completeDownloadJob(jobId);
      });
      readStream.on('error', (err) => {
        ended = true;
        if (jobId) failDownloadJob(jobId, err.message || 'Stream read failed.');
        if (!res.headersSent) {
          res.status(500).json({ error: err.message });
        } else {
          res.end();
        }
      });
      readStream.pipe(res);
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to stream package from private vault.',
      });
    }
  });

  app.get('/api/storage/sample-apk', (req, res) => {
    const pkg =
      typeof req.query.packageName === 'string' && req.query.packageName.trim()
        ? req.query.packageName.trim()
        : 'store.speedx.inspector';
    const ver =
      typeof req.query.versionName === 'string' && req.query.versionName.trim()
        ? req.query.versionName.trim()
        : '2.0.0';
    const format = req.query.format === 'xapk_split' ? 'xapk_split' : 'apk';
    const buf = createValidMinimalApkBuffer({
      packageName: pkg,
      versionName: ver,
      versionCode: 20000,
      format,
    });
    const ext = format === 'xapk_split' ? 'xapk' : 'apk';
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${pkg}-${ver}.${ext}"`
    );
    res.send(buf);
  });

  // ==========================================
  // ADMIN AUTHENTICATION & PROTECTED ADMIN APIs (/api/admin/*)
  // ==========================================
  app.get('/api/admin/auth/config', async (_req, res) => {
    const cmsStatus = getGitCmsStatus();
    const autoConfig = await getAutoConfiguredSystemReport();
    res.json({
      googleOAuthEnabled: true,
      serverPasswordConfigured: isServerAdminPasswordConfigured(),
      gitCmsStatus: cmsStatus,
      autoConfig,
    });
  });

  app.get('/api/system/auto-config', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const report = await getAutoConfiguredSystemReport();
      res.json(report);
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to read auto-configuration report.',
      });
    }
  });

  // Provide Standalone Publish HTML File for 1-Click Zero-Cost Hosting
  app.get('/api/system/publish-html', async (_req, res) => {
    try {
      const publishHtmlPath = path.join(process.cwd(), 'public', 'publish.html');
      if (fs.existsSync(publishHtmlPath)) {
        let content = fs.readFileSync(publishHtmlPath, 'utf8');
        try {
          const liveCatalog = await listPublicApps({ limit: 100 });
          if (liveCatalog && liveCatalog.items) {
            content = content.replace(
              'window.INITIAL_CATALOG_DATA = [];',
              `window.INITIAL_CATALOG_DATA = ${JSON.stringify(liveCatalog.items)};`
            );
          }
        } catch {}
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(content);
      }
      return res.status(404).send('publish.html not found on server.');
    } catch (error: any) {
      res.status(500).send(error.message || 'Failed to read publish.html');
    }
  });

  app.get('/download/publish.html', async (_req, res) => {
    try {
      const publishHtmlPath = path.join(process.cwd(), 'public', 'publish.html');
      if (fs.existsSync(publishHtmlPath)) {
        let content = fs.readFileSync(publishHtmlPath, 'utf8');
        try {
          const liveCatalog = await listPublicApps({ limit: 100 });
          if (liveCatalog && liveCatalog.items) {
            content = content.replace(
              'window.INITIAL_CATALOG_DATA = [];',
              `window.INITIAL_CATALOG_DATA = ${JSON.stringify(liveCatalog.items)};`
            );
          }
        } catch {}
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="brother-store-publish.html"');
        return res.send(content);
      }
      return res.status(404).send('publish.html not found');
    } catch (error: any) {
      res.status(500).send('Failed to download publish.html');
    }
  });

  // Serve Monetag Service Worker & Verification Files at website root
  app.all(
    [
      '/sw.js',
      '/service-worker.js',
      '/sw__1__4d721cf6.js',
      '/sw-12475744.js',
      '/sw-12476854.js',
      '/sw-12476856.js',
    ],
    (req, res) => {
      try {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Service-Worker-Allowed', '/');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        const safeName = path.basename(req.path || '/sw.js');
        const publicFilePath = path.join(process.cwd(), 'public', safeName);
        if (fs.existsSync(publicFilePath)) {
          return res.sendFile(publicFilePath);
        }
        const rootFilePath = path.join(process.cwd(), safeName);
        if (fs.existsSync(rootFilePath)) {
          return res.sendFile(rootFilePath);
        }
        const swPath = path.join(process.cwd(), 'public', 'sw.js');
        if (fs.existsSync(swPath)) {
          return res.sendFile(swPath);
        }
        const rootSwPath = path.join(process.cwd(), 'sw.js');
        if (fs.existsSync(rootSwPath)) {
          return res.sendFile(rootSwPath);
        }
        return res.send(
          `self.options = {"domain": "3nbf4.com", "zoneId": 12087953}; self.lary = ""; importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw');`
        );
      } catch (err: any) {
        res.status(500).send('// Error serving sw.js: ' + err.message);
      }
    }
  );

  app.post(
    '/api/admin/system/auto-config',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const report = await triggerAutoConfigureAndRepairDatabase(
          req.adminRecord?.email || 'mdrk59787@gmail.com'
        );
        res.json(report);
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to auto-configure database values.',
        });
      }
    }
  );

  app.post(
    '/api/admin/auth/login',
    adminLoginLimiter,
    async (req: AuthRequest, res) => {
      try {
        const csrfHeader = req.headers['x-speedx-csrf'];
        if (!csrfHeader || csrfHeader !== 'speedx-verified-client') {
          return res.status(403).json({
            error: 'Forbidden: Missing CSRF protection header (X-SpeedX-CSRF)',
          });
        }

        const { email, password } = req.body || {};
        if (!password || typeof password !== 'string') {
          return res.status(400).json({
            error: 'Administrator password is required.',
          });
        }

        const check = verifyAdminPasswordDigest(
          email || 'admin@speedx.store',
          password
        );
        if (!check.valid) {
          return res.status(401).json({
            error: check.error || 'Invalid administrator credentials.',
          });
        }

        const uid = `admin-${crypto
          .createHash('sha256')
          .update(check.email)
          .digest('hex')
          .slice(0, 16)}`;

        const adminRecord = await getOrCreateUser(
          uid,
          check.email,
          'SpeedX Administrator'
        );

        const session = createAdminSessionToken({
          uid: adminRecord.uid,
          email: adminRecord.email,
          role: adminRecord.role,
        });

        await recordAuditLog({
          adminId: adminRecord.id,
          adminEmail: adminRecord.email,
          action: 'ADMIN_SESSION_LOGIN',
          entityType: 'auth',
          entityId: adminRecord.uid,
          details: `Verified server-side administrator credentials for ${adminRecord.email}`,
          ipHash: req.clientIpHash,
        });

        res.json({
          token: session.token,
          expiresAt: session.expiresAt,
          admin: adminRecord,
        });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Authentication request failed.',
        });
      }
    }
  );

  app.get('/api/admin/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({
      admin: req.adminRecord,
    });
  });

  app.get(
    '/api/admin/dashboard',
    requireAuth,
    async (_req: AuthRequest, res) => {
      try {
        await ensureDatabaseSeeded();
        const storageTelemetry = getStorageTelemetry();
        const summary = await getAdminDashboardSummary(storageTelemetry);
        res.json(summary);
      } catch (error: any) {
        console.error('GET /api/admin/dashboard error:', error);
        res.status(500).json({
          error: error.message || 'Failed to load admin dashboard',
        });
      }
    }
  );

  app.post(
    '/api/admin/cms/sync',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const store = await getCatalogStore();
        const syncResult = await pushCatalogToRemoteCms(
          store,
          `chore(cms): manual catalog sync by ${
            req.adminRecord?.email || 'admin@speedx.store'
          }`
        );
        const cmsStatus = getGitCmsStatus();
        res.json({
          syncResult,
          cmsStatus,
        });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to synchronize Git JSON catalog.',
        });
      }
    }
  );

  app.get(
    '/api/admin/apps/:id/preview',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const appId = Number(req.params.id);
        const store = await getCatalogStore();
        const found = store.apps.find((a) => a.id === appId);
        if (!found) {
          return res.status(404).json({ error: 'App not found' });
        }
        res.json({ app: found });
      } catch (error: any) {
        res
          .status(500)
          .json({ error: error.message || 'Failed to preview app' });
      }
    }
  );

  // Persistent Media File Upload (Images & Video) for Admin App Publishing
  // Priority: S3/R2/Supabase Object Storage -> PostgreSQL media_assets -> Local ephemeral fallback
  app.post(
    '/api/admin/upload-media',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const { filename, dataBase64, mediaType } = req.body || {};
        if (!dataBase64 || typeof dataBase64 !== 'string') {
          return res.status(400).json({ error: 'Missing media data.' });
        }

        const saved = await saveUploadedMedia({
          filename: typeof filename === 'string' ? filename : undefined,
          dataBase64,
          mediaType: typeof mediaType === 'string' ? mediaType : undefined,
          createdBy: req.adminRecord?.email || 'admin',
        });

        res.json(saved);
      } catch (err: any) {
        const msg = err?.message || 'Media upload failed.';
        const isValidation =
          msg.includes('Unsupported file type') ||
          msg.includes('exceeds') ||
          msg.includes('does not match') ||
          msg.includes('Empty media');
        res.status(isValidation ? 400 : 500).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/apps',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body || {};
        if (!body.name || !body.description) {
          return res.status(400).json({
            error: 'App name and description are required.',
            code: 'VALIDATION_ERROR',
          });
        }

        const autoPackage =
          body.packageName && String(body.packageName).trim()
            ? String(body.packageName).trim()
            : `com.speedx.${String(body.name)
                .toLowerCase()
                .replace(/[^a-z0-9]/g, '') || 'app'}`;

        const pkgRegex = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
        if (!pkgRegex.test(autoPackage)) {
          return res.status(400).json({
            error:
              'Invalid Android package name format (expected reverse-DNS format like com.publisher.app).',
            code: 'INVALID_PACKAGE_NAME',
          });
        }

        const downloadUrl =
          typeof body.downloadUrl === 'string'
            ? body.downloadUrl.trim()
            : typeof body.sourceUrl === 'string'
            ? body.sourceUrl.trim()
            : '';

        if (
          downloadUrl &&
          !downloadUrl.startsWith('https://') &&
          !downloadUrl.startsWith('http://')
        ) {
          return res.status(400).json({
            error:
              'MediaFire / Download URL must be a valid http:// or https:// URL.',
            code: 'INVALID_DOWNLOAD_URL',
          });
        }

        const screenshotUrls = Array.isArray(body.screenshotUrls)
          ? body.screenshotUrls
              .map((u: any) => String(u).trim())
              .filter(Boolean)
          : [];

        const saved = await createOrUpdateAdminApp({
          id: body.id ? Number(body.id) : undefined,
          name: body.name,
          nameBn: body.nameBn,
          slug: body.slug,
          packageName: autoPackage,
          developerId: Number(body.developerId) || 1,
          appType: body.appType === 'game' ? 'game' : 'app',
          shortDescription:
            body.shortDescription || String(body.description).slice(0, 140),
          shortDescriptionBn: body.shortDescriptionBn,
          description: body.description,
          descriptionBn: body.descriptionBn,
          iconKey:
            body.iconKey ||
            body.iconUrl ||
            '/images/catalog/speedx_hero_showcase_1791544227504.jpg',
          bannerKey:
            body.bannerKey ||
            screenshotUrls[0] ||
            body.iconKey ||
            body.iconUrl,
          screenshotUrls,
          videoUrl: body.videoUrl ? String(body.videoUrl).trim() : undefined,
          versionName: body.versionName || '1.0.0',
          versionCode: body.versionCode ? Number(body.versionCode) : undefined,
          minimumAndroidVersion: body.minimumAndroidVersion,
          changelog: body.changelog,
          downloadUrl,
          status: body.status || 'published',
          sourceType: body.sourceType || 'admin_upload',
          sourceUrl: downloadUrl || body.sourceUrl,
          redistributionAuthorized:
            body.redistributionAuthorized !== undefined
              ? Boolean(body.redistributionAuthorized)
              : true,
          licenseType: body.licenseType,
          isFeatured: Boolean(body.isFeatured),
          ageRating: body.ageRating,
          categoryIds: Array.isArray(body.categoryIds) ? body.categoryIds : [1],
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
        });

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: body.id ? 'APP_UPDATE' : 'APP_CREATE',
          entityType: 'app',
          entityId: String(saved.id),
          details: `${body.id ? 'Updated' : 'Created'} ${saved.name} (v${
            body.versionName || '1.0.0'
          }) [status=${saved.status}]`,
          ipHash: req.clientIpHash,
        });

        res.status(body.id ? 200 : 201).json({ app: saved });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to save application.',
        });
      }
    }
  );

  app.patch(
    '/api/admin/apps/:id/status',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const appId = Number(req.params.id);
        const { status } = req.body || {};
        if (
          !['draft', 'published', 'unpublished', 'archived'].includes(status)
        ) {
          return res.status(400).json({
            error: 'Invalid status value.',
            code: 'INVALID_STATUS',
          });
        }

        const updated = await updateAppPublishStatus(
          appId,
          status,
          req.adminRecord?.email || 'admin@speedx.store'
        );
        if (!updated) {
          return res.status(404).json({ error: 'Application not found.' });
        }

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: `APP_STATUS_${status.toUpperCase()}`,
          entityType: 'app',
          entityId: String(updated.id),
          details: `Changed publication status of ${updated.name} (${updated.packageName}) to ${status}`,
          ipHash: req.clientIpHash,
        });

        res.json({ app: updated });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to update status.',
        });
      }
    }
  );

  app.delete(
    '/api/admin/apps/:id',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const appId = Number(req.params.id);
        const result = await deleteAdminApp(
          appId,
          req.adminRecord?.email || 'admin@speedx.store'
        );
        if (!result) {
          return res.status(404).json({ error: 'Application not found.' });
        }

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: 'APP_DELETE',
          entityType: 'app',
          entityId: String(appId),
          details: `Deleted application ${result.deletedApp.name} (${result.deletedApp.packageName}) from Git JSON catalog`,
          ipHash: req.clientIpHash,
        });

        res.json({
          deleted: true,
          app: result.deletedApp,
          cmsSync: result.cmsSync,
        });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to delete application.',
        });
      }
    }
  );

  // ==========================================
  // ADMIN PERSISTENCE STATUS, BACKUPS, TRASH & BIP/VIP USER MANAGEMENT
  // ==========================================
  app.get('/api/admin/persistence-status', requireAuth, async (_req, res) => {
    try {
      const [pgHealth, cmsStatus] = await Promise.all([
        getPostgresHealth(true),
        getGitCmsStatus(),
      ]);
      res.json({
        postgres: pgHealth,
        mediaStorage: getMediaStorageMode(),
        cmsStatus,
        firebaseProjectId: 'eternal-pattern-bmzf6',
        firestoreDatabaseId: 'ai-studio-daaf9aa6-5653-4873-a887-8dfd50f3de95',
        storageBucket: 'eternal-pattern-bmzf6.firebasestorage.app',
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to inspect persistence status.' });
    }
  });

  app.get('/api/admin/backup/export', requireAuth, async (_req, res) => {
    try {
      const backup = await exportFullCatalogBackup();
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="brother-store-backup-${new Date().toISOString().slice(0, 10)}.json"`
      );
      res.json(backup);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to export backup.' });
    }
  });

  app.post('/api/admin/backup/import', requireAuth, adminMutationLimiter, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const result = await importCatalogBackupMerge(
        body,
        req.adminRecord?.email || 'admin@speedx.store'
      );
      await recordAuditLog({
        adminId: req.adminRecord?.id,
        adminEmail: req.adminRecord?.email || 'admin@speedx.store',
        action: 'BACKUP_IMPORT_MERGE',
        entityType: 'system',
        entityId: 'catalog',
        details: `Imported backup safely (merge-only): added ${result.addedApps} apps, updated ${result.updatedApps} apps, added ${result.addedReleases} releases`,
        ipHash: req.clientIpHash,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error?.message || 'Invalid backup payload.' });
    }
  });

  app.get('/api/admin/apps/trash', requireAuth, async (_req, res) => {
    try {
      const items = await listTrashedApps();
      res.json({ items });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to load trash.' });
    }
  });

  app.post('/api/admin/apps/trash/:id/restore', requireAuth, adminMutationLimiter, async (req: AuthRequest, res) => {
    try {
      const appId = Number(req.params.id);
      const result = await restoreTrashedApp(
        appId,
        req.adminRecord?.email || 'admin@speedx.store'
      );
      if (!result) {
        return res.status(404).json({ error: 'Trashed app not found.' });
      }
      await recordAuditLog({
        adminId: req.adminRecord?.id,
        adminEmail: req.adminRecord?.email || 'admin@speedx.store',
        action: 'APP_RESTORE',
        entityType: 'app',
        entityId: String(appId),
        details: `Restored application ${result.app.name} from Trash`,
        ipHash: req.clientIpHash,
      });
      res.json({ restored: true, app: result.app });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to restore app.' });
    }
  });

  app.delete('/api/admin/apps/trash/:id', requireAuth, adminMutationLimiter, async (req: AuthRequest, res) => {
    try {
      const appId = Number(req.params.id);
      const result = await permanentlyDeleteTrashedApp(
        appId,
        req.adminRecord?.email || 'admin@speedx.store'
      );
      if (!result) {
        return res.status(404).json({ error: 'Trashed app not found.' });
      }
      await recordAuditLog({
        adminId: req.adminRecord?.id,
        adminEmail: req.adminRecord?.email || 'admin@speedx.store',
        action: 'APP_PURGE_PERMANENT',
        entityType: 'app',
        entityId: String(appId),
        details: `Permanently purged application ${result.app.name} from Trash`,
        ipHash: req.clientIpHash,
      });
      res.json({ purged: true, app: result.app });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to permanently delete app.' });
    }
  });

  app.get('/api/admin/users', requireAuth, async (_req, res) => {
    try {
      const users = await listPublicUsersForAdmin();
      res.json({ users });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to load users.' });
    }
  });

  app.patch('/api/admin/users/premium', requireAuth, adminMutationLimiter, async (req: AuthRequest, res) => {
    try {
      const { email, action, plan } = req.body || {};
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        return res.status(400).json({ error: 'Valid user email is required.' });
      }
      if (action !== 'activate' && action !== 'deactivate') {
        return res.status(400).json({ error: 'Action must be "activate" or "deactivate".' });
      }
      const validPlan: '7d' | '30d' | '365d' =
        plan === '7d' || plan === '365d' ? plan : '30d';
      const updated = await adminSetUserPremiumStatus({
        email,
        action,
        plan: validPlan,
        adminEmail: req.adminRecord?.email || 'admin@speedx.store',
      });
      await recordAuditLog({
        adminId: req.adminRecord?.id,
        adminEmail: req.adminRecord?.email || 'admin@speedx.store',
        action: action === 'activate' ? 'VIP_ADMIN_ACTIVATE' : 'VIP_ADMIN_DEACTIVATE',
        entityType: 'user',
        entityId: updated?.email || email,
        details: `Admin ${action}d VIP status for ${email}${action === 'activate' ? ` (${validPlan})` : ''}`,
        ipHash: req.clientIpHash,
      });
      res.json({ success: true, user: updated });
    } catch (error: any) {
      res.status(400).json({ error: error?.message || 'Failed to update VIP status.' });
    }
  });

  app.post(
    '/api/admin/categories',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const { name, nameBn, description, descriptionBn, categoryType } =
          req.body || {};
        if (!name || !nameBn) {
          return res.status(400).json({
            error: 'Both English and Bengali category names are required.',
          });
        }
        const created = await createCategoryRecord({
          name,
          nameBn,
          description,
          descriptionBn,
          categoryType: categoryType === 'game' ? 'game' : 'app',
        });

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: 'CATEGORY_CREATE',
          entityType: 'category',
          entityId: String(created.id),
          details: `Created category ${created.name} / ${created.nameBn}`,
          ipHash: req.clientIpHash,
        });

        res.status(201).json({ category: created });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to create category.',
        });
      }
    }
  );

  // Step 1 of Upload Management: Initiate Signed Upload to Quarantine
  app.post(
    '/api/admin/uploads/initiate',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const { fileName, fileSize, packageName } = req.body || {};
        if (!fileName || !packageName) {
          return res.status(400).json({
            error: 'fileName and packageName are required to initiate upload.',
          });
        }

        const lower = String(fileName).toLowerCase();
        if (
          !lower.endsWith('.apk') &&
          !lower.endsWith('.xapk') &&
          !lower.endsWith('.apks') &&
          !lower.endsWith('.aab')
        ) {
          return res.status(400).json({
            error:
              'Rejected file extension: Only .apk, .xapk, .apks, and .aab packages are allowed.',
            code: 'INVALID_EXTENSION',
          });
        }

        const sizeNum = Number(fileSize) || 0;
        if (sizeNum > 500 * 1024 * 1024) {
          return res.status(413).json({
            error: 'Package size exceeds maximum 500 MB threshold.',
          });
        }

        const target = await generateSignedUploadTarget({
          fileName,
          packageName,
          fileSize: sizeNum,
        });

        res.json(target);
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to initiate signed upload.',
        });
      }
    }
  );

  // Step 2 of Upload Management: Complete Upload, Validate Binary, Compute SHA-256, Scan & Quarantine/Promote
  app.post(
    '/api/admin/uploads/complete',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const {
          appId,
          fileKey,
          fileName,
          versionName,
          versionCode,
          minimumAndroidVersion,
          changelog,
          changelogBn,
          externalDownloadUrl,
        } = req.body || {};

        if (!appId || !fileKey || !versionName || !versionCode || !changelog) {
          return res.status(400).json({
            error:
              'Missing required release fields (appId, fileKey, versionName, versionCode, changelog).',
          });
        }

        const store = await getCatalogStore();
        const appRecord = store.apps.find((a) => a.id === Number(appId));
        if (!appRecord) {
          return res
            .status(404)
            .json({ error: 'Target application not found.' });
        }

        const quarantinePath = resolveSafeLocalPath(fileKey);
        if (!fs.existsSync(quarantinePath)) {
          return res.status(400).json({
            error:
              'Quarantined upload file not found in storage. Ensure the binary upload completed before finalizing.',
            code: 'QUARANTINE_FILE_MISSING',
          });
        }

        const fileBuffer = fs.readFileSync(quarantinePath);

        const validation = inspectAndValidatePackageBuffer(
          fileBuffer,
          fileName || path.basename(fileKey),
          appRecord.packageName
        );

        if (!validation.valid) {
          fs.unlinkSync(quarantinePath);
          await recordAuditLog({
            adminId: req.adminRecord?.id,
            adminEmail: req.adminRecord?.email || 'admin@speedx.store',
            action: 'UPLOAD_REJECTED_MALFORMED',
            entityType: 'release',
            entityId: String(appRecord.id),
            details: `Rejected upload for ${appRecord.packageName}: ${validation.error}`,
            ipHash: req.clientIpHash,
          });
          return res.status(422).json({
            error: validation.error,
            code: 'PACKAGE_VALIDATION_FAILED',
            sha256: validation.sha256,
          });
        }

        const scanResult = await scanPackageBuffer(
          fileBuffer,
          validation.sha256
        );

        let finalKey = fileKey;
        const isQuarantined =
          scanResult.quarantined ||
          scanResult.scanStatus === 'rejected_malware' ||
          validation.packageFormat === 'aab_bundle';

        if (!isQuarantined) {
          finalKey = promoteQuarantineToVerified(fileKey);
        }

        const releaseRecord = await createAppReleaseRecord({
          appId: appRecord.id,
          versionName: String(versionName),
          versionCode: Number(versionCode),
          minimumAndroidVersion:
            minimumAndroidVersion || 'Android 8.0 (API 26)',
          packageFormat: validation.packageFormat,
          installNotes: validation.installNotes,
          fileKey: finalKey,
          fileSize: validation.fileSize,
          sha256: validation.sha256,
          signatureFingerprint: validation.signatureFingerprint,
          changelog: String(changelog),
          changelogBn: changelogBn ? String(changelogBn) : undefined,
          scanStatus: scanResult.scanStatus,
          scanEngine: scanResult.scanEngine,
          scanReportSummary: scanResult.scanReportSummary,
          isQuarantined,
          externalDownloadUrl,
        });

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: isQuarantined
            ? 'RELEASE_QUARANTINED'
            : 'RELEASE_VALIDATED_CREATED',
          entityType: 'release',
          entityId: String(releaseRecord.id),
          details: `Release v${versionName} (${
            validation.packageFormat
          }, SHA-256: ${validation.sha256.slice(0, 12)}...) scan=${
            scanResult.scanStatus
          }`,
          ipHash: req.clientIpHash,
        });

        res.status(201).json({
          release: releaseRecord,
          validation,
          scanResult,
        });
      } catch (error: any) {
        console.error('POST /api/admin/uploads/complete error:', error);
        res.status(500).json({
          error: error.message || 'Failed to finalize package upload.',
        });
      }
    }
  );

  app.patch(
    '/api/admin/takedowns/:id',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const { status, adminResolutionNotes } = req.body || {};
        if (
          ![
            'pending_review',
            'under_investigation',
            'action_taken_removed',
            'rejected',
          ].includes(status)
        ) {
          return res.status(400).json({ error: 'Invalid takedown status.' });
        }

        const updated = await updateTakedownStatus({
          id,
          status,
          adminResolutionNotes:
            adminResolutionNotes || 'Reviewed by SpeedX Compliance Team.',
          adminId: req.adminRecord!.id,
        });

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@speedx.store',
          action: 'TAKEDOWN_STATUS_UPDATE',
          entityType: 'takedown',
          entityId: String(id),
          details: `Updated takedown ${updated?.referenceCode} to ${status}`,
          ipHash: req.clientIpHash,
        });

        res.json({ takedown: updated });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to update takedown request.',
        });
      }
    }
  );

  // ==========================================
  // PUBLIC USER ACCOUNTS & DOWNLOAD HISTORY APIs
  // ==========================================
  app.post('/api/users/register', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { displayName, email, password, gender } = req.body || {};
      if (!email || !String(email).includes('@') || !password) {
        return res.status(400).json({
          error: 'Valid email and password (minimum 4 characters) are required.',
        });
      }
      if (String(password).length < 4) {
        return res.status(400).json({
          error: 'Password must be at least 4 characters long.',
        });
      }

      const user = await registerPublicUser({
        displayName: String(displayName || ''),
        email: String(email),
        password: String(password),
        gender: gender === 'female' ? 'female' : 'male',
      });
      const token = createUserSessionToken(user);
      const profileData = await getPublicUserWithDownloads(user.email);

      res.status(201).json({
        token,
        user: profileData?.user || user,
        downloads: profileData?.downloads || [],
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Registration failed.',
      });
    }
  });

  app.post('/api/users/login', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({
          error: 'Email and password are required.',
        });
      }

      const user = await loginPublicUser({
        email: String(email),
        password: String(password),
      });
      if (!user) {
        return res.status(401).json({
          error: 'Invalid email or password. Please check your credentials or register a new account.',
        });
      }

      const token = createUserSessionToken(user);
      const profileData = await getPublicUserWithDownloads(user.email);

      res.json({
        token,
        user: profileData?.user || user,
        downloads: profileData?.downloads || [],
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Login failed.',
      });
    }
  });

  app.post('/api/users/google-sync', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { email, displayName } = req.body || {};
      if (!email || !String(email).includes('@')) {
        return res.status(400).json({ error: 'Valid Google email is required.' });
      }
      const user = await syncGooglePublicUser({
        email: String(email),
        displayName: displayName ? String(displayName) : undefined,
      });
      const token = createUserSessionToken(user);
      const profileData = await getPublicUserWithDownloads(user.email);
      res.json({
        token,
        user: profileData?.user || user,
        downloads: profileData?.downloads || [],
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to sync user profile.',
      });
    }
  });

  app.get('/api/users/me', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const verified = verifyUserSessionToken(rawBearer);
      if (!verified) {
        return res.status(401).json({ error: 'Not signed in.' });
      }
      const profileData = await getPublicUserWithDownloads(verified.email);
      if (!profileData) {
        return res.status(404).json({ error: 'User account not found.' });
      }
      res.json(profileData);
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to load user profile.',
      });
    }
  });

  app.delete('/api/users/downloads', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const verified = verifyUserSessionToken(rawBearer);
      if (!verified) {
        return res.status(401).json({ error: 'Not signed in.' });
      }
      await clearPublicUserDownloads(verified.email);
      res.json({ cleared: true, downloads: [] });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to clear download history.',
      });
    }
  });

  // User Profile, Gender & 2FA Security Updates
  app.patch('/api/users/profile', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const verified = verifyUserSessionToken(rawBearer);
      if (!verified) {
        return res.status(401).json({ error: 'Not signed in.' });
      }

      const updated = await updateUserProfileRecord(verified.email, req.body || {});
      res.json({ user: updated });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update profile.' });
    }
  });

  // VIP Premium Subscription Activation — Locked against unverified client self-activation!
  // Users must redeem an admin-issued Promo Code (/api/pro/promo-codes/redeem) or be activated by Admin (/api/admin/users/premium).
  app.post('/api/users/premium/subscribe', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const verified = verifyUserSessionToken(rawBearer);
      if (!verified) {
        return res.status(401).json({ error: 'Please sign in to activate VIP Premium.' });
      }
      return res.status(403).json({
        error:
          'Direct self-activation is disabled for security. Please submit your payment request and redeem the admin-issued Promo Code on the Pro Activation page.',
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Request failed.' });
    }
  });

  // ==========================================
  // VIP DEPOSIT REQUESTS, PROMO CODES & PRO MESSAGING APIS
  // ==========================================
  const VIP_REQUESTS_FILE = path.join(process.cwd(), 'data', 'vip_requests.json');
  let vipRequestsCache: any[] | null = null;
  let promoCodesCache: PromoCodeRecord[] | null = null;
  let proMessagesCache: ProMessageRecord[] | null = null;
  let paymentMethodsCache: any[] | null = null;

  const hydrateKvCachesFromPostgres = async () => {
    try {
      const [vipPg, promoPg, msgPg, payPg] = await Promise.all([
        pgGetKv<any[]>('vip_requests_v1'),
        pgGetKv<PromoCodeRecord[]>('promo_codes_v1'),
        pgGetKv<ProMessageRecord[]>('pro_messages_v1'),
        pgGetKv<any[]>('payment_methods_v1'),
      ]);
      if (Array.isArray(vipPg)) vipRequestsCache = vipPg;
      if (Array.isArray(promoPg)) promoCodesCache = promoPg;
      if (Array.isArray(msgPg)) proMessagesCache = msgPg;
      if (Array.isArray(payPg) && payPg.length > 0) paymentMethodsCache = payPg;
    } catch (err: any) {
      console.warn('KV cache hydration warning:', err?.message || err);
    }
  };
  void hydrateKvCachesFromPostgres();

  const getVipRequests = (): any[] => {
    if (vipRequestsCache !== null) return vipRequestsCache;
    try {
      if (fs.existsSync(VIP_REQUESTS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VIP_REQUESTS_FILE, 'utf-8'));
        if (Array.isArray(parsed)) {
          vipRequestsCache = parsed;
          return parsed;
        }
      }
    } catch {}
    return [];
  };
  const saveVipRequests = (reqs: any[]) => {
    vipRequestsCache = reqs;
    pgSetKv('vip_requests_v1', reqs).catch(() => {});
    try {
      fs.writeFileSync(VIP_REQUESTS_FILE, JSON.stringify(reqs, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save VIP requests locally:', e);
    }
  };

  const PROMO_CODES_FILE = path.join(process.cwd(), 'data', 'promo_codes.json');
  interface PromoCodeRecord {
    code: string;
    tierId: 'basic' | 'pro' | 'elite';
    planId: '7d' | '30d' | '365d';
    maxUses: number;
    usedCount: number;
    usedByEmails: string[];
    assignedToEmail?: string;
    note?: string;
    createdBy: string;
    active: boolean;
    manualExpired?: boolean;
    expiresAt?: string;
    issuedForRequestId?: string;
    redeemedAt?: string;
    createdAt: string;
  }
  const computePromoStatus = (pc: PromoCodeRecord): 'active' | 'used' | 'expired' => {
    if ((pc.usedCount || 0) >= (pc.maxUses || 1)) {
      return 'used';
    }
    if (pc.manualExpired || !pc.active) {
      return 'expired';
    }
    if (pc.expiresAt && new Date(pc.expiresAt).getTime() <= Date.now()) {
      return 'expired';
    }
    return 'active';
  };
  const getPromoCodes = (): PromoCodeRecord[] => {
    if (promoCodesCache !== null) return promoCodesCache;
    try {
      if (fs.existsSync(PROMO_CODES_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(PROMO_CODES_FILE, 'utf-8'));
        if (Array.isArray(parsed)) {
          promoCodesCache = parsed;
          return parsed;
        }
      }
    } catch {}
    return [];
  };
  const savePromoCodes = (codes: PromoCodeRecord[]) => {
    promoCodesCache = codes;
    pgSetKv('promo_codes_v1', codes).catch(() => {});
    try {
      fs.writeFileSync(PROMO_CODES_FILE, JSON.stringify(codes, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save promo codes locally:', e);
    }
  };
  const generateUniquePromoCode = (
    tierId: 'basic' | 'pro' | 'elite',
    existingSet: Set<string>,
    prefix?: string
  ): string => {
    const tierTag = tierId.toUpperCase();
    for (let attempt = 0; attempt < 25; attempt++) {
      const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
      const candidate = prefix
        ? `${prefix}-${rand}`
        : `BRTR-${tierTag}-${rand}`;
      if (!existingSet.has(candidate)) {
        existingSet.add(candidate);
        return candidate;
      }
    }
    const fallback = `BRTR-${tierTag}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    existingSet.add(fallback);
    return fallback;
  };

  const PRO_MESSAGES_FILE = path.join(process.cwd(), 'data', 'pro_messages.json');
  interface ProMessageRecord {
    id: string;
    threadId: string;
    userEmail?: string;
    userName: string;
    senderRole: 'user' | 'admin';
    text?: string;
    promoCode?: string;
    imageDataUrl?: string;
    voiceDataUrl?: string;
    voiceDurationSec?: number;
    createdAt: string;
  }
  const getProMessages = (): ProMessageRecord[] => {
    if (proMessagesCache !== null) return proMessagesCache;
    try {
      if (fs.existsSync(PRO_MESSAGES_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(PRO_MESSAGES_FILE, 'utf-8'));
        if (Array.isArray(parsed)) {
          proMessagesCache = parsed;
          return parsed;
        }
      }
    } catch {}
    return [];
  };
  const saveProMessages = (msgs: ProMessageRecord[]) => {
    proMessagesCache = msgs;
    pgSetKv('pro_messages_v1', msgs).catch(() => {});
    try {
      fs.writeFileSync(PRO_MESSAGES_FILE, JSON.stringify(msgs, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save pro messages locally:', e);
    }
  };

  const PAYMENT_METHODS_FILE = path.join(process.cwd(), 'data', 'payment_methods.json');
  const getDefaultPaymentMethods = () => [
    {
      id: 'bkash',
      name: 'bKash (বিকাশ)',
      type: 'MFS',
      accountNumber: '01746006650',
      accountType: 'Personal',
      instruction: 'Send Money to 01746006650 or 01320492275',
      active: true,
    },
    {
      id: 'nagad',
      name: 'Nagad (নগদ)',
      type: 'MFS',
      accountNumber: '01320492275',
      accountType: 'Personal',
      instruction: 'Send Money to Nagad Personal 01320492275',
      active: true,
    },
    {
      id: 'rocket',
      name: 'Rocket (রকেট)',
      type: 'MFS',
      accountNumber: '01746006650',
      accountType: 'Personal',
      instruction: 'Send Money to Rocket Personal 01746006650 or 01643920399',
      active: true,
    },
    {
      id: 'upay',
      name: 'Upay (উপায়)',
      type: 'MFS',
      accountNumber: '01320492275',
      accountType: 'Personal',
      instruction: 'Send Money to Upay 01320492275',
      active: true,
    },
    {
      id: 'crypto_ton',
      name: 'TON Network (The Open Network)',
      type: 'CRYPTO',
      cryptoNetwork: 'TON',
      walletAddress: 'UQDRlCaYbuqJXHI0l04aq9vrPvlnIyfmQ4d-9vgS_E4eVBVR',
      instruction: 'Deposit TON coin or USDT on TON chain',
      active: true,
    },
    {
      id: 'crypto_trc',
      name: 'TRON TRC20 (USDT)',
      type: 'CRYPTO',
      cryptoNetwork: 'TRON TRC20',
      walletAddress: '0xf94710c72b9cdf037c5f86c6727fb9b056b6084a',
      instruction: 'Deposit USDT on TRC20 network',
      active: true,
    },
    {
      id: 'crypto_bep',
      name: 'Binance BEP20 (BNB / USDT)',
      type: 'CRYPTO',
      cryptoNetwork: 'Binance BEP20',
      walletAddress: 'F644ywMLzhYddj8dkxhWVQXMXMRXJ3XsjHuxxY6BUPp3',
      instruction: 'Deposit BNB or BEP20 USDT',
      active: true,
    },
    {
      id: 'crypto_pol',
      name: 'Polygon (POL / MATIC)',
      type: 'CRYPTO',
      cryptoNetwork: 'Polygon',
      walletAddress: '0x6fd8b98a84dfd51dd3be4ee3e0ad0e4b920841d0',
      instruction: 'Deposit POL / MATIC or Polygon USDT',
      active: true,
    },
    {
      id: 'crypto_sol',
      name: 'Solana (SOL)',
      type: 'CRYPTO',
      cryptoNetwork: 'Solana',
      walletAddress: '0x05a7be0be670b8dccc40f9bd00cfefed3785d314',
      instruction: 'Deposit SOL or SPL tokens',
      active: true,
    },
    {
      id: 'crypto_erc',
      name: 'Ethereum ERC20 (ETH / USDT)',
      type: 'CRYPTO',
      cryptoNetwork: 'Ethereum ERC20',
      walletAddress: '0x018abcfdbb25cad3afd426cca77ad9d64692a257',
      instruction: 'Deposit ERC20 USDT or ETH',
      active: true,
    },
    {
      id: 'crypto_arb',
      name: 'Arbitrum (ARB)',
      type: 'CRYPTO',
      cryptoNetwork: 'Arbitrum',
      walletAddress: '0xe75b4bcac297fd40330fdadded50fec92394d625',
      instruction: 'Deposit ARB or Arbitrum One tokens',
      active: true,
    },
  ];

  const getPaymentMethods = (): any[] => {
    if (paymentMethodsCache !== null) return paymentMethodsCache;
    try {
      if (fs.existsSync(PAYMENT_METHODS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(PAYMENT_METHODS_FILE, 'utf-8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          paymentMethodsCache = parsed;
          return parsed;
        }
      }
    } catch {}
    const defaults = getDefaultPaymentMethods();
    paymentMethodsCache = defaults;
    try {
      fs.writeFileSync(PAYMENT_METHODS_FILE, JSON.stringify(defaults, null, 2), 'utf-8');
    } catch {}
    return defaults;
  };

  const savePaymentMethods = (methods: any[]) => {
    paymentMethodsCache = methods;
    pgSetKv('payment_methods_v1', methods).catch(() => {});
    try {
      fs.writeFileSync(PAYMENT_METHODS_FILE, JSON.stringify(methods, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save payment methods locally:', e);
    }
  };

  // Public payment methods feed
  app.get('/api/payment-methods', async (_req, res) => {
    try {
      const methods = getPaymentMethods().filter((m) => m.active !== false);
      res.json({ methods });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load payment methods.' });
    }
  });

  // User submits a deposit request
  app.post('/api/vip/deposit-request', async (req, res) => {
    try {
      const body = req.body || {};
      const deposit = {
        ...body,
        id: body.id || `VIP-${Date.now().toString().slice(-6)}`,
        timestamp: body.timestamp || Date.now(),
        createdAt: body.createdAt || new Date().toISOString(),
        status: body.status || 'pending',
        statusStep: body.statusStep || 2,
        amount: body.amount || body.amountSent || body.amountExpected || '',
        currency: body.currency || (body.cryptoNetwork ? body.cryptoNetwork : 'BDT (৳)'),
        receiverAccount: body.receiverAccount || body.accountUsed || 'Official Account',
        network: body.network || body.cryptoNetwork || undefined,
        screenshotDataUrl:
          typeof body.screenshotDataUrl === 'string' && body.screenshotDataUrl.length < 4_500_000
            ? body.screenshotDataUrl
            : undefined,
      };

      const requests = getVipRequests();
      requests.unshift(deposit);
      saveVipRequests(requests.slice(0, 200));

      res.json({ success: true, request: deposit });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to submit deposit.' });
    }
  });

  // User tracks their own submitted deposit requests & live approval status
  app.get('/api/vip/my-requests', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verified = verifyUserSessionToken(rawBearer);

      const queryEmail = String(req.query.email || '').trim().toLowerCase();
      const targetEmail = verified?.email?.toLowerCase() || queryEmail;
      const idsParam = String(req.query.ids || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const all = getVipRequests();
      const filtered = all.filter((r) => {
        if (targetEmail && r.userEmail && String(r.userEmail).toLowerCase() === targetEmail) {
          return true;
        }
        if (idsParam.length > 0 && idsParam.includes(r.id)) {
          return true;
        }
        return false;
      });

      res.json({ requests: filtered });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load requests.' });
    }
  });

  // Admin lists all VIP deposit requests
  app.get('/api/admin/vip/requests', requireAuth, async (_req, res) => {
    try {
      const requests = getVipRequests();
      res.json({ requests });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load VIP requests.' });
    }
  });

  // Admin approves (via Promo Code issuance) or rejects a VIP deposit request
  app.post('/api/admin/vip/requests/:id/action', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { action, promoCode: customPromoCode, expiresInDays } = req.body || {}; // 'approve' | 'reject'
      const requests = getVipRequests();
      const target = requests.find((r) => r.id === id);

      if (!target) {
        return res.status(404).json({ error: 'VIP deposit request not found.' });
      }

      let issuedPromo: PromoCodeRecord | null = null;

      if (action === 'approve') {
        const validTier: 'basic' | 'pro' | 'elite' =
          target.tierId === 'elite' || target.tierId === 'basic' ? target.tierId : 'pro';
        const planId: '7d' | '30d' | '365d' =
          validTier === 'elite' ? '365d' : validTier === 'basic' ? '7d' : '30d';

        const codes = getPromoCodes();
        const existingSet = new Set(codes.map((c) => c.code.toUpperCase()));
        const cleanCustom = String(customPromoCode || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '');

        const codeStr =
          cleanCustom && !existingSet.has(cleanCustom)
            ? cleanCustom
            : generateUniquePromoCode(validTier, existingSet);

        const validUserEmail =
          target.userEmail && target.userEmail !== 'guest@brotherstore.local'
            ? String(target.userEmail).trim().toLowerCase()
            : undefined;

        const daysNum = Number(expiresInDays);
        const expiresAt =
          daysNum > 0
            ? new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000).toISOString()
            : undefined;

        issuedPromo = {
          code: codeStr,
          tierId: validTier,
          planId,
          maxUses: 1,
          usedCount: 0,
          usedByEmails: [],
          assignedToEmail: validUserEmail,
          note: `Issued for VIP Request #${target.id} (${target.method})`,
          createdBy: req.adminRecord?.email || 'admin@brother.store',
          active: true,
          expiresAt,
          issuedForRequestId: target.id,
          createdAt: new Date().toISOString(),
        };

        codes.unshift(issuedPromo);
        savePromoCodes(codes.slice(0, 500));

        target.status = 'verified';
        target.statusStep = 3;
        target.reviewedAt = Date.now();
        target.issuedPromoCode = issuedPromo.code;
        target.activationMode = 'promo_code';

        // Deliver Promo Code directly into user support inbox & promo list
        const threadKey = (target.threadId || target.userEmail || '').trim().toLowerCase();
        if (threadKey) {
          const msgs = getProMessages();
          msgs.push({
            id: `msg-vip-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            threadId: threadKey,
            userEmail: validUserEmail || undefined,
            userName: target.userName || target.userEmail || 'VIP Member',
            senderRole: 'admin',
            promoCode: issuedPromo.code,
            text: `আপনার পেমেন্ট রিকোয়েস্ট (#${target.id}, TrxID: ${target.trxId}) অ্যাপ্রুভ হয়েছে! নিচের প্রোমো কোডটি কপি করে "প্রোমো কোড" বক্সে বসালেই সাথে সাথে প্রো অ্যাক্টিভ হয়ে যাবে।`,
            createdAt: new Date().toISOString(),
          });
          saveProMessages(msgs.slice(-500));
        }
      } else if (action === 'reject') {
        target.status = 'rejected';
        target.statusStep = 1;
        target.reviewedAt = Date.now();
      }

      saveVipRequests(requests);
      res.json({ success: true, request: target, promoCode: issuedPromo });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to process VIP request action.' });
    }
  });

  // Admin batch-approves multiple pending VIP requests & issues promo codes for all of them
  app.post('/api/admin/vip/requests/bulk-approve', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { requestIds, expiresInDays } = req.body || {};
      const ids = Array.isArray(requestIds) ? requestIds.map(String) : [];
      if (ids.length === 0) {
        return res.status(400).json({ error: 'Select at least one VIP request.' });
      }

      const requests = getVipRequests();
      const codes = getPromoCodes();
      const existingSet = new Set(codes.map((c) => c.code.toUpperCase()));
      const msgs = getProMessages();
      const issuedCodes: PromoCodeRecord[] = [];
      const daysNum = Number(expiresInDays);
      const expiresAt =
        daysNum > 0
          ? new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000).toISOString()
          : undefined;

      for (const reqItem of requests) {
        if (!ids.includes(reqItem.id) || reqItem.status !== 'pending') continue;
        const validTier: 'basic' | 'pro' | 'elite' =
          reqItem.tierId === 'elite' || reqItem.tierId === 'basic' ? reqItem.tierId : 'pro';
        const planId: '7d' | '30d' | '365d' =
          validTier === 'elite' ? '365d' : validTier === 'basic' ? '7d' : '30d';

        const codeStr = generateUniquePromoCode(validTier, existingSet);
        const validUserEmail =
          reqItem.userEmail && reqItem.userEmail !== 'guest@brotherstore.local'
            ? String(reqItem.userEmail).trim().toLowerCase()
            : undefined;

        const promo: PromoCodeRecord = {
          code: codeStr,
          tierId: validTier,
          planId,
          maxUses: 1,
          usedCount: 0,
          usedByEmails: [],
          assignedToEmail: validUserEmail,
          note: `Batch issued for VIP Request #${reqItem.id}`,
          createdBy: req.adminRecord?.email || 'admin@brother.store',
          active: true,
          expiresAt,
          issuedForRequestId: reqItem.id,
          createdAt: new Date().toISOString(),
        };
        codes.unshift(promo);
        issuedCodes.push(promo);

        reqItem.status = 'verified';
        reqItem.statusStep = 3;
        reqItem.reviewedAt = Date.now();
        reqItem.issuedPromoCode = promo.code;
        reqItem.activationMode = 'promo_code';

        const threadKey = (reqItem.threadId || reqItem.userEmail || '').trim().toLowerCase();
        if (threadKey) {
          msgs.push({
            id: `msg-vip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadId: threadKey,
            userEmail: validUserEmail || undefined,
            userName: reqItem.userName || reqItem.userEmail || 'VIP Member',
            senderRole: 'admin',
            promoCode: promo.code,
            text: `আপনার পেমেন্ট রিকোয়েস্ট (#${reqItem.id}) অ্যাপ্রুভ হয়েছে! প্রোমো কোডটি কপি করে অ্যাক্টিভেট করুন।`,
            createdAt: new Date().toISOString(),
          });
        }
      }

      savePromoCodes(codes.slice(0, 500));
      saveVipRequests(requests);
      saveProMessages(msgs.slice(-500));

      res.json({
        success: true,
        approvedCount: issuedCodes.length,
        promoCodes: issuedCodes,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Bulk approval failed.' });
    }
  });

  // ==========================================
  // PRO ACTIVATION PROMO CODES & USER-ADMIN MESSAGING APIS
  // ==========================================
  app.get('/api/pro/my-promo-codes', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verified = verifyUserSessionToken(rawBearer);

      const queryEmail = String(req.query.email || '').trim().toLowerCase();
      const targetEmail = verified?.email?.toLowerCase() || queryEmail;
      const threadIdParam = String(req.query.threadId || '').trim().toLowerCase() || targetEmail;
      const reqIdsParam = String(req.query.requestIds || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const threadPromoSet = new Set<string>();
      if (threadIdParam) {
        for (const m of getProMessages()) {
          if (m.threadId.toLowerCase() === threadIdParam && m.promoCode) {
            threadPromoSet.add(m.promoCode.toUpperCase());
          }
        }
      }

      const codes = getPromoCodes();
      const matched = codes
        .filter((pc) => {
          if (targetEmail && pc.assignedToEmail?.toLowerCase() === targetEmail) return true;
          if (targetEmail && pc.usedByEmails.some((e) => e.toLowerCase() === targetEmail)) return true;
          if (pc.issuedForRequestId && reqIdsParam.includes(pc.issuedForRequestId)) return true;
          if (threadPromoSet.has(pc.code.toUpperCase())) return true;
          return false;
        })
        .map((pc) => ({
          ...pc,
          status: computePromoStatus(pc),
        }));

      res.json({ promoCodes: matched });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load user promo codes.' });
    }
  });

  app.post('/api/pro/promo-codes/redeem', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verified = verifyUserSessionToken(rawBearer);

      if (!verified) {
        return res.status(401).json({
          error: 'অনুগ্রহ করে প্রোমো কোড দিয়ে প্রো অ্যাক্টিভ করতে আগে আপনার একাউন্টে লগইন বা সাইন-আপ করুন।',
          requiresAuth: true,
        });
      }

      const rawCode = String(req.body?.code || '').trim().toUpperCase();
      if (!rawCode) {
        return res.status(400).json({ error: 'অনুগ্রহ করে সঠিক প্রোমো কোড লিখুন।' });
      }

      const codes = getPromoCodes();
      const promo = codes.find((c) => c.code.toUpperCase() === rawCode);
      if (!promo) {
        return res.status(404).json({ error: 'এই প্রোমো কোডটি পাওয়া যায়নি। অনুগ্রহ করে সঠিক কোড যাচাই করুন।' });
      }

      const promoStatus = computePromoStatus(promo);
      if (promoStatus === 'used') {
        return res.status(400).json({ error: 'এই প্রোমো কোডটি ইতিমধ্যেই ব্যবহৃত হয়ে গেছে (Used)।' });
      }
      if (promoStatus === 'expired') {
        return res.status(400).json({ error: 'এই প্রোমো কোডটির মেয়াদ শেষ বা নিষ্ক্রিয় করা হয়েছে (Expired)।' });
      }

      const userEmailLower = verified.email.toLowerCase();
      if (promo.assignedToEmail && promo.assignedToEmail.toLowerCase() !== userEmailLower) {
        return res.status(403).json({
          error: 'এই প্রোমো কোডটি শুধুমাত্র নির্ধারিত ইউজারের ইমেইলের জন্য বরাদ্দ।',
        });
      }

      if (promo.usedByEmails.includes(userEmailLower)) {
        return res.status(400).json({ error: 'আপনি ইতিমধ্যেই এই প্রোমো কোডটি ব্যবহার করেছেন।' });
      }

      const premiumResult = await updateUserPremiumSubscription(verified.email, promo.planId);
      promo.usedCount += 1;
      promo.usedByEmails.push(userEmailLower);
      promo.redeemedAt = new Date().toISOString();
      if (promo.usedCount >= promo.maxUses) {
        promo.active = false;
      }
      savePromoCodes(codes);

      // Mark linked VIP request as redeemed if present
      if (promo.issuedForRequestId) {
        const requests = getVipRequests();
        const linkedReq = requests.find((r) => r.id === promo.issuedForRequestId);
        if (linkedReq) {
          linkedReq.promoRedeemedAt = promo.redeemedAt;
          linkedReq.redeemedBy = userEmailLower;
          saveVipRequests(requests);
        }
      }

      const profileData = await getPublicUserWithDownloads(verified.email);

      res.json({
        success: true,
        promo: {
          code: promo.code,
          tierId: promo.tierId,
          planId: promo.planId,
          status: computePromoStatus(promo),
        },
        premium: premiumResult,
        user: profileData?.user || null,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to redeem promo code.' });
    }
  });

  app.get('/api/admin/pro/promo-codes', requireAuth, async (_req, res) => {
    try {
      const codes = getPromoCodes().map((pc) => ({
        ...pc,
        status: computePromoStatus(pc),
      }));
      const summary = {
        total: codes.length,
        active: codes.filter((c) => c.status === 'active').length,
        used: codes.filter((c) => c.status === 'used').length,
        expired: codes.filter((c) => c.status === 'expired').length,
      };
      res.json({ promoCodes: codes, summary });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load promo codes.' });
    }
  });

  app.post('/api/admin/pro/promo-codes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { code, tierId, maxUses, assignedToEmail, note, quantity, expiresInDays } = req.body || {};
      const validTier: 'basic' | 'pro' | 'elite' =
        tierId === 'basic' || tierId === 'elite' ? tierId : 'pro';
      const planId: '7d' | '30d' | '365d' =
        validTier === 'elite' ? '365d' : validTier === 'basic' ? '7d' : '30d';

      const qty = Math.min(50, Math.max(1, Number(quantity) || 1));
      const daysNum = Number(expiresInDays);
      const expiresAt =
        daysNum > 0
          ? new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000).toISOString()
          : undefined;

      const codes = getPromoCodes();
      const existingSet = new Set(codes.map((c) => c.code.toUpperCase()));
      const cleanCustom = String(code || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');

      if (qty === 1 && cleanCustom && existingSet.has(cleanCustom)) {
        return res.status(409).json({ error: `Promo code "${cleanCustom}" already exists.` });
      }

      const created: PromoCodeRecord[] = [];
      for (let i = 0; i < qty; i++) {
        const finalCode =
          qty === 1 && cleanCustom
            ? cleanCustom
            : generateUniquePromoCode(validTier, existingSet, cleanCustom || undefined);

        const record: PromoCodeRecord = {
          code: finalCode,
          tierId: validTier,
          planId,
          maxUses: Math.max(1, Number(maxUses) || 1),
          usedCount: 0,
          usedByEmails: [],
          assignedToEmail: assignedToEmail ? String(assignedToEmail).trim().toLowerCase() : undefined,
          note: note ? String(note).trim() : undefined,
          createdBy: req.adminRecord?.email || 'admin@brother.store',
          active: true,
          expiresAt,
          createdAt: new Date().toISOString(),
        };
        created.push(record);
      }

      const merged = [...created, ...codes].slice(0, 500);
      savePromoCodes(merged);

      const enriched = created.map((c) => ({ ...c, status: computePromoStatus(c) }));
      res.status(201).json({
        promoCode: enriched[0],
        promoCodes: enriched,
        count: enriched.length,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to create promo code.' });
    }
  });

  app.patch('/api/admin/pro/promo-codes/:code', requireAuth, async (req, res) => {
    try {
      const targetCode = String(req.params.code || '').trim().toUpperCase();
      const { action, expiresInDays } = req.body || {}; // 'activate' | 'expire' | 'reset_uses'
      const codes = getPromoCodes();
      const promo = codes.find((c) => c.code.toUpperCase() === targetCode);
      if (!promo) {
        return res.status(404).json({ error: 'Promo code not found.' });
      }

      if (action === 'expire') {
        promo.active = false;
        promo.manualExpired = true;
      } else if (action === 'activate') {
        promo.active = true;
        promo.manualExpired = false;
        if (promo.expiresAt && new Date(promo.expiresAt).getTime() <= Date.now()) {
          promo.expiresAt = undefined;
        }
        if ((promo.usedCount || 0) >= (promo.maxUses || 1)) {
          promo.maxUses = (promo.usedCount || 0) + 1;
        }
      } else if (action === 'reset_uses') {
        promo.usedCount = 0;
        promo.usedByEmails = [];
        promo.active = true;
        promo.manualExpired = false;
        promo.redeemedAt = undefined;
      }

      if (typeof expiresInDays === 'number' && expiresInDays > 0) {
        promo.expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
      }

      savePromoCodes(codes);
      res.json({
        promoCode: { ...promo, status: computePromoStatus(promo) },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update promo code status.' });
    }
  });

  app.post('/api/admin/pro/promo-codes/bulk-action', requireAuth, async (req, res) => {
    try {
      const { codes: targetList, action } = req.body || {}; // 'activate' | 'expire' | 'delete'
      const codeSet = new Set(
        (Array.isArray(targetList) ? targetList : []).map((c) => String(c).trim().toUpperCase())
      );
      if (codeSet.size === 0) {
        return res.status(400).json({ error: 'Select at least one promo code.' });
      }

      let allCodes = getPromoCodes();
      if (action === 'delete') {
        allCodes = allCodes.filter((c) => !codeSet.has(c.code.toUpperCase()));
      } else {
        for (const pc of allCodes) {
          if (!codeSet.has(pc.code.toUpperCase())) continue;
          if (action === 'expire') {
            pc.active = false;
            pc.manualExpired = true;
          } else if (action === 'activate') {
            pc.active = true;
            pc.manualExpired = false;
            if (pc.expiresAt && new Date(pc.expiresAt).getTime() <= Date.now()) {
              pc.expiresAt = undefined;
            }
            if ((pc.usedCount || 0) >= (pc.maxUses || 1)) {
              pc.maxUses = (pc.usedCount || 0) + 1;
            }
          }
        }
      }

      savePromoCodes(allCodes);
      res.json({
        success: true,
        promoCodes: allCodes.map((pc) => ({ ...pc, status: computePromoStatus(pc) })),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Bulk promo code update failed.' });
    }
  });

  app.delete('/api/admin/pro/promo-codes/:code', requireAuth, async (req, res) => {
    try {
      const targetCode = String(req.params.code || '').trim().toUpperCase();
      const updated = getPromoCodes().filter((c) => c.code.toUpperCase() !== targetCode);
      savePromoCodes(updated);
      res.json({ deleted: true, code: targetCode });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete promo code.' });
    }
  });

  // User Pro Support Chat (Text, Voice Audio, Image, Admin Promo Code Reply)
  app.get('/api/pro/messages', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verified = verifyUserSessionToken(rawBearer);

      const queryThread = String(req.query.threadId || '').trim().toLowerCase();
      const targetThread = verified?.email?.toLowerCase() || queryThread;

      if (!targetThread) {
        return res.json({ messages: [] });
      }

      const msgs = getProMessages().filter((m) => m.threadId.toLowerCase() === targetThread);
      res.json({ messages: msgs, threadId: targetThread });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load messages.' });
    }
  });

  app.post('/api/pro/messages', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verified = verifyUserSessionToken(rawBearer);

      const { threadId, userName, text, imageDataUrl, voiceDataUrl, voiceDurationSec } = req.body || {};
      const resolvedThread = (verified?.email || String(threadId || '')).trim().toLowerCase();

      if (!resolvedThread) {
        return res.status(400).json({ error: 'Thread ID or account session is required.' });
      }
      if (!text && !imageDataUrl && !voiceDataUrl) {
        return res.status(400).json({ error: 'Message text, image, or voice audio is required.' });
      }
      if (imageDataUrl && String(imageDataUrl).length > 5_000_000) {
        return res.status(413).json({ error: 'Image size too large (max 3.5MB).' });
      }
      if (voiceDataUrl && String(voiceDataUrl).length > 6_000_000) {
        return res.status(413).json({ error: 'Voice note too large (max 4MB).' });
      }

      const msg: ProMessageRecord = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        threadId: resolvedThread,
        userEmail: verified?.email || (resolvedThread.includes('@') ? resolvedThread : undefined),
        userName: verified?.displayName || String(userName || 'Store Visitor').trim(),
        senderRole: 'user',
        text: text ? String(text).trim() : undefined,
        imageDataUrl: imageDataUrl ? String(imageDataUrl) : undefined,
        voiceDataUrl: voiceDataUrl ? String(voiceDataUrl) : undefined,
        voiceDurationSec: voiceDurationSec ? Number(voiceDurationSec) : undefined,
        createdAt: new Date().toISOString(),
      };

      const msgs = getProMessages();
      msgs.push(msg);
      saveProMessages(msgs.slice(-500));

      res.status(201).json({ message: msg });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to send message.' });
    }
  });

  app.get('/api/admin/pro/messages', requireAuth, async (_req, res) => {
    try {
      const msgs = getProMessages();
      const threadsMap = new Map<
        string,
        {
          threadId: string;
          userEmail?: string;
          userName: string;
          lastMessageAt: string;
          messageCount: number;
          messages: ProMessageRecord[];
        }
      >();

      for (const m of msgs) {
        const key = m.threadId.toLowerCase();
        const existing = threadsMap.get(key);
        if (!existing) {
          threadsMap.set(key, {
            threadId: key,
            userEmail: m.userEmail,
            userName: m.userName || key,
            lastMessageAt: m.createdAt,
            messageCount: 1,
            messages: [m],
          });
        } else {
          existing.messages.push(m);
          existing.messageCount += 1;
          existing.lastMessageAt = m.createdAt;
          if (m.senderRole === 'user' && m.userName) {
            existing.userName = m.userName;
          }
          if (m.userEmail) existing.userEmail = m.userEmail;
        }
      }

      const threads = Array.from(threadsMap.values()).sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      );

      res.json({ threads, messages: msgs });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch user messages.' });
    }
  });

  app.post('/api/admin/pro/messages', requireAuth, async (req, res) => {
    try {
      const { threadId, userEmail, userName, text, promoCode, imageDataUrl, voiceDataUrl, voiceDurationSec } =
        req.body || {};

      const resolvedThread = String(threadId || userEmail || '').trim().toLowerCase();
      if (!resolvedThread) {
        return res.status(400).json({ error: 'Recipient thread ID or email is required.' });
      }
      if (!text && !promoCode && !imageDataUrl && !voiceDataUrl) {
        return res.status(400).json({ error: 'Reply content, promo code, image, or voice is required.' });
      }

      const msg: ProMessageRecord = {
        id: `msg-adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        threadId: resolvedThread,
        userEmail: userEmail ? String(userEmail).trim() : resolvedThread.includes('@') ? resolvedThread : undefined,
        userName: String(userName || 'User'),
        senderRole: 'admin',
        text: text ? String(text).trim() : undefined,
        promoCode: promoCode ? String(promoCode).trim().toUpperCase() : undefined,
        imageDataUrl: imageDataUrl ? String(imageDataUrl) : undefined,
        voiceDataUrl: voiceDataUrl ? String(voiceDataUrl) : undefined,
        voiceDurationSec: voiceDurationSec ? Number(voiceDurationSec) : undefined,
        createdAt: new Date().toISOString(),
      };

      const msgs = getProMessages();
      msgs.push(msg);
      saveProMessages(msgs.slice(-500));

      res.status(201).json({ message: msg });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to send admin message.' });
    }
  });

  // Admin gets payment methods
  app.get('/api/admin/payment-methods', requireAuth, async (_req, res) => {
    try {
      const methods = getPaymentMethods();
      res.json({ methods });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load payment methods.' });
    }
  });

  // Admin updates payment methods
  app.post('/api/admin/payment-methods', requireAuth, async (req, res) => {
    try {
      const { methods } = req.body || {};
      if (!Array.isArray(methods)) {
        return res.status(400).json({ error: 'Methods array required.' });
      }
      savePaymentMethods(methods);
      res.json({ success: true, methods });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save payment methods.' });
    }
  });

  // ==========================================
  // REAL-TIME COINGECKO CRYPTO PRICE FETCHER
  // ==========================================
  let cachedCryptoPrices: any = null;
  let lastCryptoFetchTime = 0;

  app.get('/api/crypto/prices', async (_req, res) => {
    try {
      const now = Date.now();
      // Cache for 45 seconds to stay well within CoinGecko public limits
      if (cachedCryptoPrices && now - lastCryptoFetchTime < 45000) {
        return res.json({
          ...cachedCryptoPrices,
          cached: true,
          ageSeconds: Math.round((now - lastCryptoFetchTime) / 1000),
        });
      }

      const coingeckoUrl =
        'https://api.coingecko.com/api/v3/simple/price?ids=the-open-network,solana,ethereum,matic-network,tether&vs_currencies=usd&include_24hr_change=true';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(coingeckoUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'BrotherStore/3.0',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const prices = {
          TON: data['the-open-network']?.usd || 5.25,
          SOL: data['solana']?.usd || 185.0,
          ETH: data['ethereum']?.usd || 3150.0,
          POL: data['matic-network']?.usd || 0.45,
          TRC: 1.0,
          ERC: 1.0,
          BEP: 1.0,
          ARB: 1.0,
        };
        const changes = {
          TON: data['the-open-network']?.usd_24h_change || 0,
          SOL: data['solana']?.usd_24h_change || 0,
          ETH: data['ethereum']?.usd_24h_change || 0,
          POL: data['matic-network']?.usd_24h_change || 0,
          TRC: 0,
          ERC: 0,
          BEP: 0,
          ARB: 0,
        };

        cachedCryptoPrices = {
          prices,
          changes,
          lastUpdated: now,
          source: 'CoinGecko API (Live)',
        };
        lastCryptoFetchTime = now;

        return res.json({
          ...cachedCryptoPrices,
          cached: false,
        });
      }

      // If CoinGecko returned 429 or non-ok, fall back to cached or default
      if (cachedCryptoPrices) {
        return res.json({
          ...cachedCryptoPrices,
          cached: true,
          fallback: true,
        });
      }

      res.json({
        prices: {
          TON: 5.25,
          SOL: 185.0,
          ETH: 3150.0,
          POL: 0.45,
          TRC: 1.0,
          ERC: 1.0,
          BEP: 1.0,
          ARB: 1.0,
        },
        changes: { TON: 1.5, SOL: -0.8, ETH: 2.1, POL: 0.3, TRC: 0 },
        lastUpdated: now,
        source: 'Default Market Reference',
      });
    } catch {
      // Fallback on network timeout
      res.json({
        prices: cachedCryptoPrices?.prices || {
          TON: 5.25,
          SOL: 185.0,
          ETH: 3150.0,
          POL: 0.45,
          TRC: 1.0,
          ERC: 1.0,
          BEP: 1.0,
          ARB: 1.0,
        },
        changes: cachedCryptoPrices?.changes || { TON: 0, SOL: 0, ETH: 0, POL: 0, TRC: 0 },
        lastUpdated: Date.now(),
        source: 'Market Reference Fallback',
      });
    }
  });

  // 2FA Authenticator Rolling Code Generator Endpoint (TOTP & Demo OTP Helper)
  app.post('/api/users/2fa/generate-secret', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const rawBearer = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const verified = verifyUserSessionToken(rawBearer);
      const emailSeed = verified ? verified.email : 'brother-user';
      const secret = `BRTR-${crypto.createHash('md5').update(emailSeed).digest('hex').slice(0, 12).toUpperCase()}`;

      // Simulate a standard 6-digit rolling OTP that updates every 30 seconds
      const timeStep = Math.floor(Date.now() / 30000);
      const otpHash = crypto.createHmac('sha1', secret).update(String(timeStep)).digest('hex');
      const rollingOtp = String(parseInt(otpHash.slice(-6), 16) % 1000000).padStart(6, '0');

      res.json({
        secret,
        rollingOtp,
        validSeconds: 30 - (Math.floor(Date.now() / 1000) % 30),
        issuer: 'Brother Store',
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to generate 2FA secret.' });
    }
  });

  // ==========================================
  // REAL USER REVIEWS & RATINGS APIs
  // ==========================================
  app.get('/api/apps/:slug/reviews', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const reviews = await listCatalogAppReviews(req.params.slug);
      res.json({ reviews });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load reviews.' });
    }
  });

  app.post('/api/apps/:slug/reviews', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { rating, userName, userEmail, comment, userId } = req.body || {};
      if (!comment || !String(comment).trim()) {
        return res.status(400).json({ error: 'Review comment cannot be empty.' });
      }

      const review = await submitCatalogAppReview({
        appSlug: req.params.slug,
        rating: Number(rating) || 5,
        userName: String(userName || 'Brother Gamer'),
        userEmail: userEmail ? String(userEmail) : undefined,
        comment: String(comment),
        userId: userId ? String(userId) : undefined,
      });

      res.status(201).json({ review });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to submit review.' });
    }
  });

  app.get('/api/admin/reviews', requireAuth, async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const reviews = await listCatalogAppReviews();
      res.json({ reviews });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch reviews.' });
    }
  });

  app.post('/api/admin/reviews/:id/reply', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureDatabaseSeeded();
      const { reply } = req.body || {};
      if (!reply || !String(reply).trim()) {
        return res.status(400).json({ error: 'Reply text is required.' });
      }
      const updated = await adminReplyToReview(
        req.params.id,
        String(reply).trim(),
        req.adminRecord?.email || 'admin@brother.store'
      );
      res.json({ review: updated });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to reply to review.' });
    }
  });

  app.delete('/api/admin/reviews/:id', requireAuth, async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const result = await deleteCatalogReview(req.params.id);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete review.' });
    }
  });

  // ==========================================
  // DEVELOPER MODE APIs (/api/developer/*)
  // ==========================================
  app.post('/api/developer/auth/register', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { name, nameBn, email, password, websiteUrl, bio } = req.body || {};
      const dev = await registerDeveloperAccount({
        name,
        nameBn,
        email,
        password,
        websiteUrl,
        bio,
      });
      res.status(201).json({ developer: dev });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Developer registration failed.' });
    }
  });

  app.post('/api/developer/auth/login', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const { email, password } = req.body || {};
      const dev = await loginDeveloperAccount({ email, password });
      res.json({ developer: dev });
    } catch (error: any) {
      res.status(401).json({ error: error.message || 'Developer login failed.' });
    }
  });

  app.get('/api/developer/profile/:id', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const devId = Number(req.params.id);
      const data = await getDeveloperProfileAndApps(devId);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load developer profile.' });
    }
  });

  app.post('/api/developer/apps/publish', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const body = req.body || {};
      const result = await publishDeveloperLinkApp(body);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to publish app.' });
    }
  });

  app.delete('/api/developer/apps/:id', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const appId = Number(req.params.id);
      const devId = Number(req.query.devId || req.body?.devId);
      if (!devId) {
        return res.status(400).json({ error: 'Developer ID is required.' });
      }
      const result = await deleteDeveloperAppRecord(devId, appId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete app.' });
    }
  });

  // ==========================================
  // MONETAG & AD MONETIZATION APIs
  // ==========================================
  app.get('/api/ads/config', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const adSettings = await getAdSettings();
      res.json({ adSettings });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to load ad settings.',
      });
    }
  });

  app.put(
    '/api/admin/ads/config',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const result = await updateAdSettings(
          req.body || {},
          req.adminRecord?.email || 'admin@brother.store'
        );

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@brother.store',
          action: 'AD_CONFIG_UPDATE',
          entityType: 'ads',
          entityId: 'monetag',
          details: `Updated Monetag Ad configuration (enabled=${result.adSettings.enabled}, requiredAds=${result.adSettings.requiredAdsPerDownload}, popup=${result.adSettings.popupEnabled})`,
          ipHash: req.clientIpHash,
        });

        res.json(result);
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to update Monetag ad configuration.',
        });
      }
    }
  );

  // ==========================================
  // FEATURED APP SPOTLIGHT APIs
  // ==========================================
  app.get('/api/featured-spotlight', async (_req, res) => {
    try {
      await ensureDatabaseSeeded();
      const spotlight = await getFeaturedSpotlight();
      res.json({ spotlight });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to load featured spotlight.',
      });
    }
  });

  const handleUpdateFeaturedSpotlight = async (req: AuthRequest, res: any) => {
    try {
      const body = req.body || {};
      const result = await updateFeaturedSpotlight(
        {
          appId: body.appId !== undefined && body.appId !== null ? Number(body.appId) : null,
          appSlug: typeof body.appSlug === 'string' ? body.appSlug : '',
          title: typeof body.title === 'string' ? body.title : '',
          description: typeof body.description === 'string' ? body.description : '',
          logoUrl: typeof body.logoUrl === 'string' ? body.logoUrl : '',
          bannerUrl: typeof body.bannerUrl === 'string' ? body.bannerUrl : '',
          thumbnailUrl: typeof body.thumbnailUrl === 'string' ? body.thumbnailUrl : '',
        },
        req.adminRecord?.email || 'admin@brother.store'
      );

      await recordAuditLog({
        adminId: req.adminRecord?.id,
        adminEmail: req.adminRecord?.email || 'admin@brother.store',
        action: 'FEATURED_SPOTLIGHT_UPDATE',
        entityType: 'spotlight',
        entityId: result.spotlight?.appSlug || 'cleared',
        details: result.spotlight
          ? `Set featured spotlight to ${result.spotlight.title} (${result.spotlight.appSlug})`
          : 'Cleared custom featured spotlight override',
        ipHash: req.clientIpHash,
      });

      res.json(result);
    } catch (error: any) {
      const isValidationError = /blob:|Invalid (thumbnail|banner|logo)/i.test(error?.message || '');
      res.status(isValidationError ? 400 : 500).json({
        error: error.message || 'Failed to update featured spotlight.',
      });
    }
  };

  app.put(
    '/api/admin/featured-spotlight',
    requireAuth,
    adminMutationLimiter,
    handleUpdateFeaturedSpotlight
  );
  app.post(
    '/api/admin/featured-spotlight',
    requireAuth,
    adminMutationLimiter,
    handleUpdateFeaturedSpotlight
  );

  // ==========================================
  // AUTO AI APP DETAILS BUILDER APIs
  // ==========================================
  app.post(
    '/api/admin/auto-ai-app-builder/extract',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
        if (!rawUrl) {
          return res.status(400).json({
            error: 'Please enter an app details page URL.',
          });
        }
        const extracted = await extractAppDetailsWithAi(rawUrl);
        res.json({ extracted });
      } catch (error: any) {
        const msg = error?.message || 'Failed to extract app details.';
        const isClientErr = /valid|invalid|http |not allowed|download link|unsupported|enough readable|hostname/i.test(
          msg
        );
        res.status(isClientErr ? 400 : 500).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/auto-ai-app-builder/import-image',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const imageUrl =
          typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
        if (!imageUrl) {
          return res.status(400).json({ error: 'imageUrl is required.' });
        }
        const stored = await importExternalImageToPersistentStorage(
          imageUrl,
          req.adminRecord?.email || 'admin@brother.store'
        );
        res.json(stored);
      } catch (error: any) {
        res.status(400).json({
          error: error?.message || 'Failed to import remote image.',
        });
      }
    }
  );

  app.post(
    '/api/admin/auto-ai-app-builder/save',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body || {};
        const name = String(body.name || '').trim();
        if (!name) {
          return res.status(400).json({ error: 'App Name is required.' });
        }

        const status = body.status === 'published' ? 'published' : 'draft';
        const mainDownloadUrl = String(body.downloadUrl || '').trim();
        if (
          mainDownloadUrl &&
          !mainDownloadUrl.startsWith('https://') &&
          !mainDownloadUrl.startsWith('http://')
        ) {
          return res.status(400).json({
            error: 'Main download link must start with https:// or http://',
          });
        }

        const iconKey = String(body.iconUrl || body.iconKey || '').trim();
        const bannerKey = String(body.bannerUrl || body.bannerKey || '').trim();
        if (
          iconKey.toLowerCase().startsWith('blob:') ||
          bannerKey.toLowerCase().startsWith('blob:')
        ) {
          return res.status(400).json({
            error:
              'Temporary blob: URLs cannot be saved. Please import or upload the image first.',
          });
        }

        const cleanShots = Array.isArray(body.screenshotUrls)
          ? body.screenshotUrls
              .map((s: any) => String(s || '').trim())
              .filter((s: string) => s && !s.toLowerCase().startsWith('blob:'))
          : [];

        const rawPkg = String(body.packageName || '').trim();
        const slugSafe = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 60);
        const safePackage =
          rawPkg || `com.brotherstore.${slugSafe.replace(/-/g, '') || 'app'}`;

        // Compose rich description including structured features/requirements when provided
        const baseDesc = String(body.fullDescription || body.description || '').trim();
        const featuresList: string[] = Array.isArray(body.features)
          ? body.features.map((f: any) => String(f || '').trim()).filter(Boolean)
          : [];
        const extraSections: string[] = [];
        if (featuresList.length > 0 && !baseDesc.includes('Key Features:')) {
          extraSections.push(
            `Key Features:\n${featuresList.map((f) => `• ${f}`).join('\n')}`
          );
        }
        const metaLines: string[] = [];
        if (body.operatingSystem) metaLines.push(`OS: ${String(body.operatingSystem).trim()}`);
        if (body.minimumRequirements)
          metaLines.push(`Minimum Requirements: ${String(body.minimumRequirements).trim()}`);
        if (body.releaseDate) metaLines.push(`Release Date: ${String(body.releaseDate).trim()}`);
        if (body.lastUpdatedDate)
          metaLines.push(`Last Updated: ${String(body.lastUpdatedDate).trim()}`);
        if (body.developerName) metaLines.push(`Developer: ${String(body.developerName).trim()}`);
        if (metaLines.length > 0 && !baseDesc.includes('App Details:')) {
          extraSections.push(`App Details:\n${metaLines.join('\n')}`);
        }
        const combinedDescription = [baseDesc, ...extraSections]
          .filter(Boolean)
          .join('\n\n') || String(body.shortDescription || name);

        const latestVersion = String(body.latestVersion || '1.0.0').trim() || '1.0.0';
        const parsedFileSizeMb =
          Number(body.fileSizeMb) > 0 ? Number(body.fileSizeMb) : undefined;

        // Pass explicit id ONLY if updating an existing draft created in this session
        const saved = await createOrUpdateAdminApp({
          id: body.existingAppId ? Number(body.existingAppId) : undefined,
          name,
          slug: body.existingAppId ? undefined : `${slugSafe}-${Date.now().toString(36).slice(-4)}`,
          packageName: safePackage,
          developerId: Number(body.developerId) || 1,
          appType: body.appType === 'game' ? 'game' : 'app',
          shortDescription:
            String(body.shortDescription || '').trim() ||
            combinedDescription.slice(0, 140),
          description: combinedDescription,
          iconKey: iconKey || '/images/catalog/speedx_hero_showcase_1791544227504.jpg',
          bannerKey:
            bannerKey ||
            cleanShots[0] ||
            iconKey ||
            '/images/catalog/speedx_hero_showcase_1791544227504.jpg',
          screenshotUrls: cleanShots,
          versionName: latestVersion,
          fileSizeMb: parsedFileSizeMb,
          minimumAndroidVersion:
            String(body.minimumRequirements || body.operatingSystem || '').trim() ||
            'Android 8.0+ (API 26)',
          changelog:
            String(body.changelog || '').trim() ||
            `v${latestVersion} release entry.`,
          downloadUrl: mainDownloadUrl,
          status,
          sourceType: mainDownloadUrl ? 'mediafire_external' : 'ai_builder_manual_pending',
          sourceUrl: mainDownloadUrl || undefined,
          redistributionAuthorized: true,
          licenseType: body.developerName
            ? `Publisher: ${String(body.developerName).trim()}`
            : 'Authorized Redistribution',
          isFeatured: Boolean(body.isFeatured),
          categoryIds:
            Array.isArray(body.categoryIds) && body.categoryIds.length > 0
              ? body.categoryIds.map((c: any) => Number(c)).filter(Boolean)
              : [1],
          adminEmail: req.adminRecord?.email || 'admin@brother.store',
        });

        // Persist additional version history entries with ONLY manually supplied download links
        const versionHistory: any[] = Array.isArray(body.versionHistory)
          ? body.versionHistory
          : [];
        const createdVersions: string[] = [];
        const seenVer = new Set<string>([latestVersion.toLowerCase()]);

        for (let i = 0; i < versionHistory.slice(0, 20).length; i++) {
          const row = versionHistory[i] || {};
          const vName = String(row.versionName || '').trim();
          if (!vName || seenVer.has(vName.toLowerCase())) continue;
          seenVer.add(vName.toLowerCase());

          const manualVerUrl = String(row.manualDownloadUrl || '').trim();
          if (
            manualVerUrl &&
            !manualVerUrl.startsWith('https://') &&
            !manualVerUrl.startsWith('http://')
          ) {
            continue;
          }

          const relBytes =
            Number(row.fileSizeBytes) > 0
              ? Number(row.fileSizeBytes)
              : 0;
          await createAppReleaseRecord({
            appId: saved.id,
            versionName: vName,
            versionCode: Math.max(1, 100 - i),
            minimumAndroidVersion:
              String(row.minimumRequirements || body.minimumRequirements || '').trim() ||
              'Android 8.0+ (API 26)',
            packageFormat: 'apk',
            fileKey: manualVerUrl || `pending-manual://${saved.slug}/${vName}`,
            fileSize: relBytes,
            sha256: crypto
              .createHash('sha256')
              .update(`${saved.slug}:${vName}:${manualVerUrl || 'pending'}`)
              .digest('hex'),
            changelog:
              String(row.changelog || '').trim() ||
              `Version ${vName}${row.releaseDate ? ` (${row.releaseDate})` : ''}`,
            scanStatus: manualVerUrl ? 'verified_clean' : 'unverified_warning',
            scanEngine: 'Auto AI App Builder (Manual Link Verification)',
            scanReportSummary: manualVerUrl
              ? 'Admin attached manual download link for this version.'
              : 'Metadata imported from details page; manual download link not yet added.',
            isQuarantined: false,
            externalDownloadUrl: manualVerUrl || undefined,
          });
          createdVersions.push(vName);
        }

        await recordAuditLog({
          adminId: req.adminRecord?.id,
          adminEmail: req.adminRecord?.email || 'admin@brother.store',
          action: body.existingAppId ? 'AI_BUILDER_UPDATE' : 'AI_BUILDER_CREATE',
          entityType: 'app',
          entityId: String(saved.id),
          details: `Auto AI App Builder saved "${saved.name}" (${status}) with ${createdVersions.length} extra version record(s).`,
          ipHash: req.clientIpHash,
        });

        res.status(body.existingAppId ? 200 : 201).json({
          app: saved,
          createdVersions,
        });
      } catch (error: any) {
        res.status(500).json({
          error: error?.message || 'Failed to save app from Auto AI App Builder.',
        });
      }
    }
  );

  app.patch(
    '/api/admin/releases/:id/download-url',
    requireAuth,
    adminMutationLimiter,
    async (req: AuthRequest, res) => {
      try {
        const releaseId = Number(req.params.id);
        if (!Number.isFinite(releaseId) || releaseId <= 0) {
          return res.status(400).json({ error: 'Valid release ID is required.' });
        }
        const url =
          typeof req.body?.externalDownloadUrl === 'string'
            ? req.body.externalDownloadUrl.trim()
            : '';
        const result = await updateReleaseDownloadUrl(
          releaseId,
          url,
          req.adminRecord?.email || 'admin@brother.store'
        );
        res.json(result);
      } catch (error: any) {
        res.status(400).json({
          error: error.message || 'Failed to update release download URL.',
        });
      }
    }
  );

  // Catch-all for unknown /api/* routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'ENDPOINT_NOT_FOUND',
    });
  });

  // ==========================================
  // VITE MIDDLEWARE (DEV) OR STATIC (PROD)
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const liveWss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const parsed = new URL(request.url || '/', 'http://localhost');
      if (parsed.pathname === '/api/ai/live-ws') {
        liveWss.handleUpgrade(request, socket, head, (ws) => {
          liveWss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  liveWss.on('connection', async (clientWs, request) => {
    const parsed = new URL(request.url || '/', 'http://localhost');
    const modeParam = parsed.searchParams.get('mode');
    const liveMode: 'conversation' | 'transcribe' =
      modeParam === 'transcribe' ? 'transcribe' : 'conversation';
    const langParam: 'en' | 'bn' =
      parsed.searchParams.get('lang') === 'en' ? 'en' : 'bn';
    const voiceParam = parsed.searchParams.get('voice') || 'Zephyr';

    let closed = false;
    let activeSession: any = null;

    const safeSend = (obj: Record<string, any>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(obj));
      }
    };

    const sessionPromise = createLiveGeminiSession({
      mode: liveMode,
      lang: langParam,
      voiceName: voiceParam,
      onMessage: (payload) => {
        safeSend(payload);
      },
      onError: (message) => {
        safeSend({ error: message });
      },
      onClose: () => {
        safeSend({ sessionClosed: true });
      },
    });

    sessionPromise
      .then((session) => {
        if (closed) {
          session.close();
          return;
        }
        activeSession = session;
        safeSend({ ready: true, mode: liveMode });
      })
      .catch((err: any) => {
        safeSend({ error: err?.message || 'Failed to connect Gemini Live session.' });
      });

    clientWs.on('message', (raw) => {
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg) return;

      sessionPromise
        .then((session) => {
          if (closed) return;
          if (typeof msg.audio === 'string' && msg.audio.length > 0) {
            session.sendRealtimeInput({
              audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (typeof msg.text === 'string' && msg.text.trim()) {
            session.sendRealtimeInput({
              text: msg.text.trim(),
            });
          }
        })
        .catch(() => {});
    });

    clientWs.on('close', () => {
      closed = true;
      if (activeSession) {
        try {
          activeSession.close();
        } catch {}
      } else {
        sessionPromise
          .then((s) => {
            try {
              s.close();
            } catch {}
          })
          .catch(() => {});
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SpeedX Store server running on http://localhost:${PORT}`);
  });
}

startServer();
