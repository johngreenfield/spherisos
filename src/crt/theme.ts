import type { ThemeDefinition } from '../types/shell';

export const THEMES: Record<string, ThemeDefinition> = {
  amber: {
    id: 'amber',
    name: 'Amber CRT',
    description: 'Classic warm monochrome amber phosphor display',
    promptColor: '#ffcc00',
    textColor: '#ffb000',
    glowColor: 'rgba(255, 176, 0, 0.45)',
    backgroundColor: '#0c0800',
  },
  green: {
    id: 'green',
    name: 'Green Matrix',
    description: 'Vintage P1 green phosphor CRT monitor',
    promptColor: '#55ff55',
    textColor: '#33ff33',
    glowColor: 'rgba(51, 255, 51, 0.45)',
    backgroundColor: '#030d04',
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Vibrant neon cyan and hot pink synthwave terminal',
    promptColor: '#ff007f',
    textColor: '#00f0ff',
    glowColor: 'rgba(0, 240, 255, 0.4)',
    backgroundColor: '#060914',
  },
  linux: {
    id: 'linux',
    name: 'Ubuntu Linux',
    description: 'Classic purple server console aesthetic',
    promptColor: '#5ec4ff',
    textColor: '#f0f0f0',
    glowColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: '#220518',
  },
  monochrome: {
    id: 'monochrome',
    name: 'White Phosphor',
    description: 'High-contrast paper monochrome terminal',
    promptColor: '#ffffff',
    textColor: '#e0e0e0',
    glowColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: '#0a0a0a',
  },
  c64: {
    id: 'c64',
    name: 'Commodore 64',
    description: 'Classic blue on indigo 8-bit home computer palette',
    promptColor: '#7869c4',
    textColor: '#a49aff',
    glowColor: 'rgba(164, 154, 255, 0.35)',
    backgroundColor: '#403285',
  },
};

class ThemeManager {
  private currentTheme: string = 'amber';

  constructor() {
    this.init();
  }

  private init() {
    const saved = localStorage.getItem('nexus_theme');
    if (saved && THEMES[saved]) {
      this.setTheme(saved, false);
    } else {
      this.setTheme('amber', false);
    }
  }

  getTheme(): string {
    return this.currentTheme;
  }

  getAllThemes(): ThemeDefinition[] {
    return Object.values(THEMES);
  }

  setTheme(themeId: string, persist = true): boolean {
    const target = THEMES[themeId.toLowerCase()];
    if (!target) return false;

    // Remove existing theme classes
    for (const id of Object.keys(THEMES)) {
      document.body.classList.remove(`theme-${id}`);
    }

    if (target.id !== 'amber') {
      document.body.classList.add(`theme-${target.id}`);
    }

    this.currentTheme = target.id;
    if (persist) {
      localStorage.setItem('nexus_theme', target.id);
    }
    return true;
  }
}

export const themeManager = new ThemeManager();
