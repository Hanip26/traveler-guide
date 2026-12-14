import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { RarityIndicator } from './RarityIndicator';
import { ImageWithFallback } from './ImageWithFallback';
import { DataUnavailable } from './DataUnavailable';
import type { WeaponSummary } from '../types/game';

interface WeaponCardProps {
  weapon: WeaponSummary;
}

export function WeaponCard({ weapon }: WeaponCardProps) {
  return (
    <Link
      to={`/weapons/${weapon.slug}`}
      className="group surface-card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
    >
      <div className="flex items-center gap-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3.5">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
          <ImageWithFallback
            src={weapon.iconUrl}
            alt={weapon.name}
            fallbackLabel="Icon"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold-bright)]">
            {weapon.name}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
              <Shield className="h-3 w-3 text-[var(--accent-gold)]" aria-hidden="true" />
              {weapon.weaponType}
            </span>
            <RarityIndicator rarity={weapon.rarity} compact />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 p-3.5 text-xs">
        <div>
          <p className="text-[var(--text-muted)]">Base ATK</p>
          <p className="mt-0.5 font-medium text-[var(--text-primary)]">
            {weapon.baseAtk != null ? weapon.baseAtk : <DataUnavailable compact />}
          </p>
        </div>
        <div>
          <p className="text-[var(--text-muted)]">Secondary Stat</p>
          <p className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
            {weapon.secondaryStat ?? <DataUnavailable compact />}
          </p>
        </div>
      </div>
    </Link>
  );
}
