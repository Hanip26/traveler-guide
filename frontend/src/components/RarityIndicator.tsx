import { Star } from 'lucide-react';
import { RARITY_STYLES } from '../utils/elements';
import type { RarityLevel } from '../types/game';

interface RarityIndicatorProps {
  rarity: RarityLevel;
  compact?: boolean;
}

export function RarityIndicator({ rarity, compact = false }: RarityIndicatorProps) {
  const style = RARITY_STYLES[rarity] ?? RARITY_STYLES[4];

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${style.text} ${style.border} ${style.bg}`}
        aria-label={`${rarity} bintang`}
      >
        <span>{rarity}</span>
        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${style.text}`}
      aria-label={`${rarity} bintang`}
    >
      {Array.from({ length: rarity }).map((_, idx) => (
        <Star key={idx} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ))}
    </span>
  );
}
