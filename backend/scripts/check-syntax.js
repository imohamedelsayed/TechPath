const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function collect(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? collect(fullPath) : /\.(?:js|cjs)$/.test(entry.name) ? [fullPath] : [];
  });
}
const files = [...collect(path.join(__dirname, '../src')), ...collect(path.join(__dirname, '../prisma'))];
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) { process.stderr.write(result.stderr || result.stdout); process.exitCode = 1; }
}
if (!process.exitCode) process.stdout.write(`Syntax OK for ${files.length} backend JavaScript files.\n`);
