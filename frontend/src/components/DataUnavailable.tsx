interface DataUnavailableProps {
  label?: string;
  compact?: boolean;
}

export function DataUnavailable({
  label = 'Data belum tersedia',
  compact = false,
}: DataUnavailableProps) {
  return (
    <span
      className={`inline-block italic text-[var(--text-muted)] ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      {label}
    </span>
  );
}
