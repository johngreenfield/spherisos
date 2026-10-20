/**
 * NexusOS Main Terminal Engine
 * Coordinates DOM rendering, keyboard navigation, VFS state, command execution, and CRT effects.
 */

import { sound } from '../audio/sound';
import { stopEasterEggs } from '../commands/easter-eggs';
import { commandRegistry } from '../commands/registry';
import { executeScript } from '../commands/run';
import type { CommandContext, PrintOptions } from '../types/shell';
import { HOME_DIR } from '../vfs/path';
import { vfs } from '../vfs/vfs';
import { autocomplete } from './autocomplete';
import { CommandHistory } from './history';
import { parseCommandLine } from './parser';

export class Terminal {
  private container: HTMLElement;
  private outputEl: HTMLElement;
  private inputLineEl: HTMLElement;
  private promptEl: HTMLElement;
  private cmdLineEl: HTMLInputElement;
  private history: CommandHistory;
  private cwd: string = HOME_DIR;
  private isExecuting: boolean = false;
  private isBooting: boolean = true;
  private bootAborted: boolean = false;

  constructor(containerId: string) {
    const el = document.getElementById(containerId);
    if (!el) throw new Error(`Container #${containerId} not found`);
    this.container = el;

    this.container.innerHTML = `
      <output></output>
      <div id="input-line" class="input-line hidden">
        <span class="prompt">$</span>
        <div class="cmdline-wrapper">
          <input id="cmdline" class="cmdline" spellcheck="false" autocomplete="off" autofocus />
        </div>
      </div>
    `;

    this.outputEl = this.container.querySelector('output')!;
    this.inputLineEl = this.container.querySelector('#input-line')!;
    this.promptEl = this.container.querySelector('.prompt')!;
    this.cmdLineEl = this.container.querySelector('#cmdline')!;
    this.history = new CommandHistory();

    this.bindEvents();
    this.updatePrompt();
  }

  private updatePrompt() {
    let displayCwd = this.cwd;
    if (displayCwd === HOME_DIR) {
      displayCwd = '~';
    } else if (displayCwd.startsWith(HOME_DIR + '/')) {
      displayCwd = '~' + displayCwd.slice(HOME_DIR.length);
    }
    this.promptEl.textContent = `john@johngreenfield.dev:${displayCwd}$ `;
  }

