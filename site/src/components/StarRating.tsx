import React from 'react';

interface StarRatingProps {
  rating: number;
  count?: number;
  size?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({ rating, count, size = 15 }) => {
  const full = Math.round(rating);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: 'var(--ha-text-secondary)' }}>
      <span style={{ display: 'inline-flex', gap: 1, color: '#C6952B', fontSize: size }} aria-label={`Nota ${rating}`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} style={{ opacity: star <= full ? 1 : 0.25 }}>
            ★
          </span>
        ))}
      </span>
      <strong style={{ color: 'var(--ha-text-primary)', fontWeight: 700 }}>{rating.toFixed(1).replace('.', ',')}</strong>
      {typeof count === 'number' && <span>({count} avaliações)</span>}
    </span>
  );
};
