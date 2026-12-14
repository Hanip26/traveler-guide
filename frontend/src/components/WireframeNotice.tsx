import { Layers } from 'lucide-react';

interface WireframeNoticeProps {
  phaseLabel?: string;
  description?: string;
}

export function WireframeNotice({
  phaseLabel = 'Fase 2 — Wireframe & Design System',
  description = 'Tampilan ini memvalidasi struktur layout, navigasi, dan komponen reusable. Data nyata akan dihubungkan dari backend & database pada Fase 3–5.',
}: WireframeNoticeProps) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-4 py-3 text-xs text-[var(--text-secondary)]">
      <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold-bright)]" aria-hidden="true" />
      <div>
        <span className="font-semibold text-[var(--accent-gold-bright)]">{phaseLabel}: </span>
        <span>{description}</span>
      </div>
    </div>
  );
}
