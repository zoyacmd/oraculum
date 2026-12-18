import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { academyRepository } from '../data/repositories/academyRepository';
import { getLocalDateKey } from '../data/treasuryCalculations';
import type {
  AcademicDeadline,
  CertificateItem,
  ProjectItem,
  StudySubject,
} from '../types/models';
import { RealmAtmosphereArt } from '../components/celestial/CelestialArt';
import { StudyTimerPanel } from '../components/academy/StudyTimerPanel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/FormFields';
import { Tabs, type TabItem } from '../components/ui/Tabs';

type AcademyTab = 'timer' | 'subjects' | 'projects';

const TABS: TabItem<AcademyTab>[] = [
  { id: 'timer', label: 'Study Timer & Log', icon: <Clock className="h-3.5 w-3.5" /> },
  { id: 'subjects', label: 'Subjects & Deadlines', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'projects', label: 'Projects & Certificates', icon: <FolderKanban className="h-3.5 w-3.5" /> },
];

export function AcademyPage() {
  const { refreshProfile } = useApp();
  const { showToast } = useToast();
  const todayKey = getLocalDateKey();

  const [activeTab, setActiveTab] = useState<AcademyTab>('timer');
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [deadlines, setDeadlines] = useState<AcademicDeadline[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);

  // Subjects & Deadlines forms
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [dlTitle, setDlTitle] = useState('');
  const [dlKind, setDlKind] = useState<AcademicDeadline['kind']>('assignment');
  const [dlDate, setDlDate] = useState(todayKey);

  // Projects & Certificates forms
  const [academySearch, setAcademySearch] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projMilestoneDraft, setProjMilestoneDraft] = useState<Record<string, string>>({});
  const [certTitle, setCertTitle] = useState('');
  const [certProvider, setCertProvider] = useState('');
  const [certDate, setCertDate] = useState(todayKey);

  const normQ = academySearch.trim().toLowerCase();
  const filteredSubjects = useMemo(
    () => subjects.filter((s) => !normQ || `${s.name} ${s.code}`.toLowerCase().includes(normQ)),
    [subjects, normQ]
  );
  const filteredDeadlines = useMemo(
    () => deadlines.filter((d) => !normQ || `${d.title} ${d.kind} ${d.dueAt}`.toLowerCase().includes(normQ)),
    [deadlines, normQ]
  );
  const filteredProjects = useMemo(
    () => projects.filter((p) => !normQ || `${p.title} ${p.description} ${p.status}`.toLowerCase().includes(normQ)),
    [projects, normQ]
  );
  const filteredCerts = useMemo(
    () => certificates.filter((c) => !normQ || `${c.title} ${c.provider}`.toLowerCase().includes(normQ)),
    [certificates, normQ]
  );

  const loadAll = useCallback(async () => {
    const [sb, dl, pr, ct] = await Promise.all([
      academyRepository.listSubjects(),
      academyRepository.listDeadlines(),
      academyRepository.listProjects(),
      academyRepository.listCertificates(),
    ]);
    setSubjects(sb);
    setDeadlines(dl);
    setProjects(pr);
    setCertificates(ct);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <div className="animate-fade-in space-y-6">
      <div
        className="watercolor-wash-hero watercolor-paper stardust-overlay rounded-2xl border p-6 sm:p-7"
        style={{ borderColor: 'var(--border-brass)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="arcane">Study & Career</Badge>
            <h2 className="font-heading mt-1.5 text-2xl font-semibold sm:text-3xl">The Academy</h2>
            <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Run Pomodoro, stopwatch, or custom study timers, log sessions by subject, track exams and deadlines, and manage multi-milestone projects and certificates.
            </p>
          </div>
          <RealmAtmosphereArt kind="academy" className="hidden sm:block" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={TABS} active={activeTab} onChange={setActiveTab} />
        {activeTab !== 'timer' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 opacity-55" />
            <Input
              placeholder="Search subjects, exams, projects..."
              value={academySearch}
              onChange={(e) => setAcademySearch(e.target.value)}
              className="pl-8 text-xs"
            />
          </div>
        )}
      </div>

      {/* TIMER & STUDY LOG TAB */}
      {activeTab === 'timer' && <StudyTimerPanel contextLabel="Academy Focus Timer" onSessionsChanged={loadAll} />}

      {/* SUBJECTS & DEADLINES TAB */}
      {activeTab === 'subjects' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="midnight" padding="lg" className="space-y-4">
            <h3 className="font-heading text-xl font-semibold">Subjects ({subjects.length})</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!subjName.trim()) return;
                await academyRepository.addSubject({
                  name: subjName.trim(),
                  code: subjCode.trim(),
                  priority: 'medium',
                  topics: [],
                  notes: '',
                  color: '#9B86CF',
                });
                setSubjName('');
                setSubjCode('');
                await loadAll();
                showToast('Subject added.', 'success');
              }}
              className="flex gap-2"
            >
              <Input placeholder="Subject name" value={subjName} onChange={(e) => setSubjName(e.target.value)} required />
              <Input placeholder="Code" className="w-28" value={subjCode} onChange={(e) => setSubjCode(e.target.value)} />
              <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>Add</Button>
            </form>
            <div className="space-y-2">
              {filteredSubjects.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--bg-input)' }}>
                  <span><strong>{s.name}</strong> {s.code ? `(${s.code})` : ''}</span>
                  <button type="button" onClick={async () => { await academyRepository.deleteSubject(s.id); await loadAll(); }} className="cursor-pointer" style={{ color: 'var(--accent-blush)' }} aria-label={`Delete ${s.name}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-4">
            <h3 className="font-heading text-xl font-semibold">Exams & Deadlines ({deadlines.length})</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!dlTitle.trim()) return;
                await academyRepository.addDeadline({
                  title: dlTitle.trim(),
                  kind: dlKind,
                  dueAt: dlDate,
                  notes: '',
                });
                setDlTitle('');
                await loadAll();
                showToast('Academic deadline added.', 'success');
              }}
              className="grid gap-2 sm:grid-cols-4"
            >
              <Input placeholder="Exam / assignment..." value={dlTitle} onChange={(e) => setDlTitle(e.target.value)} required className="sm:col-span-2" />
              <Select value={dlKind} onChange={(e) => setDlKind(e.target.value as AcademicDeadline['kind'])}>
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
                <option value="submission">Submission</option>
                <option value="research">Research</option>
              </Select>
              <div className="flex gap-2">
                <Input type="date" value={dlDate} onChange={(e) => setDlDate(e.target.value)} />
                <Button type="submit" variant="primary">Add</Button>
              </div>
            </form>
            <div className="space-y-2">
              {filteredDeadlines.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--bg-input)' }}>
                  <button
                    type="button"
                    onClick={async () => {
                      await academyRepository.toggleDeadline(d.id);
                      await loadAll();
                      await refreshProfile();
                    }}
                    className="flex flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    {d.completed ? <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} /> : <Circle className="h-4 w-4 opacity-50" />}
                    <span className={d.completed ? 'line-through opacity-60' : ''}>{d.title}</span>
                  </button>
                  <div className="flex items-center gap-2 text-xs">
                    <Badge>{d.kind}</Badge>
                    <span style={{ color: 'var(--text-muted)' }}>{d.dueAt}</span>
                    <button type="button" onClick={async () => { await academyRepository.deleteDeadline(d.id); await loadAll(); }} className="cursor-pointer" style={{ color: 'var(--accent-blush)' }} aria-label={`Delete ${d.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* PROJECTS & CERTIFICATES TAB */}
      {activeTab === 'projects' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="midnight" padding="lg" className="space-y-4">
            <h3 className="font-heading text-xl font-semibold">Projects ({projects.length})</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!projTitle.trim()) return;
                await academyRepository.addProject({
                  title: projTitle.trim(),
                  description: '',
                  status: 'active',
                  priority: 'medium',
                  milestones: [],
                  deliverables: [],
                  resources: [],
                  notes: '',
                });
                setProjTitle('');
                await loadAll();
              }}
              className="flex gap-2"
            >
              <Input placeholder="New project title..." value={projTitle} onChange={(e) => setProjTitle(e.target.value)} required />
              <Button type="submit" variant="primary">Create</Button>
            </form>

            <div className="space-y-3">
              {filteredProjects.map((proj) => {
                const doneCount = proj.milestones.filter((m) => m.done).length;
                return (
                  <div key={proj.id} className="rounded-xl p-3.5 space-y-2" style={{ background: 'var(--bg-input)' }}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{proj.title}</span>
                      <div className="flex items-center gap-2">
                        <Badge tone={proj.status === 'completed' ? 'starlight' : 'neutral'}>{proj.status}</Badge>
                        {proj.status !== 'completed' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              await academyRepository.updateProject(proj.id, { status: 'completed' });
                              await loadAll();
                              await refreshProfile();
                              showToast('Project completed!', 'success');
                            }}
                          >
                            Complete
                          </Button>
                        )}
                        <button type="button" onClick={async () => { await academyRepository.deleteProject(proj.id); await loadAll(); }} className="cursor-pointer" style={{ color: 'var(--accent-blush)' }} aria-label={`Delete ${proj.title}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {doneCount} / {proj.milestones.length} milestones
                    </div>
                    {proj.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={async () => {
                          await academyRepository.updateProject(proj.id, {
                            milestones: proj.milestones.map((m) => (m.id === ms.id ? { ...m, done: !m.done } : m)),
                          });
                          await loadAll();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 text-left text-xs"
                      >
                        {ms.done ? <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} /> : <Circle className="h-3.5 w-3.5 opacity-50" />}
                        <span className={ms.done ? 'line-through opacity-60' : ''}>{ms.title}</span>
                      </button>
                    ))}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const mTitle = projMilestoneDraft[proj.id]?.trim();
                        if (!mTitle) return;
                        await academyRepository.updateProject(proj.id, {
                          milestones: [...proj.milestones, { id: `${Date.now()}`, title: mTitle, done: false }],
                        });
                        setProjMilestoneDraft((p) => ({ ...p, [proj.id]: '' }));
                        await loadAll();
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <Input
                        placeholder="Add milestone..."
                        value={projMilestoneDraft[proj.id] ?? ''}
                        onChange={(e) => setProjMilestoneDraft((p) => ({ ...p, [proj.id]: e.target.value }))}
                        className="py-1 text-xs"
                      />
                      <Button type="submit" size="sm" variant="secondary">Add</Button>
                    </form>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="font-heading text-xl font-semibold">Certificates & Learning ({certificates.length})</h3>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!certTitle.trim()) return;
                await academyRepository.addCertificate({
                  title: certTitle.trim(),
                  provider: certProvider.trim() || 'Self-study',
                  completedDate: certDate,
                  skills: [],
                  resourceUrl: '',
                  notes: '',
                });
                setCertTitle('');
                setCertProvider('');
                await loadAll();
              }}
              className="grid gap-2 sm:grid-cols-3"
            >
              <Input placeholder="Course / certificate" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} required />
              <Input placeholder="Provider" value={certProvider} onChange={(e) => setCertProvider(e.target.value)} />
              <div className="flex gap-2">
                <Input type="date" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
                <Button type="submit" variant="primary">Add</Button>
              </div>
            </form>
            <div className="space-y-2">
              {filteredCerts.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl px-3 py-2 text-xs" style={{ background: 'var(--bg-input)' }}>
                  <div>
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{c.provider} · {c.completedDate}</div>
                  </div>
                  <button type="button" onClick={async () => { await academyRepository.deleteCertificate(c.id); await loadAll(); }} className="cursor-pointer" style={{ color: 'var(--accent-blush)' }} aria-label={`Delete ${c.title}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
