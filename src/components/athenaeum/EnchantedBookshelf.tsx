import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  classifyBookGenreShelf,
  computeBookProgress,
  GENRE_SHELF_ORDER,
} from '../../data/tbrSeed';
import type { BookSpinePalette, ReadingBook } from '../../types/models';

const SPINE_COLORS: Record<BookSpinePalette, { bg: string; band: string; text: string }> = {
  navy: { bg: 'linear-gradient(90deg, #101A38, #1C2B54, #0B122A)', band: '#E2C887', text: '#F2EBDC' },
  violet: { bg: 'linear-gradient(90deg, #271E4A, #3A2C68, #1A1335)', band: '#E2C887', text: '#F2EBDC' },
  burgundy: { bg: 'linear-gradient(90deg, #401A2B, #57243A, #2B101D)', band: '#EFE7D6', text: '#F5EFE2' },
  indigo: { bg: 'linear-gradient(90deg, #17274D, #23396B, #101C3A)', band: '#E2C887', text: '#EAEFF8' },
  slate: { bg: 'linear-gradient(90deg, #1B2C42, #283F5C, #132032)', band: '#C2D9EB', text: '#EAEFF8' },
  plum: { bg: 'linear-gradient(90deg, #351D3B, #4A2852, #241228)', band: '#D4A5B5', text: '#F2EBDC' },
  forest: { bg: 'linear-gradient(90deg, #1B2E26, #284237, #12201A)', band: '#E2C887', text: '#F1EAD9' },
};

const PALETTE_CYCLE: BookSpinePalette[] = [
  'navy',
  'violet',
  'forest',
  'burgundy',
  'indigo',
  'slate',
  'plum',
];

