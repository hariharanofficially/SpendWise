import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
for (const workspace of ['backend', 'frontend']) {
  const file = workspace + '/.env';
  if (existsSync(file)) continue;
  const example = readFileSync(file + '.example', 'utf8');
  writeFileSync(
    file,
    example.replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(48).toString('hex')),
    { flag: 'wx' },
  );
  console.log('Created ' + file);
}
