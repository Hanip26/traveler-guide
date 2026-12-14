import { RarityIndicator } from './RarityIndicator';
import { ImageWithFallback } from './ImageWithFallback';
import { DataUnavailable } from './DataUnavailable';
import type { ArtifactSummary } from '../types/game';

interface ArtifactCardProps {
  artifact: ArtifactSummary;
  onSelect?: (artifact: ArtifactSummary) => void;
}

export function ArtifactCard({ artifact, onSelect }: ArtifactCardProps) {
  return (
    <article
      className="surface-card flex flex-col justify-between p-4 transition-all duration-200 hover:border-[var(--accent-gold)]"
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
            <ImageWithFallback
              src={artifact.iconUrl}
              alt={artifact.name}
              fallbackLabel="Set"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {artifact.name}
            </h3>
            <div className="mt-1">
              <RarityIndicator rarity={artifact.maxRarity} />
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <div>
            <span className="font-semibold text-[var(--accent-gold-bright)]">2-Piece: </span>
            <span className="text-[var(--text-secondary)]">
              {artifact.twoPieceBonus ?? <DataUnavailable compact />}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[var(--accent-gold-bright)]">4-Piece: </span>
            <span className="text-[var(--text-secondary)]">
              {artifact.fourPieceBonus ?? <DataUnavailable compact />}
            </span>
          </div>
        </div>
      </div>

      {onSelect && (
        <button
          type="button"
          onClick={() => onSelect(artifact)}
          className="mt-4 w-full rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] py-1.5 text-xs font-medium text-[var(--accent-gold-bright)] hover:bg-[var(--accent-gold)]/20 transition-colors"
        >
          Lihat Detail Set
        </button>
      )}
    </article>
  );
}
