export function Astrum({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 52" className={className} fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="16.6" stroke="currentColor" opacity=".6" />
      <path
        d="M26 1Q27.5 22 31 23Q34 24.5 51 26Q30.5 27.8 29 31Q27.5 34 26 51Q24.5 31 21 29Q18 27.5 1 26Q20 24.5 23 21Q24.5 17 26 1Z"
        fill="currentColor"
      />
      <path d="m14 14 24 24M14 38l24-24" stroke="currentColor" strokeWidth="1.15" />
    </svg>
  );
}
export function Cup() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.5 4h11v4c0 5.1-2.4 8-5.5 8S6.5 13.1 6.5 8V4Zm0 2H3c0 4.5 1.6 6.5 4.6 6.5M17.5 6H21c0 4.5-1.6 6.5-4.6 6.5M12 16v4m-4 1h8" />
    </svg>
  );
}
export function Calendar() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="16" rx="3" />
      <path d="M8 3v4m8-4v4M4 10h16m-9 5.7 1.5 1.3 3.1-3.4" />
    </svg>
  );
}
export function CometMark() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 13 12-9M11 19l9-12M4 9l3-2m8 13 3-4" />
      <circle cx="7.5" cy="16.5" r="4.2" />
    </svg>
  );
}
export function Send() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3" />
    </svg>
  );
}
export function Shield({ full }: { full: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5 20 6v5c0 4-3 8.5-8 10.5C7 19.5 4 15 4 11V6l8-3.5Z"
        fill={full ? 'currentColor' : 'none'}
        fillOpacity=".19"
      />
      {full ? (
        <path
          d="M12 6.6q.3 4.4 4.8 4.9-4.5.5-4.8 5-.4-4.5-4.8-5 4.4-.5 4.8-4.9"
          fill="currentColor"
          stroke="none"
        />
      ) : (
        <path d="m9 9 6 6m0-6-6 6" />
      )}
    </svg>
  );
}
export function Retry() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.7 10a8.3 8.3 0 1 1 2.2 8M3.7 4v6.3H10" />
    </svg>
  );
}
export function Pointer() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 7.5a5.5 5.5 0 0 1 11 0M9 14V7.5a1.5 1.5 0 0 1 3 0v4.1l5.2 1.1c1.9.45 2.8 1.8 2.1 4L18 21H9.5L5 16.4c-1.7-1.8.5-3.45 1.9-2.5L9 15.3" />
    </svg>
  );
}
