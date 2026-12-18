import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Bookmark,
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Heading2,
  ImagePlus,
  Italic,
  List,
  Plus,
  Quote,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { JournalBook, JournalEntry } from '../../types/models';
import { JOURNAL_MOODS, scriptoriumRepository } from '../../data/repositories/scriptoriumRepository';
import {
  buildMonthDateKeys,
  computeUnlockedMonthIndices,
  formatDateKey,
  formatHumanDate,
  getDaysInCalendarMonth,
  getNextMonthToUnlock,
  MONTH_NAMES,
  MONTH_SHORT,
  parseDateKeyParts,
  stepDateKey,
} from '../../data/monthlyJournalMath';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';

function getCurrentLocalTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function PhysicalBookReader({
  book,
  onCloseBook,
  onBookChanged,
}: {
  book: JournalBook;
  onCloseBook: () => void;
  onBookChanged: () => Promise<void>;
}) {
  const { settings, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const todayKey = getLocalDateKey();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => `${todayKey.slice(0, 4)}-01-01`);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialDateResolved, setInitialDateResolved] = useState(false);

  // Page appearance & 3D leaf flip state
  const [paperTone, setPaperTone] = useState<'midnight' | 'ivory' | 'blue'>('midnight');
  const [mobileLeaf, setMobileLeaf] = useState<'write' | 'index'>('write');
  const [turningLeaf, setTurningLeaf] = useState<{
    id: number;
    direction: 'next' | 'prev';
    fromLabel: string;
    toLabel: string;
  } | null>(null);
  const [addMonthMenuOpen, setAddMonthMenuOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const leafTurnCounterRef = useRef(0);

  // Cross-month search & index filters
  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('ALL');
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);

  // Active right-page draft state
  const [draftId, setDraftId] = useState<string | undefined>(undefined);
  const [titleDraft, setTitleDraft] = useState('');
  const [timeDraft, setTimeDraft] = useState(getCurrentLocalTime);
  const [moodDraft, setMoodDraft] = useState<string>(JOURNAL_MOODS[0]);
  const [tagsDraft, setTagsDraft] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [attachmentsDraft, setAttachmentsDraft] = useState<string[]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unsaved' | 'saving'>('saved');
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const loadedEntryKeyRef = useRef<string>('');
  const autosaveTimerRef = useRef<number | null>(null);
  const draftIdRef = useRef<string | undefined>(undefined);
  const savingPromiseRef = useRef<Promise<void> | null>(null);
  const hasDirtyUnsavedRef = useRef<boolean>(false);

  const { year: activeYear, monthIndex0: activeMonthIdx, day: activeDay } = useMemo(
    () => parseDateKeyParts(selectedDateKey),
    [selectedDateKey]
  );

  const monthDateKeys = useMemo(
    () => buildMonthDateKeys(activeYear, activeMonthIdx),
    [activeYear, activeMonthIdx]
  );
  const daysInMonth = useMemo(
    () => getDaysInCalendarMonth(activeYear, activeMonthIdx),
    [activeYear, activeMonthIdx]
  );
  const monthStartWeekday = useMemo(
    () => new Date(activeYear, activeMonthIdx, 1).getDay(),
    [activeYear, activeMonthIdx]
  );

  const loadEntries = useCallback(async () => {
    const list = await scriptoriumRepository.listEntries(book.id);
    setEntries(list);
    setLoading(false);
    return list;
  }, [book.id]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  // Resolve opening page on initial load without overriding manual navigation:
  // If user has an entry today or in unlocked current month, open there; else open January Volume I cleanly.
  useEffect(() => {
    if (loading || initialDateResolved) return;
    setInitialDateResolved(true);
    const hasTodayEntry = entries.some((e) => e.entryDate === todayKey);
    if (hasTodayEntry) {
      setSelectedDateKey(todayKey);
      return;
    }
    const unlockedList = settings?.journalMonthsByBook?.[book.id] ?? [];
    if (unlockedList.includes(todayKey.slice(0, 7))) {
      setSelectedDateKey(todayKey);
      return;
    }
    const firstJanEntry = entries.find((e) => e.entryDate.startsWith(`${todayKey.slice(0, 4)}-01-`));
    if (firstJanEntry) {
      setSelectedDateKey(firstJanEntry.entryDate);
      return;
    }
    if (entries.length > 0) {
      setSelectedDateKey(entries[0].entryDate);
    } else {
      setSelectedDateKey(`${todayKey.slice(0, 4)}-01-01`);
    }
  }, [book.id, entries, initialDateResolved, loading, settings?.journalMonthsByBook, todayKey]);

  // Select matching entry whenever selectedDateKey changes (preserving entries per date cleanly)
  const entriesOnActiveDate = useMemo(
    () => entries.filter((e) => e.entryDate === selectedDateKey),
    [entries, selectedDateKey]
  );

  const currentEntry = useMemo(() => {
    if (selectedEntryId) {
      const exact = entries.find((e) => e.id === selectedEntryId && e.entryDate === selectedDateKey);
      if (exact) return exact;
    }
    return entriesOnActiveDate[0] ?? null;
  }, [entries, entriesOnActiveDate, selectedDateKey, selectedEntryId]);

  useEffect(() => {
    if (loading) return;
    const key = currentEntry
      ? `${selectedDateKey}:${currentEntry.id}:${currentEntry.updatedAt}`
      : `${selectedDateKey}:blank`;
    if (loadedEntryKeyRef.current === key) return;
    loadedEntryKeyRef.current = key;
    hasDirtyUnsavedRef.current = false;

    if (currentEntry) {
      draftIdRef.current = currentEntry.id;
      setDraftId(currentEntry.id);
      setSelectedEntryId(currentEntry.id);
      setTitleDraft(currentEntry.title);
      setTimeDraft(
        currentEntry.entryTime ?? currentEntry.createdAt.slice(11, 16) ?? getCurrentLocalTime()
      );
      setMoodDraft(currentEntry.mood);
      setTagsDraft(currentEntry.tags);
      setAttachmentsDraft(currentEntry.attachments ?? []);
      if (editorRef.current) {
        editorRef.current.innerHTML = currentEntry.contentHtml;
      }
    } else {
      draftIdRef.current = undefined;
      setDraftId(undefined);
      setSelectedEntryId(null);
      setTitleDraft('');
      setTimeDraft(getCurrentLocalTime());
      setMoodDraft(JOURNAL_MOODS[0]);
      setTagsDraft([]);
      setAttachmentsDraft([]);
      if (editorRef.current) {
        editorRef.current.innerHTML = '';
      }
    }
    setSaveStatus('saved');
  }, [currentEntry, loading, selectedDateKey]);

  const persistCurrentDraft = useCallback(
    async (explicit = false) => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      if (savingPromiseRef.current) {
        await savingPromiseRef.current;
      }
      const html = editorRef.current?.innerHTML ?? '';
      const plain = html.replace(/<[^>]+>/g, '').trim();
      if (!explicit && !titleDraft.trim() && !plain && attachmentsDraft.length === 0) {
        hasDirtyUnsavedRef.current = false;
        setSaveStatus('saved');
        return;
      }
      const runSave = async () => {
        setSaveStatus('saving');
        try {
          const { entry, xpAwarded } = await scriptoriumRepository.saveEntry(book.id, {
            id: draftIdRef.current ?? draftId,
            entryDate: selectedDateKey,
            entryTime: timeDraft || getCurrentLocalTime(),
            title: titleDraft.trim() || `${MONTH_SHORT[activeMonthIdx]} ${activeDay} Reflection`,
            contentHtml: html,
            mood: moodDraft,
            tags: tagsDraft,
            attachments: attachmentsDraft,
          });
          draftIdRef.current = entry.id;
          loadedEntryKeyRef.current = `${selectedDateKey}:${entry.id}:${entry.updatedAt}`;
          hasDirtyUnsavedRef.current = false;
          setDraftId(entry.id);
          setSelectedEntryId(entry.id);
          const list = await scriptoriumRepository.listEntries(book.id);
          setEntries(list);
          await onBookChanged();
          if (xpAwarded) {
            await refreshProfile();
          }
          setSaveStatus('saved');
          if (explicit) {
            showToast(
              xpAwarded ? 'Page inked & saved (+20 XP).' : 'Dated page saved.',
              'success'
            );
          }
        } catch (err) {
          setSaveStatus('unsaved');
          if (explicit) {
            showToast(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
          }
        }
      };
      const pending = runSave();
      savingPromiseRef.current = pending;
      try {
        await pending;
      } finally {
        if (savingPromiseRef.current === pending) {
          savingPromiseRef.current = null;
        }
      }
    },
    [
      activeDay,
      activeMonthIdx,
      attachmentsDraft,
      book.id,
      draftId,
      moodDraft,
      onBookChanged,
      refreshProfile,
      selectedDateKey,
      showToast,
      tagsDraft,
      timeDraft,
      titleDraft,
    ]
  );

  const scheduleAutosave = useCallback(() => {
    hasDirtyUnsavedRef.current = true;
    setSaveStatus('unsaved');
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      void persistCurrentDraft(false);
    }, 850);
  }, [persistCurrentDraft]);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const navigateToDate = useCallback(
    async (targetDateKey: string, direction: 'next' | 'prev' | null = null, targetEntryId?: string | null) => {
      if (targetDateKey === selectedDateKey && targetEntryId === undefined) return;
      if (hasDirtyUnsavedRef.current || autosaveTimerRef.current) {
        await persistCurrentDraft(false);
      }
      const fromParts = parseDateKeyParts(selectedDateKey);
      const toParts = parseDateKeyParts(targetDateKey);
      loadedEntryKeyRef.current = '';
      if (direction && !settings?.reducedMotion) {
        leafTurnCounterRef.current += 1;
        setTurningLeaf({
          id: leafTurnCounterRef.current,
          direction,
          fromLabel: `${MONTH_SHORT[fromParts.monthIndex0]} ${fromParts.day}`,
          toLabel: `${MONTH_SHORT[toParts.monthIndex0]} ${toParts.day}`,
        });
      }
      setSelectedEntryId(targetEntryId ?? null);
      setSelectedDateKey(targetDateKey);
      setMobileLeaf('write');
    },
    [persistCurrentDraft, selectedDateKey, settings?.reducedMotion]
  );

  const unlockedMonthsForYear = useMemo(() => {
    const savedMonths = settings?.journalMonthsByBook?.[book.id] ?? [];
    return computeUnlockedMonthIndices(
      activeYear,
      entries.map((e) => e.entryDate),
      savedMonths
    );
  }, [activeYear, book.id, entries, settings?.journalMonthsByBook]);

  const nextUnlockableMonthIdx = useMemo(
    () => getNextMonthToUnlock(unlockedMonthsForYear),
    [unlockedMonthsForYear]
  );

  const unlockAndOpenMonth = useCallback(
    async (targetYear: number, targetMonthIdx0: number) => {
      const ym = `${targetYear}-${String(targetMonthIdx0 + 1).padStart(2, '0')}`;
      const prevMap = settings?.journalMonthsByBook ?? {};
      const prevBookMonths = prevMap[book.id] ?? [];
      if (!prevBookMonths.includes(ym)) {
        await updateSettings({
          journalMonthsByBook: {
            ...prevMap,
            [book.id]: [...prevBookMonths, ym],
          },
        });
      }
      setAddMonthMenuOpen(false);
      const todayParts = parseDateKeyParts(todayKey);
      const isCurrentMonth =
        targetYear === todayParts.year && targetMonthIdx0 === todayParts.monthIndex0;
      const targetDay = isCurrentMonth
        ? todayParts.day
        : Math.min(activeDay, getDaysInCalendarMonth(targetYear, targetMonthIdx0));
      const targetKey = formatDateKey(targetYear, targetMonthIdx0, targetDay);
      const dir =
        targetYear * 12 + targetMonthIdx0 >= activeYear * 12 + activeMonthIdx ? 'next' : 'prev';
      await navigateToDate(targetKey, dir);
      showToast(`${MONTH_NAMES[targetMonthIdx0]} ${targetYear} volume ready.`, 'info');
    },
    [
      activeDay,
      activeMonthIdx,
      activeYear,
      book.id,
      navigateToDate,
      settings?.journalMonthsByBook,
      showToast,
      todayKey,
      updateSettings,
    ]
  );

  const switchMonth = useCallback(
    async (targetYear: number, targetMonthIdx0: number) => {
      const todayParts = parseDateKeyParts(todayKey);
      const isCurrentMonth =
        targetYear === todayParts.year && targetMonthIdx0 === todayParts.monthIndex0;
      const targetDay = isCurrentMonth
        ? todayParts.day
        : Math.min(activeDay, getDaysInCalendarMonth(targetYear, targetMonthIdx0));
      const targetKey = formatDateKey(targetYear, targetMonthIdx0, targetDay);
      const dir =
        targetYear * 12 + targetMonthIdx0 >= activeYear * 12 + activeMonthIdx ? 'next' : 'prev';
      await navigateToDate(targetKey, dir);
    },
    [activeDay, activeMonthIdx, activeYear, navigateToDate, todayKey]
  );

  const startAdditionalEntryOnSameDate = async () => {
    if (hasDirtyUnsavedRef.current || autosaveTimerRef.current) {
      await persistCurrentDraft(false);
    }
    draftIdRef.current = undefined;
    loadedEntryKeyRef.current = `${selectedDateKey}:new-additional`;
    hasDirtyUnsavedRef.current = false;
    setSelectedEntryId(null);
    setDraftId(undefined);
    setTitleDraft('');
    setTimeDraft(getCurrentLocalTime());
    setMoodDraft(JOURNAL_MOODS[0]);
    setTagsDraft([]);
    setAttachmentsDraft([]);
    if (editorRef.current) editorRef.current.innerHTML = '';
    setSaveStatus('unsaved');
    setMobileLeaf('write');
    window.setTimeout(() => editorRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (!turningLeaf) return;
    const t = window.setTimeout(() => setTurningLeaf(null), 560);
    return () => window.clearTimeout(t);
  }, [turningLeaf]);

  // Keyboard navigation across dated pages
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      const insideEditorOrInput = Boolean(
        active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.tagName === 'SELECT' ||
            active.isContentEditable)
      );
      if (!e.altKey && insideEditorOrInput) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        void navigateToDate(stepDateKey(selectedDateKey, 1), 'next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        void navigateToDate(stepDateKey(selectedDateKey, -1), 'prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigateToDate, selectedDateKey]);

  const execFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    scheduleAutosave();
  };

  const insertChecklistItem = () => {
    editorRef.current?.focus();
    const rowHtml =
      '<div class="oraculum-checklist-row"><input type="checkbox" /> <span>To-do / note item</span></div>';
    document.execCommand('insertHTML', false, rowHtml);
    scheduleAutosave();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900_000) {
      showToast('Please select an image under 900 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentsDraft((prev) => [...prev, reader.result as string]);
        scheduleAutosave();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const entriesByDateMap = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const e of entries) {
      const list = map.get(e.entryDate) ?? [];
      list.push(e);
      map.set(e.entryDate, list);
    }
    return map;
  }, [entries]);

  const isSearchingOrFiltering =
    searchQuery.trim().length > 0 || moodFilter !== 'ALL' || onlyBookmarks;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeMonthPrefix = `${activeYear}-${String(activeMonthIdx + 1).padStart(2, '0')}`;
    return entries.filter((e) => {
      if (!isSearchingOrFiltering && !e.entryDate.startsWith(activeMonthPrefix)) return false;
      if (onlyBookmarks && !e.isBookmarked && !e.isFavorite) return false;
      if (moodFilter !== 'ALL' && e.mood !== moodFilter) return false;
      if (q) {
        const plain = `${e.title} ${e.contentHtml.replace(/<[^>]+>/g, ' ')} ${e.tags.join(' ')} ${e.entryDate}`.toLowerCase();
        if (!plain.includes(q)) return false;
      }
      return true;
    });
  }, [activeMonthIdx, activeYear, entries, isSearchingOrFiltering, moodFilter, onlyBookmarks, searchQuery]);

  const isMidnightPaper = paperTone === 'midnight';
  const spreadPaperClass =
    paperTone === 'midnight'
      ? 'paper-midnight'
      : paperTone === 'blue'
        ? 'paper-moonlit-blue'
        : '';

  return (
    <div className="space-y-3">
      {/* Book Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onCloseBook} icon={<BookOpen className="h-3.5 w-3.5" />}>
            Close Book
          </Button>
          <div>
            <h2 className="font-heading text-xl font-semibold">{book.title}</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {MONTH_NAMES[activeMonthIdx]} {activeYear} · {daysInMonth} dated pages · {entries.length} total saved entries
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const p = parseDateKeyParts(todayKey);
              void unlockAndOpenMonth(p.year, p.monthIndex0);
            }}
          >
            Jump to Today
          </Button>

          <div
            className="inline-flex rounded-lg p-0.5 text-xs"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setPaperTone('midnight')}
              className="cursor-pointer rounded-md px-2.5 py-1 font-medium"
              style={
                paperTone === 'midnight'
                  ? { background: '#142044', color: '#E2C887', border: '1px solid rgba(226, 200, 135, 0.35)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Midnight Blue
            </button>
            <button
              type="button"
              onClick={() => setPaperTone('ivory')}
              className="cursor-pointer rounded-md px-2.5 py-1 font-medium"
              style={
                paperTone === 'ivory'
                  ? { background: '#EFE7D6', color: '#242129' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Moonlit Ivory
            </button>
            <button
              type="button"
              onClick={() => setPaperTone('blue')}
              className="cursor-pointer rounded-md px-2.5 py-1 font-medium"
              style={
                paperTone === 'blue'
                  ? { background: '#DCE8F5', color: '#1C2438' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Astral Mist
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Leaf Switcher */}
      <div className="flex gap-2 md:hidden">
        <Button
          size="sm"
          variant={mobileLeaf === 'index' ? 'primary' : 'secondary'}
          className="flex-1"
          onClick={() => setMobileLeaf('index')}
        >
          {MONTH_SHORT[activeMonthIdx]} Calendar & Index
        </Button>
        <Button
          size="sm"
          variant={mobileLeaf === 'write' ? 'primary' : 'secondary'}
          className="flex-1"
          onClick={() => setMobileLeaf('write')}
        >
          Day {activeDay} Page
        </Button>
      </div>

      {/* Monthly Book Section Tabs + Add Month + Year Bar */}
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div className="flex flex-wrap items-end gap-1">
          <div
            className="flex items-center gap-1 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Unlocked journal monthly volumes"
          >
            {unlockedMonthsForYear.map((mIdx) => {
              const label = MONTH_SHORT[mIdx];
              const active = mIdx === activeMonthIdx;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => void switchMonth(activeYear, mIdx)}
                  className={`scriptorium-month-tab cursor-pointer ${active ? 'is-active' : ''}`}
                  style={
                    active
                      ? isMidnightPaper
                        ? {
                            background: '#121E3E',
                            color: '#E2C887',
                            borderColor: 'rgba(226, 200, 135, 0.55)',
                          }
                        : undefined
                      : {
                          background: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>

          {nextUnlockableMonthIdx !== null && (
            <div className="relative">
              <button
                type="button"
                onClick={() => void unlockAndOpenMonth(activeYear, nextUnlockableMonthIdx)}
                className="scriptorium-month-tab inline-flex cursor-pointer items-center gap-1"
                style={{
                  background: 'var(--surface-accent-soft)',
                  color: 'var(--accent-primary)',
                  borderColor: 'var(--border-brass)',
                }}
              >
                <Plus className="h-3 w-3" /> Add {MONTH_SHORT[nextUnlockableMonthIdx]}
              </button>
              <button
                type="button"
                aria-label="Choose month to add"
                onClick={() => setAddMonthMenuOpen((v) => !v)}
                className="scriptorium-month-tab ml-0.5 cursor-pointer px-1.5"
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-muted)',
                }}
              >
                ▾
              </button>
              {addMonthMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setAddMonthMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className="absolute left-0 z-30 mt-1 grid w-48 grid-cols-3 gap-1 rounded-xl p-2 shadow-2xl"
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-brass)',
                    }}
                  >
                    {MONTH_SHORT.map((lbl, idx) => {
                      const unlocked = unlockedMonthsForYear.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => void unlockAndOpenMonth(activeYear, idx)}
                          className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium hover:bg-white/10"
                          style={{
                            color: unlocked ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          }}
                        >
                          {unlocked ? lbl : `+ ${lbl}`}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            aria-label="Previous year"
            onClick={() => void switchMonth(activeYear - 1, activeMonthIdx)}
            className="cursor-pointer rounded p-0.5 hover:bg-white/10"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-heading min-w-[44px] text-center font-bold">{activeYear}</span>
          <button
            type="button"
            aria-label="Next year"
            onClick={() => void switchMonth(activeYear + 1, activeMonthIdx)}
            className="cursor-pointer rounded p-0.5 hover:bg-white/10"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Physical Hardcover Shell & Two-Page Spread */}
      <div
        className="open-book-shell"
        style={{ background: book.coverColor || '#121C3A' }}
        onTouchStart={(e) => {
          touchStartX.current = e.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) < 60) return;
          if (delta < 0) {
            void navigateToDate(stepDateKey(selectedDateKey, 1), 'next');
          } else {
            void navigateToDate(stepDateKey(selectedDateKey, -1), 'prev');
          }
        }}
      >
        <div
          className={`open-book-spread ${isMidnightPaper ? 'watercolor-paper' : 'parchment-grain'} relative grid min-h-[580px] md:grid-cols-2 ${spreadPaperClass}`}
        >
          {/* Real 3D Curling/Rotating Leaf Overlay — never unmounts contentEditable below! */}
          {turningLeaf && (
            <div key={turningLeaf.id} className="book-page-turn-stage" aria-hidden="true">
              <div className="book-leaf-shadow" />
              <div
                className={`book-turning-leaf ${turningLeaf.direction === 'next' ? 'is-next' : 'is-prev'}`}
              >
                <div
                  className="book-leaf-face"
                  style={{
                    background: isMidnightPaper
                      ? 'linear-gradient(155deg, #16244A, #0E1733)'
                      : paperTone === 'blue'
                        ? 'linear-gradient(155deg, #E8F0F8, #D9E5F2)'
                        : 'linear-gradient(155deg, #F5F1E7, #E8E1D3)',
                    color: isMidnightPaper ? '#E2C887' : '#242129',
                    border: isMidnightPaper
                      ? '1px solid rgba(226, 200, 135, 0.35)'
                      : '1px solid rgba(110, 125, 160, 0.3)',
                  }}
                >
                  <div className="text-[10px] tracking-[0.2em] uppercase opacity-70">
                    ✦ {book.title}
                  </div>
                  <div className="text-center font-heading text-lg font-semibold opacity-75">
                    {turningLeaf.fromLabel} → {turningLeaf.toLabel}
                  </div>
                  <div className="text-right font-journal text-xs italic opacity-60">
                    Turning page...
                  </div>
                </div>
                <div
                  className="book-leaf-face is-back"
                  style={{
                    background: isMidnightPaper
                      ? 'linear-gradient(155deg, #0E1733, #132044)'
                      : paperTone === 'blue'
                        ? 'linear-gradient(155deg, #DFEAF5, #CEDCEF)'
                        : 'linear-gradient(155deg, #EFE9DC, #E4DCCB)',
                    border: isMidnightPaper
                      ? '1px solid rgba(226, 200, 135, 0.25)'
                      : '1px solid rgba(110, 125, 160, 0.25)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Central Spine Shadow */}
          <div className="book-spine-gutter pointer-events-none absolute top-0 bottom-0 left-1/2 hidden w-10 -translate-x-1/2 md:block" />

          {/* LEFT PAGE: Monthly Calendar Index, Entries & Photographs */}
          <div
            className={`flex flex-col justify-between border-b p-5 sm:p-7 md:border-r md:border-b-0 ${
              mobileLeaf === 'index' ? 'flex' : 'hidden md:flex'
            }`}
            style={{
              borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.22)' : 'rgba(100, 116, 139, 0.25)',
            }}
          >
            <div className="space-y-4">
              <div
                className="flex items-center justify-between border-b pb-2.5"
                style={{
                  borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.18)' : 'rgba(100, 116, 139, 0.2)',
                }}
              >
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.22em] uppercase opacity-70" style={{ color: isMidnightPaper ? '#E2C887' : undefined }}>
                    {MONTH_NAMES[activeMonthIdx]} {activeYear} · {daysInMonth} Pages
                  </p>
                  <h3 className="font-heading text-xl font-bold">{book.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyBookmarks((b) => !b)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
                  style={{
                    borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.35)' : 'rgba(100, 116, 139, 0.3)',
                    background: onlyBookmarks
                      ? isMidnightPaper
                        ? 'rgba(155, 134, 207, 0.32)'
                        : 'rgba(140, 117, 199, 0.22)'
                      : 'transparent',
                  }}
                >
                  <Bookmark className="h-3 w-3" />
                  Saved
                </button>
              </div>

              {/* Exact Monthly Calendar Day Grid (1..28/29/30/31) */}
              <div
                className="rounded-xl border p-2.5"
                style={{
                  borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.22)' : 'rgba(100, 116, 139, 0.2)',
                  background: isMidnightPaper ? 'rgba(9, 14, 34, 0.48)' : 'rgba(255, 255, 255, 0.4)',
                }}
              >
                <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-semibold uppercase opacity-65">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: monthStartWeekday }).map((_, i) => (
                    <span key={`pad-${i}`} />
                  ))}
                  {monthDateKeys.map((dk, idx) => {
                    const dayNum = idx + 1;
                    const dayList = entriesByDateMap.get(dk) ?? [];
                    const hasEntry = dayList.length > 0;
                    const isSelected = dk === selectedDateKey;
                    const isToday = dk === todayKey;
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() =>
                          void navigateToDate(dk, dk > selectedDateKey ? 'next' : 'prev')
                        }
                        aria-label={`${MONTH_NAMES[activeMonthIdx]} ${dayNum}, ${activeYear}${hasEntry ? ` (${dayList.length} saved)` : ''}`}
                        className="relative flex h-7 cursor-pointer flex-col items-center justify-center rounded-md text-xs font-medium transition-colors"
                        style={{
                          background: isSelected
                            ? isMidnightPaper
                              ? '#E2C887'
                              : '#182447'
                            : isToday
                              ? isMidnightPaper
                                ? 'rgba(155, 134, 207, 0.28)'
                                : 'rgba(140, 117, 199, 0.22)'
                              : hasEntry
                                ? isMidnightPaper
                                  ? 'rgba(226, 200, 135, 0.16)'
                                  : 'rgba(226, 200, 135, 0.26)'
                                : 'transparent',
                          color: isSelected
                            ? isMidnightPaper
                              ? '#0D1631'
                              : '#F1EAD9'
                            : isMidnightPaper
                              ? '#EDE8DC'
                              : '#1E2538',
                          border: isToday && !isSelected
                            ? isMidnightPaper
                              ? '1px solid rgba(226, 200, 135, 0.65)'
                              : '1px solid rgba(107, 83, 166, 0.6)'
                            : 'none',
                        }}
                      >
                        <span>{dayNum}</span>
                        {hasEntry && (
                          <span
                            className="h-1 w-1 rounded-full"
                            style={{
                              background: isSelected
                                ? isMidnightPaper
                                  ? '#0D1631'
                                  : '#E2C887'
                                : isMidnightPaper
                                  ? '#E2C887'
                                  : '#8A6B2F',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Search & Mood Filter across entries */}
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 opacity-60" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search all entries..."
                    className="w-full rounded-lg border py-1.5 pr-2.5 pl-8 text-xs focus:outline-none"
                    style={
                      isMidnightPaper
                        ? {
                            borderColor: 'rgba(226, 200, 135, 0.25)',
                            background: 'rgba(9, 14, 34, 0.55)',
                            color: '#EDE8DC',
                          }
                        : {
                            borderColor: 'rgba(100, 116, 139, 0.25)',
                            background: 'rgba(255, 255, 255, 0.55)',
                            color: '#0F172A',
                          }
                    }
                  />
                </div>
                <select
                  aria-label="Filter entries by mood"
                  value={moodFilter}
                  onChange={(e) => setMoodFilter(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                  style={
                    isMidnightPaper
                      ? {
                          borderColor: 'rgba(226, 200, 135, 0.25)',
                          background: '#0C142B',
                          color: '#EDE8DC',
                        }
                      : {
                          borderColor: 'rgba(100, 116, 139, 0.25)',
                          background: 'rgba(255, 255, 255, 0.55)',
                          color: '#0F172A',
                        }
                  }
                >
                  <option value="ALL">All moods</option>
                  {JOURNAL_MOODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Entries List (Selected Month or Cross-Month Search Results) */}
              <div className="max-h-[165px] space-y-1.5 overflow-y-auto pr-1">
                {filteredEntries.length === 0 ? (
                  <p className="py-3 text-center font-journal text-xs italic opacity-70">
                    {isSearchingOrFiltering
                      ? 'No matching entries across your pages.'
                      : `No saved entries in ${MONTH_NAMES[activeMonthIdx]} ${activeYear} yet.`}
                  </p>
                ) : (
                  filteredEntries.map((entry) => {
                    const active = entry.id === currentEntry?.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() =>
                          void navigateToDate(
                            entry.entryDate,
                            entry.entryDate > selectedDateKey ? 'next' : 'prev',
                            entry.id
                          )
                        }
                        className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors"
                        style={{
                          background: active
                            ? isMidnightPaper
                              ? 'rgba(226, 200, 135, 0.16)'
                              : 'rgba(22, 33, 68, 0.12)'
                            : isMidnightPaper
                              ? 'rgba(9, 14, 34, 0.42)'
                              : 'rgba(255, 255, 255, 0.35)',
                          borderColor: active
                            ? isMidnightPaper
                              ? 'rgba(226, 200, 135, 0.55)'
                              : 'rgba(22, 33, 68, 0.42)'
                            : isMidnightPaper
                              ? 'rgba(184, 212, 232, 0.18)'
                              : 'rgba(100, 116, 139, 0.2)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-heading text-xs font-bold">{entry.title}</div>
                          <div className="text-[10px] opacity-70">
                            {entry.entryDate}
                            {entry.entryTime ? ` · ${entry.entryTime}` : ''} · {entry.mood}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 pt-0.5">
                          {entry.isBookmarked && (
                            <Bookmark
                              className="h-3 w-3 fill-current"
                              style={{ color: isMidnightPaper ? '#9B86CF' : '#4338CA' }}
                            />
                          )}
                          {entry.isFavorite && (
                            <Star
                              className="h-3 w-3 fill-current"
                              style={{ color: isMidnightPaper ? '#E2C887' : '#D97706' }}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Attached Photographs */}
              {attachmentsDraft.length > 0 && (
                <div className="space-y-1 border-t pt-2" style={{ borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.18)' : 'rgba(100, 116, 139, 0.2)' }}>
                  <p className="text-[10px] font-semibold tracking-wider uppercase opacity-65">
                    Tucked Photographs
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {attachmentsDraft.map((src, i) => (
                      <div key={i} className="group relative overflow-hidden rounded-md border border-slate-500/30 bg-white/80 p-1 shadow-xs">
                        <img src={src} alt="Journal memory" className="h-14 w-full rounded-xs object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setAttachmentsDraft((prev) => prev.filter((_, idx) => idx !== i));
                            scheduleAutosave();
                          }}
                          aria-label="Remove attachment"
                          className="absolute top-1 right-1 hidden cursor-pointer rounded-full bg-black/70 p-0.5 text-white group-hover:block"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between pt-2 text-[11px] opacity-65">
              <span>{book.subtitle || 'Monthly Chronicle'}</span>
              <span className="font-journal italic">
                {MONTH_SHORT[activeMonthIdx]} · Day {activeDay}
              </span>
            </div>
          </div>

          {/* RIGHT PAGE: Dated Page Editor */}
          <div
            className={`flex flex-col justify-between p-5 sm:p-7 ${
              mobileLeaf === 'write' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="space-y-3">
              {/* Dated Page Header */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5"
                style={{ borderColor: isMidnightPaper ? 'rgba(226, 200, 135, 0.18)' : 'rgba(100, 116, 139, 0.2)' }}
              >
                <div>
                  <div
                    className="text-[10px] font-semibold tracking-[0.18em] uppercase opacity-75"
                    style={{ color: isMidnightPaper ? '#E2C887' : undefined }}
                  >
                    Page {activeDay} of {daysInMonth}
                  </div>
                  <div
                    className="font-heading text-sm font-bold"
                    style={{ color: isMidnightPaper ? '#EDE8DC' : '#0F172A' }}
                  >
                    {formatHumanDate(selectedDateKey)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="time"
                    aria-label="Entry time"
                    value={timeDraft}
                    onChange={(e) => {
                      setTimeDraft(e.target.value);
                      scheduleAutosave();
                    }}
                    className="rounded-md border px-2 py-1 text-xs"
                    style={
                      isMidnightPaper
                        ? {
                            borderColor: 'rgba(226, 200, 135, 0.25)',
                            background: 'rgba(9, 14, 34, 0.55)',
                            color: '#EDE8DC',
                          }
                        : {
                            borderColor: 'rgba(100, 116, 139, 0.25)',
                            background: 'rgba(255, 255, 255, 0.55)',
                            color: '#0F172A',
                          }
                    }
                  />
                  <select
                    aria-label="Entry mood"
                    value={moodDraft}
                    onChange={(e) => {
                      setMoodDraft(e.target.value);
                      scheduleAutosave();
                    }}
                    className="rounded-md border px-2 py-1 text-xs"
                    style={
                      isMidnightPaper
                        ? {
                            borderColor: 'rgba(226, 200, 135, 0.25)',
                            background: '#0C142B',
                            color: '#EDE8DC',
                          }
                        : {
                            borderColor: 'rgba(100, 116, 139, 0.25)',
                            background: 'rgba(255, 255, 255, 0.55)',
                            color: '#0F172A',
                          }
                    }
                  >
                    {JOURNAL_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-medium opacity-80">
                  {saveStatus === 'saving'
                    ? 'Saving...'
                    : saveStatus === 'unsaved'
                      ? 'Unsaved edits'
                      : 'Saved'}
                </span>

                <div className="flex items-center gap-1.5">
                  {currentEntry && (
                    <>
                      <button
                        type="button"
                        onClick={startAdditionalEntryOnSameDate}
                        className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium hover:bg-white/10"
                      >
                        <Plus className="h-3 w-3" /> Add Note on Day {activeDay}
                      </button>
                      <button
                        type="button"
                        title="Bookmark page"
                        aria-label="Bookmark page"
                        onClick={async () => {
                          await scriptoriumRepository.toggleEntryFlag(currentEntry.id, 'isBookmarked');
                          await loadEntries();
                        }}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${currentEntry.isBookmarked ? 'fill-current' : ''}`}
                          style={currentEntry.isBookmarked ? { color: isMidnightPaper ? '#9B86CF' : '#4338CA' } : undefined}
                        />
                      </button>
                      <button
                        type="button"
                        title="Favourite entry"
                        aria-label="Favourite entry"
                        onClick={async () => {
                          await scriptoriumRepository.toggleEntryFlag(currentEntry.id, 'isFavorite');
                          await loadEntries();
                        }}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${currentEntry.isFavorite ? 'fill-current' : ''}`}
                          style={currentEntry.isFavorite ? { color: isMidnightPaper ? '#E2C887' : '#D97706' } : undefined}
                        />
                      </button>
                      <button
                        type="button"
                        title="Delete entry"
                        aria-label="Delete entry"
                        onClick={() => setDeleteTarget(currentEntry)}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                        style={{ color: isMidnightPaper ? '#D4A5B5' : '#BE123C' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Entry Title */}
              <input
                type="text"
                aria-label="Entry title"
                value={titleDraft}
                onChange={(e) => {
                  setTitleDraft(e.target.value);
                  scheduleAutosave();
                }}
                placeholder={`${MONTH_NAMES[activeMonthIdx]} ${activeDay} — Page Title...`}
                className="font-heading w-full border-none bg-transparent text-2xl font-bold focus:outline-none"
                style={{ color: isMidnightPaper ? '#F0DE8A' : '#0F172A' }}
              />

              {/* Rich Text + Checklist Formatting Toolbar */}
              <div
                className="flex flex-wrap items-center gap-1 rounded-lg border p-1"
                style={
                  isMidnightPaper
                    ? {
                        borderColor: 'rgba(226, 200, 135, 0.22)',
                        background: 'rgba(9, 14, 34, 0.45)',
                      }
                    : {
                        borderColor: 'rgba(100, 116, 139, 0.2)',
                        background: 'rgba(255, 255, 255, 0.45)',
                      }
                }
              >
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', '<h2>')}
                  aria-label="Heading"
                  title="Heading"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <Heading2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('bold')}
                  aria-label="Bold"
                  title="Bold"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('italic')}
                  aria-label="Italic"
                  title="Italic"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('insertUnorderedList')}
                  aria-label="Bullet list"
                  title="Bullet list"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={insertChecklistItem}
                  aria-label="Checklist item"
                  title="Insert checklist item"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', '<blockquote>')}
                  aria-label="Quote"
                  title="Quote"
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
                <label className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium hover:bg-white/10">
                  <ImagePlus className="h-3.5 w-3.5" />
                  Photo
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>

              {/* Editable Literary Serif Page Surface (no dynamic key!) */}
              <div
                ref={editorRef}
                role="textbox"
                aria-multiline="true"
                aria-label="Journal entry content"
                contentEditable
                suppressContentEditableWarning
                onInput={scheduleAutosave}
                onChange={(e) => {
                  const target = e.target as HTMLInputElement;
                  if (target?.type === 'checkbox') {
                    if (target.checked) target.setAttribute('checked', 'checked');
                    else target.removeAttribute('checked');
                    scheduleAutosave();
                  }
                }}
                className="journal-rich-content font-journal min-h-[255px] max-h-[340px] overflow-y-auto rounded-lg border p-3.5 text-base leading-relaxed focus:outline-none"
                style={
                  isMidnightPaper
                    ? {
                        borderColor: 'rgba(226, 200, 135, 0.22)',
                        background: 'rgba(8, 13, 30, 0.42)',
                        color: '#EDE8DC',
                      }
                    : {
                        borderColor: 'rgba(100, 116, 139, 0.16)',
                        background: 'rgba(255, 255, 255, 0.35)',
                        color: '#0F172A',
                      }
                }
              />

              {/* Tags + Explicit Save */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {tagsDraft.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        background: isMidnightPaper ? 'rgba(226, 200, 135, 0.16)' : 'rgba(30, 41, 59, 0.1)',
                        color: isMidnightPaper ? '#E2C887' : undefined,
                      }}
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => {
                          setTagsDraft((prev) => prev.filter((t) => t !== tag));
                          scheduleAutosave();
                        }}
                        className="cursor-pointer opacity-70 hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        const clean = tagInput.trim().replace(/^#/, '');
                        if (clean && !tagsDraft.includes(clean)) {
                          setTagsDraft((prev) => [...prev, clean]);
                          setTagInput('');
                          scheduleAutosave();
                        }
                      }
                    }}
                    placeholder="+ add tag"
                    className="w-24 bg-transparent text-xs focus:outline-none"
                    style={{ color: isMidnightPaper ? '#C2D9EB' : '#334155' }}
                  />
                </div>

                <Button
                  size="sm"
                  variant={isMidnightPaper ? 'primary' : 'parchment'}
                  onClick={() => void persistCurrentDraft(true)}
                  icon={<Save className="h-3.5 w-3.5" />}
                >
                  Save Entry
                </Button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between pt-3 text-[11px] opacity-60">
              <span>Click corners or ← / → to flip dates</span>
              <span className="font-journal italic">
                {MONTH_SHORT[activeMonthIdx]} {activeDay}, {activeYear}
              </span>
            </div>
          </div>

          {/* Clickable Left & Right Curled Page Corners */}
          <button
            type="button"
            className="page-corner-btn-left hidden md:block"
            aria-label="Turn to previous day page"
            title="Previous day"
            onClick={() => void navigateToDate(stepDateKey(selectedDateKey, -1), 'prev')}
          />
          <button
            type="button"
            className="page-corner-btn-right hidden md:block"
            aria-label="Turn to next day page"
            title="Next day"
            onClick={() => void navigateToDate(stepDateKey(selectedDateKey, 1), 'next')}
          />
        </div>
      </div>

      {/* Bottom Dated Page Navigation Bar */}
      <div className="flex items-center justify-between">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void navigateToDate(stepDateKey(selectedDateKey, -1), 'prev')}
          icon={<ChevronLeft className="h-4 w-4" />}
        >
          Previous Day
        </Button>

        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {MONTH_NAMES[activeMonthIdx]} {activeDay}, {activeYear} · Page {activeDay} of {daysInMonth}
        </span>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => void navigateToDate(stepDateKey(selectedDateKey, 1), 'next')}
        >
          Next Day <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await scriptoriumRepository.deleteEntry(deleteTarget.id);
          loadedEntryKeyRef.current = '';
          draftIdRef.current = undefined;
          setSelectedEntryId(null);
          await loadEntries();
          await onBookChanged();
          showToast('Page entry deleted.', 'info');
        }}
        title="Delete this journal entry?"
        message={`Permanently remove "${deleteTarget?.title}" (${deleteTarget?.entryDate})?`}
        confirmLabel="Delete Page"
        danger
      />
    </div>
  );
}
