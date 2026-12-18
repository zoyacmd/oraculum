import type { AvatarId } from '../../types/models';

const STARS = [
  { x: 7, y: 12, r: 1.5, delay: '0s', accent: true },
  { x: 16, y: 28, r: 1, delay: '1.1s', accent: false },
  { x: 24, y: 9, r: 1.3, delay: '2.4s', accent: false },
  { x: 35, y: 21, r: 1.8, delay: '0.6s', accent: true },
  { x: 48, y: 11, r: 1.1, delay: '1.9s', accent: false },
  { x: 61, y: 18, r: 1.4, delay: '2.8s', accent: false },
  { x: 73, y: 8, r: 1.9, delay: '0.4s', accent: true },
  { x: 84, y: 24, r: 1.2, delay: '1.5s', accent: false },
  { x: 92, y: 14, r: 1.6, delay: '2.1s', accent: true },
  { x: 11, y: 54, r: 1.2, delay: '0.8s', accent: false },
  { x: 28, y: 66, r: 1.6, delay: '2.2s', accent: true },
  { x: 43, y: 74, r: 1.1, delay: '1.3s', accent: false },
  { x: 69, y: 61, r: 1.4, delay: '0.9s', accent: false },
  { x: 81, y: 78, r: 1.7, delay: '2.6s', accent: true },
  { x: 90, y: 52, r: 1.1, delay: '1.7s', accent: false },
  { x: 54, y: 86, r: 1.3, delay: '0.3s', accent: false },
  { x: 19, y: 84, r: 1.5, delay: '1.8s', accent: false },
];

export function StarfieldBackdrop({ dense = false }: { dense?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ zIndex: 0 }}
    >
      {/* Subtle theme-aware celestial watercolour atmospheric wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 55% at 50% 12%, var(--wash-powder), transparent 72%), radial-gradient(circle at 20% 80%, var(--wash-lavender), transparent 55%), radial-gradient(circle at 82% 22%, var(--wash-rose), transparent 48%)',
        }}
      />
      <div className="oraculum-grain absolute inset-0" />
      <svg
        className="h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {/* Subtle constellation lines */}
        <g stroke="var(--text-secondary)" strokeWidth="0.08" strokeOpacity="0.16" fill="none">
          <path d="M7 12 L16 28 L35 21 L48 11" />
          <path d="M73 8 L84 24 L92 14" />
          {dense && <path d="M28 66 L43 74 L54 86" />}
        </g>
        {STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r * 0.14}
            fill={star.accent ? 'var(--accent-primary)' : 'var(--text-secondary)'}
            opacity={star.accent ? 0.78 : 0.45}
            className={idx % 2 === 0 ? 'animate-twinkle' : undefined}
            style={{ animationDelay: star.delay }}
          />
        ))}
      </svg>
    </div>
  );
}

export function ConstellationDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
      <svg width="42" height="14" viewBox="0 0 42 14" fill="none">
        <path
          d="M2 7H14M28 7H40"
          stroke="var(--border-brass)"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M21 1L22.6 5.4L27 7L22.6 8.6L21 13L19.4 8.6L15 7L19.4 5.4L21 1Z"
          fill="var(--accent-primary)"
          opacity="0.85"
        />
      </svg>
      <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
    </div>
  );
}

