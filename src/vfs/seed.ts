/**
 * NexusOS VFS Seed Generator
 * Imports content authored as genuine .md and .txt files via Vite ?raw imports
 * and compiles them into the initial VFS directory hierarchy.
 */

import type { VDirectory, VFile, VNode } from '../types/vfs';

// Raw content imports
import aboutMd from '../content/home/john/about.md?raw';
import contactTxt from '../content/home/john/contact.txt?raw';
import resumeMd from '../content/home/john/resume.md?raw';

import catalystMd from '../content/home/john/portfolio/catalyst.md?raw';
import grogMd from '../content/home/john/portfolio/grog.md?raw';
import pixelPentestToolsMd from '../content/home/john/portfolio/pixel-pentest-tools.md?raw';
import adhdStrategyFinderMd from '../content/home/john/portfolio/adhd-strategy-finder.md?raw';
import gemma4DevMd from '../content/home/john/portfolio/gemma4-dev.md?raw';
import dpMaintenanceModeMd from '../content/home/john/portfolio/dp-maintenance-mode.md?raw';

import motdTxt from '../content/etc/motd.txt?raw';
import osReleaseTxt from '../content/etc/os-release.txt?raw';

const NOW = Date.now();

function createMeta(mode = 0o644, owner = 'john') {
  return {
    created: NOW,
    modified: NOW,
    mode,
    owner,
  };
}

function createFile(name: string, content: string, mode = 0o644, owner = 'john'): VFile {
  return {
    type: 'file',
    name,
    content,
    mimeType: name.endsWith('.sh') ? 'application/x-sh' : 'text/plain',
    metadata: createMeta(mode, owner),
  };
}

function createDir(name: string, children: Record<string, VNode> = {}, mode = 0o755, owner = 'john'): VDirectory {
  return {
    type: 'dir',
    name,
    children,
    metadata: createMeta(mode, owner),
  };
}

export function generateSeedVFS(): VDirectory {
  // Clean portfolio directory containing strictly .md project files
  const portfolioChildren: Record<string, VNode> = {
    'adhd-strategy-finder.md': createFile('adhd-strategy-finder.md', adhdStrategyFinderMd),
    'catalyst.md': createFile('catalyst.md', catalystMd),
    'dp-maintenance-mode.md': createFile('dp-maintenance-mode.md', dpMaintenanceModeMd),
    'gemma4-dev.md': createFile('gemma4-dev.md', gemma4DevMd),
    'grog.md': createFile('grog.md', grogMd),
    'pixel-pentest-tools.md': createFile('pixel-pentest-tools.md', pixelPentestToolsMd),
  };

  const bashrcContent = `# NexusOS User Configuration
alias ll='ls -la'
alias la='ls -a'
alias p='cd ~/portfolio'
alias cls='clear'
export USER="john"
export HOST="johngreenfield.dev"
export HOME="/home/john"
`;

  const johnHomeChildren: Record<string, VNode> = {
    'about.md': createFile('about.md', aboutMd),
    'contact.txt': createFile('contact.txt', contactTxt),
    'resume.md': createFile('resume.md', resumeMd),
    '.bashrc': createFile('.bashrc', bashrcContent),
    portfolio: createDir('portfolio', portfolioChildren),
  };

  const etcChildren: Record<string, VNode> = {
    motd: createFile('motd', motdTxt, 0o644, 'root'),
    'os-release': createFile('os-release', osReleaseTxt, 0o644, 'root'),
    version: createFile('version', '2.60-2026.2\n', 0o644, 'root'),
    hostname: createFile('hostname', 'johngreenfield.dev\n', 0o644, 'root'),
  };

  // Pre-populate /bin with simulated executable binaries
  const binCommands = [
    'cat', 'cd', 'cp', 'clear', 'date', 'echo', 'help', 'ls', 'mkdir',
    'mv', 'motd', 'neofetch', 'open', 'pwd', 'reset-fs', 'rm', 'rmdir',
    'sudo', 'theme', 'touch', 'version', 'whoami'
  ];
  const binChildren: Record<string, VNode> = {};
  for (const cmd of binCommands) {
    binChildren[cmd] = createFile(cmd, `ELF-SIMULATED-BINARY: ${cmd}\n`, 0o755, 'root');
  }

  const rootChildren: Record<string, VNode> = {
    bin: createDir('bin', binChildren, 0o755, 'root'),
    etc: createDir('etc', etcChildren, 0o755, 'root'),
    home: createDir('home', {
      john: createDir('john', johnHomeChildren, 0o755, 'john'),
    }, 0o755, 'root'),
    tmp: createDir('tmp', {}, 0o777, 'root'),
    usr: createDir('usr', {
      local: createDir('local', {
        bin: createDir('bin', {}, 0o755, 'root'),
      }, 0o755, 'root'),
    }, 0o755, 'root'),
    var: createDir('var', {
      log: createDir('log', {}, 0o755, 'root'),
    }, 0o755, 'root'),
  };

  return createDir('', rootChildren, 0o755, 'root');
}
