import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-cream-100 via-cream-200 to-sage-100 p-6 text-center text-earth-700 ${className}`}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-2 text-earth-500"
        >
          <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="14" cy="15" r="1.5" fill="currentColor" />
          <circle cx="21" cy="14" r="1.5" fill="currentColor" />
          <circle cx="18" cy="21" r="1.5" fill="currentColor" />
          <circle cx="23" cy="20" r="1.2" fill="currentColor" />
        </svg>
        <span className="font-display text-sm font-medium text-earth-800">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
