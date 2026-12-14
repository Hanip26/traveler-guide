import { z } from 'zod';

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  sort: z.enum(['name-asc', 'name-desc', 'rarity-desc', 'rarity-asc']).default('name-asc'),
});

export function getOrderClause(sort: 'name-asc' | 'name-desc' | 'rarity-desc' | 'rarity-asc'): string {
  switch (sort) {
    case 'name-desc':
      return 'name DESC';
    case 'rarity-desc':
      return 'rarity DESC, name ASC';
    case 'rarity-asc':
      return 'rarity ASC, name ASC';
    default:
      return 'name ASC';
  }
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
