import React, { useEffect, useRef } from 'react';

interface AmbientSceneBackgroundProps {
  variant: 'landing' | 'student-login' | 'mentor-login' | 'welcome' | 'dashboard';
}

const LANDING_PARTICLES = [
  { top: '14%', left: '12%', size: 'w-2 h-2', duration: '12s', delay: '0s' },
  { top: '24%', left: '84%', size: 'w-2.5 h-2.5', duration: '15s', delay: '-3s' },
  { top: '68%', left: '10%', size: 'w-2 h-2', duration: '14s', delay: '-5s' },
  { top: '76%', left: '88%', size: 'w-3 h-3', duration: '17s', delay: '-2s' },
  { top: '42%', left: '6%', size: 'w-1.5 h-1.5', duration: '11s', delay: '-6s' },
  { top: '38%', left: '92%', size: 'w-2 h-2', duration: '16s', delay: '-4s' },
  { top: '86%', left: '28%', size: 'w-2 h-2', duration: '18s', delay: '-7s' },
  { top: '12%', left: '64%', size: 'w-1.5 h-1.5', duration: '13s', delay: '-1s' },
  { top: '84%', left: '68%', size: 'w-2 h-2', duration: '15s', delay: '-8s' },
];

const LOGIN_PARTICLES = [
  { top: '18%', left: '8%', size: 'w-2 h-2', duration: '13s', delay: '-1s' },
  { top: '74%', left: '12%', size: 'w-2.5 h-2.5', duration: '16s', delay: '-4s' },
  { top: '22%', left: '90%', size: 'w-2 h-2', duration: '14s', delay: '-2s' },
  { top: '80%', left: '86%', size: 'w-2.5 h-2.5', duration: '18s', delay: '-6s' },
  { top: '48%', left: '5%', size: 'w-1.5 h-1.5', duration: '12s', delay: '-3s' },
  { top: '54%', left: '94%', size: 'w-2 h-2', duration: '15s', delay: '-5s' },
];

