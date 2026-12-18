import type { BookCoverMotif, BookSpinePalette } from '../../types/models';

const PALETTE_GRADIENTS: Record<BookSpinePalette, { from: string; to: string; accent: string }> = {
  navy: { from: '#101A38', to: '#0B122A', accent: '#E2C887' },
  violet: { from: '#2E2356', to: '#171130', accent: '#E2C887' },
  burgundy: { from: '#461F31', to: '#240E1A', accent: '#F1EAD9' },
  indigo: { from: '#1D2F59', to: '#0E1935', accent: '#E2C887' },
  slate: { from: '#20324B', to: '#111C2D', accent: '#C2D9EB' },
  plum: { from: '#3B2141', to: '#1C0F24', accent: '#D4A5B5' },
  forest: { from: '#1B2E26', to: '#101D17', accent: '#E2C887' },
};

function MotifIllustration({ motif, accent }: { motif: BookCoverMotif; accent: string }) {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {motif === 'moon' && (
        <>
          <path d="M27 11a13 13 0 1 0 11 20 10.5 10.5 0 0 1-11-20Z" fill={accent} opacity="0.88" />
          <circle cx="33" cy="14" r="1.4" fill="#F1EAD9" />
          <circle cx="13" cy="16" r="1" fill="#C2D9EB" opacity="0.7" />
        </>
      )}
      {motif === 'stars' && (
        <>
          <path d="M24 8l2.5 7.5L34 18l-7.5 2.5L24 28l-2.5-7.5L14 18l7.5-2.5L24 8Z" fill={accent} opacity="0.92" />
          <path d="M13 28l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="#C2D9EB" opacity="0.8" />
          <circle cx="35" cy="31" r="1.6" fill="#D4A5B5" opacity="0.85" />
        </>
      )}
      {motif === 'botanical' && (
        <>
          <path d="M24 38V13" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M24 27c-6-1-9-5-9-10 5 1 8 4 9 10Z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.2" />
          <path d="M24 22c6-1 9-5 9-10-5 1-8 4-9 10Z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.2" />
          <circle cx="24" cy="11" r="2" fill="#DFC98A" />
        </>
      )}
      {motif === 'compass' && (
        <>
          <circle cx="24" cy="24" r="13" stroke={accent} strokeWidth="1.3" opacity="0.85" />
          <polygon points="24,13 27,24 24,35 21,24" fill={accent} opacity="0.8" />
          <polygon points="13,24 24,21 35,24 24,27" fill="#C2D9EB" opacity="0.55" />
        </>
      )}
      {motif === 'crown' && (
        <>
          <path d="M10 31l3-14 7 7 4-11 4 11 7-7 3 14H10Z" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="24" cy="11" r="1.6" fill="#DFC98A" />
        </>
      )}
      {motif === 'key' && (
        <>
          <circle cx="24" cy="16" r="6" stroke={accent} strokeWidth="1.5" />
          <path d="M24 22v15M24 31h5M24 35h4" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {motif === 'quill' && (
        <>
          <path d="M14 35C18 22 25 14 36 11c-2 9-8 16-19 20l-3 4Z" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M13 37l12-14" stroke={accent} strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {motif === 'lantern' && (
        <>
          <path d="M18 16h12l-1.5 16h-9L18 16Z" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="1.4" />
          <path d="M20 16c0-3 2-5 4-5s4 2 4 5M17 32h14" stroke={accent} strokeWidth="1.3" />
          <circle cx="24" cy="24" r="2.5" fill="#DFC98A" />
        </>
      )}
    </svg>
  );
}

export function BookCoverArt({
  title,
  author,
  coverColor,
  spinePalette = 'navy',
  coverMotif = 'stars',
  compact = false,
}: {
  title: string;
  author: string;
  coverColor?: string;
  spinePalette?: BookSpinePalette;
  coverMotif?: BookCoverMotif;
  compact?: boolean;
}) {
  const palette = PALETTE_GRADIENTS[spinePalette] ?? PALETTE_GRADIENTS.navy;
  const bgTop = coverColor || palette.from;

  return (
    <div
      className={`relative flex shrink-0 flex-col items-center justify-between overflow-hidden rounded-r-lg rounded-l-xs text-center select-none ${
        compact ? 'h-24 w-17 p-2' : 'h-56 w-40 p-4'
      }`}
      style={{
        background: `radial-gradient(circle at 25% 18%, rgba(184, 212, 232, 0.22), transparent 58%), radial-gradient(circle at 80% 85%, rgba(155, 134, 207, 0.22), transparent 60%), linear-gradient(160deg, ${bgTop} 0%, ${palette.to} 100%)`,
        border: `1px solid ${palette.accent}55`,
        boxShadow:
          'inset 9px 0 14px rgba(0, 0, 0, 0.42), 5px 10px 22px rgba(0, 0, 0, 0.5)',
        color: '#F1EAD9',
      }}
    >
      {/* Spine ridge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-1.5 w-px"
        style={{ background: `${palette.accent}45` }}
      />
      {/* Ornamental border */}
      <div
        className="flex h-full w-full flex-col items-center justify-between rounded-xs border p-1.5"
        style={{ borderColor: `${palette.accent}42` }}
      >
        <span className="text-[8px] opacity-70" style={{ color: palette.accent }}>
          ✦
        </span>
        {!compact && <MotifIllustration motif={coverMotif} accent={palette.accent} />}
        <div className="w-full px-0.5">
          <div
            className={`font-heading leading-tight font-bold ${
              compact ? 'line-clamp-2 text-[9px]' : 'line-clamp-3 text-xs'
            }`}
          >
            {title}
          </div>
          {!compact && (
            <div className="mt-1 truncate text-[9px] italic opacity-75">{author}</div>
          )}
        </div>
        <span className="text-[7px] tracking-widest uppercase opacity-55" style={{ color: palette.accent }}>
          {compact ? '' : 'Athenaeum'}
        </span>
      </div>
    </div>
  );
}
