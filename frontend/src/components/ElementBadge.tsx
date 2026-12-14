import { ELEMENT_STYLES } from '../utils/elements';
import type { ElementType } from '../types/game';

interface ElementBadgeProps {
  element: ElementType;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function ElementBadge({
  element,
  size = 'sm',
  showLabel = true,
}: ElementBadgeProps) {
  const style = ELEMENT_STYLES[element];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${style.badgeClass} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      {showLabel && <span>{style.label}</span>}
    </span>
  );
}
