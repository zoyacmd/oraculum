interface MonthThemeMeta {
  lunarName: string;
  botanicalMotif: string;
  phase: 'crescent-waxing' | 'first-quarter' | 'full' | 'crescent-waning';
}

const MONTH_META: MonthThemeMeta[] = [
  { lunarName: 'Wolf Moon', botanicalMotif: 'Frost & Silver Pine', phase: 'crescent-waxing' },
  { lunarName: 'Snow Moon', botanicalMotif: 'Winter Hellebore', phase: 'first-quarter' },
  { lunarName: 'Worm Moon', botanicalMotif: 'Equinox Vines', phase: 'crescent-waxing' },
  { lunarName: 'Pink Moon', botanicalMotif: 'Blossom & Moonflower', phase: 'first-quarter' },
  { lunarName: 'Flower Moon', botanicalMotif: 'Starlit Meadow', phase: 'full' },
  { lunarName: 'Strawberry Moon', botanicalMotif: 'Solstice Ferns', phase: 'full' },
  { lunarName: 'Buck Moon', botanicalMotif: 'Midsummer Nightshade', phase: 'full' },
  { lunarName: 'Sturgeon Moon', botanicalMotif: 'Harvest Thistle', phase: 'crescent-waning' },
  { lunarName: 'Harvest Moon', botanicalMotif: 'Autumn Botanicals', phase: 'first-quarter' },
  { lunarName: 'Hunter’s Moon', botanicalMotif: 'Nocturnal Moths & Ivy', phase: 'crescent-waning' },
  { lunarName: 'Beaver Moon', botanicalMotif: 'Lantern Leaves', phase: 'crescent-waning' },
  { lunarName: 'Cold Moon', botanicalMotif: 'Winter Solstice Cedar', phase: 'crescent-waxing' },
];

export function AlmanacMonthArtwork({
  monthIndex0,
}: {
  monthIndex0: number;
}) {
  const safeIdx = ((monthIndex0 % 12) + 12) % 12;
  const meta = MONTH_META[safeIdx];

  return (
    <div className="pointer-events-none relative flex items-center justify-between gap-3">
      {/* Left Botanical Vine & Flower Spray */}
      <svg
        width="108"
        height="48"
        viewBox="0 0 108 48"
        fill="none"
        aria-hidden="true"
        className="hidden shrink-0 sm:block"
      >
        <path
          d="M6 38 Q34 32 58 18 Q80 8 100 14"
          stroke="var(--border-brass)"
          strokeWidth="1.2"
          fill="none"
        />
        <path d="M22 33c-3-8 4-13 9-8-2 5-5 7-9 8Z" fill="var(--accent-arcane)" fillOpacity="0.42" stroke="var(--text-secondary)" strokeWidth="0.8" />
        <path d="M44 26c0-9 8-12 11-6-3 4-7 6-11 6Z" fill="var(--accent-blush)" fillOpacity="0.45" stroke="var(--text-secondary)" strokeWidth="0.8" />
        <path d="M68 15c2-7 9-8 10-2-3 3-6 4-10 2Z" fill="var(--accent-primary)" fillOpacity="0.42" stroke="var(--accent-primary)" strokeWidth="0.8" />
        <circle cx="88" cy="12" r="2.2" fill="var(--accent-primary)" />
        <circle cx="15" cy="18" r="1.3" fill="var(--text-secondary)" opacity="0.7" />
        <path d="M98 22l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4Z" fill="var(--accent-primary)" opacity="0.85" />
      </svg>

      {/* Center Lunar Meta Pill */}
      <div className="mx-auto inline-flex items-center gap-2 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {meta.phase === 'full' ? (
            <circle cx="12" cy="12" r="7" fill="var(--accent-primary)" fillOpacity="0.28" stroke="var(--accent-primary)" strokeWidth="1.2" />
          ) : meta.phase === 'first-quarter' ? (
            <>
              <circle cx="12" cy="12" r="7" stroke="var(--border-brass)" strokeWidth="1.1" />
              <path d="M12 5a7 7 0 0 1 0 14V5Z" fill="var(--accent-primary)" fillOpacity="0.55" />
            </>
          ) : meta.phase === 'crescent-waning' ? (
            <path d="M14 5.5a6.8 6.8 0 1 0 3.2 12.2 5.4 5.4 0 0 1-3.2-12.2Z" fill="var(--accent-primary)" fillOpacity="0.75" />
          ) : (
            <path d="M10.5 5.5a6.8 6.8 0 1 1-3.2 12.2 5.4 5.4 0 0 0 3.2-12.2Z" fill="var(--accent-primary)" fillOpacity="0.75" />
          )}
        </svg>
        <span>
          <strong style={{ color: 'var(--accent-primary)' }}>{meta.lunarName}</strong> · {meta.botanicalMotif}
        </span>
      </div>

      {/* Right Mirrored Vine & Stardust */}
      <svg
        width="108"
        height="48"
        viewBox="0 0 108 48"
        fill="none"
        aria-hidden="true"
        className="hidden shrink-0 -scale-x-100 sm:block"
      >
        <path
          d="M6 38 Q34 32 58 18 Q80 8 100 14"
          stroke="var(--border-brass)"
          strokeWidth="1.2"
          fill="none"
        />
        <path d="M22 33c-3-8 4-13 9-8-2 5-5 7-9 8Z" fill="var(--accent-arcane)" fillOpacity="0.42" stroke="var(--text-secondary)" strokeWidth="0.8" />
        <path d="M44 26c0-9 8-12 11-6-3 4-7 6-11 6Z" fill="var(--accent-blush)" fillOpacity="0.45" stroke="var(--text-secondary)" strokeWidth="0.8" />
        <path d="M68 15c2-7 9-8 10-2-3 3-6 4-10 2Z" fill="var(--accent-primary)" fillOpacity="0.42" stroke="var(--accent-primary)" strokeWidth="0.8" />
        <circle cx="88" cy="12" r="2.2" fill="var(--accent-primary)" />
      </svg>
    </div>
  );
}
