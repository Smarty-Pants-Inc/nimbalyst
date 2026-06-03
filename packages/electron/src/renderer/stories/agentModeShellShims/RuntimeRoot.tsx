import React from 'react';

export function MaterialSymbol({
  icon,
  size = 16,
  className,
}: {
  icon: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={className}
      data-icon={icon}
      style={{ fontFamily: 'Material Symbols Outlined', fontSize: size, lineHeight: 1 }}
    >
      {icon}
    </span>
  );
}

export function ProviderIcon({
  provider,
  size = 16,
  className,
}: {
  provider: string;
  size?: number;
  className?: string;
}) {
  const label = provider.includes('anthropic') ? 'A' : provider.includes('openai') ? 'O' : 'S';

  return (
    <span
      aria-hidden="true"
      className={className}
      data-provider={provider}
      style={{
        alignItems: 'center',
        border: '1px solid var(--an-border-color)',
        borderRadius: 4,
        display: 'inline-flex',
        fontSize: Math.max(10, Math.floor(size * 0.62)),
        fontWeight: 600,
        height: size,
        justifyContent: 'center',
        lineHeight: 1,
        width: size,
      }}
    >
      {label}
    </span>
  );
}

export const SearchReplaceStateManager = {
  toggle: () => {},
};
