export interface PrintOptions {
  newLine?: boolean;
  className?: string;
  isHtml?: boolean;
}

export interface CommandContext {
  command: string;
  args: string[];
  flags: Record<string, boolean | string>;
  rawInput: string;
  cwd: string;
  setCwd: (path: string) => void;
  print: (text: string, options?: PrintOptions) => void;
  printHtml: (html: string) => void;
  error: (msg: string) => void;
  clear: () => void;
  execute: (input: string) => Promise<number | void>;
  vfs: any; // typed in vfs.ts
  terminal: any;
}

export interface CommandDefinition {
  name: string;
  description: string;
  usage?: string;
  category: 'filesystem' | 'system' | 'portfolio' | 'fun';
  aliases?: string[];
  action: (ctx: CommandContext) => Promise<number | void> | number | void;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  promptColor: string;
  textColor: string;
  glowColor: string;
  backgroundColor: string;
}
