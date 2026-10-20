/**
 * NexusOS Virtual File System (VFS)
 * In-memory hierarchical Unix tree with IndexedDB persistence and instant factory reset.
 */

import { get, set, del } from 'idb-keyval';
import type { SerializedVFS, VDirectory, VFSStat, VNode } from '../types/vfs';
import { basename, dirname, normalize } from './path';
import { generateSeedVFS } from './seed';

const STORAGE_KEY = 'nexus_vfs_tree_v3';

export class FileSystem {
  private root: VDirectory;
  private isLoaded: boolean = false;
  private saveTimeout: number | null = null;

  constructor() {
    this.root = generateSeedVFS();
  }

  async init(): Promise<void> {
    if (this.isLoaded) return;

    try {
      const saved = await get<SerializedVFS>(STORAGE_KEY);
      if (saved && saved.root && saved.root.type === 'dir') {
        this.root = saved.root;
      } else {
        this.root = generateSeedVFS();
        await this.persist();
      }
    } catch (err) {
      console.warn('Could not read IndexedDB VFS store. Falling back to fresh seed:', err);
      this.root = generateSeedVFS();
    }

    this.isLoaded = true;
  }

  async reset(): Promise<void> {
    try {
      await del(STORAGE_KEY);
    } catch {
      // ignore
    }
    this.root = generateSeedVFS();
    await this.persist();
  }

  private async persist(): Promise<void> {
    try {
      const payload: SerializedVFS = {
        version: 1,
        timestamp: Date.now(),
        root: this.root,
      };
      await set(STORAGE_KEY, payload);
    } catch (err) {
      console.warn('Failed to save VFS to IndexedDB:', err);
    }
  }

