import { useId, useState } from 'react';
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { createId } from '../../data/seed';
import type { RadarAttribute } from '../../types/models';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

export function MasteryRadarChart() {
  const { profile, updateProfile } = useApp();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draftAttrs, setDraftAttrs] = useState<RadarAttribute[]>([]);
  const [newAttrName, setNewAttrName] = useState('');
  const radarGradId = useId();
  const radarGlowId = useId();

  if (!profile) return null;
  const visible = profile.radarAttributes.filter((a) => a.visible);

  const openEditor = () => {
    setDraftAttrs(profile.radarAttributes.map((a) => ({ ...a })));
    setEditing(true);
  };

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 78;
  const count = Math.max(3, visible.length);

  const pointFor = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
      labelX: cx + Math.cos(angle) * (maxR + 22),
      labelY: cy + Math.sin(angle) * (maxR + 18),
    };
  };

  const polygonPoints = visible
    .map((attr, idx) => {
      const ratio = Math.min(1, Math.max(0, attr.value / Math.max(1, attr.maxValue)));
      const pt = pointFor(idx, ratio);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  return (
    <Card variant="celestial" ornate padding="lg" className="watercolor-wash-card watercolor-paper flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-xl font-semibold">Mastery Radar</h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Personal self-tracked progress — never a clinical or IQ metric.
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
          onClick={openEditor}
        >
          Customise
        </Button>
      </div>

      {visible.length < 3 ? (
        <p className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          Enable at least 3 attributes in Customise to display the radar chart.
        </p>
      ) : (
        <div className="my-2 flex flex-col items-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-56 w-56 overflow-visible"
            role="img"
            aria-label="Personal mastery radar chart"
          >
            <defs>
              <linearGradient id={radarGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-arcane)" stopOpacity="0.42" />
                <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.26" />
              </linearGradient>
              <filter id={radarGlowId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Concentric rings */}
            {[0.25, 0.5, 0.75, 1].map((ring) => {
              const pts = Array.from({ length: count }, (_, idx) => {
                const p = pointFor(idx, ring);
                return `${p.x},${p.y}`;
              }).join(' ');
              return (
                <polygon
                  key={ring}
                  points={pts}
                  fill="none"
                  stroke="var(--chart-grid)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Axes & labels */}
            {visible.map((attr, idx) => {
              const outer = pointFor(idx, 1);
              return (
                <g key={attr.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="var(--chart-grid)"
                    strokeWidth="1"
                  />
                  <text
                    x={outer.labelX}
                    y={outer.labelY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="9.5"
                    fill="var(--text-secondary)"
                  >
                    {attr.name} ({attr.value})
                  </text>
                </g>
              );
            })}

            {/* Value polygon using theme-driven gradient & glow */}
            <polygon
              points={polygonPoints}
              fill={`url(#${radarGradId})`}
              stroke="var(--chart-stroke)"
              strokeWidth="1.9"
              filter={`url(#${radarGlowId})`}
            />
            {visible.map((attr, idx) => {
              const ratio = Math.min(1, Math.max(0, attr.value / Math.max(1, attr.maxValue)));
              const pt = pointFor(idx, ratio);
              return (
                <circle
                  key={attr.id}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.4"
                  fill="var(--accent-primary)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.1"
                />
              );
            })}
          </svg>
        </div>
      )}

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Customise Mastery Radar"
        subtitle="Adjust attribute names, self-tracked values, max scale, and colours"
      >
        <div className="space-y-3">
          {draftAttrs.map((attr, idx) => (
            <div
              key={attr.id}
              className="grid grid-cols-[1fr_70px_70px_36px_32px] items-center gap-2 rounded-xl p-2"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
            >
              <Input
                value={attr.name}
                aria-label="Attribute name"
                onChange={(e) =>
                  setDraftAttrs((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                  )
                }
                className="py-1 text-xs"
              />
              <Input
                type="number"
                min="0"
                max={attr.maxValue}
                aria-label="Attribute value"
                value={attr.value}
                onChange={(e) =>
                  setDraftAttrs((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, value: Number(e.target.value) || 0 } : a))
                  )
                }
                className="py-1 text-xs"
              />
              <Input
                type="number"
                min="1"
                aria-label="Attribute max"
                value={attr.maxValue}
                onChange={(e) =>
                  setDraftAttrs((prev) =>
                    prev.map((a, i) =>
                      i === idx ? { ...a, maxValue: Math.max(1, Number(e.target.value) || 10) } : a
                    )
                  )
                }
                className="py-1 text-xs"
              />
              <input
                type="color"
                value={attr.color}
                aria-label="Attribute colour"
                onChange={(e) =>
                  setDraftAttrs((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, color: e.target.value } : a))
                  )
                }
                className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <button
                type="button"
                aria-label={`Remove ${attr.name}`}
                onClick={() => setDraftAttrs((prev) => prev.filter((_, i) => i !== idx))}
                className="cursor-pointer rounded p-1 hover:bg-white/10"
                style={{ color: 'var(--accent-blush)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          <div className="flex gap-2 pt-1">
            <Input
              placeholder="New custom attribute (e.g. Creativity)"
              value={newAttrName}
              onChange={(e) => setNewAttrName(e.target.value)}
            />
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                if (!newAttrName.trim()) return;
                setDraftAttrs((prev) => [
                  ...prev,
                  {
                    id: createId('attr'),
                    name: newAttrName.trim(),
                    value: 5,
                    maxValue: 10,
                    color: '#B8D4E8',
                    visible: true,
                  },
                ]);
                setNewAttrName('');
              }}
            >
              Add
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                await updateProfile({ radarAttributes: draftAttrs });
                setEditing(false);
                showToast('Mastery Radar updated.', 'success');
              }}
            >
              Save Radar
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
