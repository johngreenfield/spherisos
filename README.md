# NexusOS | Browser-Based UNIX Terminal Emulator & Portfolio

NexusOS is an authentic, retro CRT-styled browser-based UNIX terminal emulator and interactive portfolio for **John Greenfield**, Founder & Lead Developer at **Nexus Labs Solutions Ltd**.

Built with modern TypeScript, Vite, Web Audio API, and an IndexedDB-backed Virtual File System (VFS).

## Features

- **POSIX-Compliant VFS**: Hierarchical file system with standard paths (`/home/john`, `/etc`, `/bin`), relative/absolute navigation (`..`, `~`), and IndexedDB persistence.
- **CRT Phosphor Emulation**: Pure CSS scanline interlace overlays, curved vignette, subtle CRT phosphor glow, screen flicker, and multiple retro monitor themes (Amber, Green Matrix, Cyberpunk, Linux, Monochrome, Commodore 64).
- **Web Audio Engine**: Authentic retro mechanical keystrokes, bell tones, and easter eggs powered by the Web Audio API with autoplay policy unlock.
- **Rich Command Shell**: Over 20 built-in commands including `cat`, `cd`, `ls`, `mkdir`, `rm`, `touch`, `cp`, `mv`, `neofetch`, `theme`, `weather`, `curl`, `tree`, `history`, `reset-fs`, and more.
- **Interactive Portfolio**: Project showcases, markdown viewer with ANSI styling, and quick-click terminal interaction.
- **Mobile Responsive**: Virtual touch control bar with `TAB`, directional arrows, `CLS`, and quick help triggers.

## Quick Start

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

## Available Commands

| Command | Description |
| :--- | :--- |
| `ls`, `cd`, `pwd` | Directory navigation and inspection |
| `cat`, `head`, `tail` | Read file contents |
| `mkdir`, `touch`, `rm`, `cp`, `mv` | File system manipulation |
| `theme [name]` | Switch CRT phosphor monitor palette |
| `neofetch` | Display system summary and ASCII badge |
| `weather [city]` | Real-time live weather lookup |
| `tree` | Recursive directory tree visualization |
| `curl <url>` | Client-side HTTP fetch utility |
| `history` | Command history buffer |
| `reset-fs` | Restore VFS to default seed |
| `version` / `whoami` | OS release and network identity |
| `help` | Interactive command reference manual |

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE.md](LICENSE.md) file for details.