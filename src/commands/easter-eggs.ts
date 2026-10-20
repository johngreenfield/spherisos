import { sound } from '../audio/sound';
import type { CommandDefinition } from '../types/shell';
import magicWordSoundUrl from '../../assets/sounds/magic_word.mp3';

let magicWordInterval: number | null = null;
let magicWordSource: any = null;

export const sudoCommand: CommandDefinition = {
  name: 'sudo',
  description: 'Execute a command as superuser',
  category: 'fun',
  action: async (ctx) => {
    // Stop any existing loop
    if (magicWordInterval !== null) {
      window.clearInterval(magicWordInterval);
      magicWordInterval = null;
    }
    sound.stop(magicWordSource);

    // Preload & play Dennis Nedry magic word
    await sound.loadSample('magic_word', magicWordSoundUrl);
    magicWordSource = sound.play('magic_word', true, 0.7);

    ctx.printHtml('<span class="error-msg" style="font-weight: bold; font-size: 1.1em;">ACCESS DENIED.</span>');
    ctx.printHtml('<div style="color: var(--crt-error);">YOU DIDN\'T SAY THE MAGIC WORD!</div>');

    let count = 0;
    magicWordInterval = window.setInterval(() => {
      count++;
      ctx.printHtml('<div style="color: var(--crt-error);">YOU DIDN\'T SAY THE MAGIC WORD!</div>');
      if (count > 25) {
        if (magicWordInterval) clearInterval(magicWordInterval);
        magicWordInterval = null;
      }
    }, 900);

    return 1;
  },
};

export const matrixCommand: CommandDefinition = {
  name: 'matrix',
  description: 'Wake up, Neo... (Interactive digital rain)',
  category: 'fun',
  action: (ctx) => {
    ctx.printHtml('<span style="color: #33ff33;">Wake up, Neo... The Matrix has you.</span>');
    const chars = '0123456789ABCDEFｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ';
    let output = '';
    for (let i = 0; i < 4; i++) {
      let line = '';
      for (let j = 0; j < 40; j++) {
        line += chars[Math.floor(Math.random() * chars.length)] + ' ';
      }
      output += `<div style="color: #33ff33; opacity: ${0.4 + i * 0.2};">${line}</div>`;
    }
    ctx.printHtml(output);
    return 0;
  },
};

export const fsnCommand: CommandDefinition = {
  name: 'fsn',
  description: '3D File System Visualizer (Jurassic Park tribute)',
  category: 'fun',
  action: (ctx) => {
    ctx.printHtml(`<div>
      <span class="executable">"It's a UNIX system! I know this!"</span><br>
      <span class="dim">FSN (File System Navigator) WebGL subsystem is currently in development.</span><br>
      Stay tuned for the 3D filesystem flight easter egg!
    </div>`);
    return 0;
  },
};

export function stopEasterEggs() {
  if (magicWordInterval !== null) {
    window.clearInterval(magicWordInterval);
    magicWordInterval = null;
  }
  sound.stop(magicWordSource);
  magicWordSource = null;
}
