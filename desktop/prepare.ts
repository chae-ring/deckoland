// Builds the game and copies the single-file solo build next to the desktop shell's walk page.
import { copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const build = Bun.spawnSync(['bun', 'scripts/build.ts'], { cwd: root, stdout: 'inherit', stderr: 'inherit' });
if (build.exitCode !== 0) process.exit(build.exitCode ?? 1);
// The file name is Korean; match it by its ending so Unicode normalisation cannot get in the way.
const single = readdirSync(root).find((name) => name.normalize('NFC').endsWith('플레이.html'));
if (!single) throw new Error('single-file build not found');
copyFileSync(join(root, single), join(root, 'desktop', 'web', 'game.html'));
console.log('desktop/web/game.html ready');