export function TavernSignIllustration() {
  return (
    <div className="relative mx-auto flex max-w-md flex-col items-center select-none">
      {/* Crescent Moon & Starlight Halo above the sign */}
      <div className="relative mb-2 flex items-center justify-center">
        <div
          className="animate-candle absolute h-24 w-24 rounded-full blur-2xl"
          style={{ background: 'rgba(244, 219, 105, 0.2)' }}
        />
        <svg
          width="88"
          height="64"
          viewBox="0 0 88 64"
          fill="none"
          aria-hidden="true"
          className="relative"
        >
          {/* Crescent Moon */}
          <path
            d="M46 10C35.5 10 27 18.5 27 29C27 39.5 35.5 48 46 48C51.2 48 55.9 45.9 59.3 42.5C57.5 43.2 55.5 43.6 53.4 43.6C44.3 43.6 37 36.3 37 27.2C37 20.4 41.1 14.5 47 12C46.7 10.7 46.3 10 46 10Z"
            fill="#F4DB69"
          />
          {/* Hand-drawn four-point stars */}
          <path
            d="M64 16L65.4 19.6L69 21L65.4 22.4L64 26L62.6 22.4L59 21L62.6 19.6L64 16Z"
            fill="#F4DB69"
          />
          <path
            d="M19 20L20 22.5L22.5 23.5L20 24.5L19 27L18 24.5L15.5 23.5L18 22.5L19 20Z"
            fill="#C8DDEB"
            opacity="0.85"
          />
          <circle cx="72" cy="36" r="1.4" fill="#C8DDEB" opacity="0.7" />
          <circle cx="14" cy="40" r="1.2" fill="#8C75C7" opacity="0.9" />
        </svg>
      </div>

      {/* Wrought-iron bracket & hanging chains + wooden tavern signboard */}
      <div className="animate-sign-sway flex w-full flex-col items-center">
        {/* Iron crossbar */}
        <svg width="260" height="28" viewBox="0 0 260 28" fill="none" aria-hidden="true">
          <path d="M16 8H244" stroke="#8F7A5A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="8" r="3.5" fill="#F4DB69" fillOpacity="0.65" />
          <circle cx="244" cy="8" r="3.5" fill="#F4DB69" fillOpacity="0.65" />
          <line x1="62" y1="8" x2="62" y2="28" stroke="#A6906B" strokeWidth="2" strokeDasharray="3 2" />
          <line x1="198" y1="8" x2="198" y2="28" stroke="#A6906B" strokeWidth="2" strokeDasharray="3 2" />
        </svg>

        {/* Hanging Wooden Tavern Sign */}
        <div
          className="relative w-full max-w-[340px] rounded-xl px-7 py-6 text-center shadow-2xl"
          style={{
            background: 'linear-gradient(165deg, #564238 0%, #49382F 55%, #3A2C25 100%)',
            border: '2px solid rgba(244, 219, 105, 0.45)',
            boxShadow:
              '0 20px 50px rgba(0, 0, 0, 0.55), inset 0 0 0 4px rgba(16, 20, 38, 0.45), 0 0 36px rgba(244, 219, 105, 0.12)',
          }}
        >
          {/* Brass corner rivets */}
          <span className="absolute top-2.5 left-2.5 h-2 w-2 rounded-full bg-[#F4DB69]/70" />
          <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#F4DB69]/70" />
          <span className="absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full bg-[#F4DB69]/70" />
          <span className="absolute right-2.5 bottom-2.5 h-2 w-2 rounded-full bg-[#F4DB69]/70" />

          <p
            className="font-ui mb-1 text-[10px] tracking-[0.28em] uppercase"
            style={{ color: '#C8DDEB' }}
          >
            Est. Beneath the Midnight Sky
          </p>
          <h1
            className="font-display text-3xl font-bold tracking-[0.18em] sm:text-4xl"
            style={{ color: '#F4DB69', textShadow: '0 2px 12px rgba(244, 219, 105, 0.28)' }}
          >
            ORACULUM
          </h1>
          <div className="my-2.5 flex items-center justify-center gap-2">
            <span className="h-px w-10 bg-[#F4DB69]/40" />
            <span className="text-xs text-[#F4DB69]">✦</span>
            <span className="h-px w-10 bg-[#F4DB69]/40" />
          </div>
          <p
            className="font-heading text-sm font-semibold tracking-[0.22em] uppercase"
            style={{ color: '#E8DFC9' }}
          >
            A PERSONAL UNIVERSE
          </p>
        </div>
      </div>
    </div>
  );
}

export const AVATAR_OPTIONS: Array<{ id: AvatarId; label: string }> = [
  { id: 'owl', label: 'Night Owl' },
  { id: 'cat', label: 'Celestial Cat' },
  { id: 'moth', label: 'Lunar Moth' },
  { id: 'astrolabe', label: 'Astrolabe' },
  { id: 'lantern', label: 'Tavern Lantern' },
  { id: 'fox', label: 'Starlit Fox' },
  { id: 'raven', label: 'Scholar Raven' },
  { id: 'compass', label: 'Brass Compass' },
  { id: 'tome', label: 'Bound Tome' },
  { id: 'stag', label: 'Astral Stag' },
  { id: 'star', label: 'North Star' },
];

