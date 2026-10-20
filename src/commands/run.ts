import type { CommandContext } from '../types/shell';
import { resolve } from '../vfs/path';

export async function executeScript(scriptPath: string, ctx: CommandContext): Promise<number> {
  const fullPath = resolve(ctx.cwd, scriptPath);

  try {
    const stat = ctx.vfs.stat(fullPath);
    if (!stat) {
      ctx.error(`sh: ${scriptPath}: No such file or directory`);
      return 127;
    }
    if (stat.isDirectory) {
      ctx.error(`sh: ${scriptPath}: Is a directory`);
      return 126;
    }

    const content = ctx.vfs.readFile(fullPath);
    const lines = content.split('\n');

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      if (line.startsWith('sleep ')) {
        const msStr = line.slice(6).trim();
        const ms = parseInt(msStr, 10) || 500;
        await new Promise((r) => setTimeout(r, ms));
        continue;
      }

      if (line.startsWith('echo ')) {
        let echoStr = line.slice(5).trim();
        // remove surrounding quotes if present
        if (
          (echoStr.startsWith('"') && echoStr.endsWith('"')) ||
          (echoStr.startsWith("'") && echoStr.endsWith("'"))
        ) {
          echoStr = echoStr.slice(1, -1);
        }
        ctx.print(echoStr);
        continue;
      }

      // Subcommand execution
      await ctx.execute(line);
    }

    return 0;
  } catch (err: any) {
    ctx.error(`sh: execution error: ${err.message}`);
    return 1;
  }
}
