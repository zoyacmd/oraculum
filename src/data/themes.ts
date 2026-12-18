import type { ThemeDefinition, UserSettings } from '../types/models';

const NOW_ISO = '2026-01-01T00:00:00.000Z';

export const BUILT_IN_THEMES: ThemeDefinition[] = [
  {
    id: 'midnight-tavern',
    name: 'Midnight Celestial Tavern',
    description:
      'Cosmic navy skies, muted lavender washes, powder-blue mist, and restrained pale starlight.',
    mode: 'dark',
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    tokens: {
      bgCanvas: '#070B18',
      bgSurface: '#101830',
      bgSurfaceElevated: '#182447',
      bgInput: '#0B1124',
      bgTavern: '#3D2E27',
      bgParchment: '#F1EAD9',
      textPrimary: '#EAEFF8',
      textSecondary: '#C2D9EB',
      textMuted: '#8FA5CA',
      textOnParchment: '#241D18',
      textOnAccent: '#070B18',
      accentPrimary: '#E2C887',
      accentArcane: '#9B86CF',
      accentBlush: '#D4A5B5',
      borderSubtle: 'rgba(184, 212, 232, 0.17)',
      borderBrass: 'rgba(226, 200, 135, 0.30)',
    },
  },
  {
    id: 'obsidian-storybook',
    name: 'Obsidian Storybook',
    description: 'Velvet-black midnight skies, antique gold filigree, and dusty violet mist.',
    mode: 'dark',
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    tokens: {
      bgCanvas: '#05070F',
      bgSurface: '#0E1324',
      bgSurfaceElevated: '#171F3A',
      bgInput: '#090C18',
      bgTavern: '#352924',
      bgParchment: '#F2EBDC',
      textPrimary: '#EDEFF7',
      textSecondary: '#C6D4EC',
      textMuted: '#8D9BBC',
      textOnParchment: '#221B17',
      textOnAccent: '#05070F',
      accentPrimary: '#E5CA84',
      accentArcane: '#A38CD9',
      accentBlush: '#D9A7B8',
      borderSubtle: 'rgba(198, 212, 236, 0.16)',
      borderBrass: 'rgba(229, 202, 132, 0.34)',
    },
  },
  {
    id: 'celestial-watercolour',
    name: 'Celestial Watercolour',
    description:
      'Dreamy galaxy blue, soft powder-blue washes, dusty rose & luminous muted lavender.',
    mode: 'dark',
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    tokens: {
      bgCanvas: '#111830',
      bgSurface: '#1A2648',
      bgSurfaceElevated: '#24345E',
      bgInput: '#141E3B',
      bgTavern: '#42353B',
      bgParchment: '#F3ECE0',
      textPrimary: '#EAEFF7',
      textSecondary: '#B8D4E8',
      textMuted: '#98AAD0',
      textOnParchment: '#2B2226',
      textOnAccent: '#111830',
      accentPrimary: '#A994DE',
      accentArcane: '#B8D4E8',
      accentBlush: '#DFB0C0',
      borderSubtle: 'rgba(184, 212, 232, 0.18)',
      borderBrass: 'rgba(169, 148, 222, 0.34)',
    },
  },
  {
    id: 'moonlit-parchment',
    name: 'Moonlit Parchment',
    description: 'Warm sunlit vellum & scholar’s ink for calm daytime reading and writing.',
    mode: 'light',
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    tokens: {
      bgCanvas: '#EFE8D8',
      bgSurface: '#E8DFC9',
      bgSurfaceElevated: '#F6F1E4',
      bgInput: '#F9F5EB',
      bgTavern: '#5B4539',
      bgParchment: '#FAF6EC',
      textPrimary: '#241D18',
      textSecondary: '#3E332B',
      textMuted: '#6D5E52',
      textOnParchment: '#241D18',
      textOnAccent: '#FAF6EC',
      accentPrimary: '#8E6D3B',
      accentArcane: '#6E56A8',
      accentBlush: '#B37380',
      borderSubtle: 'rgba(73, 56, 47, 0.18)',
      borderBrass: 'rgba(142, 109, 59, 0.36)',
    },
  },
  {
    id: 'astral-conservatory',
    name: 'Astral Conservatory',
    description: 'Deep observatory teal-indigo paired with frosty silver & soft starlight.',
    mode: 'dark',
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    tokens: {
      bgCanvas: '#0D1724',
      bgSurface: '#142638',
      bgSurfaceElevated: '#1C354C',
      bgInput: '#101E2E',
      bgTavern: '#3D3532',
      bgParchment: '#E6E2D6',
      textPrimary: '#EAF0F6',
      textSecondary: '#C8DDEB',
      textMuted: '#8CA8BF',
      textOnParchment: '#221E1A',
      textOnAccent: '#0D1724',
      accentPrimary: '#F0DE8A',
      accentArcane: '#9C87D6',
      accentBlush: '#D8A7B8',
      borderSubtle: 'rgba(200, 221, 235, 0.16)',
      borderBrass: 'rgba(240, 222, 138, 0.28)',
    },
  },
];

