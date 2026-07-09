export function Logo({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="organized-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B5BD6" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#organized-g)" />
      <rect x="14" y="18" width="36" height="6" rx="3" fill="white" opacity=".55" />
      <rect x="14" y="29" width="27" height="6" rx="3" fill="white" opacity=".8" />
      <rect x="14" y="40" width="18" height="6" rx="3" fill="white" />
      <circle cx="46" cy="43" r="5" fill="white" />
      <path d="M43.6 43l1.8 1.8 3-3.4" stroke="#5B5BD6" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Wordmark({ compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={compact ? 26 : 30} className="shrink-0 drop-shadow-sm" />
      <span className="text-[17px] font-bold tracking-tight">
        Organized<span className="text-accent dark:text-accent-dark">.</span>
      </span>
    </span>
  )
}