export function AvatarEmblem({
  avatarId,
  avatarDataUrl,
  size = 44,
  className = '',
}: {
  avatarId: AvatarId;
  avatarDataUrl?: string;
  size?: number;
  className?: string;
}) {
  if (avatarDataUrl) {
    return (
      <img
        src={avatarDataUrl}
        alt="Character avatar"
        width={size}
        height={size}
        className={`rounded-full object-cover ${className}`}
        style={{
          width: size,
          height: size,
          border: '1.5px solid var(--border-brass)',
        }}
      />
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(145deg, var(--bg-surface-elevated), var(--bg-canvas))',
        border: '1.5px solid var(--border-brass)',
        color: 'var(--accent-primary)',
      }}
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {avatarId === 'cat' && (
          <>
            <path d="M6 9L7.5 4.5L10.5 7.5H13.5L16.5 4.5L18 9C18.5 13 16 17.5 12 18.5C8 17.5 5.5 13 6 9Z" />
            <circle cx="10" cy="11.5" r="0.8" fill="currentColor" />
            <circle cx="14" cy="11.5" r="0.8" fill="currentColor" />
            <path d="M12 13.5V14.5M18 16C20 15.5 21 17 19.5 18.5" />
          </>
        )}
        {avatarId === 'owl' && (
          <>
            <path d="M5 6c0-1.5 2-3 7-3s7 1.5 7 3v7a7 7 0 0 1-14 0V6Z" />
            <circle cx="9" cy="10" r="1.5" />
            <circle cx="15" cy="10" r="1.5" />
            <path d="M12 12l-1 2h2l-1-2Z" />
            <path d="M5 5l3 2M19 5l-3 2" />
          </>
        )}
        {avatarId === 'moth' && (
          <>
            <path d="M12 5v14" />
            <path d="M12 8C8 5 3 6 3 10c0 3 4 4 9 2" />
            <path d="M12 8c4-3 9-2 9 2 0 3-4 4-9 2" />
            <path d="M12 13c-3 0-6 2-5 5 1 2 4 1 5-1" />
            <path d="M12 13c3 0 6 2 5 5-1 2-4 1-5-1" />
          </>
        )}
        {avatarId === 'astrolabe' && (
          <>
            <circle cx="12" cy="13" r="8" />
            <circle cx="12" cy="13" r="3" />
            <path d="M12 2v3M12 5l6 11M12 5l-6 11" />
          </>
        )}
        {avatarId === 'lantern' && (
          <>
            <path d="M9 4h6M10 4v2h4V4" />
            <path d="M7 8h10l-1 10H8L7 8Z" />
            <path d="M9 18v2h6v-2" />
            <path d="M12 11v3" />
          </>
        )}
        {avatarId === 'fox' && (
          <>
            <path d="M4 5l4 4h8l4-4v8l-8 7-8-7V5Z" />
            <circle cx="9.5" cy="12" r="0.8" fill="currentColor" />
            <circle cx="14.5" cy="12" r="0.8" fill="currentColor" />
          </>
        )}
        {avatarId === 'raven' && (
          <>
            <path d="M16 4c-4 0-7 3-7 7 0 2 1 4 2 5l-5 4h9c3 0 5-3 5-7 0-2-.5-4-1.5-5.5L22 6l-3-1c-.8-.6-1.8-1-3-1Z" />
            <circle cx="15" cy="8" r="0.8" fill="currentColor" />
          </>
        )}
        {avatarId === 'compass' && (
          <>
            <circle cx="12" cy="12" r="9" />
            <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
          </>
        )}
        {avatarId === 'tome' && (
          <>
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5a2.5 2.5 0 0 0-2.5 2.5v-16Z" />
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M12 7l.8 1.8L14.5 9.5l-1.7.7L12 12l-.8-1.8-1.7-.7 1.7-.7L12 7Z" />
          </>
        )}
        {avatarId === 'stag' && (
          <>
            <path d="M12 12v8M8 15c0-2 2-3 4-3s4 1 4 3" />
            <path d="M8 10C6 8 5 5 6 3M8 7l2-2M16 10c2-2 3-5 2-7M16 7l-2-2" />
            <circle cx="12" cy="12" r="2.2" />
          </>
        )}
        {avatarId === 'star' && (
          <path d="M12 2l2.3 6.7L21 11l-6.7 2.3L12 20l-2.3-6.7L3 11l6.7-2.3L12 2Z" />
        )}
      </svg>
    </div>
  );
}

