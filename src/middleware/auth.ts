import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/security.ts';

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  username: string | null;
  fullName: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  role: string;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

const OWNER_ADMIN_EMAIL = 'mbayeserignendour@gmail.com';

async function resolveUserFromToken(token: string): Promise<AuthenticatedUser | null> {
  // 1. Try server-signed HMAC session token first
  const session = verifySessionToken(token);
  if (session) {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);
    const user = rows[0];
    if (!user || !user.isActive) return null;
    return {
      id: user.id,
      uid: user.uid,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      phone: user.phone,
      address: user.address,
      city: user.city,
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
    };
  }

  // 2. Try Firebase ID token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!email) return null;

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (existing[0]) {
      const user = existing[0];
      if (!user.isActive) return null;
      return {
        id: user.id,
        uid: user.uid,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        city: user.city,
        role: user.role,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      };
    }

    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (byEmail[0]) {
      const user = byEmail[0];
      if (!user.isActive) return null;
      return {
        id: user.id,
        uid: user.uid,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        city: user.city,
        role: user.role,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      };
    }

    const role =
      email === OWNER_ADMIN_EMAIL && decoded.email_verified ? 'admin' : 'customer';

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        fullName: decoded.name || email.split('@')[0] || 'Client TITECH',
        role,
        isActive: true,
        mustChangePassword: false,
      })
      .onConflictDoNothing()
      .returning();

    const created = inserted[0];
    if (!created) return null;

    return {
      id: created.id,
      uid: created.uid,
      email: created.email,
      username: created.username,
      fullName: created.fullName,
      phone: created.phone,
      address: created.address,
      city: created.city,
      role: created.role,
      isActive: created.isActive,
      mustChangePassword: created.mustChangePassword,
    };
  } catch {
    return null;
  }
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const user = await resolveUserFromToken(token);
      if (user) req.authUser = user;
    }
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  const token = authHeader.slice(7).trim();
  const user = await resolveUserFromToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expirée ou invalide.' });
  }
  req.authUser = user;
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      return res
        .status(403)
        .json({ error: 'Accès refusé : droits administrateur requis.' });
    }
    if (
      req.authUser.mustChangePassword &&
      !req.path.endsWith('/change-password') &&
      !req.path.endsWith('/me')
    ) {
      return res.status(403).json({
        error:
          'Changement de mot de passe obligatoire requis avant toute action.',
        code: 'MUST_CHANGE_PASSWORD',
      });
    }
    next();
  });
};
