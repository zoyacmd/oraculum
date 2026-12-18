import { db } from '../db';
import { BUILT_IN_THEMES } from '../themes';
import { createId, nowIso } from '../seed';
import type { ThemeDefinition, ThemeTokens } from '../../types/models';

export const themeRepository = {
  async listThemes(): Promise<ThemeDefinition[]> {
    const all = await db.themes.toArray();
    if (all.length === 0) {
      await db.themes.bulkPut(BUILT_IN_THEMES);
      return [...BUILT_IN_THEMES];
    }
    return all.sort((a, b) => {
      if (a.isBuiltIn !== b.isBuiltIn) return a.isBuiltIn ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  },

  async getTheme(id: string): Promise<ThemeDefinition> {
    const found = await db.themes.get(id);
    if (found) return found;
    return BUILT_IN_THEMES[0];
  },

  async saveCustomTheme(input: {
    id?: string;
    name: string;
    description: string;
    mode: 'dark' | 'light';
    tokens: ThemeTokens;
  }): Promise<ThemeDefinition> {
    const ts = nowIso();
    const id = input.id && !BUILT_IN_THEMES.some((t) => t.id === input.id)
      ? input.id
      : createId('theme');

    const existing = await db.themes.get(id);
    const theme: ThemeDefinition = {
      id,
      name: input.name.trim(),
      description: input.description.trim() || 'Custom user-crafted atmosphere.',
      mode: input.mode,
      isBuiltIn: false,
      tokens: input.tokens,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };
    await db.themes.put(theme);
    return theme;
  },

  async deleteCustomTheme(id: string): Promise<void> {
    const found = await db.themes.get(id);
    if (!found || found.isBuiltIn) return;
    await db.themes.delete(id);
  },
};
