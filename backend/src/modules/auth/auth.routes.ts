import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../../db/client';
import { requireAdmin, signToken, type AuthVariables } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const authRoutes = new Hono<{ Variables: AuthVariables }>();

authRoutes.post('/login', async (c) => {
  const body = loginSchema.parse(await c.req.json());
  const db = getDb();

  const user = await db.queryOne<{
    id: number;
    email: string;
    password_hash: string;
    role: string;
  }>('SELECT id, email, password_hash, role FROM users WHERE email = ?', [body.email.toLowerCase()]);

  if (!user) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  }

  const valid = await Bun.password.verify(body.password, user.password_hash);
  if (!valid) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  }

  const token = await signToken({ sub: user.id, email: user.email, role: user.role });
  return ok(c, {
    token,
    user: { id: user.id, email: user.email, role: user.role },
  });
});

authRoutes.get('/me', requireAdmin, (c) => {
  const user = c.get('authUser');
  return ok(c, { id: user.sub, email: user.email, role: user.role });
});