export function AmbientSceneBackground({ variant }: AmbientSceneBackgroundProps) {
  const parallaxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (variant === 'dashboard') return;
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetX = nx * 24;
      targetY = ny * 18;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
    };
  }, [variant]);

  if (variant === 'dashboard') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div
          className="animate-glademic-float-slow absolute -top-40 right-8 w-[460px] h-[460px] rounded-full blur-3xl opacity-45 dark:opacity-18"
          style={{
            background:
              'radial-gradient(circle, rgba(36,122,100,0.12) 0%, rgba(233,241,236,0.35) 50%, rgba(250,249,246,0) 75%)',
          }}
        />
        <div
          className="animate-glademic-float-reverse absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full blur-3xl opacity-35 dark:opacity-15"
          style={{
            background:
              'radial-gradient(circle, rgba(134,205,178,0.14) 0%, rgba(233,241,236,0.22) 55%, rgba(250,249,246,0) 78%)',
          }}
        />
      </div>
    );
  }

  const isMentor = variant === 'mentor-login';
  const isLanding = variant === 'landing';
  const particles = isLanding ? LANDING_PARTICLES : LOGIN_PARTICLES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Primary soft emerald / forest top atmospheric gradient wash */}
      <div
        className="animate-glademic-pulse-soft absolute -top-52 left-1/2 -translate-x-1/2 w-[880px] h-[480px] rounded-full blur-3xl opacity-65 dark:opacity-26"
        style={{
          background: isMentor
            ? 'radial-gradient(ellipse at center, rgba(21,59,53,0.16) 0%, rgba(36,122,100,0.12) 45%, rgba(250,249,246,0) 76%)'
            : 'radial-gradient(ellipse at center, rgba(36,122,100,0.18) 0%, rgba(233,241,236,0.42) 48%, rgba(250,249,246,0) 76%)',
        }}
      />

      {/* Secondary drifting emerald & sage orbs */}
      <div
        className="animate-glademic-float-slow absolute top-1/4 -left-24 w-80 h-80 rounded-full blur-3xl opacity-55 dark:opacity-22"
        style={{
          background:
            'radial-gradient(circle, rgba(36,122,100,0.18) 0%, rgba(134,205,178,0.10) 55%, transparent 78%)',
        }}
      />
      <div
        className="animate-glademic-float-reverse absolute -bottom-24 -right-20 w-96 h-96 rounded-full blur-3xl opacity-55 dark:opacity-20"
        style={{
          background: isMentor
            ? 'radial-gradient(circle, rgba(21,59,53,0.18) 0%, rgba(85,184,154,0.12) 52%, transparent 78%)'
            : 'radial-gradient(circle, rgba(134,205,178,0.24) 0%, rgba(36,122,100,0.10) 55%, transparent 78%)',
        }}
      />

      {/* Gentle mouse-parallax floating translucent geometric layer */}
      <div
        ref={parallaxRef}
        className="absolute inset-0 transition-transform duration-150 ease-out"
        style={{ willChange: 'transform' }}
      >
        {/* Top-left floating glass facet */}
        <div
          className="animate-glademic-float-slow absolute top-[14%] left-[7%] w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border border-[#247A64]/15 dark:border-[#55B89A]/20 bg-[#E9F1EC]/35 dark:bg-[#1A2924]/45 backdrop-blur-[2px] rotate-12"
          style={{ animationDuration: '17s' }}
        />

        {/* Top-right concentric translucent rings */}
        <div
          className="animate-glademic-float-reverse absolute top-[16%] right-[8%] w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-[#247A64]/15 dark:border-[#86CDB2]/18 flex items-center justify-center"
          style={{ animationDuration: '21s' }}
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-dashed border-[#247A64]/20 dark:border-[#55B89A]/25" />
        </div>

        {/* Bottom-left rounded geometric diamond */}
        <div
          className="animate-glademic-orbit absolute bottom-[14%] left-[10%] w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-[#153B35]/12 dark:border-[#86CDB2]/18 bg-[#247A64]/[0.06] dark:bg-[#55B89A]/[0.07] rotate-45"
          style={{ animationDuration: '28s' }}
        />

        {/* Bottom-right translucent orb + ring */}
        <div
          className="animate-glademic-float-slow absolute bottom-[12%] right-[10%] w-24 h-24 sm:w-32 sm:h-32 rounded-full border border-[#247A64]/14 dark:border-[#55B89A]/18 bg-[#E9F1EC]/30 dark:bg-[#213B33]/35 backdrop-blur-[2px]"
          style={{ animationDuration: '19s', animationDelay: '-4s' }}
        />

        {/* Subtle geometric hexagon outline (landing & welcome emphasis) */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className={`animate-glademic-orbit absolute ${
            isLanding
              ? 'top-[52%] left-[4%] w-20 h-20 opacity-45 dark:opacity-35'
              : 'top-[42%] right-[4%] w-16 h-16 opacity-35 dark:opacity-28'
          }`}
          style={{ animationDuration: '36s' }}
        >
          <polygon
            points="60,8 106,34 106,86 60,112 14,86 14,34"
            className="stroke-[#247A64]/25 dark:stroke-[#55B89A]/30"
            strokeWidth="1.5"
          />
          <polygon
            points="60,24 90,41 90,79 60,96 30,79 30,41"
            className="stroke-[#153B35]/15 dark:stroke-[#86CDB2]/22"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </svg>

        {/* Slowly drifting subtle abstract emerald/sage particles */}
        {particles.map((p, idx) => (
          <span
            key={idx}
            className={`glademic-scene-particle animate-glademic-particle absolute rounded-full ${p.size} ${
              idx % 2 === 0
                ? 'bg-[#247A64]/30 dark:bg-[#55B89A]/45'
                : 'bg-[#153B35]/20 dark:bg-[#86CDB2]/40'
            }`}
            style={{
              top: p.top,
              left: p.left,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}
