import React from 'react';

export const IconArrow = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12h15m-6-6 6 6-6 6" />
  </svg>
);

export const IconDiagonal = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 18 18 6M6 6h12v12" />
  </svg>
);

export const IconClose = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m6 6 12 12M6 18 18 6" />
  </svg>
);

export const IconCopy = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V4H4v12h4" />
  </svg>
);

export const IconSearch = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);

export const IconPlay = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconPause = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14M16 5v14" strokeWidth="3.5" />
  </svg>
);

export const IconSound = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m11 5-5 4H3v6h3l5 4zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
  </svg>
);

export const IconMuted = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m11 5-5 4H3v6h3l5 4zM16 9l5 6M16 15l5-6" />
  </svg>
);

export const IconExpand = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" />
  </svg>
);

export const IconContract = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 8h5V3M21 8h-5V3M8 21v-5H3M16 21v-5h5" />
  </svg>
);

export const IconSettings = ({ className = "icon" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m10 3-.5 2a7 7 0 0 0-1.8 1L5.8 5.5 3.9 8.8l1.5 1.4a7 7 0 0 0 0 2.1L3.9 14l1.9 3.3 1.9-.5a7 7 0 0 0 1.8 1l.5 2.1h4l.5-2.1a7 7 0 0 0 1.8-1l1.9.5 1.9-3.3-1.5-1.6a7 7 0 0 0 0-2.1l1.5-1.5-1.9-3.3-1.9.5a7 7 0 0 0-1.8-1L14 3z" />
    <circle cx="12" cy="11.5" r="3" />
  </svg>
);

export const IconLogoMark = ({ className = "logo-mark" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 36 37" aria-hidden="true">
    <path d="M1 0h34a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1ZM3 6h30v4h-2a3 3 0 0 1-3-2v2H8V8a3 3 0 0 1-3 2H3zM7 12h5l-1 19H6zm9 0h4l.5 19h-5zm8 0h5l1 19h-5zM4 33h28v4H4z" fill="currentColor" />
  </svg>
);

export const IconDice = () => (
  <svg className="icon dice" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M7.7 7.7h.01m8.58 0h.01M12 12h.01M7.7 16.3h.01m8.58 0h.01" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const Wordmark = () => (
  <span className="wordmark"><IconLogoMark /><span>LATIN<span className="brand-period">.</span></span></span>
);

export const Rosette = () => (
  <svg viewBox="-24 -24 48 48" aria-hidden="true" className="rosette" fill="currentColor">
    {Array.from({ length: 6 }, (_, i) => (
      <path key={i} d="M-3.3-23h6.6L1.7-3V3l1.6 20h-6.6l1.6-20V-3z" transform={'rotate(' + i * 30 + ')'} />
    ))}
  </svg>
);
