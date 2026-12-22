// Reads MER's config class from a MapEditorReborn checkout and writes
// src/data/generated/mer-config.json for /reference/config/: every setting
// with its YAML key, type, default and description, plus the default
// config.yml exactly as LabAPI writes it.
//
// Usage: node scripts/generate-mer-config.mjs [path/to/MapEditorReborn]
// Default path: ../MapEditorReborn

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repo = resolve(process.argv[2] ?? '../MapEditorReborn');
const configFile = join(repo, 'MER', 'Configs', 'Config.cs');
const outDir = resolve('src', 'data', 'generated');

const source = readFileSync(configFile, 'utf8');

/** LabAPI's YAML naming (UnderscoredNamingConvention): `AutoSelect` → `auto_select`. */
const yamlKey = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** Joins the C# string literals of a `[Description(...)]` argument and unescapes them. */
const joinLiterals = (args) =>
	[...args.matchAll(/"((?:[^"\\]|\\.)*)"/g)]
		.map((m) => m[1])
		.join('')
		.replace(/\\n/g, '\n')
		.replace(/\\"/g, '"')
		.replace(/\\\\/g, '\\');

/** C# default value → YAML value. */
function yamlValue(type, raw) {
	if (raw === undefined) return type.startsWith('List<') ? '[]' : '';
	const value = raw.trim();
	if (value === '[]' || /^new\s*\(\s*\)$/.test(value)) return '[]';
	if (/^".*"$/.test(value)) return value.slice(1, -1);
	return value;
}

const settings = [];
// An optional [Description(...)] (possibly spanning lines) followed by a public auto-property.
const propRe =
	/(?:\[Description\(([\s\S]*?)\)\]\s*)?public\s+([\w<>,\s]+?)\s+(\w+)\s*\{\s*get;\s*set;\s*\}(?:\s*=\s*([^;]+);)?/g;
for (const [, descArgs, type, name, def] of source.matchAll(propRe)) {
	settings.push({
		name,
		key: yamlKey(name),
		type: type.trim(),
		default: yamlValue(type.trim(), def),
		description: descArgs ? joinLiterals(descArgs) : '',
	});
}

// Plain-text description for tables: without the YAML comment markers.
for (const s of settings) {
	s.text = s.description
		.split('\n')
		.map((line) => line.replace(/^#\s?/, ''))
		.join('\n')
		.trim();
}

// The default config.yml: each description line becomes a `# ` comment above its key.
// A trailing newline in a description becomes an empty line, as LabAPI writes it.
const yaml = settings
	.map((s) => {
		const lines = s.description ? s.description.split('\n') : [];
		const comment = lines.map((line, i) =>
			i === lines.length - 1 && line === '' ? '' : line.startsWith('#') ? line : `# ${line}`,
		);
		return [...comment, `${s.key}: ${s.default}`].join('\n');
	})
	.join('\n');

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'mer-config.json'), JSON.stringify({ settings, yaml: yaml + '\n' }, null, '\t') + '\n');
console.log(`Wrote ${settings.length} settings: ${settings.map((s) => s.key).join(', ')}`);
