import {
  catCommand,
  cdCommand,
  cpCommand,
  lsCommand,
  mkdirCommand,
  mvCommand,
  pwdCommand,
  rmCommand,
  touchCommand,
  treeCommand,
} from './filesystem';

import {
  aboutShortcut,
  clearCommand,
  contactShortcut,
  dateCommand,
  echoCommand,
  helpCommand,
  motdCommand,
  neofetchCommand,
  openCommand,
  portfolioShortcut,
  resetFsCommand,
  themeCommand,
  versionCommand,
  whoamiCommand,
} from './system';

import { fsnCommand, matrixCommand, sudoCommand } from './easter-eggs';
import { commandRegistry } from './registry';

export function initializeCommands() {
  // Filesystem
  commandRegistry.register(lsCommand);
  commandRegistry.register(cdCommand);
  commandRegistry.register(pwdCommand);
  commandRegistry.register(catCommand);
  commandRegistry.register(mkdirCommand);
  commandRegistry.register(touchCommand);
  commandRegistry.register(rmCommand);
  commandRegistry.register(cpCommand);
  commandRegistry.register(mvCommand);
  commandRegistry.register(treeCommand);

  // System & Portfolio
  commandRegistry.register(helpCommand);
  commandRegistry.register(clearCommand);
  commandRegistry.register(dateCommand);
  commandRegistry.register(echoCommand);
  commandRegistry.register(versionCommand);
  commandRegistry.register(whoamiCommand);
  commandRegistry.register(themeCommand);
  commandRegistry.register(resetFsCommand);
  commandRegistry.register(motdCommand);
  commandRegistry.register(openCommand);
  commandRegistry.register(portfolioShortcut);
  commandRegistry.register(aboutShortcut);
  commandRegistry.register(contactShortcut);
  commandRegistry.register(neofetchCommand);

  // Easter Eggs
  commandRegistry.register(sudoCommand);
  commandRegistry.register(matrixCommand);
  commandRegistry.register(fsnCommand);
}
