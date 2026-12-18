import { useCallback, useEffect, useState } from 'react';
import { BookHeart, Plus, Shuffle, Sparkles, Star, Trash2 } from 'lucide-react';
import {
  AFFIRMATION_CATEGORIES,
  affirmationRepository,
} from '../../data/repositories/affirmationRepository';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import type { AffirmationItem } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

export function DailyConstellationWidget() {
  const { showToast } = useToast();
  const [daily, setDaily] = useState<AffirmationItem | null>(null);
  const [all, setAll] = useState<AffirmationItem[]>([]);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [reflectionDraft, setReflectionDraft] = useState('');
  const [customText, setCustomText] = useState('');
  const [customCategory, setCustomCategory] = useState<string>(AFFIRMATION_CATEGORIES[0]);

  const load = useCallback(async () => {
    const [picked, list] = await Promise.all([
      affirmationRepository.getDailyAffirmation(getLocalDateKey()),
      affirmationRepository.listAffirmations(),
    ]);
    setDaily(picked);
    setAll(list);
    setReflectionDraft(picked.reflectionNote ?? '');
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleShuffle = () => {
    if (all.length <= 1 || !daily) return;
    const candidates = all.filter((a) => a.id !== daily.id);
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    setDaily(next);
    setReflectionDraft(next.reflectionNote ?? '');
  };

  if (!daily) return null;

  const filtered = all.filter(
    (a) => categoryFilter === 'ALL' || a.category === categoryFilter
  );

  return (
    <Card
      variant="celestial"
      ornate
      padding="lg"
      className="watercolor-wash-card watercolor-paper stardust-overlay flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase"
            style={{ color: 'var(--accent-primary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-arcane)' }} /> Daily Constellation
          </span>
          <Badge tone="arcane">{daily.category}</Badge>
        </div>

        {/* Delicate celestial arc & constellation accent */}
        <svg
          viewBox="0 0 280 22"
          className="mt-2.5 h-5 w-full opacity-75"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 15 Q140 2 272 15"
            stroke="var(--border-brass)"
            strokeWidth="0.9"
            strokeDasharray="3 4"
          />
          <circle cx="54" cy="10" r="1.4" fill="var(--accent-primary)" />
          <circle cx="140" cy="6.5" r="2.1" fill="var(--accent-primary)" />
          <circle cx="178" cy="8.5" r="1.2" fill="var(--accent-arcane)" />
          <circle cx="226" cy="11" r="1.5" fill="var(--text-secondary)" />
        </svg>

        <blockquote
          className="font-heading mt-2 text-2xl leading-snug font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          “{daily.text}”
        </blockquote>

        {daily.reflectionNote && (
          <p
            className="mt-2.5 rounded-lg px-3 py-2 text-xs italic"
            style={{
              background: 'var(--surface-arcane-soft)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            Evening reflection: {daily.reflectionNote}
          </p>
        )}
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors hover:bg-white/10"
            style={{
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Shuffle className="h-3.5 w-3.5" /> Shuffle
          </button>
          <button
            type="button"
            onClick={async () => {
              const updated = await affirmationRepository.toggleFavorite(daily.id);
              if (updated) setDaily(updated);
              await load();
            }}
            aria-label="Favourite affirmation"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors hover:bg-white/10"
            style={{
              border: '1px solid var(--border-subtle)',
              color: daily.isFavorite ? 'var(--accent-primary)' : 'var(--text-secondary)',
            }}
          >
            <Star
              className="h-3.5 w-3.5"
              style={daily.isFavorite ? { fill: 'var(--accent-primary)', color: 'var(--accent-primary)' } : undefined}
            />
            {daily.isFavorite ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => setReflectionOpen((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors hover:bg-white/10"
            style={{
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <BookHeart className="h-3.5 w-3.5" /> Reflect
          </button>
        </div>

        <button
          type="button"
          onClick={() => setBrowseOpen(true)}
          className="cursor-pointer text-xs font-semibold underline underline-offset-4 hover:opacity-85"
          style={{ color: 'var(--accent-primary)' }}
        >
          Browse & Add ({all.length})
        </button>
      </div>

      {reflectionOpen && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await affirmationRepository.saveReflection(daily.id, reflectionDraft);
            await load();
            setReflectionOpen(false);
            showToast('Evening reflection saved.', 'success');
          }}
          className="space-y-2 border-t pt-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Which reminder did I need most today?
          </p>
          <Textarea
            rows={2}
            value={reflectionDraft}
            onChange={(e) => setReflectionDraft(e.target.value)}
            placeholder="Write a brief evening thought..."
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setReflectionOpen(false)}>
              Close
            </Button>
            <Button size="sm" type="submit" variant="primary">
              Save Note
            </Button>
          </div>
        </form>
      )}

      <Modal
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        title="The Daily Constellation Library"
        subtitle="Browse, favourite, or craft your own grounded affirmations"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!customText.trim()) return;
              const created = await affirmationRepository.addCustomAffirmation(customText, customCategory);
              setCustomText('');
              await load();
              setDaily(created);
              showToast('Custom affirmation saved.', 'success');
            }}
            className="space-y-2.5 rounded-xl p-3"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
          >
            <FieldLabel htmlFor="aff-custom">Add Custom Affirmation</FieldLabel>
            <Input
              id="aff-custom"
              placeholder="Write a gentle, grounded reminder..."
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              required
            />
            <div className="flex gap-2">
              <Select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              >
                {AFFIRMATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Button type="submit" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                Add
              </Button>
            </div>
          </form>

          <Select
            aria-label="Filter affirmations by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {AFFIRMATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl p-3 text-sm"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="space-y-1">
                  <p className="font-heading text-base">“{item.text}”</p>
                  <div className="flex items-center gap-2">
                    <Badge>{item.category}</Badge>
                    {item.isCustom && <Badge tone="arcane">Custom</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await affirmationRepository.toggleFavorite(item.id);
                      await load();
                    }}
                    className="cursor-pointer rounded p-1 hover:bg-white/10"
                    aria-label="Toggle favourite"
                  >
                    <Star
                      className="h-3.5 w-3.5"
                      style={item.isFavorite ? { fill: 'var(--accent-primary)', color: 'var(--accent-primary)' } : undefined}
                    />
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={async () => {
                        await affirmationRepository.deleteCustomAffirmation(item.id);
                        await load();
                      }}
                      className="cursor-pointer rounded p-1 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                      aria-label="Delete custom affirmation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </Card>
  );
}
