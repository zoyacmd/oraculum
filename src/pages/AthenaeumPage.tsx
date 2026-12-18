import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Feather,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_AUTHOR_COLLECTIONS } from '../data/authorCollectionsSeed';
import { stepDateKey } from '../data/monthlyJournalMath';
import { athenaeumRepository, BOOK_SHELVES } from '../data/repositories/athenaeumRepository';
import { createId } from '../data/seed';
import { classifyBookGenreShelf, computeBookProgress, GENRE_SHELF_ORDER } from '../data/tbrSeed';
import { getLocalDateKey, getMonthKey } from '../data/treasuryCalculations';
import type { AuthorCollection, BookSpinePalette, ReadingBook, ReadingSession } from '../types/models';
import { RealmAtmosphereArt } from '../components/celestial/CelestialArt';
import { StudyTimerPanel } from '../components/academy/StudyTimerPanel';
import { BookCoverArt } from '../components/athenaeum/BookCoverArt';
import { BookDetailModal } from '../components/athenaeum/BookDetailModal';
import { EnchantedBookshelf, type ShelfGroupMode } from '../components/athenaeum/EnchantedBookshelf';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FieldLabel, Input, Select } from '../components/ui/FormFields';
import { Modal } from '../components/ui/Modal';
import { Tabs, type TabItem } from '../components/ui/Tabs';

type AthenaeumTab = 'library' | 'authors' | 'stats' | 'timer';

const TABS: TabItem<AthenaeumTab>[] = [
  { id: 'library', label: 'Enchanted Library', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'authors', label: 'Author Collections', icon: <Feather className="h-3.5 w-3.5" /> },
  { id: 'stats', label: 'Reading Stats & History', icon: <BarChart3 className="h-3.5 w-3.5" /> },
  { id: 'timer', label: 'Study Timer', icon: <Clock className="h-3.5 w-3.5" /> },
];

