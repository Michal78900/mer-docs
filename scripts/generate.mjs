// Runs every generator against one MapEditorReborn checkout.
// Usage: npm run generate [-- path/to/MapEditorReborn]   (default ../MapEditorReborn)
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = process.argv[2] ?? '../MapEditorReborn';

for (const script of ['generate-mer-enums.mjs', 'generate-mer-commands.mjs', 'generate-mer-config.mjs', 'generate-mer-map-format.mjs']) {
	execFileSync(process.execPath, [join(here, script), repo], { stdio: 'inherit' });
}
