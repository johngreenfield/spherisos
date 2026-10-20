/**
 * NexusOS Tab Autocompletion Engine
 * Completes commands, file names, directory paths (~/, ../, ./), and scripts.
 */

import { basename, dirname, resolve } from '../vfs/path';
import type { FileSystem } from '../vfs/vfs';

export interface AutocompleteResult {
  replacement: string;
  options?: string[];
  isDir?: boolean;
}

export function autocomplete(
  input: string,
  cwd: string,
  vfs: FileSystem,
  availableCommands: string[]
): AutocompleteResult | null {
  const endsWithSpace = input.endsWith(' ');
  const parts = input.split(' ').filter(Boolean);

  // If input is empty
  if (parts.length === 0) {
    return { replacement: input, options: availableCommands };
  }

  // Case 1: Autocompleting the command itself (first token, no trailing space)
  if (parts.length === 1 && !endsWithSpace) {
    const prefix = parts[0].toLowerCase();

    // Check script execution like ./nexus-
    if (prefix.startsWith('./') || prefix.startsWith('/') || prefix.startsWith('~/')) {
      return completePath(prefix, cwd, vfs, true);
    }

    const matches = availableCommands.filter((cmd) => cmd.startsWith(prefix));
    if (matches.length === 1) {
      return { replacement: matches[0] + ' ' };
    } else if (matches.length > 1) {
      const common = getCommonPrefix(matches);
      return { replacement: common, options: matches };
    }
    return null;
  }

  // Case 2: Autocompleting path argument
  const targetToken = endsWithSpace ? '' : parts[parts.length - 1];
  const result = completePath(targetToken, cwd, vfs, false);

  if (!result) return null;

  if (result.replacement) {
    const leadingParts = endsWithSpace ? parts : parts.slice(0, -1);
    const prefixStr = leadingParts.length > 0 ? leadingParts.join(' ') + ' ' : '';
    return {
      replacement: prefixStr + result.replacement + (result.isDir ? '' : ' '),
      options: result.options,
    };
  }

  return result;
}

function completePath(
  targetToken: string,
  cwd: string,
  vfs: FileSystem,
  onlyExecutables = false
): AutocompleteResult | null {
  const targetDirResolved = targetToken.includes('/')
    ? resolve(cwd, dirname(targetToken))
    : cwd;

  const filePrefix = targetToken.includes('/') ? basename(targetToken) : targetToken;

  try {
    const entries = vfs.readDir(targetDirResolved);
    let candidates = entries.filter((e) => e.name.startsWith(filePrefix));

    if (onlyExecutables) {
      candidates = candidates.filter((e) => e.isExecutable || e.isDirectory);
    }

    if (candidates.length === 0) return null;

    if (candidates.length === 1) {
      const match = candidates[0];
      const dirPrefix = targetToken.includes('/')
        ? targetToken.slice(0, targetToken.lastIndexOf('/') + 1)
        : targetToken.startsWith('./')
        ? './'
        : '';
      const full = dirPrefix + match.name + (match.isDirectory ? '/' : '');
      return { replacement: full, isDir: match.isDirectory };
    }

    const names = candidates.map((c) => c.name + (c.isDirectory ? '/' : ''));
    const commonName = getCommonPrefix(names);
    const dirPrefix = targetToken.includes('/')
      ? targetToken.slice(0, targetToken.lastIndexOf('/') + 1)
      : '';

    return {
      replacement: dirPrefix + commonName,
      options: names,
    };
  } catch {
    return null;
  }
}

function getCommonPrefix(strings: string[]): string {
  if (strings.length === 0) return '';
  let prefix = strings[0];
  for (let i = 1; i < strings.length; i++) {
    while (!strings[i].startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (prefix === '') return '';
    }
  }
  return prefix;
}
