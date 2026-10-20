/**
 * NexusOS Shell Command History
 * Supports persistent session history and standard Unix Up/Down arrow navigation.
 */

const HISTORY_STORAGE_KEY = 'nexus_shell_history';
const MAX_HISTORY = 100;

export class CommandHistory {
  private entries: string[] = [];
  private cursor: number = 0;
  private tempDraft: string = '';

  constructor() {
    this.load();
  }

  private load() {
    try {
      const saved = sessionStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        this.entries = JSON.parse(saved);
        this.cursor = this.entries.length;
      }
    } catch {
      this.entries = [];
      this.cursor = 0;
    }
  }

  private save() {
    try {
      sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(this.entries.slice(-MAX_HISTORY)));
    } catch {
      // ignore
    }
  }

  push(command: string) {
    const trimmed = command.trim();
    if (!trimmed) return;

    // Don't duplicate if identical to immediate previous
    if (this.entries.length === 0 || this.entries[this.entries.length - 1] !== trimmed) {
      this.entries.push(trimmed);
      this.save();
    }
    this.cursor = this.entries.length;
    this.tempDraft = '';
  }

  getPrevious(currentValue: string): string | null {
    if (this.entries.length === 0) return null;

    if (this.cursor === this.entries.length) {
      this.tempDraft = currentValue;
    }

    if (this.cursor > 0) {
      this.cursor--;
      return this.entries[this.cursor];
    }

    return this.entries[0];
  }

  getNext(): string | null {
    if (this.entries.length === 0) return null;

    if (this.cursor < this.entries.length - 1) {
      this.cursor++;
      return this.entries[this.cursor];
    } else if (this.cursor === this.entries.length - 1) {
      this.cursor = this.entries.length;
      return this.tempDraft;
    }

    return null;
  }

  resetCursor() {
    this.cursor = this.entries.length;
    this.tempDraft = '';
  }
}
