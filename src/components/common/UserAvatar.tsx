import React, { useState } from 'react';

interface UserAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export function UserAvatar({ src, name, sizeClass = 'w-9 h-9' }: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (!src || imgFailed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant flex items-center justify-center font-label text-label-sm font-semibold shrink-0`}
      >
        {initials || 'GL'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-outline-variant shrink-0`}
    />
  );
}
