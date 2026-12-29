// Wrap server/bumper.rules so the Firestore emulator can load it. The live file is a fragment.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const frag = readFileSync(join(root, 'server/bumper.rules'), 'utf8');
const out = join(root, 'tests/slow/firestore.rules');
mkdirSync(dirname(out), {recursive: true});
writeFileSync(out, `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
${frag}
  }
}
`);
