import { mkdir, copyFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'out');

await mkdir(join(out, 'extension/ui'), { recursive: true });
await mkdir(join(out, 'extension/assets'), { recursive: true });
await mkdir(join(out, 'extension/bridge'), { recursive: true });

await copyFile(join(src, 'extension/ui/popup.html'), join(out, 'extension/ui/popup.html'));
await copyFile(join(src, 'extension/assets/manifest.json'), join(out, 'extension/assets/manifest.json'));
await copyFile(join(src, 'extension/bridge/background.js'), join(out, 'extension/bridge/background.js'));
await copyFile(join(src, 'extension/content.js'), join(out, 'extension/content.js'));

console.log(`Built ${out}`);