export function CelestialCatMotif({ className = '' }: { className?: string }) {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Soft crescent moon */}
      <path
        d="M42 12a14 14 0 1 0 12 21.2A11.5 11.5 0 0 1 42 12Z"
        fill="var(--accent-primary)"
        opacity="0.72"
      />
      {/* Silhouetted celestial cat */}
      <path
        d="M20 49c0-6.5 2.5-11 5.5-14.5l-.5-5.5 3.2 2.5h4.6L36 29l-.5 5.5c3 3.5 5.5 8 5.5 14.5H20Z"
        fill="var(--bg-canvas)"
        stroke="var(--text-secondary)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M41 47c4 0 7-2.2 7-5.5 0-1.8-1.4-2.8-2.6-2"
        stroke="var(--text-secondary)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="28.5" cy="36" r="1" fill="var(--accent-primary)" />
      <circle cx="32.5" cy="36" r="1" fill="var(--accent-primary)" />
      {/* Tiny delicate stars */}
      <path d="M14 20l1 2.2L17.2 23l-2.2.8-1 2.2-1-2.2-2.2-.8 2.2-.8 1-2.2Z" fill="var(--text-secondary)" opacity="0.75" />
      <circle cx="51" cy="24" r="1" fill="var(--accent-blush)" opacity="0.85" />
    </svg>
  );
}

export function BotanicalMoonDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div
        className="h-px flex-1"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--border-subtle))',
        }}
      />
      <svg width="78" height="18" viewBox="0 0 78 18" fill="none">
        <path d="M10 9c4-3 8-3 12 0M10 9c4 3 8 3 12 0" stroke="var(--text-secondary)" strokeOpacity="0.45" strokeWidth="1" />
        <path d="M56 9c4-3 8-3 12 0M56 9c4 3 8 3 12 0" stroke="var(--text-secondary)" strokeOpacity="0.45" strokeWidth="1" />
        <path
          d="M39 3a6 6 0 1 0 5.2 9A4.8 4.8 0 0 1 39 3Z"
          fill="var(--accent-primary)"
          opacity="0.78"
        />
        <circle cx="31" cy="9" r="1.1" fill="var(--accent-arcane)" opacity="0.8" />
        <circle cx="48" cy="9" r="1.1" fill="var(--text-secondary)" opacity="0.75" />
      </svg>
      <div
        className="h-px flex-1"
        style={{
          background: 'linear-gradient(90deg, var(--border-subtle), transparent)',
        }}
      />
    </div>
  );
}