const FONT_SCALE_MAP: Record<UserSettings['fontScale'], string> = {
  sm: '0.9375',
  md: '1',
  lg: '1.0625',
};

export function applyThemeToDocument(
  theme: ThemeDefinition,
  settings: Pick<UserSettings, 'reducedMotion' | 'fontScale'>
): void {
  const root = document.documentElement;
  const { tokens } = theme;

  root.style.setProperty('--bg-canvas', tokens.bgCanvas);
  root.style.setProperty('--bg-surface', tokens.bgSurface);
  root.style.setProperty('--bg-surface-elevated', tokens.bgSurfaceElevated);
  root.style.setProperty('--bg-input', tokens.bgInput);
  root.style.setProperty('--bg-tavern', tokens.bgTavern);
  root.style.setProperty('--bg-parchment', tokens.bgParchment);

  root.style.setProperty('--text-primary', tokens.textPrimary);
  root.style.setProperty('--text-secondary', tokens.textSecondary);
  root.style.setProperty('--text-muted', tokens.textMuted);
  root.style.setProperty('--text-on-parchment', tokens.textOnParchment);
  root.style.setProperty('--text-on-accent', tokens.textOnAccent);

  root.style.setProperty('--accent-primary', tokens.accentPrimary);
  root.style.setProperty('--accent-arcane', tokens.accentArcane);
  root.style.setProperty('--accent-blush', tokens.accentBlush);

  root.style.setProperty('--border-subtle', tokens.borderSubtle);
  root.style.setProperty('--border-brass', tokens.borderBrass);
  root.style.setProperty('--font-scale', FONT_SCALE_MAP[settings.fontScale] ?? '1');

  // Unified semantic surface, shadow, glow & chart tokens derived from the active theme
  root.style.setProperty('--surface-card', tokens.bgSurface);
  root.style.setProperty('--surface-elevated', tokens.bgSurfaceElevated);
  root.style.setProperty(
    '--surface-tint',
    `color-mix(in srgb, ${tokens.bgSurfaceElevated} 84%, ${tokens.accentArcane} 16%)`
  );
  root.style.setProperty(
    '--surface-accent-soft',
    `color-mix(in srgb, ${tokens.accentPrimary} 14%, transparent)`
  );
  root.style.setProperty(
    '--surface-arcane-soft',
    `color-mix(in srgb, ${tokens.accentArcane} 16%, transparent)`
  );
  root.style.setProperty(
    '--surface-blush-soft',
    `color-mix(in srgb, ${tokens.accentBlush} 16%, transparent)`
  );
  root.style.setProperty(
    '--glow-accent',
    `color-mix(in srgb, ${tokens.accentPrimary} 26%, transparent)`
  );
  root.style.setProperty(
    '--glow-arcane',
    `color-mix(in srgb, ${tokens.accentArcane} 28%, transparent)`
  );
  root.style.setProperty(
    '--chart-fill',
    `color-mix(in srgb, ${tokens.accentArcane} 34%, transparent)`
  );
  root.style.setProperty(
    '--chart-fill-2',
    `color-mix(in srgb, ${tokens.accentPrimary} 24%, transparent)`
  );
  root.style.setProperty('--chart-stroke', tokens.accentPrimary);
  root.style.setProperty('--chart-grid', tokens.borderSubtle);

  if (theme.mode === 'light') {
    root.style.setProperty(
      '--shadow-card',
      '0 10px 26px -12px rgba(36, 29, 24, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.55)'
    );
    root.style.setProperty(
      '--wash-lavender',
      `color-mix(in srgb, ${tokens.accentArcane} 11%, transparent)`
    );
    root.style.setProperty(
      '--wash-pink',
      `color-mix(in srgb, ${tokens.accentBlush} 11%, transparent)`
    );
    root.style.setProperty(
      '--wash-powder',
      `color-mix(in srgb, ${tokens.textSecondary} 9%, transparent)`
    );
    root.style.setProperty(
      '--wash-gold',
      `color-mix(in srgb, ${tokens.accentPrimary} 10%, transparent)`
    );
  } else {
    root.style.setProperty(
      '--shadow-card',
      '0 14px 36px -14px rgba(3, 6, 18, 0.65), inset 0 1px 0 rgba(226, 234, 248, 0.08)'
    );
    root.style.setProperty(
      '--wash-lavender',
      `color-mix(in srgb, ${tokens.accentArcane} 17%, transparent)`
    );
    root.style.setProperty(
      '--wash-pink',
      `color-mix(in srgb, ${tokens.accentBlush} 14%, transparent)`
    );
    root.style.setProperty(
      '--wash-powder',
      `color-mix(in srgb, ${tokens.textSecondary} 14%, transparent)`
    );
    root.style.setProperty(
      '--wash-gold',
      `color-mix(in srgb, ${tokens.accentPrimary} 11%, transparent)`
    );
  }

  root.setAttribute('data-theme-mode', theme.mode);
  root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
}
