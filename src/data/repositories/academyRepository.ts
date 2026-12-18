import { db } from '../db';
import { createId, nowIso } from '../seed';
import { guildRepository } from './guildRepository';
import type {
  AcademicDeadline,
  CertificateItem,
  ProjectItem,
  StudySession,
  StudySubject,
} from '../../types/models';

export const academyRepository = {
  async listSubjects(): Promise<StudySubject[]> {
    return db.studySubjects.toArray();
  },

  async addSubject(input: Omit<StudySubject, 'id' | 'createdAt' | 'updatedAt'>): Promise<StudySubject> {
    const ts = nowIso();
    const record: StudySubject = { ...input, id: createId('subj'), createdAt: ts, updatedAt: ts };
    await db.studySubjects.put(record);
    return record;
  },

  async updateSubject(id: string, patch: Partial<StudySubject>): Promise<void> {
    await db.studySubjects.update(id, { ...patch, updatedAt: nowIso() });
  },

  async deleteSubject(id: string): Promise<void> {
    await db.studySubjects.delete(id);
  },

  async listSessions(): Promise<StudySession[]> {
    const rows = await db.studySessions.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  async addStudySession(
    input: Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ session: StudySession; xpAwarded: boolean }> {
    const ts = nowIso();
    const session: StudySession = {
      ...input,
      durationMin: Math.max(1, Math.round(input.durationMin)),
      id: createId('study'),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.studySessions.put(session);

    const xpAmount = Math.min(60, Math.max(10, Math.round(session.durationMin * 0.8)));
    const res = await guildRepository.awardXp({
      amount: xpAmount,
      source: `Study: ${session.subjectName}`,
      realm: 'academy',
      note: `${session.durationMin} min (${session.sessionType})`,
      dedupeKey: `study:${session.id}`,
    });

    const totalSessions = await db.studySessions.count();
    if (totalSessions >= 5) {
      await guildRepository.unlockAchievement('five-study-sessions');
    }

    return { session, xpAwarded: res.awarded };
  },

  async deleteStudySession(id: string): Promise<void> {
    await db.studySessions.delete(id);
  },

  async listDeadlines(): Promise<AcademicDeadline[]> {
    const rows = await db.academicDeadlines.toArray();
    return rows.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  },

  async addDeadline(
    input: Omit<AcademicDeadline, 'id' | 'createdAt' | 'updatedAt' | 'completed'>
  ): Promise<AcademicDeadline> {
    const ts = nowIso();
    const record: AcademicDeadline = {
      ...input,
      id: createId('dl'),
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.academicDeadlines.put(record);
    return record;
  },

  async toggleDeadline(id: string): Promise<void> {
    const existing = await db.academicDeadlines.get(id);
    if (!existing) return;
    const completed = !existing.completed;
    await db.academicDeadlines.update(id, { completed, updatedAt: nowIso() });
    if (completed) {
      await guildRepository.awardXp({
        amount: 25,
        source: `Academic Milestone: ${existing.title}`,
        realm: 'academy',
        note: existing.kind,
        dedupeKey: `deadline:${existing.id}`,
      });
    }
  },

  async updateDeadline(id: string, patch: Partial<AcademicDeadline>): Promise<void> {
    await db.academicDeadlines.update(id, { ...patch, updatedAt: nowIso() });
  },

  async deleteDeadline(id: string): Promise<void> {
    await db.academicDeadlines.delete(id);
  },

  async listProjects(): Promise<ProjectItem[]> {
    const rows = await db.projects.toArray();
    return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async addProject(input: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectItem> {
    const ts = nowIso();
    const record: ProjectItem = { ...input, id: createId('proj'), createdAt: ts, updatedAt: ts };
    await db.projects.put(record);
    return record;
  },

  async updateProject(id: string, patch: Partial<ProjectItem>): Promise<void> {
    const existing = await db.projects.get(id);
    if (!existing) return;
    await db.projects.put({ ...existing, ...patch, updatedAt: nowIso() });
    if (patch.status === 'completed') {
      await guildRepository.unlockAchievement('first-project');
    }
  },

  async deleteProject(id: string): Promise<void> {
    await db.projects.delete(id);
  },

  async listCertificates(): Promise<CertificateItem[]> {
    const rows = await db.certificates.toArray();
    return rows.sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  },

  async addCertificate(input: Omit<CertificateItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<CertificateItem> {
    const ts = nowIso();
    const record: CertificateItem = { ...input, id: createId('cert'), createdAt: ts, updatedAt: ts };
    await db.certificates.put(record);
    return record;
  },

  async updateCertificate(id: string, patch: Partial<CertificateItem>): Promise<void> {
    await db.certificates.update(id, { ...patch, updatedAt: nowIso() });
  },

  async deleteCertificate(id: string): Promise<void> {
    await db.certificates.delete(id);
  },
};
