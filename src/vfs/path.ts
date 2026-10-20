/**
 * POSIX-compliant Path Resolver for NexusOS VFS
 */

export const HOME_DIR = '/home/john';

export function normalize(path: string): string {
  if (!path || path === '.') return '/';

  // Replace backslashes if any
  let p = path.replace(/\\/g, '/');

  // Collapse multiple slashes
  p = p.replace(/\/+/g, '/');

  const isAbsolute = p.startsWith('/');
  const segments = p.split('/').filter(Boolean);
  const resolved: string[] = [];

  for (const seg of segments) {
    if (seg === '.') {
      continue;
    } else if (seg === '..') {
      if (resolved.length > 0) {
        resolved.pop();
      }
    } else {
      resolved.push(seg);
    }
  }

  const result = (isAbsolute ? '/' : '') + resolved.join('/');
  return result === '' ? (isAbsolute ? '/' : '.') : result;
}

export function resolve(cwd: string, path: string): string {
  if (!path) return cwd || HOME_DIR;

  let target = path.trim();

  // Expand ~ to user home
  if (target === '~') {
    target = HOME_DIR;
  } else if (target.startsWith('~/')) {
    target = HOME_DIR + target.slice(1);
  }

  if (target.startsWith('/')) {
    return normalize(target);
  }

  const base = cwd.startsWith('/') ? cwd : '/' + cwd;
  return normalize(`${base}/${target}`);
}

export function dirname(path: string): string {
  const norm = normalize(path);
  if (norm === '/' || !norm.includes('/')) return '/';
  const lastSlash = norm.lastIndexOf('/');
  if (lastSlash === 0) return '/';
  return norm.slice(0, lastSlash);
}

export function basename(path: string): string {
  const norm = normalize(path);
  if (norm === '/') return '/';
  const parts = norm.split('/');
  return parts[parts.length - 1] || '';
}

export function join(...segments: string[]): string {
  return normalize(segments.filter(Boolean).join('/'));
}
