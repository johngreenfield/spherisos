export interface VFSMetadata {
  created: number;
  modified: number;
  mode: number; // e.g. 0o755 for executables/dirs, 0o644 for files
  owner: string;
}

export interface VFile {
  type: 'file';
  name: string;
  content: string;
  mimeType?: string;
  metadata: VFSMetadata;
}

export interface VDirectory {
  type: 'dir';
  name: string;
  children: Record<string, VNode>;
  metadata: VFSMetadata;
}

export type VNode = VFile | VDirectory;

export interface VFSStat {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
  modified: number;
  mode: number;
  isDirectory: boolean;
  isExecutable: boolean;
  owner: string;
}

export interface SerializedVFS {
  version: number;
  timestamp: number;
  root: VDirectory;
}