function ShelfCrystalAccent({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="34"
      height="54"
      viewBox="0 0 34 54"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 select-none ${flip ? '-scale-x-100' : ''}`}
    >
      {/* Glowing quartz crystal cluster */}
      <polygon points="10,52 14,22 20,52" fill="#9B86CF" fillOpacity="0.55" stroke="#C2D9EB" strokeWidth="0.9" />
      <polygon points="17,52 22,14 27,52" fill="#B8D4E8" fillOpacity="0.5" stroke="#E8ECF5" strokeWidth="0.9" />
      <polygon points="5,52 8,32 13,52" fill="#D4A5B5" fillOpacity="0.48" stroke="#E8ECF5" strokeWidth="0.8" />
      <circle cx="21" cy="9" r="1.3" fill="#DFC98A" className="animate-twinkle" />
    </svg>
  );
}

function ShelfBotanicalPlant() {
  return (
    <svg width="42" height="58" viewBox="0 0 42 58" fill="none" aria-hidden="true" className="shrink-0 select-none">
      {/* Glowing celestial leaves in antique pot */}
      <path d="M13 40h16l-2 15H15l-2-15Z" fill="#2A3452" stroke="#C2D9EB" strokeWidth="1" />
      <path d="M21 40V18" stroke="#9BB6D6" strokeWidth="1.2" />
      <path d="M21 31c-6-2-9-7-8-13 5 2 8 6 8 13Z" fill="#467288" fillOpacity="0.72" stroke="#B8D4E8" strokeWidth="0.9" />
      <path d="M21 27c6-2 9-7 8-13-5 2-8 6-8 13Z" fill="#5D649C" fillOpacity="0.7" stroke="#C2D9EB" strokeWidth="0.9" />
      <circle cx="21" cy="14" r="2" fill="#DFC98A" />
      <circle cx="11" cy="15" r="1" fill="#C2D9EB" opacity="0.8" />
    </svg>
  );
}

function BookSpineButton({
  book,
  index,
  onSelect,
}: {
  book: ReadingBook;
  index: number;
  onSelect: (book: ReadingBook) => void;
}) {
  const paletteKey = book.spinePalette ?? PALETTE_CYCLE[index % PALETTE_CYCLE.length];
  const style = SPINE_COLORS[paletteKey] ?? SPINE_COLORS.navy;
  const progress = computeBookProgress(book.currentPage, book.totalPages);

  // Varied organic book dimensions so the shelf looks like a real curated library
  const heights = [174, 188, 166, 194, 180, 170];
  const widths = [34, 38, 32, 42, 36, 40];
  const h = heights[index % heights.length];
  const w = widths[(index * 2) % widths.length];

  const statusSymbol =
    book.isPrimaryCurrentRead
      ? '★'
      : book.shelf === 'finished'
        ? '✓'
        : book.shelf === 'reading'
          ? '☾'
          : book.shelf === 'paused'
            ? '⏸'
            : '·';

  return (
    <button
      type="button"
      onClick={() => onSelect(book)}
      title={`${book.title} — ${book.author}${progress.percent !== null ? ` (${progress.percent}%)` : ''}`}
      aria-label={`Open ${book.title} by ${book.author}`}
      className={`enchanted-spine-btn ${book.isPrimaryCurrentRead ? 'is-primary-read' : ''}`}
      style={{
        height: `${h}px`,
        width: `${w}px`,
        minWidth: `${w}px`,
        background: style.bg,
        color: style.text,
        borderTop: `2px solid ${style.band}66`,
      }}
    >
      {/* Top ornamental band */}
      <div className="flex w-full flex-col items-center gap-1">
        <span
          className="h-0.5 w-3/4 rounded-full"
          style={{ background: `${style.band}85` }}
        />
        <span
          className="text-[10px]"
          style={{ color: book.isPrimaryCurrentRead ? '#DFC98A' : style.band }}
        >
          {statusSymbol}
        </span>
      </div>

      {/* Vertical serif title */}
      <span
        className="enchanted-spine-title my-1 max-h-[112px] text-[11px]"
        style={{ color: style.text }}
      >
        {book.title}
      </span>

      {/* Bottom band + subtle reading progress pip */}
      <div className="flex w-full flex-col items-center gap-1">
        {progress.percent !== null && progress.percent > 0 && (
          <div
            className="h-1 w-4/5 overflow-hidden rounded-full"
            style={{ background: 'rgba(0,0,0,0.45)' }}
          >
            <div
              className="h-full"
              style={{ width: `${progress.percent}%`, background: '#DFC98A' }}
            />
          </div>
        )}
        <span
          className="h-0.5 w-3/4 rounded-full"
          style={{ background: `${style.band}75` }}
        />
      </div>
    </button>
  );
}

export type ShelfGroupMode = 'genre' | 'series' | 'author' | 'flat';

export function EnchantedBookshelf({
  books,
  groupMode,
  onSelectBook,
}: {
  books: ReadingBook[];
  groupMode: ShelfGroupMode;
  onSelectBook: (book: ReadingBook) => void;
}) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Deduplicated shelf grouping: each book renders once inside its primary shelf group
  const shelfRows = useMemo(() => {
    if (groupMode === 'flat') {
      const rows: Array<{
        key: string;
        label?: string;
        books: ReadingBook[];
        decor: 'crystal' | 'plant' | 'both';
      }> = [];
      const perShelf = 10;
      for (let i = 0; i < books.length; i += perShelf) {
        rows.push({
          key: `flat-${i}`,
          books: books.slice(i, i + perShelf),
          decor: i % 2 === 0 ? 'both' : 'crystal',
        });
      }
      return rows;
    }

    if (groupMode === 'genre') {
      const byGenre = new Map<string, ReadingBook[]>();
      for (const b of books) {
        const g = classifyBookGenreShelf(b);
        const arr = byGenre.get(g) ?? [];
        arr.push(b);
        byGenre.set(g, arr);
      }

      const rows: Array<{
        key: string;
        label?: string;
        books: ReadingBook[];
        decor: 'crystal' | 'plant' | 'both';
      }> = [];
      GENRE_SHELF_ORDER.forEach((genreLabel, idx) => {
        const list = byGenre.get(genreLabel);
        if (!list || list.length === 0) return;
        rows.push({
          key: `genre:${genreLabel}`,
          label: `${genreLabel} (${list.length})`,
          books: list,
          decor: idx % 3 === 0 ? 'both' : idx % 2 === 0 ? 'plant' : 'crystal',
        });
      });
      return rows;
    }

    if (groupMode === 'author') {
      const byAuthor = new Map<string, ReadingBook[]>();
      for (const b of books) {
        const a = b.author || 'Unknown Author';
        const arr = byAuthor.get(a) ?? [];
        arr.push(b);
        byAuthor.set(a, arr);
      }
      return Array.from(byAuthor.entries())
        .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
        .map(([author, list], idx) => ({
          key: `author:${author}`,
          label: `${author} (${list.length})`,
          books: list,
          decor: (idx % 2 === 0 ? 'plant' : 'crystal') as 'plant' | 'crystal',
        }));
    }

    const bySeries = new Map<string, ReadingBook[]>();
    const standalone: ReadingBook[] = [];
    for (const b of books) {
      if (b.seriesName) {
        const arr = bySeries.get(b.seriesName) ?? [];
        arr.push(b);
        bySeries.set(b.seriesName, arr);
      } else {
        standalone.push(b);
      }
    }

    const rows: Array<{
      key: string;
      label?: string;
      books: ReadingBook[];
      decor: 'crystal' | 'plant' | 'both';
    }> = [];
    Array.from(bySeries.entries()).forEach(([series, items], idx) => {
      items.sort((a, b) => (a.seriesOrder ?? 99) - (b.seriesOrder ?? 99));
      rows.push({
        key: `series:${series}`,
        label: `Series · ${series} (${items.length})`,
        books: items,
        decor: idx % 2 === 0 ? 'crystal' : 'plant',
      });
    });

    if (standalone.length > 0) {
      rows.push({
        key: 'series:standalone',
        label: `Standalone Volumes (${standalone.length})`,
        books: standalone,
        decor: 'both',
      });
    }
    return rows;
  }, [books, groupMode]);

  return (
    <div className="athenaeum-cabinet stardust-overlay space-y-6">
      {/* Ornate Library Cornice Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <span className="text-sm" style={{ color: 'var(--accent-primary)' }}>☾ ✦ ☽</span>
          <span className="font-heading text-base font-semibold tracking-wide" style={{ color: 'var(--text-primary)' }}>
            Enchanted Library · {books.length} {books.length === 1 ? 'Volume' : 'Volumes'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <span>★ Primary Read</span>
          <span>☾ Reading</span>
          <span>✓ Finished</span>
        </div>
      </div>

      {shelfRows.map((row, rIdx) => {
        const isCollapsed = collapsedGroups.has(row.key);
        return (
          <div key={row.key}>
            {row.label && (
              <div className="mb-1.5 flex items-center gap-2 px-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(row.key)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-semibold tracking-wider uppercase transition-colors hover:brightness-110"
                  style={{
                    background: 'var(--surface-accent-soft)',
                    border: '1px solid var(--border-brass)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                  {row.label}
                </button>
              </div>
            )}

            {!isCollapsed && (
              <>
                <div className="athenaeum-shelf-row">
                  <div className="flex items-end gap-2 overflow-x-auto pb-0.5">
                    {(row.decor === 'crystal' || row.decor === 'both') && <ShelfCrystalAccent />}
                    <div className="flex flex-wrap items-end gap-1.5">
                      {row.books.map((book, bIdx) => (
                        <BookSpineButton
                          key={book.id}
                          book={book}
                          index={rIdx * 9 + bIdx}
                          onSelect={onSelectBook}
                        />
                      ))}
                    </div>
                    <div className="ml-auto hidden sm:flex items-end gap-1">
                      {(row.decor === 'plant' || row.decor === 'both') && <ShelfBotanicalPlant />}
                    </div>
                  </div>
                </div>
                <div className="athenaeum-wood-plank" aria-hidden="true" />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