  private bindEvents() {
    // Focus command input on click anywhere
    window.addEventListener('click', (e) => {
      // Don't steal focus if clicking modal or selecting text
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      const target = e.target as HTMLElement;
      if (target.closest('.modal')) return;

      this.cmdLineEl.focus();
    });

    // Handle delegated clicks on output elements (files, folders, commands)
    this.outputEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;

      // Click command button
      if (target.classList.contains('click-cmd')) {
        const cmd = target.getAttribute('data-cmd');
        if (cmd) {
          this.cmdLineEl.value = cmd;
          this.submitCommand();
        }
        return;
      }

      // Click folder -> cd
      if (target.classList.contains('folder')) {
        const name = target.textContent?.replace(/\/$/, '') || '';
        this.cmdLineEl.value = `cd ${name}`;
        this.cmdLineEl.focus();
        return;
      }

      // Click executable -> run
      if (target.classList.contains('executable')) {
        const name = target.textContent?.replace(/\*$/, '') || '';
        this.cmdLineEl.value = `./${name}`;
        this.cmdLineEl.focus();
        return;
      }

      // Click file -> cat
      if (target.classList.contains('file')) {
        const name = target.textContent || '';
        this.cmdLineEl.value = `cat ${name}`;
        this.cmdLineEl.focus();
        return;
      }
    });

    // Keyboard handlers
    this.cmdLineEl.addEventListener('keydown', (e) => this.handleKeyDown(e));
    this.cmdLineEl.addEventListener('input', () => {
      sound.playKeyClick();
    });

    // Global keyboard shortcuts (Ctrl+C, Ctrl+L, etc.)
    window.addEventListener('keydown', (e) => {
      if (this.isBooting) {
        this.bootAborted = true;
        return;
      }

      if (e.key === 'Escape') {
        this.toggleModal('#help');
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        this.toggleFlicker();
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        this.toggleFullScreen();
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        this.clear();
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        stopEasterEggs();
        this.print('^C');
        this.cmdLineEl.value = '';
        e.preventDefault();
        return;
      }
    });
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.isExecuting) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      this.submitCommand();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = this.history.getPrevious(this.cmdLineEl.value);
      if (prev !== null) {
        this.cmdLineEl.value = prev;
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = this.history.getNext();
      if (next !== null) {
        this.cmdLineEl.value = next;
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      this.handleTabAutocomplete();
      return;
    }
  }

  private handleTabAutocomplete() {
    const val = this.cmdLineEl.value;
    const cmds = commandRegistry.getCommandNames();
    const result = autocomplete(val, this.cwd, vfs, cmds);

    if (result) {
      this.cmdLineEl.value = result.replacement;
      if (result.options && result.options.length > 1) {
        this.printHtml(`<div class="ls-grid" style="margin: 0.25rem 0;">${result.options
          .map((opt) => `<div><span class="dim">${opt}</span></div>`)
          .join('')}</div>`);
      }
    } else {
      sound.play('bell', false, 0.2);
    }
  }

  private async submitCommand() {
    const raw = this.cmdLineEl.value;
    this.cmdLineEl.value = '';

    // Render submitted command line in output
    let promptText = this.promptEl.textContent || '$ ';
    const lineHtml = `<div class="history-line"><span class="prompt">${promptText}</span><span class="command">${this.escapeHtml(
      raw
    )}</span></div>`;
    this.printHtml(lineHtml);

    if (!raw.trim()) {
      this.scrollToBottom();
      return;
    }

    this.history.push(raw);
    this.isExecuting = true;

    try {
      await this.execute(raw);
    } finally {
      this.isExecuting = false;
      this.updatePrompt();
      this.scrollToBottom();
      this.cmdLineEl.focus();
    }
  }

  async execute(input: string): Promise<number> {
    const parsed = parseCommandLine(input);
    if (!parsed.command) return 0;

    // Handle interactive script execution: ./script.sh or script.sh
    if (parsed.command.startsWith('./') || parsed.command.endsWith('.sh')) {
      const ctx = this.createContext(parsed.command, parsed.args, parsed.flags, input);
      return await executeScript(parsed.command, ctx);
    }

    const ctx = this.createContext(parsed.command, parsed.args, parsed.flags, input);
    return await commandRegistry.execute(ctx);
  }

  private createContext(
    command: string,
    args: string[],
    flags: Record<string, boolean | string>,
    rawInput: string
  ): CommandContext {
    return {
      command,
      args,
      flags,
      rawInput,
      cwd: this.cwd,
      setCwd: (newCwd: string) => {
        this.cwd = newCwd;
        this.updatePrompt();
      },
      print: (text: string, options?: PrintOptions) => this.print(text, options),
      printHtml: (html: string) => this.printHtml(html),
      error: (msg: string) => this.error(msg),
      clear: () => this.clear(),
      execute: (line: string) => this.execute(line),
      vfs,
      terminal: this,
    };
  }

  print(text: string, options: PrintOptions = {}) {
    const p = document.createElement('pre');
    p.textContent = text;
    if (options.className) p.className = options.className;
    this.outputEl.appendChild(p);
    this.scrollToBottom();
  }

  printHtml(html: string) {
    this.outputEl.insertAdjacentHTML('beforeend', html);
    this.scrollToBottom();
  }

  error(msg: string) {
    this.printHtml(`<div class="error-msg">${this.escapeHtml(msg)}</div>`);
    sound.play('bell', false, 0.25);
  }

  clear() {
    this.outputEl.innerHTML = '';
  }

  scrollToBottom() {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  }

  toggleFlicker() {
    this.container.classList.toggle('flicker');
    const state = this.container.classList.contains('flicker') ? 'ON' : 'OFF';
    this.print(`CRT screen flicker: ${state}`);
  }

  toggleFullScreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => { });
    }
  }

  toggleModal(id: string) {
    const modal = document.querySelector(id);
    if (modal) {
      modal.classList.toggle('hidden');
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Retro 90s DOS / IBM PC BIOS boot sequence with ticking memory test,
   * single POST beep, driver loading, and instant skip on keypress or click.
   */
  async boot() {
    this.isBooting = true;
    this.inputLineEl.classList.add('hidden');

    const delay = (ms: number) =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, ms);
        const checkAbort = () => {
          if (this.bootAborted) {
            clearTimeout(timer);
            resolve(true);
          }
        };
        const interval = setInterval(() => {
          if (this.bootAborted) {
            clearInterval(interval);
            checkAbort();
          }
        }, 20);
        setTimeout(() => clearInterval(interval), ms);
      });

    // 1. BIOS Header
    this.printHtml(`
      <div style="margin-bottom: 0.6rem; line-height: 1.35;">
        <div><strong>NEXUS-BIOS v2.60 (C) 2026 Nexus Labs Solutions Ltd.</strong></div>
        <div class="dim">Greenfield Micro-Architecture 64-Bit Wasm CPU @ 4.20GHz</div>
      </div>
    `);

    if (this.bootAborted) return this.finishBoot();
    await delay(350);

    // 2. Ticking RAM Memory Test
    this.printHtml(`
      <div style="margin-bottom: 0.6rem;">
        <span>Memory Test: </span><span id="mem-test-val" style="font-weight: bold;">0K</span>
      </div>
    `);
    const memEl = document.getElementById('mem-test-val');

    const memorySteps = [
      '8192K',
      '16384K',
      '24576K',
      '32768K',
      '40960K',
      '49152K',
      '57344K',
      '65536K OK',
    ];

    for (const step of memorySteps) {
      if (this.bootAborted) break;
      if (memEl) memEl.textContent = step;
      sound.playKeyClick();
      await delay(80);
    }

    if (this.bootAborted) return this.finishBoot();
    await delay(300);

    // 3. Storage Detection
    this.printHtml(`
      <div class="dim" style="line-height: 1.35; margin-bottom: 0.6rem;">
        <div>Detecting IDE Primary Master   ... VFS-INDEXEDDB-SSD 1024MB</div>
        <div>Detecting IDE Primary Slave    ... NONE</div>
        <div>Detecting IDE Secondary Master ... ATAPI CD-ROM 52X</div>
      </div>
    `);

    if (this.bootAborted) return this.finishBoot();
    await delay(450);

    // 4. Single classic IBM POST Beep
    sound.playPostBeep();

    // 5. Driver loading & initialization
    const driverLines = [
      'Loading HIMEM.SYS (High Memory Manager) ... [ OK ]',
      'Loading NEXUS.SYS (Virtual File System Driver) ... [ OK ]',
      'Mounting /dev/idb0 at / (IndexedDB VFS) ... [ OK ]',
      'Starting command interpreter (nexus-sh) ...',
    ];

    for (const line of driverLines) {
      if (this.bootAborted) break;
      this.printHtml(`<div class="dim">${line}</div>`);
      await delay(350);
    }

    if (this.bootAborted) return this.finishBoot();
    await delay(1200);

    return this.finishBoot();
  }

  private async finishBoot() {
    this.clear();
    this.isBooting = false;

    // Display welcome MOTD and prompt
    await this.execute('motd');
    this.inputLineEl.classList.remove('hidden');
    this.cmdLineEl.focus();
  }
}
