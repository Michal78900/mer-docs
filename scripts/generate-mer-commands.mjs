// Reads the Remote Admin commands from a MapEditorReborn checkout and writes
// them to src/data/generated/mer-commands.json for /reference/commands/.
//
// Usage: node scripts/generate-mer-commands.mjs [path/to/MapEditorReborn]
// Default path: ../MapEditorReborn

import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, dirname, basename, relative } from 'node:path';

const repo = resolve(process.argv[2] ?? '../MapEditorReborn');
const commandsDir = join(repo, 'MER', 'Commands');
const outDir = resolve('src', 'data', 'generated');

/** Every .cs file under `dir`, recursively. */
function csFiles(dir) {
	return readdirSync(dir).flatMap((entry) => {
		const path = join(dir, entry);
		return statSync(path).isDirectory() ? csFiles(path) : path.endsWith('.cs') ? [path] : [];
	});
}

/** Extracts one command from a C# source file, or null if it isn't one. */
function parseCommand(path) {
	const source = readFileSync(path, 'utf8');
	const name = source.match(/string\s+Command\s*=>\s*"([^"]+)"/)?.[1];
	if (!name) return null;

	const aliasList = source.match(/string\[\]\s+Aliases\s*(?:=>|\{\s*get;\s*\}\s*=)\s*\[([^\]]*)\]/)?.[1] ?? '';
	const aliases = [...aliasList.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
	const description = source.match(/string\s+Description\s*=>\s*"([^"]*)"/)?.[1] ?? '';

	// The permission each command checks: `mpr.{Command}` or a literal like `mpr.position`.
	const permRaw = source.match(/HasAnyPermission\(\$?"(mpr\.[^"]+)"\)/)?.[1];
	const permission = permRaw?.replace('{Command}', name) ?? null;

	// Usage lines the command prints, e.g. "mp position set (x) (y) (z)".
	const usage = [...source.matchAll(/"((?:\\n)*(?:[^"]*?Usage:\s*)?(mp [^"\\]+))/g)].map((m) => m[2].trim().replace('{foundProperty.Name}', '<property>'));

	return {
		name,
		aliases,
		description,
		permission,
		usage: [...new Set(usage)],
		isParent: /:\s*ParentCommand\b/.test(source),
		// Only commands that refuse the server console explicitly; others may still need a player.
		playerOnly: /can't be run from the server console/.test(source),
		file: relative(repo, path),
	};
}

/** Classes a parent command registers, e.g. `RegisterCommand(new Add())` → `Add`. */
const registered = (source) => [...source.matchAll(/RegisterCommand\(new\s+(\w+)\(\)\)/g)].map((m) => m[1]);

const files = csFiles(commandsDir);
const byFile = new Map(files.map((f) => [f, parseCommand(f)]));

// Top-level subcommands, in the order the parent command registers them.
const rootFile = join(commandsDir, 'MapEditorParentCommand.cs');
const root = byFile.get(rootFile);
const rootSource = readFileSync(rootFile, 'utf8');

/** The file of a class registered by `parentFile`: a sibling folder, or `SubCommands/` next to it. */
function findClassFile(className, parentFile) {
	const candidates = files.filter((f) => basename(f, '.cs') === className && f !== parentFile);
	const sub = candidates.find((f) => dirname(f) === join(dirname(parentFile), 'SubCommands'));
	return sub ?? candidates.find((f) => !f.includes('SubCommands')) ?? candidates[0];
}

const commands = registered(rootSource).map((className) => {
	const file = findClassFile(className, rootFile);
	const command = byFile.get(file);
	if (!command) throw new Error(`Command class ${className} not found`);
	const subcommands = command.isParent
		? registered(readFileSync(file, 'utf8')).map((sub) => {
				const subCommand = byFile.get(findClassFile(sub, file));
				if (!subCommand) throw new Error(`Subcommand class ${sub} of ${className} not found`);
				return subCommand;
			})
		: [];
	return { ...command, subcommands };
});

const result = {
	root: { name: root.name, aliases: root.aliases },
	commands,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'mer-commands.json'), JSON.stringify(result, null, '\t') + '\n');
console.log(`Wrote ${commands.length} commands: ${commands.map((c) => c.name).join(', ')}`);
