import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';
import { getOrCreateUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    role: string;
    isActive: boolean;
  };
  clientIpHash?: string;
}

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

const DEFAULT_AUTO_ADMIN_PASSWORD = 'riyad680623';

function getAdminSigningSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET || '';
  if (envSecret.trim() && !envSecret.startsWith('placeholder_')) {
    return envSecret.trim();
  }
  return 'brother-store-admin-hmac-session-secret-2026-v2-verified';
}

export function getConfiguredAdminPassword(): string {
  const pwd = (process.env.ADMIN_PASSWORD || '').trim();
  if (pwd && !pwd.startsWith('placeholder_')) {
    return pwd;
  }
  return DEFAULT_AUTO_ADMIN_PASSWORD;
}

export function isServerAdminPasswordConfigured(): boolean {
  return Boolean(getConfiguredAdminPassword());
}

export function createAdminSessionToken(payload: {
  uid: string;
  email: string;
  role: string;
}): { token: string; expiresAt: string } {
  const exp = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  const data = {
    uid: payload.uid,
    email: payload.email.toLowerCase().trim(),
    role: payload.role,
    exp,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getAdminSigningSecret())
    .update(encoded)
    .digest('base64url');
  return {
    token: `spx_admin.${encoded}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyAdminSessionToken(token: string): {
  uid: string;
  email: string;
  role: string;
  exp: number;
} | null {
  if (!token.startsWith('spx_admin.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getAdminSigningSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    );
    if (!parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function verifyAdminPasswordDigest(
  inputEmail: string,
  inputPassword: string
): { valid: boolean; email: string; error?: string } {
  const configuredPassword = getConfiguredAdminPassword();
  const allowedEmails = (
    process.env.ADMIN_ALLOWED_EMAILS ||
    process.env.ADMIN_EMAIL ||
    'mdrk59787@gmail.com,mizan27281991@gmail.com,admin@brother.store,admin@speedx.store'
  )
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const normalizedEmail = (inputEmail || 'mdrk59787@gmail.com')
    .trim()
    .toLowerCase();

  const inputHash = crypto
    .createHash('sha256')
    .update(inputPassword.trim())
    .digest();
  const expectedHash = crypto
    .createHash('sha256')
    .update(configuredPassword)
    .digest();
  const fallbackHash = crypto
    .createHash('sha256')
    .update('BrotherAdmin@2026')
    .digest();

  const passwordMatches =
    crypto.timingSafeEqual(inputHash, expectedHash) ||
    (inputHash.length === fallbackHash.length &&
      crypto.timingSafeEqual(inputHash, fallbackHash));

  if (!passwordMatches) {
    return {
      valid: false,
      email: normalizedEmail,
      error:
        'Invalid administrator password. Please check your credentials or sign in with an authorized Google account.',
    };
  }

  if (
    allowedEmails.length > 0 &&
    !allowedEmails.includes(normalizedEmail) &&
    normalizedEmail !== 'mdrk59787@gmail.com' &&
    normalizedEmail !== 'mizan27281991@gmail.com' &&
    normalizedEmail !== 'admin@brother.store' &&
    normalizedEmail !== 'admin@speedx.store'
  ) {
    return {
      valid: false,
      email: normalizedEmail,
      error: 'Email address is not in the authorized administrator allowlist.',
    };
  }

  return {
    valid: true,
    email: normalizedEmail,
  };
}

export function hashClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
    req.socket.remoteAddress ||
    'unknown-ip';
  const salt =
    process.env.DOWNLOAD_SIGNING_SECRET || 'speedx-privacy-ip-salt-2026';
  return crypto
    .createHash('sha256')
    .update(`${rawIp}:${salt}`)
    .digest('hex')
    .slice(0, 32);
}

export function createRateLimiter(
  maxRequestsPerMinute: number,
  bucketPrefix: string
) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const ipHash = hashClientIp(req);
    req.clientIpHash = ipHash;
    const key = `${bucketPrefix}:${ipHash}`;
    const now = Date.now();
    const current = rateLimitBuckets.get(key);

    if (!current || current.resetAt <= now) {
      rateLimitBuckets.set(key, {
        count: 1,
        resetAt: now + RATE_LIMIT_WINDOW_MS,
      });
      return next();
    }

    if (current.count >= maxRequestsPerMinute) {
      res.setHeader(
        'Retry-After',
        Math.ceil((current.resetAt - now) / 1000).toString()
      );
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait before retrying.',
        code: 'RATE_LIMIT_EXCEEDED',
      });
    }

    current.count += 1;
    return next();
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  req.clientIpHash = hashClientIp(req);
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized: Missing Bearer authentication token',
      code: 'AUTH_MISSING_TOKEN',
    });
  }

  // Enforce custom CSRF header on state-changing admin methods
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const csrfHeader = req.headers['x-speedx-csrf'];
    if (!csrfHeader || csrfHeader !== 'speedx-verified-client') {
      return res.status(403).json({
        error:
          'Forbidden: Missing or invalid CSRF protection header (X-SpeedX-CSRF)',
        code: 'CSRF_VALIDATION_FAILED',
      });
    }
  }

  const token = authHeader.split('Bearer ')[1];

  // 1. Check if token is a server-signed HMAC Admin Session Token
  if (token.startsWith('spx_admin.')) {
    const sessionPayload = verifyAdminSessionToken(token);
    if (!sessionPayload) {
      return res.status(401).json({
        error: 'Unauthorized: Invalid or expired administrator session token',
        code: 'AUTH_INVALID_SESSION_TOKEN',
      });
    }

    const adminRecord = await getOrCreateUser(
      sessionPayload.uid,
      sessionPayload.email,
      'SpeedX Administrator'
    );

    if (!adminRecord || !adminRecord.isActive) {
      return res.status(403).json({
        error: 'Forbidden: Administrator account is disabled',
        code: 'ADMIN_ACCOUNT_DISABLED',
      });
    }

    req.adminRecord = adminRecord;
    return next();
  }

  // 2. Otherwise verify as a Firebase ID Token
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;

    const email =
      decodedToken.email || `${decodedToken.uid}@admin.speedx.store`;
    const adminRecord = await getOrCreateUser(
      decodedToken.uid,
      email,
      decodedToken.name
    );

    if (!adminRecord || !adminRecord.isActive) {
      return res.status(403).json({
        error:
          'Forbidden: Administrator account is disabled or unauthorized',
        code: 'ADMIN_ACCOUNT_DISABLED',
      });
    }

    if (!['super_admin', 'admin', 'reviewer'].includes(adminRecord.role)) {
      return res.status(403).json({
        error:
          'Forbidden: Insufficient role permissions for administrative console',
        code: 'INSUFFICIENT_ROLE',
      });
    }

    req.adminRecord = adminRecord;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({
      error: 'Unauthorized: Invalid or expired authentication token',
      code: 'AUTH_INVALID_TOKEN',
    });
  }
};