export function AthenaeumPage() {
  const { settings, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const todayKey = getLocalDateKey();
  const monthKey = getMonthKey(todayKey);
  const yearKey = todayKey.slice(0, 4);
  const annualGoal = settings?.annualReadingGoal ?? 12;
  const customShelfNames = settings?.customReadingShelves ?? [];
  const authorCollections: AuthorCollection[] =
    settings?.authorCollections ?? DEFAULT_AUTHOR_COLLECTIONS;

  const [activeTab, setActiveTab] = useState<AthenaeumTab>('library');
  const [books, setBooks] = useState<ReadingBook[]>([]);
  const [sessions, setSessions] = useState<ReadingSession[]>([]);

  // Library Filters & Grouping
  const [shelfFilter, setShelfFilter] = useState<string>('all');
  const [genreFilter, setGenreFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'recent' | 'progress' | 'series'>('title');
  const [groupMode, setGroupMode] = useState<ShelfGroupMode>('genre');

  // Author collections expand & edit state
  const [expandedAuthorIds, setExpandedAuthorIds] = useState<Set<string>>(
    () => new Set(['auth_kafka', 'auth_austen'])
  );
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorNote, setNewAuthorNote] = useState('');
  const [newTitleByAuthor, setNewTitleByAuthor] = useState<Record<string, string>>({});

  // Add Book Modal & Custom Shelf Input
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('Fantasy & Mythology');
  const [seriesName, setSeriesName] = useState('');
  const [totalPages, setTotalPages] = useState('');
  const [shelf, setShelf] = useState<ReadingBook['shelf']>('want');
  const [spinePalette, setSpinePalette] = useState<BookSpinePalette>('navy');
  const [newCustomShelf, setNewCustomShelf] = useState('');

  // Selected Book Detail Modal
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [quickPagesInput, setQuickPagesInput] = useState('15');

  const loadAll = useCallback(async () => {
    const [b, s] = await Promise.all([
      athenaeumRepository.listBooks(),
      athenaeumRepository.listSessions(),
    ]);
    setBooks(b);
    setSessions(s);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const primaryCurrentRead = useMemo(
    () => books.find((b) => b.isPrimaryCurrentRead === true) ?? null,
    [books]
  );

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? null,
    [books, selectedBookId]
  );

  const finishedBooks = useMemo(() => books.filter((b) => b.shelf === 'finished'), [books]);
  const finishedThisYear = useMemo(
    () =>
      finishedBooks.filter((b) => (b.finishDate ?? b.updatedAt).startsWith(yearKey)).length,
    [finishedBooks, yearKey]
  );

  const pagesToday = useMemo(
    () => sessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.pagesRead, 0),
    [sessions, todayKey]
  );
  const weekStartKey = useMemo(() => stepDateKey(todayKey, -6), [todayKey]);
  const pagesThisWeek = useMemo(
    () => sessions.filter((s) => s.date >= weekStartKey).reduce((sum, s) => sum + s.pagesRead, 0),
    [sessions, weekStartKey]
  );
  const pagesThisMonth = useMemo(
    () => sessions.filter((s) => s.date.startsWith(monthKey)).reduce((sum, s) => sum + s.pagesRead, 0),
    [sessions, monthKey]
  );
  const pagesThisYear = useMemo(
    () => sessions.filter((s) => s.date.startsWith(yearKey)).reduce((sum, s) => sum + s.pagesRead, 0),
    [sessions, yearKey]
  );
  const totalPagesRead = useMemo(
    () => sessions.reduce((sum, s) => sum + s.pagesRead, 0),
    [sessions]
  );

  const visibleBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = books.filter((b) => {
      if (shelfFilter.startsWith('custom:')) {
        const targetShelf = shelfFilter.slice(7);
        if (!(b.customShelves ?? []).includes(targetShelf)) return false;
      } else if (shelfFilter !== 'all' && b.shelf !== shelfFilter) {
        return false;
      }
      if (genreFilter !== 'ALL' && classifyBookGenreShelf(b) !== genreFilter) {
        return false;
      }
      if (q) {
        const hay = `${b.title} ${b.author} ${b.genre} ${b.seriesName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'series') {
        const sCmp = (a.seriesName ?? 'zzz').localeCompare(b.seriesName ?? 'zzz');
        if (sCmp !== 0) return sCmp;
        return (a.seriesOrder ?? 99) - (b.seriesOrder ?? 99) || a.title.localeCompare(b.title);
      }
      if (sortBy === 'progress') {
        const pa = computeBookProgress(a.currentPage, a.totalPages).percent ?? -1;
        const pb = computeBookProgress(b.currentPage, b.totalPages).percent ?? -1;
        return pb - pa || a.title.localeCompare(b.title);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [books, shelfFilter, genreFilter, searchQuery, sortBy]);

  const last7ReadingDays = useMemo(() => {
    const arr: Array<{ date: string; label: string; pages: number }> = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const dk = stepDateKey(todayKey, offset);
      arr.push({
        date: dk,
        label: dk.slice(5),
        pages: sessions.filter((s) => s.date === dk).reduce((sum, s) => sum + s.pagesRead, 0),
      });
    }
    return arr;
  }, [sessions, todayKey]);

  const favouriteGenres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) {
      const cat = classifyBookGenreShelf(b);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [books]);

  const primaryProgress = primaryCurrentRead
    ? computeBookProgress(primaryCurrentRead.currentPage, primaryCurrentRead.totalPages)
    : null;

  const toggleAuthorExpanded = (id: string) => {
    setExpandedAuthorIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Enchanted Athenaeum Header */}
      <div
        className="watercolor-wash-hero watercolor-paper stardust-overlay rounded-2xl border p-6 sm:p-7"
        style={{ borderColor: 'var(--border-brass)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Badge tone="starlight">Private Enchanted Library</Badge>
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">The Athenaeum</h2>
            <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Your personal reading list arranged across enchanted wooden shelves by genre, series, or author — alongside reading statistics and your study desk.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex gap-2.5 text-xs">
              <div className="rounded-xl px-3.5 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Reading List</div>
                <div className="mt-0.5 font-bold">{books.length} books</div>
              </div>
              <div className="rounded-xl px-3.5 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Annual Goal</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-bold">
                  <span>{finishedThisYear} / {annualGoal}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateSettings({ annualReadingGoal: Math.max(1, annualGoal + 2) });
                    }}
                    className="cursor-pointer text-[10px] underline"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    +2
                  </button>
                </div>
              </div>
              <div className="rounded-xl px-3.5 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Today</div>
                <div className="mt-0.5 font-bold" style={{ color: 'var(--accent-arcane)' }}>{pagesToday} pp</div>
              </div>
            </div>
            <RealmAtmosphereArt kind="athenaeum" className="hidden md:block" />
          </div>
        </div>
      </div>

      <Tabs items={TABS} active={activeTab} onChange={setActiveTab} />

      {/* TAB 1: ENCHANTED LIBRARY */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {/* Primary Current Read Spotlight */}
          {primaryCurrentRead ? (
            <Card variant="celestial" ornate padding="lg" className="watercolor-wash-card stardust-overlay">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setSelectedBookId(primaryCurrentRead.id)}
                  className="mx-auto cursor-pointer sm:mx-0"
                  aria-label={`Open ${primaryCurrentRead.title} details`}
                >
                  <BookCoverArt
                    title={primaryCurrentRead.title}
                    author={primaryCurrentRead.author}
                    coverColor={primaryCurrentRead.coverColor}
                    spinePalette={primaryCurrentRead.spinePalette}
                    coverMotif={primaryCurrentRead.coverMotif}
                  />
                </button>
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="starlight">★ Primary Current Read</Badge>
                    <Button size="sm" variant="secondary" onClick={() => setSelectedBookId(primaryCurrentRead.id)}>
                      Edit Details & Quotes
                    </Button>
                  </div>
                  <div>
                    <h3 className="font-heading text-2xl font-bold">{primaryCurrentRead.title}</h3>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      by {primaryCurrentRead.author} · {primaryCurrentRead.genre}
                    </p>
                  </div>

                  {primaryProgress && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        {primaryProgress.hasPageCount ? (
                          <span>
                            <strong>{primaryProgress.completed}</strong> / {primaryCurrentRead.totalPages} pages ·{' '}
                            {primaryProgress.remaining} remaining
                          </span>
                        ) : (
                          <span>
                            <strong>{primaryProgress.completed}</strong> pages read · open book details to set edition page count
                          </span>
                        )}
                        {primaryProgress.percent !== null && (
                          <span style={{ color: 'var(--accent-primary)' }}>{primaryProgress.percent}%</span>
                        )}
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${primaryProgress.percent ?? Math.min(100, primaryProgress.completed)}%`,
                            background: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      type="number"
                      min="1"
                      aria-label="Pages read"
                      value={quickPagesInput}
                      onChange={(e) => setQuickPagesInput(e.target.value)}
                      className="w-24 py-1 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={async () => {
                        const pages = Math.max(1, Number(quickPagesInput) || 10);
                        const res = await athenaeumRepository.logReadingPages(
                          primaryCurrentRead.id,
                          pages,
                          todayKey
                        );
                        await loadAll();
                        await refreshProfile();
                        showToast(
                          res.xpAwarded ? `Logged ${pages} pages (+XP).` : `Logged ${pages} pages.`,
                          'success'
                        );
                      }}
                    >
                      Log Pages Read
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <Card variant="celestial" padding="md" className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BookMarked className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <div className="font-heading text-base font-semibold">
                    No Primary Current Read Chosen Yet
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    These {books.length} books make up your personal reading list. Click any spine below to open details and choose your current read.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setAddModalOpen(true)}>
                Add Book
              </Button>
            </Card>
          )}

          {/* Filter, Genre, Grouping & Custom Shelf Controls */}
          <Card variant="midnight" padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 opacity-55" />
                <Input
                  placeholder="Search title, author, genre, or series..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="Filter by genre"
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  className="w-48 text-xs"
                >
                  <option value="ALL">All Genres</option>
                  {GENRE_SHELF_ORDER.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="Group bookshelves by"
                  value={groupMode}
                  onChange={(e) => setGroupMode(e.target.value as ShelfGroupMode)}
                  className="w-40 text-xs"
                >
                  <option value="genre">Shelves: By Genre</option>
                  <option value="series">Shelves: By Series</option>
                  <option value="author">Shelves: By Author</option>
                  <option value="flat">Shelves: Classic Rows</option>
                </Select>

                <Select
                  aria-label="Sort library books"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-36 text-xs"
                >
                  <option value="title">Sort: Title (A–Z)</option>
                  <option value="series">Sort: Series Order</option>
                  <option value="progress">Sort: Progress</option>
                  <option value="recent">Sort: Updated</option>
                </Select>

                <Button
                  size="sm"
                  variant="primary"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setAddModalOpen(true)}
                >
                  Add Book
                </Button>
              </div>
            </div>

            {/* Built-in + Custom Shelf Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant={shelfFilter === 'all' ? 'primary' : 'secondary'} onClick={() => setShelfFilter('all')}>
                All ({books.length})
              </Button>
              {BOOK_SHELVES.map((s) => (
                <Button
                  key={s.id}
                  size="sm"
                  variant={shelfFilter === s.id ? 'primary' : 'secondary'}
                  onClick={() => setShelfFilter(s.id)}
                >
                  {s.label} ({books.filter((b) => b.shelf === s.id).length})
                </Button>
              ))}
              {customShelfNames.map((name) => (
                <Button
                  key={name}
                  size="sm"
                  variant={shelfFilter === `custom:${name}` ? 'primary' : 'secondary'}
                  onClick={() => setShelfFilter(`custom:${name}`)}
                >
                  {name} ({books.filter((b) => (b.customShelves ?? []).includes(name)).length})
                </Button>
              ))}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const clean = newCustomShelf.trim();
                  if (!clean || customShelfNames.includes(clean)) return;
                  await updateSettings({ customReadingShelves: [...customShelfNames, clean] });
                  setNewCustomShelf('');
                  showToast(`Created shelf "${clean}".`, 'success');
                }}
                className="ml-auto flex items-center gap-1.5"
              >
                <Input
                  placeholder="+ Custom shelf..."
                  value={newCustomShelf}
                  onChange={(e) => setNewCustomShelf(e.target.value)}
                  className="w-32 py-1 text-xs"
                />
                <Button type="submit" size="sm" variant="ghost">
                  Create
                </Button>
              </form>
            </div>
          </Card>

          {/* Enchanted Bookshelf */}
          {visibleBooks.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="No matching volumes on this shelf"
              description="Try clearing your search or switch genre/shelf filters to browse your reading list."
            />
          ) : (
            <EnchantedBookshelf
              books={visibleBooks}
              groupMode={groupMode}
              onSelectBook={(book) => setSelectedBookId(book.id)}
            />
          )}
        </div>
      )}

      {/* TAB 2: AUTHOR COLLECTIONS (Expandable & Editable) */}
      {activeTab === 'authors' && (
        <div className="space-y-5">
          <Card variant="midnight" padding="lg" className="space-y-3">
            <div>
              <h3 className="font-heading text-xl font-semibold">Author Collections</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Browse curated reading collections by favourite authors. Add new authors or works anytime, or place any title onto your reading list without creating duplicates.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newAuthorName.trim()) return;
                const created: AuthorCollection = {
                  id: createId('auth'),
                  author: newAuthorName.trim(),
                  note: newAuthorNote.trim() || 'Personal author reading list',
                  titles: [],
                };
                await updateSettings({ authorCollections: [...authorCollections, created] });
                setExpandedAuthorIds((prev) => new Set(prev).add(created.id));
                setNewAuthorName('');
                setNewAuthorNote('');
                showToast(`Created ${created.author} collection.`, 'success');
              }}
              className="grid gap-2.5 sm:grid-cols-5"
            >
              <Input
                placeholder="Author name..."
                value={newAuthorName}
                onChange={(e) => setNewAuthorName(e.target.value)}
                required
                className="sm:col-span-2"
              />
              <Input
                placeholder="Collection note (optional)..."
                value={newAuthorNote}
                onChange={(e) => setNewAuthorNote(e.target.value)}
                className="sm:col-span-2"
              />
              <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
                Add Author
              </Button>
            </form>
          </Card>

          <div className="space-y-3">
            {authorCollections.map((col) => {
              const expanded = expandedAuthorIds.has(col.id);
              return (
                <Card key={col.id} variant="midnight" padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAuthorExpanded(col.id)}
                      className="flex cursor-pointer items-center gap-2 text-left"
                    >
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-[#E2C887]" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-[#E2C887]" />
                      )}
                      <div>
                        <span className="font-heading text-lg font-semibold">{col.author}</span>
                        <span className="ml-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                          ({col.titles.length} works)
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Remove ${col.author} collection`}
                      onClick={async () => {
                        await updateSettings({
                          authorCollections: authorCollections.filter((a) => a.id !== col.id),
                        });
                        showToast(`Removed ${col.author} collection.`, 'info');
                      }}
                      className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {expanded && (
                    <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                      {col.note && (
                        <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>
                          {col.note}
                        </p>
                      )}

                      <div className="space-y-1.5">
                        {col.titles.map((workTitle) => {
                          const existingBook = books.find(
                            (b) => b.title.trim().toLowerCase() === workTitle.trim().toLowerCase()
                          );
                          return (
                            <div
                              key={workTitle}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs"
                              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                            >
                              <span className="font-medium">{workTitle}</span>
                              <div className="flex items-center gap-2">
                                {existingBook ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSelectedBookId(existingBook.id)}
                                  >
                                    Open on Shelf →
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={async () => {
                                      await athenaeumRepository.addBook({
                                        title: workTitle,
                                        author: col.author,
                                        shelf: 'want',
                                        genre: 'Classics & Literary',
                                        coverColor: '#17274D',
                                        spinePalette: 'indigo',
                                        coverMotif: 'quill',
                                        totalPages: 0,
                                        currentPage: 0,
                                        review: '',
                                        notes: '',
                                        quotes: [],
                                      });
                                      await loadAll();
                                      showToast(`Added "${workTitle}" to Want to Read.`, 'success');
                                    }}
                                  >
                                    + Reading List
                                  </Button>
                                )}
                                <button
                                  type="button"
                                  aria-label={`Remove ${workTitle}`}
                                  onClick={async () => {
                                    await updateSettings({
                                      authorCollections: authorCollections.map((item) =>
                                        item.id === col.id
                                          ? {
                                              ...item,
                                              titles: item.titles.filter((t) => t !== workTitle),
                                            }
                                          : item
                                      ),
                                    });
                                  }}
                                  className="cursor-pointer rounded p-1 opacity-60 hover:opacity-100"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const t = newTitleByAuthor[col.id]?.trim();
                          if (!t || col.titles.includes(t)) return;
                          await updateSettings({
                            authorCollections: authorCollections.map((item) =>
                              item.id === col.id ? { ...item, titles: [...item.titles, t] } : item
                            ),
                          });
                          setNewTitleByAuthor((p) => ({ ...p, [col.id]: '' }));
                        }}
                        className="flex gap-2"
                      >
                        <Input
                          placeholder={`Add title for ${col.author}...`}
                          value={newTitleByAuthor[col.id] ?? ''}
                          onChange={(e) =>
                            setNewTitleByAuthor((p) => ({ ...p, [col.id]: e.target.value }))
                          }
                          className="text-xs"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Add Work
                        </Button>
                      </form>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: READING STATS & HISTORY */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card variant="midnight" padding="md">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Daily Pages</div>
              <div className="font-heading mt-1 text-2xl font-bold" style={{ color: 'var(--accent-primary)' }}>
                {pagesToday} pp
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Logged today</div>
            </Card>
            <Card variant="midnight" padding="md">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Weekly Pages (7d)</div>
              <div className="font-heading mt-1 text-2xl font-bold" style={{ color: 'var(--text-secondary)' }}>
                {pagesThisWeek} pp
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Last 7 days</div>
            </Card>
            <Card variant="midnight" padding="md">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Monthly Pages</div>
              <div className="font-heading mt-1 text-2xl font-bold" style={{ color: 'var(--accent-arcane)' }}>
                {pagesThisMonth} pp
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{monthKey}</div>
            </Card>
            <Card variant="midnight" padding="md">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Annual Progress ({yearKey})</div>
              <div className="font-heading mt-1 text-2xl font-bold">
                {finishedThisYear} / {annualGoal} books
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {pagesThisYear} pp this year · {totalPagesRead} all-time
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card variant="midnight" padding="lg" className="space-y-4">
              <h3 className="font-heading text-xl font-semibold">7-Day Reading Rhythm</h3>
              <div className="grid grid-cols-7 gap-2 pt-2 text-center text-xs">
                {last7ReadingDays.map((day) => {
                  const maxP = Math.max(10, ...last7ReadingDays.map((d) => d.pages));
                  const barPct = day.pages > 0 ? Math.max(16, Math.round((day.pages / maxP) * 100)) : 4;
                  return (
                    <div key={day.date} className="flex flex-col items-center gap-1.5">
                      <span className="text-[10px]" style={{ color: 'var(--accent-primary)' }}>
                        {day.pages > 0 ? day.pages : ''}
                      </span>
                      <div className="flex h-24 w-full items-end justify-center rounded-lg p-1" style={{ background: 'var(--bg-input)' }}>
                        <div
                          className="w-4/5 rounded-sm transition-all"
                          style={{
                            height: `${barPct}%`,
                            background: day.pages > 0 ? 'var(--accent-arcane)' : 'var(--border-subtle)',
                          }}
                        />
                      </div>
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card variant="midnight" padding="lg" className="space-y-3">
              <h3 className="font-heading text-xl font-semibold">Books by Genre Shelf</h3>
              <div className="space-y-2 text-xs">
                {favouriteGenres.map(([g, count]) => (
                  <div key={g} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: 'var(--bg-input)' }}>
                    <span>{g}</span>
                    <Badge tone="arcane">{count} books</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 4: DEDICATED STUDY TIMER */}
      {activeTab === 'timer' && (
        <div className="space-y-4">
          <div className="rounded-xl px-4 py-2.5 text-xs" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
            The Study Timer tracks focus <strong>study minutes</strong> separately from book reading pages, stays synced with The Academy, and continues running if you switch realms.
          </div>
          <StudyTimerPanel contextLabel="Athenaeum Study Desk" />
        </div>
      )}

      {/* Book Detail Modal */}
      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBookId(null)}
        customShelfNames={customShelfNames}
        todayKey={todayKey}
        onSaveMetadata={async (bookId, patch) => {
          await athenaeumRepository.updateBook(bookId, patch);
          await loadAll();
        }}
        onLogPages={async (bookId, pagesRead) => {
          const res = await athenaeumRepository.logReadingPages(bookId, pagesRead, todayKey);
          await loadAll();
          await refreshProfile();
          showToast(
            res.xpAwarded ? `Logged ${pagesRead} pages (+XP).` : `Logged ${pagesRead} pages.`,
            'success'
          );
        }}
        onSetCurrentPage={async (bookId, newCurrentPage) => {
          const res = await athenaeumRepository.setCurrentPage(bookId, newCurrentPage, todayKey);
          await loadAll();
          await refreshProfile();
          showToast(
            res.xpAwarded ? `Updated page to ${newCurrentPage} (+XP).` : `Updated page to ${newCurrentPage}.`,
            'success'
          );
        }}
        onSetPrimaryCurrentRead={async (bookId) => {
          await athenaeumRepository.setPrimaryCurrentRead(bookId, todayKey);
          await loadAll();
          showToast(
            bookId ? 'Set as Primary Current Read.' : 'Cleared Primary Current Read.',
            'info'
          );
        }}
        onDeleteBook={async (bookId) => {
          await athenaeumRepository.deleteBook(bookId);
          await loadAll();
          showToast('Book removed from shelf.', 'info');
        }}
      />

      {/* Add New Book Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Book to Reading List"
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            await athenaeumRepository.addBook({
              title: title.trim(),
              author: author.trim() || 'Unknown Author',
              shelf,
              genre: genre.trim() || 'Fantasy & Mythology',
              seriesName: seriesName.trim() || undefined,
              coverColor: '#162344',
              spinePalette,
              coverMotif: 'stars',
              totalPages: Math.max(0, Math.round(Number(totalPages) || 0)),
              currentPage: 0,
              review: '',
              notes: '',
              quotes: [],
            });
            setTitle('');
            setAuthor('');
            setSeriesName('');
            setTotalPages('');
            setAddModalOpen(false);
            await loadAll();
            showToast('Book added to reading list.', 'success');
          }}
          className="space-y-3"
        >
          <div>
            <FieldLabel htmlFor="ab-title">Title</FieldLabel>
            <Input id="ab-title" placeholder="Book title..." value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ab-author">Author</FieldLabel>
              <Input id="ab-author" placeholder="Author" value={author} onChange={(e) => setAuthor(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ab-genre">Genre</FieldLabel>
              <Select id="ab-genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
                {GENRE_SHELF_ORDER.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ab-series">Series (Optional)</FieldLabel>
              <Input id="ab-series" placeholder="Series name" value={seriesName} onChange={(e) => setSeriesName(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ab-pages">Page Count (Optional)</FieldLabel>
              <Input id="ab-pages" type="number" min="0" placeholder="Enter edition pages" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ab-shelf">Status</FieldLabel>
              <Select id="ab-shelf" value={shelf} onChange={(e) => setShelf(e.target.value as ReadingBook['shelf'])}>
                {BOOK_SHELVES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ab-spine">Spine Colour</FieldLabel>
              <Select id="ab-spine" value={spinePalette} onChange={(e) => setSpinePalette(e.target.value as BookSpinePalette)}>
                <option value="navy">Midnight Navy</option>
                <option value="violet">Cosmic Violet</option>
                <option value="forest">Botanical Forest</option>
                <option value="burgundy">Muted Burgundy</option>
                <option value="indigo">Astral Indigo</option>
                <option value="slate">Delicate Slate</option>
                <option value="plum">Vintage Plum</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Add to Library</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
