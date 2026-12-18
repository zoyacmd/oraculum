import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  Compass,
  Gift,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  getSpendableXp,
  guildRepository,
  isPastCurfew,
  type SideQuestTemplate,
} from '../data/repositories/guildRepository';
import type {
  AchievementItem,
  MasteryPath,
  QuestItem,
  RealmId,
  RewardItem,
  SideQuestHistoryItem,
  XpHistoryEntry,
} from '../types/models';
import { AvatarEmblem, RealmAtmosphereArt } from '../components/celestial/CelestialArt';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FieldLabel, Input, Select, Textarea } from '../components/ui/FormFields';
import { Tabs, type TabItem } from '../components/ui/Tabs';

type GuildTab = 'quests' | 'sidequests' | 'mastery' | 'rewards';

const GUILD_TABS: TabItem<GuildTab>[] = [
  { id: 'quests', label: 'Quest Board', icon: <Swords className="h-3.5 w-3.5" /> },
  { id: 'sidequests', label: 'Side Quests', icon: <Compass className="h-3.5 w-3.5" /> },
  { id: 'mastery', label: 'Character & Mastery', icon: <Shield className="h-3.5 w-3.5" /> },
  { id: 'rewards', label: 'Achievements & Vault', icon: <Award className="h-3.5 w-3.5" /> },
];

const QUEST_TYPES: QuestItem['questType'][] = [
  'daily',
  'weekly',
  'monthly',
  'academic',
  'fitness',
  'personal',
  'long-term',
  'side',
];

const SIDE_CATEGORIES = [
  'ALL',
  'Curious',
  'Creative',
  'Explorer',
  'Sanctuary',
  'Little Life',
  'Intellectual',
  'Rest & Reflection',
  'Social',
];

