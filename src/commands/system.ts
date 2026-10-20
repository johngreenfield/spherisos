import { themeManager } from '../crt/theme';
import type { CommandDefinition } from '../types/shell';
import { commandRegistry } from './registry';

export const helpCommand: CommandDefinition = {
  name: 'help',
  description: 'Display available commands and keyboard shortcuts',
  usage: 'help [command]',
  category: 'system',
  aliases: ['?'],
  action: (ctx) => {
    if (ctx.args.length > 0) {
      const target = ctx.args[0].toLowerCase();
      const def = commandRegistry.get(target);
      if (def) {
        ctx.print(`\nCOMMAND: ${def.name}\n`);
        ctx.print(`Description: ${def.description}`);
        if (def.usage) ctx.print(`Usage:       ${def.usage}`);
        if (def.aliases) ctx.print(`Aliases:     ${def.aliases.join(', ')}`);
        return 0;
      }
      ctx.error(`No help topic for '${target}'`);
      return 1;
    }

    const categories: Record<string, string[]> = {
      'Portfolio & Projects': ['portfolio', 'open', 'about', 'contact'],
      'Filesystem Navigation': ['ls', 'cd', 'pwd', 'cat', 'tree', 'mkdir', 'touch', 'rm', 'cp', 'mv'],
      'System & Customization': ['help', 'clear', 'theme', 'whoami', 'neofetch', 'motd', 'date', 'version', 'reset-fs'],
      'Easter Eggs': ['sudo', 'matrix', 'fsn'],
    };

    let html = '<div><strong>NEXUS-OS COMMAND MATRIX</strong></div><br>';

    for (const [catName, cmds] of Object.entries(categories)) {
      html += `<div style="color: var(--crt-prompt); font-weight: bold; margin-top: 0.5rem;">[ ${catName} ]</div>`;
      html += '<div class="ls-grid" style="margin-bottom: 0.5rem;">';
      for (const cmd of cmds) {
        html += `<div><span class="executable click-cmd" data-cmd="${cmd}">${cmd}</span></div>`;
      }
      html += '</div>';
    }

    html += `<div class="dim" style="margin-top: 0.5rem;">
      <strong>Keyboard Shortcuts:</strong><br>
      • <kbd>&lt;Esc&gt;</kbd> : Toggle Help & Shortcuts modal<br>
      • <kbd>&lt;Tab&gt;</kbd> : Autocomplete command or path<br>
      • <kbd>&uarr; / &darr;</kbd> : Browse command history<br>
      • <kbd>&lt;Ctrl&gt; + l</kbd> : Clear screen<br>
      • <kbd>&lt;Ctrl&gt; + s</kbd> : Toggle CRT screen flicker<br>
      • <kbd>&lt;Ctrl&gt; + f</kbd> : Toggle Fullscreen mode
    </div>`;

    ctx.printHtml(html);
    return 0;
  },
};

export const clearCommand: CommandDefinition = {
  name: 'clear',
  description: 'Clear the terminal screen',
  category: 'system',
  aliases: ['cls'],
  action: (ctx) => {
    ctx.clear();
    return 0;
  },
};

export const dateCommand: CommandDefinition = {
  name: 'date',
  description: 'Display current system date and time',
  category: 'system',
  action: (ctx) => {
    ctx.print(new Date().toString());
    return 0;
  },
};

export const echoCommand: CommandDefinition = {
  name: 'echo',
  description: 'Write arguments to the standard output',
  usage: 'echo [text...]',
  category: 'system',
  action: (ctx) => {
    ctx.print(ctx.args.join(' '));
    return 0;
  },
};

