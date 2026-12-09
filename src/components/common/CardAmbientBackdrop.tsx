import React from 'react';

interface CardAmbientBackdropProps {
  variant?: 0 | 1 | 2 | 3 | 4 | 5;
  tone?: 'surface' | 'forest';
}

export function CardAmbientBackdrop({
  variant = 0,
  tone = 'surface',
}: CardAmbientBackdropProps) {
  const isForest = tone === 'forest';

  const orbPrimaryClass = isForest
    ? 'bg-[#55B89A]/18 dark:bg-[#55B89A]/16'
    : 'bg-[#247A64]/10 dark:bg-[#55B89A]/12';

  const orbSecondaryClass = isForest
    ? 'bg-[#86CDB2]/14 dark:bg-[#86CDB2]/10'
    : 'bg-[#E9F1EC]/75 dark:bg-[#247A64]/14';

  const facetClass = isForest
    ? 'border-[#86CDB2]/16 bg-[#55B89A]/[0.06]'
    : 'border-[#247A64]/12 dark:border-[#55B89A]/14 bg-[#E9F1EC]/45 dark:bg-[#55B89A]/[0.04]';

  const ringClass = isForest
    ? 'border-[#86CDB2]/18'
    : 'border-[#247A64]/10 dark:border-[#86CDB2]/12';

  const dotClass = isForest
    ? 'bg-[#86CDB2]/35'
    : 'bg-[#247A64]/20 dark:bg-[#55B89A]/25';

  if (variant === 1) {
    return (
      <div aria-hidden="true" className="glademic-backdrop select-none">
        <div
          className={`animate-glademic-float-reverse absolute -top-10 -left-8 w-36 h-36 rounded-full blur-2xl ${orbPrimaryClass}`}
          style={{ animationDuration: '18s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute -bottom-8 right-6 w-28 h-28 rounded-full blur-xl ${orbSecondaryClass}`}
          style={{ animationDuration: '15s', animationDelay: '-4s' }}
        />
        <div
          className={`animate-glademic-orbit absolute top-4 right-5 w-14 h-14 rounded-2xl border rotate-12 ${facetClass}`}
          style={{ animationDuration: '30s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute bottom-4 left-6 w-9 h-9 rounded-full border ${ringClass}`}
          style={{ animationDuration: '17s', animationDelay: '-2s' }}
        />
      </div>
    );
  }

  if (variant === 2) {
    return (
      <div aria-hidden="true" className="glademic-backdrop select-none">
        <div
          className={`animate-glademic-float-slow absolute top-1/2 -translate-y-1/2 -right-12 w-40 h-40 rounded-full blur-2xl ${orbPrimaryClass}`}
          style={{ animationDuration: '20s' }}
        />
        <div
          className={`animate-glademic-float-reverse absolute -top-8 left-1/3 w-24 h-24 rounded-full blur-xl ${orbSecondaryClass}`}
          style={{ animationDuration: '17s', animationDelay: '-3s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute -bottom-6 -left-6 w-20 h-20 rounded-full border ${ringClass}`}
          style={{ animationDuration: '22s' }}
        />
        <div
          className={`animate-glademic-float-reverse absolute top-5 left-5 w-10 h-10 rounded-xl border rotate-45 ${facetClass}`}
          style={{ animationDuration: '19s', animationDelay: '-5s' }}
        />
      </div>
    );
  }

  if (variant === 3) {
    return (
      <div aria-hidden="true" className="glademic-backdrop select-none">
        <div
          className={`animate-glademic-float-reverse absolute -bottom-10 -right-8 w-40 h-40 rounded-full blur-2xl ${orbPrimaryClass}`}
          style={{ animationDuration: '19s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute -top-10 -left-6 w-28 h-28 rounded-full blur-xl ${orbSecondaryClass}`}
          style={{ animationDuration: '16s', animationDelay: '-6s' }}
        />
        <div
          className={`animate-glademic-orbit absolute bottom-5 right-8 w-16 h-16 rounded-full border border-dashed ${ringClass}`}
          style={{ animationDuration: '34s' }}
        />
        <span
          className={`animate-glademic-particle absolute top-6 right-12 w-2 h-2 rounded-full ${dotClass}`}
          style={{ animationDuration: '12s' }}
        />
      </div>
    );
  }

  if (variant === 4) {
    return (
      <div aria-hidden="true" className="glademic-backdrop select-none">
        <div
          className={`animate-glademic-float-slow absolute -top-12 right-1/4 w-44 h-44 rounded-full blur-2xl ${orbPrimaryClass}`}
          style={{ animationDuration: '21s' }}
        />
        <div
          className={`animate-glademic-float-reverse absolute -bottom-10 left-8 w-36 h-36 rounded-full blur-2xl ${orbSecondaryClass}`}
          style={{ animationDuration: '18s', animationDelay: '-4s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute top-6 right-6 w-20 h-20 rounded-2xl border rotate-12 ${facetClass}`}
          style={{ animationDuration: '23s' }}
        />
        <div
          className={`animate-glademic-float-reverse absolute bottom-6 right-1/3 w-12 h-12 rounded-full border ${ringClass}`}
          style={{ animationDuration: '17s', animationDelay: '-2s' }}
        />
      </div>
    );
  }

  if (variant === 5) {
    return (
      <div aria-hidden="true" className="glademic-backdrop select-none">
        <div
          className={`animate-glademic-float-reverse absolute -top-8 -right-8 w-32 h-32 rounded-full blur-2xl ${orbPrimaryClass}`}
          style={{ animationDuration: '17s' }}
        />
        <div
          className={`animate-glademic-float-slow absolute -bottom-10 -left-8 w-36 h-36 rounded-full blur-2xl ${orbSecondaryClass}`}
          style={{ animationDuration: '22s', animationDelay: '-5s' }}
        />
        <div
          className={`animate-glademic-orbit absolute top-1/2 left-6 w-12 h-12 rounded-xl border rotate-45 ${facetClass}`}
          style={{ animationDuration: '26s' }}
        />
        <span
          className={`animate-glademic-particle absolute bottom-8 right-10 w-2.5 h-2.5 rounded-full ${dotClass}`}
          style={{ animationDuration: '14s', animationDelay: '-3s' }}
        />
      </div>
    );
  }

  // Variant 0 (default)
  return (
    <div aria-hidden="true" className="glademic-backdrop select-none">
      <div
        className={`animate-glademic-float-slow absolute -top-10 -right-10 w-36 h-36 rounded-full blur-2xl ${orbPrimaryClass}`}
        style={{ animationDuration: '16s' }}
      />
      <div
        className={`animate-glademic-float-reverse absolute -bottom-10 -left-8 w-32 h-32 rounded-full blur-xl ${orbSecondaryClass}`}
        style={{ animationDuration: '20s', animationDelay: '-3s' }}
      />
      <div
        className={`animate-glademic-float-slow absolute bottom-4 right-5 w-14 h-14 rounded-full border ${ringClass}`}
        style={{ animationDuration: '18s', animationDelay: '-2s' }}
      />
      <div
        className={`animate-glademic-orbit absolute top-5 left-1/2 w-10 h-10 rounded-xl border rotate-12 ${facetClass}`}
        style={{ animationDuration: '28s' }}
      />
    </div>
  );
}
