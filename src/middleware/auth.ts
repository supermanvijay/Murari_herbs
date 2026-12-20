import type { NextFunction, Request, Response } from 'express';
import { getOrCreateUser } from '../db/storeRepo.ts';
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from '../lib/supabaseAdmin.ts';

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  email_verified: boolean;
}

export interface AuthRequest extends Request {
  user?: VerifiedAuthUser;
  userRole?: 'admin' | 'customer';
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  if (!isSupabaseAdminConfigured()) {
    res.status(503).json({
      error:
        'Supabase server credentials (SUPABASE_URL, SUPABASE_SECRET_KEY) are not configured.',
    });
    return;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user || !data.user.email) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
      return;
    }

    req.user = {
      uid: data.user.id,
      email: data.user.email,
      email_verified: Boolean(
        data.user.email_confirmed_at || data.user.confirmed_at
      ),
    };
    next();
    return;
  } catch (error) {
    console.error('Error verifying Supabase access token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const decoded = req.user;
  if (!decoded || !decoded.email || !decoded.email_verified) {
    res.status(403).json({
      error:
        'Forbidden: Please confirm your email address in Supabase Auth before accessing Admin.',
    });
    return;
  }

  try {
    const dbUser = await getOrCreateUser(decoded.uid, decoded.email);
    if (dbUser.role !== 'admin') {
      res
        .status(403)
        .json({ error: 'Forbidden: Store admin privileges required' });
      return;
    }
    req.userRole = 'admin';
    next();
    return;
  } catch (error) {
    console.error('Admin verification failed:', error);
    res.status(500).json({ error: 'Unable to verify admin privileges.' });
    return;
  }
};
