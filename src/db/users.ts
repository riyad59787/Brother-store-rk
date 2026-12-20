import { db } from './index.ts';
import { users, auditLogs } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import {
  getCatalogStore,
  commitCatalogStore,
} from '../services/gitJsonStore.ts';

const envAllowed = (process.env.ADMIN_ALLOWED_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const DEFAULT_SUPER_ADMINS = Array.from(
  new Set([
    'mdrk59787@gmail.com',
    'mizan27281991@gmail.com',
    'admin@speedx.store',
    ...(process.env.ADMIN_EMAIL
      ? [process.env.ADMIN_EMAIL.trim().toLowerCase()]
      : []),
    ...envAllowed,
  ])
);

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  const normalizedEmail = email.toLowerCase().trim();
  const isSuperAdminEmail = DEFAULT_SUPER_ADMINS.includes(normalizedEmail);
  const nowIso = new Date().toISOString();

  const store = await getCatalogStore();
  const existingUsers = store.adminUsers || [];
  const shouldBeSuperAdmin = isSuperAdminEmail || existingUsers.length === 0;
  const assignedRole = shouldBeSuperAdmin ? 'super_admin' : 'admin';

  let userRecord = existingUsers.find(
    (u) => u.uid === uid || u.email.toLowerCase() === normalizedEmail
  );

  if (userRecord) {
    userRecord.email = normalizedEmail;
    userRecord.displayName =
      displayName || userRecord.displayName || normalizedEmail.split('@')[0];
    userRecord.lastLoginAt = nowIso;
    if (shouldBeSuperAdmin) {
      userRecord.role = 'super_admin';
    }
  } else {
    const nextId =
      existingUsers.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    userRecord = {
      id: nextId,
      uid,
      email: normalizedEmail,
      displayName: displayName || normalizedEmail.split('@')[0],
      role: assignedRole,
      isActive: true,
      lastLoginAt: nowIso,
      createdAt: nowIso,
    };
    store.adminUsers = [...existingUsers, userRecord];
  }

  // Optional best-effort sync to PostgreSQL if connected (never required)
  try {
    if (process.env.SQL_HOST && !process.env.SQL_HOST.includes('project:region')) {
      await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          displayName: userRecord.displayName,
          role: userRecord.role,
          isActive: true,
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
            displayName: userRecord.displayName,
            lastLoginAt: new Date(),
          },
        });
    }
  } catch {
    // PostgreSQL is optional; Git-based JSON store is primary
  }

  return userRecord;
}

export async function getUserByUid(uid: string) {
  const store = await getCatalogStore();
  const found = (store.adminUsers || []).find((u) => u.uid === uid);
  if (found) return found;

  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    return rows[0] || null;
  } catch {
    return null;
  }
}

export async function recordAuditLog(params: {
  adminId?: number | null;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  ipHash?: string;
}) {
  try {
    await commitCatalogStore(
      (draft) => {
        const nextId =
          draft.auditLogs.reduce((max, l) => Math.max(max, l.id), 0) + 1;
        draft.auditLogs.unshift({
          id: nextId,
          adminId: params.adminId ?? null,
          adminEmail: params.adminEmail,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId || null,
          details: params.details || null,
          ipHash: params.ipHash || null,
          createdAt: new Date().toISOString(),
        });
        if (draft.auditLogs.length > 100) {
          draft.auditLogs = draft.auditLogs.slice(0, 100);
        }
      },
      {
        commitMessage: `chore(audit): ${params.action} on ${params.entityType}${
          params.entityId ? ` #${params.entityId}` : ''
        }`,
        adminEmail: params.adminEmail,
      }
    );
  } catch (err) {
    console.error('Git JSON audit log update error:', err);
  }

  try {
    if (process.env.SQL_HOST && !process.env.SQL_HOST.includes('project:region')) {
      await db.insert(auditLogs).values({
        adminId: params.adminId ?? null,
        adminEmail: params.adminEmail,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        details: params.details || null,
        ipHash: params.ipHash || null,
      });
    }
  } catch {
    // PostgreSQL is optional
  }
}

export async function getRecentAuditLogs(limitCount = 25) {
  const store = await getCatalogStore();
  return (store.auditLogs || []).slice(0, limitCount);
}
