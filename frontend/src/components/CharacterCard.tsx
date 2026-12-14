import { Link } from 'react-router-dom';
import { Sword } from 'lucide-react';
import { ElementBadge } from './ElementBadge';
import { RarityIndicator } from './RarityIndicator';
import { ImageWithFallback } from './ImageWithFallback';
import { ELEMENT_STYLES } from '../utils/elements';
import type { CharacterSummary } from '../types/game';

interface CharacterCardProps {
  character: CharacterSummary;
}

export function CharacterCard({ character }: CharacterCardProps) {
  const elStyle = ELEMENT_STYLES[character.element];
  const cardImage = character.iconUrl ?? character.portraitUrl;

  return (
    <Link
      to={`/characters/${character.slug}`}
      className={`group surface-card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-gold)] ${elStyle.ringClass}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-[var(--bg-surface-elevated)] to-[var(--bg-surface)]">
        <ImageWithFallback
          src={cardImage}
          alt={character.name}
          fallbackLabel="Portrait belum tersedia"
          className="h-full w-full object-contain pt-2 transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2.5 top-2.5">
          <ElementBadge element={character.element} size="sm" />
        </div>
        <div className="absolute right-2.5 top-2.5">
          <RarityIndicator rarity={character.rarity} compact />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <div>
          <h3 className="truncate text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold-bright)]">
            {character.name}
          </h3>
          {character.region && (
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
              {character.region}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Sword className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
            <span>{character.weaponType}</span>
          </span>
          <RarityIndicator rarity={character.rarity} />
        </div>
      </div>
    </Link>
  );
}
