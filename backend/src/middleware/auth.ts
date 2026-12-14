import type { Context, Next } from 'hono';
import { config } from '../config/env';
import { HttpError } from './error';

export interface AuthPayload {
  sub: number;
  email: string;
  role: string;
  exp: number;
}

export type AuthVariables = {
  authUser: AuthPayload;
};

function toBase64Url(input: Uint8Array | string): string {
  const raw = typeof input === 'string' ? Buffer.from(input, 'utf-8') : Buffer.from(input);
  return raw.toString('base64url');
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf-8');
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(config.jwtSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signToken(payload: Omit<AuthPayload, 'exp'>, ttlSeconds = 86_400): Promise<string> {
  const fullPayload: AuthPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = toBase64Url(JSON.stringify(fullPayload));
  const data = `${header}.${body}`;
  const key = await getHmacKey();
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyToken(token: string): Promise<AuthPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const key = await getHmacKey();
  const sigBytes = Buffer.from(sig, 'base64url');
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(`${header}.${body}`),
  );
  if (!valid) return null;

  try {
    const payload = JSON.parse(fromBase64Url(body)) as AuthPayload;
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function requireAdmin(c: Context, next: Next): Promise<void> {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Autentikasi admin diperlukan.');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = await verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    throw new HttpError(403, 'FORBIDDEN', 'Akses ditolak. Hanya admin yang diizinkan.');
  }
  c.set('authUser', payload);
  await next();
}
