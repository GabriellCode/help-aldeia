import React from 'react';

interface HelpAldeiaLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const HelpAldeiaLogo: React.FC<HelpAldeiaLogoProps> = ({ variant = 'dark', compact = false }) => {
  const helpColor = variant === 'light' ? '#F4F1E6' : '#0F2A1A';
  const aldeiaColor = variant === 'light' ? '#E3C27A' : '#2E6A3E';
  const size = compact ? 34 : 40;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#2E6A3E" />
        {/* Broto central */}
        <path d="M32 29V18" stroke="#F4F1E6" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 19C28 19 24.5 16.5 24 12.5C28 12.5 31.2 15 32 19Z" fill="#F4F1E6" />
        <path d="M32 19C36 19 39.5 16.5 40 12.5C36 12.5 32.8 15 32 19Z" fill="#F4F1E6" />
        {/* Duas pessoas em forma de folha de mãos dadas */}
        <circle cx="21" cy="21" r="4.2" fill="#F4F1E6" />
        <circle cx="43" cy="21" r="4.2" fill="#F4F1E6" />
        <path
          d="M16 30C13 38 15 48 22 53C27 48 27 40 23 33C26 35 29 36 32 36C35 36 38 35 41 33C37 40 37 48 42 53C49 48 51 38 48 30C46 27 42 27 38 30C35.5 31.8 33.8 32.3 32 32.3C30.2 32.3 28.5 31.8 26 30C22 27 18 27 16 30Z"
          fill="#F4F1E6"
        />
      </svg>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span style={{ fontSize: compact ? '1.25rem' : '1.45rem', fontWeight: 800, color: helpColor, letterSpacing: '-0.03em' }}>
          Help
        </span>
        <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.28em', color: aldeiaColor, marginTop: 2 }}>
          ALDEIA
        </span>
      </span>
    </span>
  );
};
