import type { CSSProperties } from 'react';

interface IconProps {
  name: string;
  filled?: boolean;
  size?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

export function Icon({ name, filled = false, size = 20, className = '', style, label }: IconProps) {
  return (
    <span
      className={`material-symbols-rounded ${filled ? 'filled' : ''} ${className}`.trim()}
      style={{ fontSize: size, ...style }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    >
      {name}
    </span>
  );
}
