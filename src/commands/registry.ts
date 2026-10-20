import type { CommandContext, CommandDefinition } from '../types/shell';

export class CommandRegistry {
  private commands: Map<string, CommandDefinition> = new Map();
  private aliases: Map<string, string> = new Map();

  register(def: CommandDefinition) {
    this.commands.set(def.name.toLowerCase(), def);
    if (def.aliases) {
      for (const alias of def.aliases) {
        this.aliases.set(alias.toLowerCase(), def.name.toLowerCase());
      }
    }
  }

  get(name: string): CommandDefinition | undefined {
    const lower = name.toLowerCase();
    const resolvedName = this.aliases.get(lower) || lower;
    return this.commands.get(resolvedName);
  }

  has(name: string): boolean {
    const lower = name.toLowerCase();
    return this.commands.has(lower) || this.aliases.has(lower);
  }

  getAll(): CommandDefinition[] {
    return Array.from(this.commands.values());
  }

  getCommandNames(): string[] {
    const names = new Set<string>();
    for (const [name] of this.commands) {
      names.add(name);
    }
    for (const [alias] of this.aliases) {
      names.add(alias);
    }
    return Array.from(names).sort();
  }

  async execute(ctx: CommandContext): Promise<number> {
    const cmdName = ctx.command.toLowerCase();
    const def = this.get(cmdName);

    if (!def) {
      ctx.error(`command not found: ${cmdName}. Type 'help' for available commands.`);
      return 127;
    }

    try {
      const res = await def.action(ctx);
      return typeof res === 'number' ? res : 0;
    } catch (err: any) {
      ctx.error(`Error executing '${cmdName}': ${err.message || err}`);
      return 1;
    }
  }
}

export const commandRegistry = new CommandRegistry();