export const versionCommand: CommandDefinition = {
  name: 'version',
  description: 'Print NexusOS version information',
  category: 'system',
  aliases: ['ver'],
  action: (ctx) => {
    const html = `<div>
      <strong>NexusOS v2.60-RELEASE (johngreenfield.dev)</strong><br>
      Kernel: TypeScript 5.x + Vite + IndexedDB Virtual File System<br>
      Author: John Greenfield &lt;<a class="hyperlink" href="mailto:john@nexuslabs.solutions">john@nexuslabs.solutions</a>&gt;<br>
      Company: Nexus Labs Solutions Ltd (<a class="hyperlink" href="https://nexuslabs.solutions" target="_blank">nexuslabs.solutions</a>)<br>
      Website: <a class="hyperlink" href="https://johngreenfield.dev" target="_blank">johngreenfield.dev</a>
    </div>`;
    ctx.printHtml(html);
    return 0;
  },
};

export const whoamiCommand: CommandDefinition = {
  name: 'whoami',
  description: 'Display current user session and client network info',
  category: 'system',
  action: async (ctx) => {
    ctx.print('john@johngreenfield.dev');
    ctx.print(`User-Agent: ${navigator.userAgent.slice(0, 60)}...`);
    ctx.print(`Resolution: ${window.screen.width}x${window.screen.height} | Timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);

    try {
      const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const data = await res.json();
        ctx.print(`Public IP:  ${data.ip}`);
      }
    } catch {
      // offline or adblocked, silent fallback
    }
    return 0;
  },
};

export const themeCommand: CommandDefinition = {
  name: 'theme',
  description: 'List or switch CRT monitor color themes',
  usage: 'theme [amber|green|cyberpunk|linux|monochrome|c64]',
  category: 'system',
  action: (ctx) => {
    const target = ctx.args[0]?.toLowerCase();
    const all = themeManager.getAllThemes();

    if (!target) {
      ctx.print('Available CRT Monitor Themes:\n');
      for (const t of all) {
        const isCurrent = t.id === themeManager.getTheme() ? ' [ACTIVE]' : '';
        ctx.print(`  • ${t.id.padEnd(12)} : ${t.name} - ${t.description}${isCurrent}`);
      }
      ctx.print('\nUsage: theme <name> (e.g. "theme green" or "theme cyberpunk")');
      return 0;
    }

    const success = themeManager.setTheme(target);
    if (success) {
      ctx.print(`Switched monitor theme to: ${target.toUpperCase()}`);
    } else {
      ctx.error(`Unknown theme '${target}'. Options: ${all.map((t) => t.id).join(', ')}`);
      return 1;
    }
    return 0;
  },
};

export const resetFsCommand: CommandDefinition = {
  name: 'reset-fs',
  description: 'Restore the Virtual File System to pristine factory defaults',
  category: 'system',
  action: async (ctx) => {
    ctx.print('Flushing IndexedDB Virtual File System...');
    await ctx.vfs.reset();
    ctx.setCwd('/home/john');
    ctx.printHtml('<span class="success-msg">[OK] File system restored to factory state. Working directory set to /home/john.</span>');
    return 0;
  },
};

export const motdCommand: CommandDefinition = {
  name: 'motd',
  description: 'Display Message of the Day',
  category: 'system',
  action: (ctx) => {
    try {
      const content = ctx.vfs.readFile('/etc/motd');
      ctx.print(content);
    } catch {
      ctx.print('Welcome to NexusOS!');
    }
    return 0;
  },
};

export const openCommand: CommandDefinition = {
  name: 'open',
  description: 'Open external link, project URL, or file in a new browser tab',
  usage: 'open <url|filename>',
  category: 'system',
  action: (ctx) => {
    if (ctx.args.length === 0) {
      ctx.error('usage: open <url|target>');
      return 1;
    }

    let target = ctx.args[0];

    // Shortcuts for popular links
    const shortcuts: Record<string, string> = {
      github: 'https://github.com/johngreenfield',
      nexus: 'https://nexuslabs.solutions',
      site: 'https://johngreenfield.dev',
      linkedin: 'https://linkedin.com/in/johngreenfield',
    };

    if (shortcuts[target.toLowerCase()]) {
      target = shortcuts[target.toLowerCase()];
    }

    if (!target.startsWith('http://') && !target.startsWith('https://')) {
      target = 'https://' + target;
    }

    window.open(target, '_blank', 'noopener,noreferrer');
    ctx.printHtml(`Opening <a class="hyperlink" href="${target}" target="_blank">${target}</a> in new window...`);
    return 0;
  },
};

export const portfolioShortcut: CommandDefinition = {
  name: 'portfolio',
  description: 'Quick shortcut to navigate to portfolio directory',
  category: 'portfolio',
  action: (ctx) => {
    ctx.setCwd('/home/john/portfolio');
    ctx.execute('ls');
    return 0;
  },
};

export const aboutShortcut: CommandDefinition = {
  name: 'about',
  description: 'Display about page',
  category: 'portfolio',
  action: (ctx) => {
    ctx.execute('cat /home/john/about.md');
    return 0;
  },
};

export const contactShortcut: CommandDefinition = {
  name: 'contact',
  description: 'Display contact information',
  category: 'portfolio',
  action: (ctx) => {
    ctx.execute('cat /home/john/contact.txt');
    return 0;
  },
};

export const neofetchCommand: CommandDefinition = {
  name: 'neofetch',
  description: 'Display aesthetic ASCII system summary',
  category: 'system',
  action: (ctx) => {
    const themeName = themeManager.getTheme();
    const width = window.innerWidth;
    const height = window.innerHeight;

    const uptimeSec = Math.floor(performance.now() / 1000);
    const mins = Math.floor(uptimeSec / 60);
    const secs = uptimeSec % 60;
    const uptimeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

    const ascii = `
███    ██ ███████ ██   ██ ██    ██ ███████
████   ██ ██       ██ ██  ██    ██ ██     
██ ██  ██ █████     ███   ██    ██ ███████
██  ██ ██ ██       ██ ██  ██    ██      ██
██   ████ ███████ ██   ██  ██████  ███████
          ─── N E X U S - O S ───`.trim();

    const html = `<div style="display: flex; flex-wrap: wrap; gap: 2rem; align-items: flex-start; margin: 0.5rem 0;">
      <pre style="color: var(--crt-prompt); margin: 0; line-height: 1; font-family: 'Cascadia Mono', Consolas, 'Courier New', monospace; font-variant-ligatures: none; letter-spacing: 0; font-size: 0.95rem; text-shadow: 0 0 8px var(--crt-glow);">${ascii}</pre>
      <div style="font-family: inherit; line-height: 1.6; font-size: 0.95em;">
        <div style="font-weight: bold; color: var(--crt-prompt); font-size: 1.05em;">john@johngreenfield.dev</div>
        <div class="dim" style="margin-bottom: 0.4rem;">-----------------------------</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">OS:</span><strong>NexusOS 2.60</strong> (x86_64-wasm-vfs)</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Host:</span>johngreenfield.dev</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Kernel:</span>TypeScript 5.x / Vite</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Uptime:</span>${uptimeStr}</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Shell:</span>nexus-sh 2.0 (POSIX)</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Storage:</span>IndexedDB Virtual File System</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Theme:</span>${themeName.toUpperCase()} Phosphor CRT</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Resolution:</span>${width}x${height}</div>
        <div><span class="dim" style="display: inline-block; width: 105px;">Company:</span>Nexus Labs Solutions Ltd</div>
        <div style="margin-top: 0.6rem; letter-spacing: 5px;">
          <span style="color: #000; background: #000;">██</span>
          <span style="color: #ff3333; background: #ff3333;">██</span>
          <span style="color: #33ff33; background: #33ff33;">██</span>
          <span style="color: #ffff33; background: #ffff33;">██</span>
          <span style="color: #3388ff; background: #3388ff;">██</span>
          <span style="color: #ff33ff; background: #ff33ff;">██</span>
          <span style="color: #33ffff; background: #33ffff;">██</span>
          <span style="color: #ffffff; background: #ffffff;">██</span>
        </div>
      </div>
    </div>`;

    ctx.printHtml(html);
    return 0;
  },
};
