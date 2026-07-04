import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiError } from './ApiError';

export type Role = 'customer' | 'owner' | 'staff' | 'admin';

export interface AccessPayload {
  sub: number;
  role: Role;
  email: string;
}

export interface RefreshPayload {
  sub: number;
  jti: string; // token id, stored hashed in refresh_tokens for rotation/revocation
}

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessTtl,
  } as SignOptions);
}

export function signRefreshToken(userId: number): { token: string; jti: string } {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: userId, jti } satisfies RefreshPayload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshTtl,
  } as SignOptions);
  return { token, jti };
}

export function verifyAccessToken(token: string): AccessPayload {
  try {
    return jwt.verify(token, env.jwtAccessSecret) as unknown as AccessPayload;
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token');
  }
}

export function verifyRefreshToken(token: string): RefreshPayload {
  try {
    return jwt.verify(token, env.jwtRefreshSecret) as unknown as RefreshPayload;
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }
}

/** Refresh tokens are stored server-side only as SHA-256 hashes. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