  private scheduleSave() {
    if (typeof window === 'undefined') return;
    if (this.saveTimeout !== null) {
      window.clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = window.setTimeout(() => {
      this.persist();
      this.saveTimeout = null;
    }, 250);
  }

  /**
   * Traverse the tree to locate a node and its parent
   */
  private findNode(path: string): { node: VNode | null; parent: VDirectory | null; name: string } {
    const norm = normalize(path);
    if (norm === '/') {
      return { node: this.root, parent: null, name: '' };
    }

    const segments = norm.split('/').filter(Boolean);
    let current: VNode = this.root;
    let parent: VDirectory | null = null;
    let name = '';

    for (let i = 0; i < segments.length; i++) {
      name = segments[i];
      if (current.type !== 'dir') {
        return { node: null, parent: null, name };
      }
      parent = current;
      const child: VNode | undefined = current.children[name];
      if (!child) {
        return { node: null, parent, name };
      }
      current = child;
    }

    return { node: current, parent, name };
  }

  exists(path: string): boolean {
    return this.findNode(path).node !== null;
  }

  stat(path: string): VFSStat | null {
    const { node } = this.findNode(path);
    if (!node) return null;

    const norm = normalize(path);
    const isDir = node.type === 'dir';
    const isExe = isDir || (node.metadata.mode & 0o111) !== 0 || node.name.endsWith('.sh');
    const size = isDir ? Object.keys(node.children).length : node.content.length;

    return {
      name: node.name || (norm === '/' ? '/' : basename(norm)),
      path: norm,
      type: node.type,
      size,
      modified: node.metadata.modified,
      mode: node.metadata.mode,
      isDirectory: isDir,
      isExecutable: isExe,
      owner: node.metadata.owner,
    };
  }

  readFile(path: string): string {
    const { node } = this.findNode(path);
    if (!node) {
      throw new Error(`No such file or directory: ${path}`);
    }
    if (node.type === 'dir') {
      throw new Error(`Is a directory: ${path}`);
    }
    return node.content;
  }

  writeFile(path: string, content: string, mode = 0o644): void {
    const norm = normalize(path);
    const parentPath = dirname(norm);
    const fileName = basename(norm);

    const { node: parentNode } = this.findNode(parentPath);
    if (!parentNode) {
      throw new Error(`Cannot create file '${path}': No such parent directory '${parentPath}'`);
    }
    if (parentNode.type !== 'dir') {
      throw new Error(`Cannot create file '${path}': '${parentPath}' is not a directory`);
    }

    const now = Date.now();
    const existing = parentNode.children[fileName];

    if (existing && existing.type === 'dir') {
      throw new Error(`Cannot overwrite directory '${fileName}' with file`);
    }

    const isSh = fileName.endsWith('.sh');
    const effectiveMode = isSh ? (mode | 0o755) : mode;

    parentNode.children[fileName] = {
      type: 'file',
      name: fileName,
      content,
      mimeType: isSh ? 'application/x-sh' : 'text/plain',
      metadata: {
        created: existing ? existing.metadata.created : now,
        modified: now,
        mode: effectiveMode,
        owner: 'john',
      },
    };

    parentNode.metadata.modified = now;
    this.scheduleSave();
  }

  mkdir(path: string, recursive = false): void {
    const norm = normalize(path);
    if (norm === '/') return;

    if (recursive) {
      const segments = norm.split('/').filter(Boolean);
      let currentPath = '';
      for (const seg of segments) {
        currentPath += '/' + seg;
        if (!this.exists(currentPath)) {
          this.createSingleDir(currentPath);
        } else if (!this.stat(currentPath)?.isDirectory) {
          throw new Error(`Cannot create directory '${currentPath}': File exists`);
        }
      }
      return;
    }

    this.createSingleDir(norm);
  }

  private createSingleDir(path: string) {
    const parentPath = dirname(path);
    const dirName = basename(path);

    const { node: parentNode } = this.findNode(parentPath);
    if (!parentNode) {
      throw new Error(`Cannot create directory '${path}': No such parent directory '${parentPath}'`);
    }
    if (parentNode.type !== 'dir') {
      throw new Error(`Cannot create directory '${path}': '${parentPath}' is not a directory`);
    }
    if (parentNode.children[dirName]) {
      throw new Error(`Cannot create directory '${dirName}': File exists`);
    }

    const now = Date.now();
    parentNode.children[dirName] = {
      type: 'dir',
      name: dirName,
      children: {},
      metadata: {
        created: now,
        modified: now,
        mode: 0o755,
        owner: 'john',
      },
    };

    parentNode.metadata.modified = now;
    this.scheduleSave();
  }

  readDir(path: string): VFSStat[] {
    const norm = normalize(path);
    const { node } = this.findNode(norm);
    if (!node) {
      throw new Error(`No such file or directory: ${path}`);
    }
    if (node.type !== 'dir') {
      throw new Error(`Not a directory: ${path}`);
    }

    const results: VFSStat[] = [];
    const childrenKeys = Object.keys(node.children).sort((a, b) => a.localeCompare(b));

    for (const key of childrenKeys) {
      const child = node.children[key];
      const isDir = child.type === 'dir';
      const isExe = isDir || (child.metadata.mode & 0o111) !== 0 || child.name.endsWith('.sh');
      const size = isDir ? Object.keys(child.children).length : child.content.length;

      results.push({
        name: child.name,
        path: norm === '/' ? `/${child.name}` : `${norm}/${child.name}`,
        type: child.type,
        size,
        modified: child.metadata.modified,
        mode: child.metadata.mode,
        isDirectory: isDir,
        isExecutable: isExe,
        owner: child.metadata.owner,
      });
    }

    return results;
  }

  remove(path: string, recursive = false): void {
    const norm = normalize(path);
    if (norm === '/' || norm === '/home' || norm === '/home/john') {
      throw new Error(`Permission denied: cannot remove root or home directory`);
    }

    const { node, parent, name } = this.findNode(norm);
    if (!node || !parent) {
      throw new Error(`No such file or directory: ${path}`);
    }

    if (node.type === 'dir') {
      const hasChildren = Object.keys(node.children).length > 0;
      if (hasChildren && !recursive) {
        throw new Error(`Directory not empty: ${path}`);
      }
    }

    delete parent.children[name];
    parent.metadata.modified = Date.now();
    this.scheduleSave();
  }

  copy(src: string, dest: string): void {
    const srcNode = this.findNode(src).node;
    if (!srcNode) {
      throw new Error(`No such file or directory: ${src}`);
    }

    const destStat = this.stat(dest);
    let finalDest = dest;
    if (destStat && destStat.isDirectory) {
      finalDest = `${dest}/${basename(src)}`;
    }

    if (srcNode.type === 'file') {
      this.writeFile(finalDest, srcNode.content, srcNode.metadata.mode);
    } else {
      throw new Error(`Copying directories is not supported without recursive flag`);
    }
  }

  move(src: string, dest: string): void {
    this.copy(src, dest);
    this.remove(src, true);
  }
}

export const vfs = new FileSystem();
