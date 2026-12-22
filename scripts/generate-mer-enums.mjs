// Reads the enums from a MapEditorReborn checkout and writes them to
// src/data/generated/mer-enums.json. Each enum gets its own reference page.
//
// Usage: node scripts/generate-mer-enums.mjs [path/to/MapEditorReborn]
// Default path: ../MapEditorReborn

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repo = resolve(process.argv[2] ?? '../MapEditorReborn');
const enumDir = join(repo, 'MER', 'Features', 'Enums');
const outDir = resolve('src', 'data', 'generated');

/** Text of a `///` doc comment line, without tags; empty for anything else. */
function docText(line) {
	const doc = line.trim().match(/^\/\/\/\s?(.*)$/);
	return doc ? doc[1].replace(/<\/?summary>/g, '').replace(/\/+/g, '').trim() : null;
}

/** The `///` comment block that ends right before `index` in `source`. */
function docBefore(source, index) {
	const lines = source.slice(0, index).split('\n');
	lines.pop(); // the line the enum declaration starts on
	const parts = [];
	while (lines.length) {
		const text = docText(lines[lines.length - 1]);
		if (text === null) break;
		if (text) parts.unshift(text);
		lines.pop();
	}
	return parts.join(' ');
}

/** Parses every `enum` in a C# source file. */
function parseEnums(source) {
	const enums = {};
	const enumRe = /enum\s+(\w+)(?:\s*:\s*\w+)?\s*\{([\s\S]*?)\}/g;
	for (const match of source.matchAll(enumRe)) {
		const [, name, body] = match;
		const members = [];
		let summary = [];
		let next = 0;
		for (const raw of body.split('\n')) {
			const text = docText(raw);
			if (text !== null) {
				if (text) summary.push(text);
				continue;
			}
			const member = raw.trim().match(/^(\w+)\s*(?:=\s*(-?\d+))?\s*,?$/);
			if (!member) continue;
			const value = member[2] !== undefined ? Number(member[2]) : next;
			members.push({ name: member[1], value, description: summary.join(' ') });
			next = value + 1;
			summary = [];
		}
		enums[name] = { description: docBefore(source, match.index), members };
	}
	return enums;
}

const result = {};
for (const file of readdirSync(enumDir).filter((f) => f.endsWith('.cs')).sort()) {
	Object.assign(result, parseEnums(readFileSync(join(enumDir, file), 'utf8')));
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'mer-enums.json'), JSON.stringify(result, null, '\t') + '\n');
console.log(`Wrote ${Object.keys(result).length} enums: ${Object.keys(result).join(', ')}`);
