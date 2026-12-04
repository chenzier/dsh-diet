import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function findPackageRoot() {
  let directory = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(join(directory, 'package.json'))) {
    const parent = dirname(directory);
    if (parent === directory) throw new Error('Cannot locate the dsh-diet package root');
    directory = parent;
  }
  return directory;
}

const packageRoot = findPackageRoot();
export const assetsPath = (...parts) => join(packageRoot, 'assets', ...parts);
export const configPath = (...parts) => join(packageRoot, 'config', ...parts);
