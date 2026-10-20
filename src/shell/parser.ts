/**
 * POSIX Command-line Tokenizer & Parser
 * Supports double & single quotes, flags (-l, -a, -rf, --flag=value), and clean argument arrays.
 */

export interface ParsedCommandLine {
  command: string;
  args: string[];
  flags: Record<string, boolean | string>;
  redirection?: {
    type: '>' | '>>';
    target: string;
  };
  raw: string;
}

export function parseCommandLine(input: string): ParsedCommandLine {
  const trimmed = input.trim();
  if (!trimmed) {
    return { command: '', args: [], flags: {}, raw: input };
  }

  const tokens: string[] = [];
  let current = '';
  let inDoubleQuote = false;
  let inSingleQuote = false;
  let isEscaped = false;

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];

    if (isEscaped) {
      current += char;
      isEscaped = false;
      continue;
    }

    if (char === '\\' && !inSingleQuote) {
      isEscaped = true;
      continue;
    }

    if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (char === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }

    if (/\s/.test(char) && !inDoubleQuote && !inSingleQuote) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += char;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  if (tokens.length === 0) {
    return { command: '', args: [], flags: {}, raw: input };
  }

  const rawCmd = tokens[0];
  const command = rawCmd.toLowerCase();
  const rawArgs = tokens.slice(1);

  const args: string[] = [];
  const flags: Record<string, boolean | string> = {};
  let redirection: { type: '>' | '>>'; target: string } | undefined;

  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i];

    // Handle output redirection > or >>
    if (arg === '>' || arg === '>>') {
      const target = rawArgs[i + 1];
      if (target) {
        redirection = { type: arg as '>' | '>>', target };
        i++; // skip target
      }
      continue;
    }

    if (arg.startsWith('--')) {
      const eqIndex = arg.indexOf('=');
      if (eqIndex !== -1) {
        const flagName = arg.slice(2, eqIndex);
        const flagValue = arg.slice(eqIndex + 1);
        flags[flagName] = flagValue;
      } else {
        flags[arg.slice(2)] = true;
      }
    } else if (arg.startsWith('-') && arg.length > 1 && !arg.startsWith('---')) {
      // Single dash flag, can be clustered like -rf or -la
      const cluster = arg.slice(1);
      for (const f of cluster) {
        flags[f] = true;
      }
    } else {
      args.push(arg);
    }
  }

  return {
    command,
    args,
    flags,
    redirection,
    raw: input,
  };
}
