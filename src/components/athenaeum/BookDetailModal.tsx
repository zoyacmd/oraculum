import { useEffect, useState } from 'react';
import { BookMarked, Plus, Quote, Star, Trash2 } from 'lucide-react';
import { BOOK_SHELVES } from '../../data/repositories/athenaeumRepository';
import { computeBookProgress } from '../../data/tbrSeed';
import type { ReadingBook } from '../../types/models';
import { BookCoverArt } from './BookCoverArt';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';

export function BookDetailModal({
  book,
  onClose,
  customShelfNames,
  todayKey,
  onSaveMetadata,
  onLogPages,
  onSetCurrentPage,
  onSetPrimaryCurrentRead,
  onDeleteBook,
}: {
  book: ReadingBook | null;
  onClose: () => void;
  customShelfNames: string[];
  todayKey: string;
  onSaveMetadata: (bookId: string, patch: Partial<ReadingBook>) => Promise<void>;
  onLogPages: (bookId: string, pagesRead: number, notes?: string) => Promise<void>;
  onSetCurrentPage: (bookId: string, newCurrentPage: number) => Promise<void>;
  onSetPrimaryCurrentRead: (bookId: string | null) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
}) {
  const [totalPagesInput, setTotalPagesInput] = useState('0');
  const [currentPageInput, setCurrentPageInput] = useState('0');
  const [pagesToLogInput, setPagesToLogInput] = useState('15');
  const [notesInput, setNotesInput] = useState('');
  const [quoteInput, setQuoteInput] = useState('');
  const [seriesInput, setSeriesInput] = useState('');
  const [startDateInput, setStartDateInput] = useState('');
  const [finishDateInput, setFinishDateInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!book) return;
    setTotalPagesInput(String(book.totalPages || 0));
    setCurrentPageInput(String(book.currentPage || 0));
    setNotesInput(book.notes || '');
    setSeriesInput(book.seriesName || '');
    setStartDateInput(book.startDate || '');
    setFinishDateInput(book.finishDate || '');
    setQuoteInput('');
    setConfirmDelete(false);
  }, [book]);

  if (!book) return null;

  const progress = computeBookProgress(book.currentPage, book.totalPages);

  return (
    <>
      <Modal
        open={Boolean(book)}
        onClose={onClose}
        title={book.title}
        subtitle={`by ${book.author} · ${book.genre}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-5 max-h-[76vh] overflow-y-auto pr-1">
          {/* Header: Illustrated Cover + Primary Status Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="mx-auto sm:mx-0">
              <BookCoverArt
                title={book.title}
                author={book.author}
                coverColor={book.coverColor}
                spinePalette={book.spinePalette}
                coverMotif={book.coverMotif}
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="arcane">
                  {BOOK_SHELVES.find((s) => s.id === book.shelf)?.label}
                </Badge>
                {book.seriesName && <Badge tone="starlight">Series: {book.seriesName}</Badge>}
                {book.isPrimaryCurrentRead && (
                  <Badge tone="starlight">★ Primary Current Read</Badge>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="bd-shelf">Reading Status</FieldLabel>
                  <Select
                    id="bd-shelf"
                    value={book.shelf}
                    onChange={(e) => {
                      const nextShelf = e.target.value as ReadingBook['shelf'];
                      const patch: Partial<ReadingBook> = { shelf: nextShelf };
                      if (nextShelf === 'reading' && !book.startDate) {
                        patch.startDate = todayKey;
                        setStartDateInput(todayKey);
                      }
                      if (nextShelf === 'finished' && !book.finishDate) {
                        patch.finishDate = todayKey;
                        setFinishDateInput(todayKey);
                      }
                      void onSaveMetadata(book.id, patch);
                    }}
                  >
                    {BOOK_SHELVES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <FieldLabel>Rating (1–5)</FieldLabel>
                  <div className="flex items-center gap-1 pt-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`Rate ${n} stars`}
                        onClick={() => void onSaveMetadata(book.id, { rating: n })}
                        className="cursor-pointer p-1"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            (book.rating ?? 0) >= n ? 'fill-current text-[#DFC98A]' : 'opacity-35'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={book.isPrimaryCurrentRead ? 'secondary' : 'primary'}
                  icon={<BookMarked className="h-3.5 w-3.5" />}
                  onClick={() =>
                    void onSetPrimaryCurrentRead(book.isPrimaryCurrentRead ? null : book.id)
                  }
                >
                  {book.isPrimaryCurrentRead
                    ? 'Remove Primary Current Read'
                    : 'Set as Primary Current Read'}
                </Button>
              </div>
            </div>
          </div>

          {/* Reading Progress & Page Tracking */}
          <div
            className="space-y-3 rounded-xl p-4"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-brass)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                Reading Progress
              </span>
              {progress.hasPageCount ? (
                <span>
                  <strong>{progress.completed}</strong> / {book.totalPages} pages ·{' '}
                  <strong>{progress.remaining}</strong> remaining ·{' '}
                  <strong style={{ color: 'var(--accent-primary)' }}>{progress.percent}%</strong>
                </span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  {progress.completed} pages logged · Enter your edition’s total pages below
                </span>
              )}
            </div>

            {progress.percent !== null && (
              <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${progress.percent}%`, background: '#B8D4E8' }}
                />
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="bd-total-pages">Edition Total Pages</FieldLabel>
                <div className="flex gap-1.5">
                  <Input
                    id="bd-total-pages"
                    type="number"
                    min="0"
                    placeholder="Enter total pages..."
                    value={totalPagesInput}
                    onChange={(e) => setTotalPagesInput(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void onSaveMetadata(book.id, {
                        totalPages: Math.max(0, Math.round(Number(totalPagesInput) || 0)),
                      })
                    }
                  >
                    Set
                  </Button>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="bd-curr-page">Current Page</FieldLabel>
                <div className="flex gap-1.5">
                  <Input
                    id="bd-curr-page"
                    type="number"
                    min="0"
                    value={currentPageInput}
                    onChange={(e) => setCurrentPageInput(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void onSetCurrentPage(book.id, Math.max(0, Number(currentPageInput) || 0))
                    }
                  >
                    Update
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs font-medium">Log Pages Read Today:</span>
              {[5, 15, 30].map((amt) => (
                <Button
                  key={amt}
                  size="sm"
                  variant="secondary"
                  onClick={() => void onLogPages(book.id, amt)}
                >
                  +{amt} pp
                </Button>
              ))}
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min="1"
                  aria-label="Custom pages read"
                  value={pagesToLogInput}
                  onChange={(e) => setPagesToLogInput(e.target.value)}
                  className="w-20 py-1 text-xs"
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void onLogPages(book.id, Math.max(1, Number(pagesToLogInput) || 10))}
                >
                  Log
                </Button>
              </div>
            </div>
          </div>

          {/* Dates & Series */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="bd-series">Series (Optional)</FieldLabel>
              <Input
                id="bd-series"
                placeholder="Series name..."
                value={seriesInput}
                onChange={(e) => setSeriesInput(e.target.value)}
                onBlur={() =>
                  void onSaveMetadata(book.id, { seriesName: seriesInput.trim() || undefined })
                }
              />
            </div>
            <div>
              <FieldLabel htmlFor="bd-start">Start Date</FieldLabel>
              <Input
                id="bd-start"
                type="date"
                value={startDateInput}
                onChange={(e) => {
                  setStartDateInput(e.target.value);
                  void onSaveMetadata(book.id, { startDate: e.target.value || undefined });
                }}
              />
            </div>
            <div>
              <FieldLabel htmlFor="bd-finish">Finish Date</FieldLabel>
              <Input
                id="bd-finish"
                type="date"
                value={finishDateInput}
                onChange={(e) => {
                  setFinishDateInput(e.target.value);
                  void onSaveMetadata(book.id, { finishDate: e.target.value || undefined });
                }}
              />
            </div>
          </div>

          {/* Custom Shelves */}
          {customShelfNames.length > 0 && (
            <div>
              <FieldLabel>Custom Shelves</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {customShelfNames.map((shelfName) => {
                  const active = (book.customShelves ?? []).includes(shelfName);
                  return (
                    <button
                      key={shelfName}
                      type="button"
                      onClick={() => {
                        const prev = book.customShelves ?? [];
                        const next = active
                          ? prev.filter((s) => s !== shelfName)
                          : [...prev, shelfName];
                        void onSaveMetadata(book.id, { customShelves: next });
                      }}
                      className="cursor-pointer rounded-full px-3 py-1 text-xs"
                      style={{
                        background: active ? 'var(--accent-arcane)' : 'var(--bg-input)',
                        color: active ? '#0C1224' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {active ? '✓ ' : '+ '}
                      {shelfName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Personal Notes */}
          <div>
            <FieldLabel htmlFor="bd-notes">Personal Notes & Reflections</FieldLabel>
            <Textarea
              id="bd-notes"
              rows={3}
              placeholder="Reflections, edition details, or thoughts..."
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
            />
            <div className="mt-1.5 flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void onSaveMetadata(book.id, { notes: notesInput })}
              >
                Save Notes
              </Button>
            </div>
          </div>

          {/* Favourite Quotes */}
          <div className="space-y-2">
            <FieldLabel>Favourite Quotes ({book.quotes.length})</FieldLabel>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quoteInput.trim()) return;
                const nextQuotes = [...book.quotes, quoteInput.trim()];
                setQuoteInput('');
                void onSaveMetadata(book.id, { quotes: nextQuotes });
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Save a favourite quote from this book..."
                value={quoteInput}
                onChange={(e) => setQuoteInput(e.target.value)}
              />
              <Button type="submit" size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />}>
                Save
              </Button>
            </form>

            {book.quotes.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {book.quotes.map((q, idx) => (
                  <blockquote
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-lg p-3 font-journal text-sm italic"
                    style={{ background: 'var(--bg-input)' }}
                  >
                    <span>
                      <Quote className="mr-1.5 inline h-3 w-3 opacity-60" />“{q}”
                    </span>
                    <button
                      type="button"
                      aria-label="Remove quote"
                      onClick={() =>
                        void onSaveMetadata(book.id, {
                          quotes: book.quotes.filter((_, i) => i !== idx),
                        })
                      }
                      className="cursor-pointer opacity-60 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </blockquote>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-between border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <Button
              size="sm"
              variant="ghost"
              style={{ color: 'var(--accent-blush)' }}
              onClick={() => setConfirmDelete(true)}
              icon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Remove Book
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await onDeleteBook(book.id);
          setConfirmDelete(false);
          onClose();
        }}
        title="Remove book from The Athenaeum?"
        message={`Remove "${book.title}" and its logged reading sessions?`}
        confirmLabel="Remove Book"
        danger
      />
    </>
  );
}
