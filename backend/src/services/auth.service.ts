import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';
import {
  hashToken, signAccessToken, signRefreshToken, verifyRefreshToken, type Role,
} from '../utils/jwt';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  role: Role;
  email_verified: boolean;
}

const PUBLIC_FIELDS = 'id, name, email, phone, role, email_verified, created_at';

async function issueTokenPair(user: Pick<UserRow, 'id' | 'role' | 'email'>) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
  const { token: refreshToken } = signRefreshToken(user.id);
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '7 days')`,
    [user.id, hashToken(refreshToken)]
  );
  return { accessToken, refreshToken };
}

export async function registerUser(input: {
  name: string; email: string; password: string; phone?: string;
}) {
  const existing = await queryOne('SELECT id FROM users WHERE email = $1', [input.email]);
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);
  const user = await queryOne<UserRow>(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, 'customer')
     RETURNING ${PUBLIC_FIELDS}, password_hash`,
    [input.name, input.email, passwordHash, input.phone ?? null]
  );

  // In production: send verification email with a signed token here.
  const tokens = await issueTokenPair(user!);
  const { password_hash: _ph, ...safe } = user!;
  return { user: safe, ...tokens };
}

export async function loginUser(email: string, password: string) {
  const user = await queryOne<UserRow>(
    `SELECT ${PUBLIC_FIELDS}, password_hash FROM users WHERE email = $1`,
    [email]
  );
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const tokens = await issueTokenPair(user);
  const { password_hash: _ph, ...safe } = user;
  return { user: safe, ...tokens };
}

/** Rotating refresh: old token is revoked, a new pair is issued. */
export async function refreshSession(refreshToken: string) {
  const payload = verifyRefreshToken(refreshToken);
  const row = await queryOne<{ id: number }>(
    `SELECT id FROM refresh_tokens
     WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL AND expires_at > now()`,
    [payload.sub, hashToken(refreshToken)]
  );
  if (!row) throw ApiError.unauthorized('Refresh token revoked or expired');

  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [row.id]);

  const user = await queryOne<UserRow>(
    `SELECT ${PUBLIC_FIELDS}, password_hash FROM users WHERE id = $1`,
    [payload.sub]
  );
  if (!user) throw ApiError.unauthorized('User no longer exists');
  return issueTokenPair(user);
}

export async function logoutUser(refreshToken: string) {
  await query(
    'UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL',
    [hashToken(refreshToken)]
  );
}

/** Forgot password: always responds 200 to prevent account enumeration. */
export async function createPasswordReset(email: string) {
  const user = await queryOne<{ id: number }>('SELECT id FROM users WHERE email = $1', [email]);
  if (!user) return null;
  const token = crypto.randomBytes(32).toString('hex');
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '1 hour')`,
    [user.id, hashToken(`reset:${token}`)]
  );
  // In production: email the reset link. Returned here for local testing only.
  return env.isProd ? null : token;
}

export async function resetPassword(token: string, newPassword: string) {
  const row = await queryOne<{ id: number; user_id: number }>(
    `SELECT id, user_id FROM refresh_tokens
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()`,
    [hashToken(`reset:${token}`)]
  );
  if (!row) throw ApiError.badRequest('Invalid or expired reset token');

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, row.user_id]);
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1', [row.user_id]);
}