export function RealmAtmosphereArt({
  kind,
  className = '',
}: {
  kind:
    | 'observatory'
    | 'scriptorium'
    | 'sanctuary'
    | 'academy'
    | 'athenaeum'
    | 'almanac'
    | 'treasury'
    | 'guild';
  className?: string;
}) {
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 84 84"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 opacity-90 ${className}`}
    >
      <circle cx="42" cy="42" r="36" stroke="var(--border-brass)" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="42" cy="42" r="28" fill="var(--wash-powder)" stroke="var(--border-subtle)" strokeWidth="1" />
      {kind === 'observatory' && (
        <>
          <circle cx="42" cy="42" r="14" stroke="var(--accent-primary)" strokeWidth="1.2" strokeDasharray="2 3" />
          <path d="M46 25a15 15 0 1 0 11 23 12 12 0 1 1-11-23Z" fill="var(--bg-surface-elevated)" stroke="var(--accent-primary)" strokeWidth="1.3" />
          <path d="M27 29l1.4 3.2L32 34l-3.6 1.4L27 39l-1.4-3.6L22 34l3.6-1.8L27 29Z" fill="var(--accent-arcane)" />
        </>
      )}
      {kind === 'scriptorium' && (
        <>
          <path d="M25 26h14c2 0 3 1 3 3v28c0-2-1-3-3-3H25V26Z" fill="var(--bg-surface-elevated)" stroke="var(--text-secondary)" strokeWidth="1.2" />
          <path d="M59 26H45c-2 0-3 1-3 3v28c0-2 1-3 3-3h14V26Z" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.2" />
          <path d="M51 35l1.2 2.8 2.8 1.2-2.8 1.2L51 43l-1.2-2.8-2.8-1.2 2.8-1.2L51 35Z" fill="var(--accent-primary)" />
        </>
      )}
      {kind === 'athenaeum' && (
        <>
          <rect x="24" y="26" width="8" height="32" rx="1.5" fill="var(--bg-surface)" stroke="var(--text-secondary)" strokeWidth="1.1" />
          <rect x="34" y="21" width="9" height="37" rx="1.5" fill="var(--bg-surface-elevated)" stroke="var(--accent-primary)" strokeWidth="1.1" />
          <rect x="45" y="28" width="9" height="30" rx="1.5" fill="var(--bg-surface)" stroke="var(--accent-blush)" strokeWidth="1.1" />
          <path d="M57 42l3-8 3 8-3 3-3-3Z" fill="var(--accent-arcane)" opacity="0.9" />
          <path d="M22 20l1.4 3 3 1-3 1-1.4 3-1.4-3-3-1 3-1 1.4-3Z" fill="var(--accent-primary)" />
        </>
      )}
      {kind === 'sanctuary' && (
        <>
          <path d="M42 20c8 6 12 14 12 22a12 12 0 1 1-24 0c0-8 4-16 12-22Z" stroke="var(--accent-blush)" strokeWidth="1.5" fill="var(--wash-rose)" />
          <path d="M42 28v24M35 39c3 1 5 3 7 6M49 36c-3 1-5 3-7 6" stroke="var(--text-secondary)" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="24" cy="24" r="1.5" fill="var(--accent-primary)" />
          <circle cx="60" cy="26" r="1.2" fill="var(--accent-arcane)" />
        </>
      )}
      {kind === 'academy' && (
        <>
          <path d="M24 30h36v22c0 3-8 6-18 6s-18-3-18-6V30Z" fill="var(--bg-surface-elevated)" stroke="var(--text-secondary)" strokeWidth="1.2" />
          <path d="M42 22l22 8-22 8-22-8 22-8Z" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.2" />
          <circle cx="62" cy="48" r="2" fill="var(--accent-primary)" />
        </>
      )}
      {kind === 'almanac' && (
        <>
          <circle cx="42" cy="42" r="17" fill="var(--bg-surface-elevated)" stroke="var(--accent-primary)" strokeWidth="1.3" />
          <path d="M42 29v13l8 5" stroke="var(--text-secondary)" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="42" cy="42" r="2" fill="var(--accent-primary)" />
        </>
      )}
      {kind === 'treasury' && (
        <>
          <circle cx="42" cy="42" r="16" fill="var(--bg-surface-elevated)" stroke="var(--accent-primary)" strokeWidth="1.3" />
          <path d="M36 35h12M36 40h11M36 35c5 0 7 3 7 5s-2 5-7 5l7 7" stroke="var(--accent-primary)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'guild' && (
        <>
          <path d="M42 20l16 7v13c0 11-7 19-16 23-9-4-16-12-16-23V27l16-7Z" fill="var(--bg-surface-elevated)" stroke="var(--accent-primary)" strokeWidth="1.3" />
          <path d="M42 30l2.2 5.6L50 38l-5.8 2.4L42 46l-2.2-5.6L34 38l5.8-2.4L42 30Z" fill="var(--accent-primary)" />
        </>
      )}
    </svg>
  );
}
