import type { BillingCycle } from './cycles';
import type { Category } from './schemas';

/**
 * Quick-add templates. These only pre-fill identity fields (name, category,
 * colour, typical cycle). Prices are never pre-filled: plans and prices vary
 * by country and change often, so the user always enters the amount.
 *
 * Colours are "brand-ish" accents for a monogram avatar; no logos are bundled.
 */
export interface SubscriptionTemplate {
  key: string;
  name: string;
  category: Category;
  color: string;
  defaultCycle: BillingCycle;
}

export const TEMPLATES: readonly SubscriptionTemplate[] = [
  { key: 'netflix', name: 'Netflix', category: 'video', color: '#E50914', defaultCycle: 'monthly' },
  { key: 'spotify', name: 'Spotify', category: 'music', color: '#1DB954', defaultCycle: 'monthly' },
  { key: 'shahid', name: 'Shahid', category: 'video', color: '#14B87A', defaultCycle: 'monthly' },
  { key: 'osnplus', name: 'OSN+', category: 'video', color: '#8B5CF6', defaultCycle: 'monthly' },
  { key: 'anghami', name: 'Anghami', category: 'music', color: '#A855F7', defaultCycle: 'monthly' },
  { key: 'icloud', name: 'iCloud+', category: 'cloud', color: '#3B82F6', defaultCycle: 'monthly' },
  { key: 'youtube_premium', name: 'YouTube Premium', category: 'video', color: '#FF3B30', defaultCycle: 'monthly' },
  { key: 'chatgpt', name: 'ChatGPT', category: 'ai', color: '#10A37F', defaultCycle: 'monthly' },
  { key: 'microsoft_365', name: 'Microsoft 365', category: 'productivity', color: '#F25022', defaultCycle: 'yearly' },
  { key: 'amazon_prime', name: 'Amazon Prime', category: 'shopping', color: '#00A8E1', defaultCycle: 'monthly' },
  { key: 'jiohotstar', name: 'JioHotstar', category: 'video', color: '#1F4FD8', defaultCycle: 'monthly' },
  { key: 'starzplay', name: 'Starzplay', category: 'video', color: '#0EA5E9', defaultCycle: 'monthly' },
  { key: 'adobe', name: 'Adobe Creative Cloud', category: 'design', color: '#FA0F00', defaultCycle: 'monthly' },
  { key: 'canva', name: 'Canva Pro', category: 'design', color: '#00C4CC', defaultCycle: 'yearly' },
];

export function findTemplate(key: string): SubscriptionTemplate | undefined {
  return TEMPLATES.find((t) => t.key === key);
}

/** Normalized merchant key used for de-duplication across sources. */
export function merchantKeyFor(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\+/g, 'plus')
    .replace(/[^a-z0-9؀-ۿ]+/g, '');
}

/** Palette for custom subscriptions' monograms (deterministic by name). */
export const MONOGRAM_PALETTE = [
  '#7C5CFF',
  '#2DD4BF',
  '#F472B6',
  '#F59E0B',
  '#38BDF8',
  '#A3E635',
  '#FB7185',
  '#818CF8',
  '#34D399',
  '#FBBF24',
] as const;

export function colorForName(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return MONOGRAM_PALETTE[h % MONOGRAM_PALETTE.length]!;
}
