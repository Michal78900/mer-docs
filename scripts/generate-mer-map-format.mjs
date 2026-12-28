// Reads the map file structure from a MapEditorReborn checkout and writes
// src/data/generated/mer-map-format.json for /reference/map-format/: one
// section per object type, with every saved property, its type and default.
//
// Usage: node scripts/generate-mer-map-format.mjs [path/to/MapEditorReborn]
// Default path: ../MapEditorReborn

import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';

const repo = resolve(process.argv[2] ?? '../MapEditorReborn');
const serializableDir = join(repo, 'MER', 'Features', 'Serializable');
const outDir = resolve('src', 'data', 'generated');

/** Map YAML naming (UnderscoredNamingConvention): `ItemSpawnpoints` → `item_spawnpoints`. */
const yamlKey = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z])([A-Z][a-z])/g, '$1_$2').toLowerCase();

const csFiles = (dir) =>
	readdirSync(dir).flatMap((e) => {
		const p = join(dir, e);
		return statSync(p).isDirectory() ? csFiles(p) : p.endsWith('.cs') ? [p] : [];
	});
const sources = new Map(csFiles(serializableDir).map((f) => [basename(f, '.cs'), readFileSync(f, 'utf8')]));

// Defaults the source only gives as numbers or game constants, written the way
// they appear in a saved map (checked against real map files).
const knownDefaults = {
	'(PrimitiveFlags)3': 'Collidable, Visible',
	'TextToy.DefaultDisplaySize': 'game default',
	'string.Empty': "''",
};

/** C# default value → how it looks in the map file. */
function prettyDefault(raw) {
	if (raw === undefined) return null;
	let v = raw.trim();
	if (v in knownDefaults) return knownDefaults[v];
	if (v === 'Vector3.zero') return '(0.000, 0.000, 0.000)';
	if (v === 'Vector3.one') return '(1.000, 1.000, 1.000)';
	if (v === '[]' || /^new\s*\(\s*\)$/.test(v)) return '[]';
	v = v.replace(/^\(\w+\)(-?\d+)$/, '$1'); // (PrimitiveFlags)3 → 3
	v = v.replace(/^(-?\d+(?:\.\d+)?)f$/, '$1'); // 5f → 5
	v = v.replace(/^"(.*)"$/, '$1');
	v = v.replace(/^[A-Z]\w*\.(\w+)$/, '$1'); // DoorType.Lcz → Lcz
	return v;
}

/** Public auto-properties of one class, in source order. */
function properties(source) {
	const props = [];
	const re = /(\[YamlIgnore\]\s*)?public\s+(?:virtual\s+|override\s+)?([\w<>,.?\s]+?)\s+(\w+)\s*\{\s*get;\s*set;\s*\}(?:\s*=\s*([^;]+);)?/g;
	for (const [, ignored, type, name, def] of source.matchAll(re)) {
		props.push({ name, key: yamlKey(name), type: type.trim(), default: prettyDefault(def), ignored: Boolean(ignored) });
	}
	return props;
}

const base = properties(sources.get('SerializableObject')).filter((p) => !p.ignored);

// The sections of a map file, in the order MapSchematic declares them.
const sections = [];
const mapSource = sources.get('MapSchematic');
for (const [, cls, name] of mapSource.matchAll(/public\s+Dictionary<string,\s*(\w+)>\s+(\w+)\s*\{\s*get;\s*set;\s*\}/g)) {
	const own = properties(sources.get(cls) ?? '');
	const ignored = new Set(own.filter((p) => p.ignored).map((p) => p.name));
	const ownNames = new Set(own.map((p) => p.name));
	const props = [
		...own.filter((p) => !p.ignored && !base.some((b) => b.name === p.name)),
		...base.filter((b) => !ignored.has(b.name)).map((b) => (ownNames.has(b.name) ? own.find((p) => p.name === b.name) : b)),
	].map(({ ignored: _, ...p }) => p);
	sections.push({ name, key: yamlKey(name), class: cls, properties: props });
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'mer-map-format.json'), JSON.stringify({ sections }, null, '\t') + '\n');
console.log(`Wrote ${sections.length} map sections: ${sections.map((s) => s.key).join(', ')}`);
