import React from 'react';

interface SplashScreenProps {
  exiting: boolean;
  ready: boolean;
  schoolName?: string;
  onSkip?: () => void;
}

export function SplashScreen({
  exiting,
  ready,
  schoolName = 'Pondok Pesantren Miftahul Ulum Kalisat',
  onSkip,
}: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => {
        if (ready && onSkip) onSkip();
      }}
      className={`pesantren-pattern fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-white transition-all duration-500 ${
        exiting ? 'pointer-events-none scale-[1.02] opacity-0' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full border border-amber-400/10" />
      <div className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full border border-amber-400/10" />

      <div className="splash-in relative flex max-w-md flex-col items-center text-center">
        {/* Emblem / Logo Pondok Pesantren */}
        <div className="relative mb-7 flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
          <div className="absolute inset-0 rounded-full bg-amber-400/10 blur-2xl" />
          <svg
            viewBox="0 0 220 220"
            className="relative h-full w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
            aria-label={`Logo ${schoolName}`}
          >
            <defs>
              <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="48%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#926c15" />
              </linearGradient>
              <linearGradient id="crestBg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#065f46" />
                <stop offset="100%" stopColor="#03261d" />
              </linearGradient>
            </defs>

            {/* Eight-point Islamic geometric frame (Rub el Hizb) */}
            <rect
              x="44"
              y="44"
              width="132"
              height="132"
              rx="10"
              fill="none"
              stroke="url(#goldRing)"
              strokeWidth="3.5"
            />
            <rect
              x="44"
              y="44"
              width="132"
              height="132"
              rx="10"
              transform="rotate(45 110 110)"
              fill="none"
              stroke="url(#goldRing)"
              strokeWidth="3.5"
            />

            {/* Inner circular seal */}
            <circle
              cx="110"
              cy="110"
              r="70"
              fill="url(#crestBg)"
              stroke="url(#goldRing)"
              strokeWidth="3.5"
            />
            <circle
              cx="110"
              cy="110"
              r="62"
              fill="none"
              stroke="rgba(253, 230, 138, 0.35)"
              strokeWidth="1.2"
              strokeDasharray="3 4"
            />

            {/* Crescent & star above dome */}
            <path
              d="M112 58a9 9 0 1 0 6 15.6A7.5 7.5 0 1 1 112 58Z"
              fill="url(#goldRing)"
            />
            <circle cx="118.5" cy="61.5" r="1.8" fill="#fde68a" />

            {/* Mosque dome & minarets */}
            <path
              d="M110 76c-12 8-20 18-21 31h42c-1-13-9-23-21-31Z"
              fill="url(#goldRing)"
              fillOpacity="0.95"
            />
            <rect x="81" y="106" width="58" height="23" rx="2" fill="none" stroke="url(#goldRing)" strokeWidth="2.4" />
            <path
              d="M100 129v-12a10 10 0 0 1 20 0v12"
              fill="#03261d"
              stroke="url(#goldRing)"
              strokeWidth="2.2"
            />
            <line x1="75" y1="90" x2="75" y2="129" stroke="url(#goldRing)" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="145" y1="90" x2="145" y2="129" stroke="url(#goldRing)" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M72 90l3-6 3 6Z" fill="url(#goldRing)" />
            <path d="M142 90l3-6 3 6Z" fill="url(#goldRing)" />

            {/* Open Kitab / Al-Qur'an */}
            <path
              d="M72 138c14-3 28 0 38 7 10-7 24-10 38-7v14c-14-3-28 0-38 7-10-7-24-10-38-7Z"
              fill="#fde68a"
              fillOpacity="0.18"
              stroke="url(#goldRing)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <line x1="110" y1="145" x2="110" y2="159" stroke="url(#goldRing)" strokeWidth="2" />

            {/* Base horizontal accent */}
            <line x1="84" y1="167" x2="136" y2="167" stroke="url(#goldRing)" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          </svg>
        </div>

        <p className="font-arabic mb-1.5 text-2xl font-bold tracking-wide text-amber-300 sm:text-3xl">
          مفتاح العلوم كاليسات
        </p>
        <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
          {schoolName}
        </h1>
        <p className="mt-1.5 text-xs font-medium tracking-[0.2em] text-emerald-200/85 uppercase">
          Sistem E-Raport Digital
        </p>

        {/* Loading indicator */}
        <div className="mt-8 w-52 overflow-hidden rounded-full bg-emerald-950/80 p-0.5 ring-1 ring-amber-300/20">
          <div className="splash-bar h-1.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-200 to-amber-400" />
        </div>
        <p className="mt-3 text-[11px] text-emerald-100/70">
          {ready ? 'Ketuk layar untuk melanjutkan' : 'Memuat halaman...'}
        </p>
      </div>
    </div>
  );
}
