import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Feather,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { hashPasscode } from '../data/repositories/backupService';
import {
  BOOK_COVER_PALETTE,
  scriptoriumRepository,
  type JournalBookWithStats,
} from '../data/repositories/scriptoriumRepository';
import type { JournalBook } from '../types/models';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FieldLabel, Input, Select, Textarea } from '../components/ui/FormFields';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { PhysicalBookReader } from '../components/scriptorium/PhysicalBookReader';

const BOOK_CATEGORIES = [
  'Personal Journal',
  'Travel Journal',
  'Study Journal',
  'Fitness Journal',
  'Dream Journal',
  'Gratitude Journal',
];

export function ScriptoriumPage() {
  const { settings } = useApp();
  const { showToast } = useToast();

  const lockRequired = Boolean(
    settings?.privacy.journalLockEnabled && settings?.privacy.journalPinHash
  );
  const [unlocked, setUnlocked] = useState(!lockRequired);
  const [pinInput, setPinInput] = useState('');

  const [books, setBooks] = useState<JournalBookWithStats[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  // Active book + 3D opening animation phase
  const [activeBook, setActiveBook] = useState<JournalBook | null>(null);
  const [openPhase, setOpenPhase] = useState<'idle' | 'lifting' | 'opening' | 'open'>('idle');

  // Create / Edit / Delete Book state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<JournalBook | null>(null);
  const [deletingBook, setDeletingBook] = useState<JournalBook | null>(null);

  const loadBooks = useCallback(async () => {
    const list = await scriptoriumRepository.listBooks(showArchived);
    setBooks(list);
    setLoading(false);
  }, [showArchived]);

  useEffect(() => {
    if (unlocked) {
      void loadBooks();
    }
  }, [unlocked, loadBooks]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const hashed = await hashPasscode(pinInput.trim());
    if (hashed === settings?.privacy.journalPinHash) {
      setUnlocked(true);
      setPinInput('');
    } else {
      showToast('Incorrect journal passcode.', 'error');
    }
  };

  const triggerOpenBook = (book: JournalBook, skipAnimation = false) => {
    setActiveBook(book);
    if (skipAnimation || settings?.reducedMotion) {
      setOpenPhase('open');
      return;
    }
    setOpenPhase('lifting');
    window.setTimeout(() => {
      setOpenPhase('opening');
    }, 220);
    window.setTimeout(() => {
      setOpenPhase('open');
    }, 920);
  };

  const handleCloseBook = () => {
    setActiveBook(null);
    setOpenPhase('idle');
    void loadBooks();
  };

  if (lockRequired && !unlocked) {
    return (
      <div className="mx-auto max-w-md py-12">
        <Card variant="celestial" padding="lg" className="watercolor-wash-card stardust-overlay text-center">
          <div
            className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
            style={{ background: 'rgba(184, 212, 232, 0.14)', border: '1px solid var(--border-brass)' }}
          >
            <Lock className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <h2 className="font-heading text-2xl font-semibold">The Scriptorium is Sealed</h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Enter your local journal lock passcode to open your bound volumes.
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <Input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter passcode..."
              autoFocus
              required
            />
            <Button type="submit" variant="primary" className="w-full">
              Unlock Scriptorium
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Book Opening 3D Stage & Active Two-Page Reader
  if (activeBook) {
    return (
      <div className="book-stage animate-fade-in">
        {openPhase !== 'open' ? (
          <div className="flex min-h-[520px] flex-col items-center justify-center py-8">
            <div
              className={`book-opening-wrapper relative h-[360px] w-[260px] sm:h-[400px] sm:w-[290px] ${
                openPhase === 'lifting'
                  ? 'phase-lifting'
                  : openPhase === 'opening'
                    ? 'phase-opening'
                    : ''
              }`}
            >
              {/* Underlying Celestial Midnight Pages revealed as cover rotates */}
              <div
                className="watercolor-paper stardust-overlay absolute inset-1 flex flex-col items-center justify-center rounded-r-xl border p-6 text-center shadow-inner"
                style={{
                  background: 'linear-gradient(155deg, #121E3E, #0D1631)',
                  borderColor: 'rgba(226, 200, 135, 0.32)',
                  color: '#EDE8DC',
                }}
              >
                <Sparkles className="mb-2 h-5 w-5" style={{ color: '#E2C887' }} />
                <div className="font-heading text-lg font-bold" style={{ color: '#E2C887' }}>{activeBook.title}</div>
                <p className="mt-1 font-journal text-xs italic opacity-80">
                  Opening pages...
                </p>
              </div>

              {/* Rotating Midnight-Blue Celestial Front Cover */}
              <div
                className="book-front-cover-3d physical-book-cover flex flex-col items-center justify-between p-6 text-center"
                style={{
                  backgroundColor: activeBook.coverColor || '#121C3A',
                  color: '#E8ECF5',
                }}
              >
                <div className="physical-book-spine-ribs" aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
                <div className="relative flex h-full w-full flex-col items-center justify-between rounded-sm border border-[#B8D4E8]/40 p-4 pl-5">
                  <div className="pointer-events-none absolute inset-1.5 rounded-xs border border-[#DFC98A]/25" />
                  <span className="text-[10px] tracking-[0.24em] uppercase text-[#B8D4E8]/85">
                    {activeBook.category}
                  </span>
                  <div className="space-y-2">
                    <div className="text-sm text-[#DFC98A]">☾ ✦ ☽</div>
                    <div className="font-heading text-2xl font-bold text-[#F1EAD9]">
                      {activeBook.title}
                    </div>
                    {activeBook.subtitle && (
                      <div className="text-xs italic text-[#B8D4E8]">{activeBook.subtitle}</div>
                    )}
                  </div>
                  <div className="text-[10px] tracking-widest uppercase text-[#B8D4E8]/65">
                    Oraculum Scriptorium
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenPhase('open')}
              className="mt-6 cursor-pointer text-xs underline opacity-75 hover:opacity-100"
            >
              Skip animation
            </button>
          </div>
        ) : (
          <PhysicalBookReader
            book={activeBook}
            onCloseBook={handleCloseBook}
            onBookChanged={loadBooks}
          />
        )}
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Watercolour Scriptorium Banner */}
      <div
        className="stardust-overlay relative overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--border-brass)', background: 'var(--bg-surface)' }}
      >
        <img
          src="/art/scriptorium-cat.jpg"
          alt="Watercolour illustration of a black cat beside vintage books and constellations"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55"
        />
        <div className="art-banner-scrim relative z-10 flex flex-col justify-between gap-4 p-6 sm:p-7 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <Badge tone="starlight">Monthly Dated Journal</Badge>
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
              The Scriptorium
            </h2>
            <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Open your primary celestial monthly journal with 12 dated calendar tabs, rich-text checklists, and automatic saving, or bind an optional extra volume.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowArchived((s) => !s)}
            >
              {showArchived ? 'Hide Archived' : 'Show Archived'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
            >
              New Book (Optional)
            </Button>
          </div>
        </div>
      </div>

      {/* Physical Bookshelf */}
      {loading ? (
        <Card variant="midnight" padding="lg">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Dusting the bookshelf...
          </p>
        </Card>
      ) : books.length === 0 ? (
        <EmptyState
          icon={<Feather className="h-5 w-5" />}
          title="Your bookshelf awaits its first volume"
          description="Create a custom-bound journal book for personal reflections, dreams, study notes, or travel."
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
            >
              New Book (Optional)
            </Button>
          }
        />
      ) : (
        <div className="book-shelf-ledge grid gap-7 rounded-2xl bg-black/15 px-5 pt-6 pb-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {books.map((book) => (
            <div key={book.id} className="flex flex-col items-center">
              <div className="physical-book-card group relative w-full max-w-[235px]">
                <div className="physical-book-edges" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => triggerOpenBook(book)}
                  className="physical-book-cover stardust-overlay flex h-[300px] w-full cursor-pointer flex-col justify-between p-5 text-left"
                  style={{
                    backgroundColor: book.coverColor || '#121C3A',
                    backgroundImage: book.coverImage
                      ? `linear-gradient(180deg, rgba(14,19,38,0.45), rgba(14,19,38,0.85)), url(${book.coverImage})`
                      : `linear-gradient(160deg, ${book.coverColor || '#121C3A'} 0%, #0B1124 100%)`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    color: '#F1EAD9',
                  }}
                >
                  <div className="physical-book-spine-ribs" aria-hidden="true">
                    <span /><span /><span /><span />
                  </div>
                  <div className="relative flex h-full w-full flex-col justify-between rounded-xs border border-[#B8D4E8]/35 p-3.5 pl-4">
                    <div className="pointer-events-none absolute inset-1 border border-[#DFC98A]/20" />
                    <div className="flex items-center justify-between gap-1 text-[10px] tracking-[0.16em] uppercase text-[#B8D4E8]/85">
                      <span className="truncate">{book.category}</span>
                      {book.archived && <Badge>Archived</Badge>}
                    </div>

                    <div className="my-auto text-center">
                      <div className="mb-1.5 text-xs text-[#DFC98A] opacity-90">
                        {book.spineStyle === 'botanical'
                          ? '❦ ✦ ❦'
                          : book.spineStyle === 'gilded'
                            ? '✧ ◈ ✧'
                            : '☾ ✦ ☽'}
                      </div>
                      <h3 className="font-heading text-xl leading-snug font-bold text-[#F1EAD9]">
                        {book.title}
                      </h3>
                      {book.subtitle && (
                        <p className="mt-1.5 text-[11px] leading-relaxed italic text-[#B8D4E8]/90">
                          {book.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#B8D4E8]/20 pt-2 text-[10px] text-[#B8D4E8]/80">
                      <span>
                        {book.entryCount} {book.entryCount === 1 ? 'page' : 'pages'}
                      </span>
                      <span>
                        {book.lastEntryAt ? book.lastEntryAt.slice(0, 10) : 'Ready to open'}
                      </span>
                    </div>
                  </div>
                </button>
              </div>

              {/* Book Shelf Actions */}
              <div className="mt-3 flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  onClick={() => triggerOpenBook(book)}
                >
                  Open
                </Button>
                <button
                  type="button"
                  title="Quick open (no animation)"
                  onClick={() => triggerOpenBook(book, true)}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Direct
                </button>
                <button
                  type="button"
                  aria-label={`Edit ${book.title}`}
                  onClick={() => {
                    setEditingBook(book);
                    setBookModalOpen(true);
                  }}
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-white/10"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={book.archived ? `Unarchive ${book.title}` : `Archive ${book.title}`}
                  onClick={async () => {
                    await scriptoriumRepository.updateBook(book.id, { archived: !book.archived });
                    await loadBooks();
                    showToast(book.archived ? 'Book restored to shelf.' : 'Book archived.', 'info');
                  }}
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-white/10"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {book.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${book.title}`}
                  onClick={() => setDeletingBook(book)}
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-white/10"
                  style={{ color: 'var(--accent-blush)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Book Modal */}
      {bookModalOpen && (
        <BookEditorModal
          initialBook={editingBook}
          onClose={() => setBookModalOpen(false)}
          onSaved={async () => {
            setBookModalOpen(false);
            await loadBooks();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        onConfirm={async () => {
          if (!deletingBook) return;
          await scriptoriumRepository.deleteBook(deletingBook.id);
          await loadBooks();
          showToast(`Deleted "${deletingBook.title}".`, 'info');
        }}
        title="Delete this journal book?"
        message={`This permanently removes "${deletingBook?.title}" and all entries inside it. Archive it instead if you want to keep your entries out of sight.`}
        confirmLabel="Delete Book"
        danger
      />
    </div>
  );
}

function BookEditorModal({
  initialBook,
  onClose,
  onSaved,
}: {
  initialBook: JournalBook | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(initialBook?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialBook?.subtitle ?? '');
  const [category, setCategory] = useState(initialBook?.category ?? BOOK_CATEGORIES[0]);
  const [coverColor, setCoverColor] = useState(
    initialBook?.coverColor ?? BOOK_COVER_PALETTE[0].hex
  );
  const [spineStyle, setSpineStyle] = useState<JournalBook['spineStyle']>(
    initialBook?.spineStyle ?? 'celestial'
  );
  const [description, setDescription] = useState(initialBook?.description ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Enter a title for this volume.', 'warning');
      return;
    }
    if (initialBook) {
      await scriptoriumRepository.updateBook(initialBook.id, {
        title,
        subtitle,
        category,
        coverColor,
        spineStyle,
        description,
      });
      showToast('Book cover updated.', 'success');
    } else {
      await scriptoriumRepository.createBook({
        title,
        subtitle,
        category,
        coverColor,
        spineStyle,
        description,
      });
      showToast('New journal bound to your shelf.', 'success');
    }
    await onSaved();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={initialBook ? 'Rebind Journal Book' : 'Bind a New Journal Book'}
      subtitle="Customise the cover colour, spine motif, and category"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="book-title">Book Title</FieldLabel>
            <Input
              id="book-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dream Atlas"
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="book-sub" hint="Optional">
              Subtitle
            </FieldLabel>
            <Input
              id="book-sub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Volume I"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="book-cat">Category</FieldLabel>
            <Select
              id="book-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {BOOK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="book-spine">Ornament Style</FieldLabel>
            <Select
              id="book-spine"
              value={spineStyle}
              onChange={(e) => setSpineStyle(e.target.value as JournalBook['spineStyle'])}
            >
              <option value="celestial">Celestial Moon & Stars</option>
              <option value="botanical">Pressed Botanical</option>
              <option value="gilded">Silver Astrolabe</option>
              <option value="classic">Classic Spine</option>
            </Select>
          </div>
        </div>

        <div>
          <FieldLabel>Cover Palette</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {BOOK_COVER_PALETTE.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setCoverColor(swatch.hex)}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs"
                style={{
                  background: swatch.hex,
                  color: swatch.accent,
                  border:
                    coverColor === swatch.hex
                      ? '2px solid var(--accent-primary)'
                      : '1px solid var(--border-subtle)',
                }}
              >
                {swatch.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="book-desc" hint="Optional">
            Inscription / Description
          </FieldLabel>
          <Textarea
            id="book-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {initialBook ? 'Save Cover' : 'Bind Book'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
