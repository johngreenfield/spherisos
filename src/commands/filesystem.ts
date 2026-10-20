import type { CommandDefinition } from '../types/shell';
import type { VFSStat } from '../types/vfs';
import { resolve } from '../vfs/path';

function formatPermissions(mode: number, isDir: boolean): string {
  const d = isDir ? 'd' : '-';
  const r1 = mode & 0o400 ? 'r' : '-';
  const w1 = mode & 0o200 ? 'w' : '-';
  const x1 = mode & 0o100 ? 'x' : '-';
  const r2 = mode & 0o040 ? 'r' : '-';
  const w2 = mode & 0o020 ? 'w' : '-';
  const x2 = mode & 0o010 ? 'x' : '-';
  const r3 = mode & 0o004 ? 'r' : '-';
  const w3 = mode & 0o002 ? 'w' : '-';
  const x3 = mode & 0o001 ? 'x' : '-';
  return `${d}${r1}${w1}${x1}${r2}${w2}${x2}${r3}${w3}${x3}`;
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = String(d.getDate()).padStart(2, ' ');
  const hour = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${month} ${day} ${hour}:${min}`;
}

export const lsCommand: CommandDefinition = {
  name: 'ls',
  description: 'List directory contents',
  usage: 'ls [-l] [-a] [path]',
  category: 'filesystem',
  action: (ctx) => {
    const isLong = Boolean(ctx.flags.l);
    const showAll = Boolean(ctx.flags.a);
    const targetPath = ctx.args[0] ? resolve(ctx.cwd, ctx.args[0]) : ctx.cwd;

    try {
      const stat = ctx.vfs.stat(targetPath);
      if (!stat) {
        ctx.error(`ls: cannot access '${ctx.args[0]}': No such file or directory`);
        return 1;
      }

      if (!stat.isDirectory) {
        // Single file
        ctx.print(stat.name);
        return 0;
      }

      let entries: VFSStat[] = ctx.vfs.readDir(targetPath);
      if (!showAll) {
        entries = entries.filter((e) => !e.name.startsWith('.'));
      }

      if (entries.length === 0) {
        return 0;
      }

      if (isLong) {
        let html = '<table class="ls-long-table">';
        for (const entry of entries) {
          const perms = formatPermissions(entry.mode, entry.isDirectory);
          const dateStr = formatDate(entry.modified);
          const sizeStr = String(entry.size).padStart(6, ' ');
          const cls = entry.isDirectory ? 'folder' : entry.isExecutable ? 'executable' : 'file';
          const nameSpan = `<span class="${cls}" data-path="${entry.path}">${entry.name}${entry.isDirectory ? '/' : entry.isExecutable ? '*' : ''}</span>`;

          html += `<tr>
            <td class="dim">${perms}</td>
            <td class="dim">${entry.owner}</td>
            <td class="dim" style="text-align: right;">${sizeStr}</td>
            <td class="dim">${dateStr}</td>
            <td>${nameSpan}</td>
          </tr>`;
        }
        html += '</table>';
        ctx.printHtml(html);
      } else {
        let html = '<div class="ls-grid">';
        for (const entry of entries) {
          const cls = entry.isDirectory ? 'folder' : entry.isExecutable ? 'executable' : 'file';
          const suffix = entry.isDirectory ? '/' : entry.isExecutable ? '*' : '';
          html += `<div><span class="${cls}" data-path="${entry.path}">${entry.name}${suffix}</span></div>`;
        }
        html += '</div>';
        ctx.printHtml(html);
      }
      return 0;
    } catch (err: any) {
      ctx.error(`ls: ${err.message}`);
      return 1;
    }
  },
};

export const cdCommand: CommandDefinition = {
  name: 'cd',
  description: 'Change the current working directory',
  usage: 'cd [dir]',
  category: 'filesystem',
  action: (ctx) => {
    let dest = ctx.args[0] || '~';

    if (dest === '-') {
      ctx.print(ctx.cwd);
      return 0;
    }

    const targetPath = resolve(ctx.cwd, dest);

    try {
      const stat = ctx.vfs.stat(targetPath);
      if (!stat) {
        ctx.error(`cd: no such file or directory: ${dest}`);
        return 1;
      }
      if (!stat.isDirectory) {
        ctx.error(`cd: not a directory: ${dest}`);
        return 1;
      }

      ctx.setCwd(targetPath);
      return 0;
    } catch (err: any) {
      ctx.error(`cd: ${err.message}`);
      return 1;
    }
  },
};

export const pwdCommand: CommandDefinition = {
  name: 'pwd',
  description: 'Print current working directory',
  category: 'filesystem',
  action: (ctx) => {
    ctx.print(ctx.cwd);
    return 0;
  },
};

function formatTerminalText(raw: string): string {
  // 1. Escape HTML
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 2. Linkify URLs
  const linkified = escaped.replace(
    /(https?:\/\/[^\s<>"')]+)/g,
    '<a class="hyperlink" href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  // 3. Bold formatting
  const formatted = linkified.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  return `<pre style="margin: 0.25rem 0; white-space: pre-wrap; word-break: break-word; font-family: inherit;">${formatted}</pre>`;
}

export const catCommand: CommandDefinition = {
  name: 'cat',
  description: 'Concatenate and display file content',
  usage: 'cat <file> [file2...]',
  category: 'filesystem',
  action: (ctx) => {
    if (ctx.args.length === 0) {
      ctx.error('usage: cat <filename>');
      return 1;
    }

    let code = 0;
    for (const target of ctx.args) {
      const fullPath = resolve(ctx.cwd, target);
      try {
        const content = ctx.vfs.readFile(fullPath);
        // Clean display of text or markdown with clickable links
        ctx.printHtml(formatTerminalText(content));
      } catch (err: any) {
        ctx.error(`cat: ${target}: ${err.message}`);
        code = 1;
      }
    }
    return code;
  },
};

export const mkdirCommand: CommandDefinition = {
  name: 'mkdir',
  description: 'Make directories',
  usage: 'mkdir [-p] <directory...>',
  category: 'filesystem',
  action: (ctx) => {
    const isP = Boolean(ctx.flags.p);
    if (ctx.args.length === 0) {
      ctx.error('usage: mkdir [-p] <directory>');
      return 1;
    }

    for (const arg of ctx.args) {
      const fullPath = resolve(ctx.cwd, arg);
      try {
        ctx.vfs.mkdir(fullPath, isP);
      } catch (err: any) {
        ctx.error(`mkdir: cannot create directory '${arg}': ${err.message}`);
        return 1;
      }
    }
    return 0;
  },
};

export const touchCommand: CommandDefinition = {
  name: 'touch',
  description: 'Change file timestamps or create empty file',
  usage: 'touch <file...>',
  category: 'filesystem',
  action: (ctx) => {
    if (ctx.args.length === 0) {
      ctx.error('usage: touch <file>');
      return 1;
    }

    for (const arg of ctx.args) {
      const fullPath = resolve(ctx.cwd, arg);
      try {
        if (!ctx.vfs.exists(fullPath)) {
          ctx.vfs.writeFile(fullPath, '');
        } else {
          const current = ctx.vfs.readFile(fullPath);
          ctx.vfs.writeFile(fullPath, current);
        }
      } catch (err: any) {
        ctx.error(`touch: ${arg}: ${err.message}`);
        return 1;
      }
    }
    return 0;
  },
};

export const rmCommand: CommandDefinition = {
  name: 'rm',
  description: 'Remove files or directories',
  usage: 'rm [-r|-rf] <file...>',
  category: 'filesystem',
  action: (ctx) => {
    const isRecursive = Boolean(ctx.flags.r || ctx.flags.R || ctx.flags.rf || ctx.flags.fr);
    if (ctx.args.length === 0) {
      ctx.error('usage: rm [-r] <file>');
      return 1;
    }

    for (const arg of ctx.args) {
      const fullPath = resolve(ctx.cwd, arg);
      try {
        ctx.vfs.remove(fullPath, isRecursive);
      } catch (err: any) {
        ctx.error(`rm: cannot remove '${arg}': ${err.message}`);
        return 1;
      }
    }
    return 0;
  },
};

export const cpCommand: CommandDefinition = {
  name: 'cp',
  description: 'Copy source to destination',
  usage: 'cp <source> <destination>',
  category: 'filesystem',
  action: (ctx) => {
    if (ctx.args.length < 2) {
      ctx.error('usage: cp <source> <destination>');
      return 1;
    }
    const src = resolve(ctx.cwd, ctx.args[0]);
    const dest = resolve(ctx.cwd, ctx.args[1]);

    try {
      ctx.vfs.copy(src, dest);
      return 0;
    } catch (err: any) {
      ctx.error(`cp: ${err.message}`);
      return 1;
    }
  },
};

export const mvCommand: CommandDefinition = {
  name: 'mv',
  description: 'Move (rename) source to destination',
  usage: 'mv <source> <destination>',
  category: 'filesystem',
  action: (ctx) => {
    if (ctx.args.length < 2) {
      ctx.error('usage: mv <source> <destination>');
      return 1;
    }
    const src = resolve(ctx.cwd, ctx.args[0]);
    const dest = resolve(ctx.cwd, ctx.args[1]);

    try {
      ctx.vfs.move(src, dest);
      return 0;
    } catch (err: any) {
      ctx.error(`mv: ${err.message}`);
      return 1;
    }
  },
};

export const treeCommand: CommandDefinition = {
  name: 'tree',
  description: 'List contents of directories in a tree-like format',
  usage: 'tree [path]',
  category: 'filesystem',
  action: (ctx) => {
    const targetPath = ctx.args[0] ? resolve(ctx.cwd, ctx.args[0]) : ctx.cwd;

    function renderTree(dirPath: string, prefix = ''): string[] {
      const lines: string[] = [];
      const entries = ctx.vfs.readDir(dirPath).filter((e: VFSStat) => !e.name.startsWith('.'));

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const isLast = i === entries.length - 1;
        const pointer = isLast ? '└── ' : '├── ';
        const childPrefix = isLast ? '    ' : '│   ';
        const cls = entry.isDirectory ? 'folder' : entry.isExecutable ? 'executable' : 'file';

        lines.push(`${prefix}${pointer}<span class="${cls}">${entry.name}${entry.isDirectory ? '/' : ''}</span>`);

        if (entry.isDirectory) {
          lines.push(...renderTree(entry.path, prefix + childPrefix));
        }
      }
      return lines;
    }

    try {
      const output = [`<span class="folder">${targetPath}</span>`, ...renderTree(targetPath)];
      ctx.printHtml(output.join('<br>'));
      return 0;
    } catch (err: any) {
      ctx.error(`tree: ${err.message}`);
      return 1;
    }
  },
};
