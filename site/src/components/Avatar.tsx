import React from 'react';
import { getInitials } from '../contexts/AuthContext';
import { resolveMediaUrl } from '../services/api';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: number | string;
  height?: number | string;
  radius?: number | string;
  fontSize?: string;
  style?: React.CSSProperties;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 48,
  height,
  radius = 12,
  fontSize = '1.15rem',
  style,
}) => {
  const resolved = resolveMediaUrl(src);
  const w = typeof size === 'number' ? `${size}px` : size;
  const h = height !== undefined ? (typeof height === 'number' ? `${height}px` : height) : w;

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        style={{
          width: w,
          height: h,
          borderRadius: radius,
          objectFit: 'cover',
          objectPosition: 'center 22%',
          flexShrink: 0,
          ...style,
        }}
      />
    );
  }

  return (
    <div
      aria-label={name}
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        background: 'linear-gradient(135deg, #2E6A3E 0%, #1F4D2E 100%)',
        color: '#F4F1E6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize,
        flexShrink: 0,
        letterSpacing: '0.02em',
        ...style,
      }}
    >
      {getInitials(name)}
    </div>
  );
};
