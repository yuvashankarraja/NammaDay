export function NammaDayLogo({
  size = 34,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ndLogoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D1F22" />
          <stop offset="100%" stopColor="#080B10" />
        </linearGradient>
        <linearGradient id="ndLogoSun" x1="36" y1="10" x2="52" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="ndLogoArc" x1="12" y1="40" x2="52" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id="ndLogoN" x1="16" y1="20" x2="46" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="60%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#ndLogoBg)"
        stroke="#10B981"
        strokeOpacity="0.32"
        strokeWidth="1.5"
      />
      <path
        d="M13 38a19 19 0 1 0 38 0"
        stroke="url(#ndLogoArc)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <circle cx="44" cy="18" r="5.5" fill="url(#ndLogoSun)" />
      <circle cx="44" cy="18" r="9" fill="#FBBF24" fillOpacity="0.18" />
      <path
        d="M19 42V24.5c0-1.9 2.3-2.8 3.6-1.4l13.2 14.3c1.3 1.4 3.6.5 3.6-1.4V25.5"
        stroke="url(#ndLogoN)"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NammaDayWordmark({
  size = 'sm',
}: {
  size?: 'sm' | 'md' | 'lg';
}) {
  const textCls =
    size === 'lg' ? 'text-xl' : size === 'md' ? 'text-base' : 'text-[15px]';
  return (
    <span className={`font-black tracking-tight leading-none ${textCls}`}>
      Namma<span className="text-emerald-400">Day</span>
    </span>
  );
}
