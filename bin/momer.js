#!/usr/bin/env node

import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const entryPoint = join(__dirname, '..', 'src', 'index.tsx');

const result = spawnSync(
  'npx',
  ['tsx', entryPoint, ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    cwd: join(__dirname, '..'),
  }
);

process.exit(result.status || 0);
