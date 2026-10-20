import './crt/crt.css';
import { sound } from './audio/sound';
import { initializeCommands } from './commands';
import { Terminal } from './shell/terminal';
import { vfs } from './vfs/vfs';
import bellSoundUrl from '../assets/sounds/bell.ogg';

async function bootstrap() {
  // 1. Initialize registered commands
  initializeCommands();

  // 2. Preload essential audio samples
  sound.loadSample('bell', bellSoundUrl).catch(() => {});

  // 3. Initialize Virtual File System
  await vfs.init();

  // 4. Create Terminal instance
  const term = new Terminal('container');

  // 5. Setup modal close triggers
  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal');
      if (modal) modal.classList.add('hidden');
    });
  });

  // 6. Setup mobile virtual keyboard quick buttons
  const mobileTab = document.getElementById('mobile-tab');
  const mobileEsc = document.getElementById('mobile-esc');
  const mobileUp = document.getElementById('mobile-up');
  const mobileDown = document.getElementById('mobile-down');
  const mobileClear = document.getElementById('mobile-clear');

  const cmdLine = document.getElementById('cmdline') as HTMLInputElement | null;

  mobileTab?.addEventListener('click', () => {
    if (cmdLine) {
      cmdLine.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    }
  });

  mobileEsc?.addEventListener('click', () => {
    term.toggleModal('#help');
  });

  mobileUp?.addEventListener('click', () => {
    if (cmdLine) {
      cmdLine.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    }
  });

  mobileDown?.addEventListener('click', () => {
    if (cmdLine) {
      cmdLine.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    }
  });

  mobileClear?.addEventListener('click', () => {
    term.clear();
  });

  // 7. Start boot sequence
  await term.boot();
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