export function GuildPage() {
  const { profile, settings, refreshProfile } = useApp();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<GuildTab>('quests');
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [masteryPaths, setMasteryPaths] = useState<MasteryPath[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [xpHistory, setXpHistory] = useState<XpHistoryEntry[]>([]);
  const [sqHistory, setSqHistory] = useState<SideQuestHistoryItem[]>([]);

  // New Quest form
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qType, setQType] = useState<QuestItem['questType']>('daily');
  const [qPriority, setQPriority] = useState<QuestItem['priority']>('medium');
  const [qXp, setQXp] = useState('25');
  const [qEstMin, setQEstMin] = useState('20');
  const [qRealm, setQRealm] = useState<RealmId>('guild');
  const [qFilter, setQFilter] = useState<string>('ALL');

  // Side Quest Generator state
  const [sqCategory, setSqCategory] = useState('ALL');
  const [sqMaxMin, setSqMaxMin] = useState<number>(30);
  const [sqIndoorOnly, setSqIndoorOnly] = useState(false);
  const [sqIncludeSocial, setSqIncludeSocial] = useState(false);
  const [suggestedSq, setSuggestedSq] = useState<SideQuestTemplate | null>(null);

  // Mastery / Reward forms
  const [newPathName, setNewPathName] = useState('');
  const [newSkillDraft, setNewSkillDraft] = useState<Record<string, string>>({});
  const [rewTitle, setRewTitle] = useState('');
  const [rewCost, setRewCost] = useState('75');

  const loadAll = useCallback(async () => {
    const [qs, paths, achs, rews, xps, sqh] = await Promise.all([
      guildRepository.listQuests(),
      guildRepository.listMasteryPaths(),
      guildRepository.listAchievements(),
      guildRepository.listRewards(),
      guildRepository.listXpHistory(20),
      guildRepository.listSideQuestHistory(),
    ]);
    setQuests(qs);
    setMasteryPaths(paths);
    setAchievements(achs);
    setRewards(rews);
    setXpHistory(xps);
    setSqHistory(sqh);
  }, []);

  const rollSideQuest = useCallback(async () => {
    if (!settings) return;
    const picked = await guildRepository.suggestSideQuest({
      schedule: settings.schedule,
      categoryFilter: sqCategory,
      maxDurationMin: sqMaxMin,
      indoorOnly: sqIndoorOnly,
      includeSocial: sqIncludeSocial,
      excludeTemplateId: suggestedSq?.id,
    });
    setSuggestedSq(picked);
  }, [settings, sqCategory, sqMaxMin, sqIndoorOnly, sqIncludeSocial, suggestedSq?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (settings && !suggestedSq) {
      void rollSideQuest();
    }
  }, [settings, suggestedSq, rollSideQuest]);

  if (!profile || !settings) return null;

  const pastCurfew = isPastCurfew(settings.schedule);
  const spendableXp = getSpendableXp(profile);
  const visibleQuests = quests.filter((q) => qFilter === 'ALL' || q.questType === qFilter);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Watercolour Guild Banner */}
      <div
        className="stardust-overlay relative overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--border-brass)', background: 'var(--bg-surface)' }}
      >
        <img
          src="/art/scriptorium-cat.jpg"
          alt="Watercolour celestial study inside The Guild"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45"
        />
        <div className="art-banner-scrim relative z-10 flex flex-col justify-between gap-4 p-6 sm:p-7 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <AvatarEmblem avatarId={profile.avatarId} avatarDataUrl={profile.avatarDataUrl} size={64} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="arcane">Level {profile.level}</Badge>
                <Badge tone="starlight">{spendableXp} Spendable XP</Badge>
              </div>
              <h2 className="font-heading mt-1 text-2xl font-semibold sm:text-3xl">
                The Guild · {profile.name}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {profile.characterTitle} · {profile.currentXp} / {profile.xpToNextLevel} XP to Level {profile.level + 1} · Non-punitive progression
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs sm:text-right" style={{ color: 'var(--text-muted)' }}>
              Missed days never deduct XP.
            </div>
            <RealmAtmosphereArt kind="guild" className="hidden sm:block" />
          </div>
        </div>
      </div>

      <Tabs items={GUILD_TABS} active={activeTab} onChange={setActiveTab} />

      {/* QUEST BOARD TAB */}
      {activeTab === 'quests' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card variant="midnight" padding="lg" className="lg:col-span-5">
            <h3 className="font-heading text-xl font-semibold">Post a New Quest</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!qTitle.trim()) return;
                await guildRepository.addQuest({
                  title: qTitle.trim(),
                  description: qDesc.trim(),
                  questType: qType,
                  priority: qPriority,
                  timeEstimateMin: Math.max(5, Number(qEstMin) || 15),
                  difficulty: 'moderate',
                  xpReward: Math.max(5, Number(qXp) || 20),
                  notes: '',
                  recurrence: qType === 'daily' ? 'daily' : qType === 'weekly' ? 'weekly' : 'none',
                  subtasks: [],
                  linkedRealm: qRealm,
                });
                setQTitle('');
                setQDesc('');
                await loadAll();
                showToast('Quest posted to board.', 'success');
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <FieldLabel htmlFor="q-title">Quest Title</FieldLabel>
                <Input
                  id="q-title"
                  placeholder="e.g. Finish lab worksheet"
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="q-desc" hint="Optional">
                  Details
                </FieldLabel>
                <Textarea
                  id="q-desc"
                  rows={2}
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="q-type">Type</FieldLabel>
                  <Select id="q-type" value={qType} onChange={(e) => setQType(e.target.value as QuestItem['questType'])}>
                    {QUEST_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="q-prio">Priority</FieldLabel>
                  <Select id="q-prio" value={qPriority} onChange={(e) => setQPriority(e.target.value as QuestItem['priority'])}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <FieldLabel htmlFor="q-xp">XP</FieldLabel>
                  <Input id="q-xp" type="number" min="5" value={qXp} onChange={(e) => setQXp(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="q-min">Minutes</FieldLabel>
                  <Input id="q-min" type="number" min="5" value={qEstMin} onChange={(e) => setQEstMin(e.target.value)} />
                </div>
                <div>
                  <FieldLabel htmlFor="q-realm">Realm</FieldLabel>
                  <Select id="q-realm" value={qRealm} onChange={(e) => setQRealm(e.target.value as RealmId)}>
                    <option value="guild">Guild</option>
                    <option value="academy">Academy</option>
                    <option value="sanctuary">Sanctuary</option>
                    <option value="scriptorium">Scriptorium</option>
                    <option value="athenaeum">Athenaeum</option>
                    <option value="treasury">Treasury</option>
                    <option value="almanac">Almanac</option>
                  </Select>
                </div>
              </div>
              <Button type="submit" variant="primary" className="w-full" icon={<Plus className="h-4 w-4" />}>
                Add Quest
              </Button>
            </form>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-xl font-semibold">Active & Completed Quests ({visibleQuests.length})</h3>
              <Select
                aria-label="Filter quests"
                value={qFilter}
                onChange={(e) => setQFilter(e.target.value)}
                className="w-36 py-1 text-xs"
              >
                <option value="ALL">All Types</option>
                {QUEST_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>

            {visibleQuests.length === 0 ? (
              <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No quests on the board yet. Post one or accept a Side Quest!
              </p>
            ) : (
              <div className="space-y-2">
                {visibleQuests.map((quest) => (
                  <div
                    key={quest.id}
                    className="flex items-start justify-between gap-3 rounded-xl p-3"
                    style={{
                      background: 'var(--bg-input)',
                      border: quest.completed ? '1px solid var(--border-subtle)' : '1px solid var(--border-brass)',
                      opacity: quest.completed ? 0.68 : 1,
                    }}
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await guildRepository.toggleQuestComplete(quest.id);
                        await loadAll();
                        await refreshProfile();
                        if (res.xpAwarded) showToast(`Quest complete! +${quest.xpReward} XP.`, 'success');
                      }}
                      className="flex flex-1 cursor-pointer items-start gap-2.5 text-left"
                    >
                      {quest.completed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 opacity-65" />
                      )}
                      <div>
                        <div className={`text-sm font-semibold ${quest.completed ? 'line-through' : ''}`}>
                          {quest.title}
                        </div>
                        {quest.description && (
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {quest.description}
                          </div>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge>{quest.questType}</Badge>
                          <Badge tone="starlight">+{quest.xpReward} XP</Badge>
                          <Badge>{quest.timeEstimateMin} min</Badge>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete quest ${quest.title}`}
                      onClick={async () => {
                        await guildRepository.deleteQuest(quest.id);
                        await loadAll();
                      }}
                      className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* SIDE QUEST GENERATOR TAB */}
      {activeTab === 'sidequests' && (
        <div className="space-y-6">
          <Card variant="celestial" padding="lg" className="watercolor-wash-card stardust-overlay space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="arcane">Schedule & Curfew Aware</Badge>
                  {settings.schedule.curfewEnabled && (
                    <Badge tone={pastCurfew ? 'blush' : 'neutral'}>
                      {pastCurfew
                        ? `Past ${settings.schedule.curfewTime} curfew · Indoor-safe quests only`
                        : `Curfew ${settings.schedule.curfewTime}`}
                    </Badge>
                  )}
                </div>
                <h3 className="font-heading mt-1.5 text-2xl font-semibold">Side Quest Generator</h3>
              </div>
              <Button variant="primary" icon={<Sparkles className="h-4 w-4" />} onClick={rollSideQuest}>
                Surprise Me
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <Select aria-label="Side quest category" value={sqCategory} onChange={(e) => setSqCategory(e.target.value)}>
                {SIDE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
                ))}
              </Select>
              <Select aria-label="Max duration" value={String(sqMaxMin)} onChange={(e) => setSqMaxMin(Number(e.target.value))}>
                <option value="5">5 min quickies</option>
                <option value="15">Up to 15 min</option>
                <option value="30">Up to 30 min</option>
              </Select>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <input type="checkbox" checked={sqIndoorOnly} onChange={(e) => setSqIndoorOnly(e.target.checked)} />
                Indoor only
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <input type="checkbox" checked={sqIncludeSocial} onChange={(e) => setSqIncludeSocial(e.target.checked)} />
                Include optional Social
              </label>
            </div>

            {suggestedSq ? (
              <div className="rounded-xl p-5 space-y-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-brass)' }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="starlight">{suggestedSq.category}</Badge>
                  <Badge>{suggestedSq.durationMin} min</Badge>
                  <Badge>{suggestedSq.indoor ? 'Indoor-friendly' : 'Daylight Outdoor'}</Badge>
                </div>
                <h4 className="font-heading text-2xl font-bold">{suggestedSq.title}</h4>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{suggestedSq.description}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(suggestedSq, 'completed');
                      await loadAll();
                      await refreshProfile();
                      showToast(`Completed! +${suggestedSq.xpReward} XP.`, 'success');
                      await rollSideQuest();
                    }}
                  >
                    Complete Now (+{suggestedSq.xpReward} XP)
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(suggestedSq, 'accepted');
                      await loadAll();
                      showToast('Saved to Quest Board.', 'info');
                      await rollSideQuest();
                    }}
                  >
                    Accept to Quest Board
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(suggestedSq, 'skipped');
                      await loadAll();
                      await rollSideQuest();
                    }}
                  >
                    Skip (No Penalty)
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No quests match these filters right now — try widening the duration or category.
              </p>
            )}
          </Card>

          <Card variant="midnight" padding="lg">
            <h3 className="font-heading mb-3 text-lg font-semibold">Recent Side Quest Log</h3>
            {sqHistory.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No side quests acted on yet.</p>
            ) : (
              <div className="space-y-1.5">
                {sqHistory.slice(0, 10).map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg px-3 py-2 text-xs" style={{ background: 'var(--bg-input)' }}>
                    <span><strong>{item.title}</strong> · {item.category}</span>
                    <Badge tone={item.status === 'completed' ? 'starlight' : 'neutral'}>{item.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* MASTERY TREE TAB */}
      {activeTab === 'mastery' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {masteryPaths.map((path) => (
              <Card key={path.id} variant="midnight" padding="lg" className="space-y-3">
                <div>
                  <Badge tone="arcane">{path.group}</Badge>
                  <h3 className="font-heading mt-1 text-xl font-semibold">{path.name}</h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{path.description}</p>
                </div>

                <div className="space-y-2.5">
                  {path.skills.map((skill) => {
                    const pct = Math.min(100, Math.round((skill.xp / Math.max(1, skill.targetXp)) * 100));
                    return (
                      <div key={skill.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{skill.name}</span>
                          <div className="flex items-center gap-2">
                            <span style={{ color: 'var(--text-muted)' }}>{skill.xp} / {skill.targetXp} XP</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await guildRepository.practiceMasterySkill(path.id, skill.id, 10);
                                await loadAll();
                                await refreshProfile();
                                showToast(`+${10} XP in ${skill.name}.`, 'success');
                              }}
                              className="cursor-pointer rounded px-2 py-0.5 text-[11px] font-semibold"
                              style={{ background: 'rgba(240, 222, 138, 0.14)', color: 'var(--accent-primary)' }}
                            >
                              +10 XP
                            </button>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--accent-arcane)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const name = newSkillDraft[path.id]?.trim();
                    if (!name) return;
                    await guildRepository.addSkillToPath(path.id, name);
                    setNewSkillDraft((prev) => ({ ...prev, [path.id]: '' }));
                    await loadAll();
                  }}
                  className="flex gap-2 pt-2"
                >
                  <Input
                    placeholder="Add skill..."
                    value={newSkillDraft[path.id] ?? ''}
                    onChange={(e) => setNewSkillDraft((prev) => ({ ...prev, [path.id]: e.target.value }))}
                    className="py-1 text-xs"
                  />
                  <Button type="submit" size="sm" variant="secondary">Add</Button>
                </form>
              </Card>
            ))}
          </div>

          <Card variant="midnight" padding="lg">
            <h3 className="font-heading mb-3 text-lg font-semibold">Create Custom Mastery Path</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newPathName.trim()) return;
                await guildRepository.addMasteryPath(newPathName, 'Custom personal skill path');
                setNewPathName('');
                await loadAll();
                showToast('Custom mastery path added.', 'success');
              }}
              className="flex max-w-md gap-2"
            >
              <Input placeholder="Path name (e.g. Music or Languages)" value={newPathName} onChange={(e) => setNewPathName(e.target.value)} />
              <Button type="submit" variant="primary">Create</Button>
            </form>
          </Card>
        </div>
      )}

      {/* ACHIEVEMENTS & REWARD VAULT TAB */}
      {activeTab === 'rewards' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card variant="midnight" padding="lg" className="space-y-3 lg:col-span-6">
            <h3 className="font-heading text-xl font-semibold">Achievement Hall</h3>
            <div className="space-y-2">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-start justify-between gap-2 rounded-xl p-3"
                  style={{
                    background: 'var(--bg-input)',
                    border: ach.unlocked ? '1px solid var(--border-brass)' : '1px solid var(--border-subtle)',
                    opacity: ach.unlocked ? 1 : 0.72,
                  }}
                >
                  <div>
                    <div className="text-sm font-semibold">{ach.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{ach.description}</div>
                  </div>
                  <Badge tone={ach.unlocked ? 'starlight' : 'neutral'}>
                    {ach.unlocked ? 'Unlocked' : `+${ach.xpBonus} XP`}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-xl font-semibold">Reward Vault</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Available spendable XP: <strong>{spendableXp}</strong> (redeeming never lowers your Level).
                </p>
              </div>
              <Gift className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!rewTitle.trim()) return;
                await guildRepository.addReward(rewTitle, 'Personal treat', Number(rewCost) || 50);
                setRewTitle('');
                await loadAll();
              }}
              className="flex gap-2"
            >
              <Input placeholder="New reward..." value={rewTitle} onChange={(e) => setRewTitle(e.target.value)} />
              <Input type="number" min="10" className="w-24" value={rewCost} onChange={(e) => setRewCost(e.target.value)} />
              <Button type="submit" variant="secondary">Add</Button>
            </form>

            <div className="space-y-2">
              {rewards.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl p-3" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div className="text-sm font-semibold">{r.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Cost: {r.xpCost} XP · Redeemed {r.redeemedCount}×
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={spendableXp < r.xpCost}
                      onClick={async () => {
                        const res = await guildRepository.redeemReward(r.id);
                        await loadAll();
                        await refreshProfile();
                        showToast(res.message, res.ok ? 'success' : 'info');
                      }}
                    >
                      Redeem
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await guildRepository.deleteReward(r.id);
                        await loadAll();
                      }}
                      className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <h4 className="mb-2 text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                Recent XP Log
              </h4>
              <div className="max-h-40 space-y-1 overflow-y-auto text-xs">
                {xpHistory.map((x) => (
                  <div key={x.id} className="flex justify-between">
                    <span className="truncate">{x.source}</span>
                    <span style={{ color: 'var(--accent-primary)' }}>+{x.amount} XP</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
