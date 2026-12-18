import { mkdir, copyFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = join(root, 'dist');
const files = [
  'index.html', 'login.html', 'register.html', 'student-dash.html', 'teacher-dash.html',
  'admin-dash.html', 'executive-dash.html', 'dev-dash.html', 'styles.css', 'portal.css',
  'app.js', 'config.js', 'supabase-client.js', 'pwa.js', 'sw.js', 'manifest.json',
  'assets/modul-markaz.jpg', 'motion.js', 'taalo.js', 'taalo-config.js', 'quiz.js'
];
for (const folder of ['assets/icons', 'assets/taalo']) {
  for (const name of await readdir(join(root, folder))) {
    if (/^[\w-]+\.(jpg|png)$/.test(name)) files.push(folder + '/' + name);
  }
}
await mkdir(out, { recursive: true });
const existing = await readdir(out, { recursive: true, withFileTypes: true });
for (const item of existing) {
  const relative = join(item.parentPath, item.name).slice(out.length + 1).replaceAll('\\', '/');
  if (item.isSymbolicLink() || (!item.isDirectory() && relative !== '_headers' && !files.includes(relative))) {
    throw new Error('Berkas tak dikenal di dist: ' + relative);
  }
}
for (const folder of ['assets/icons', 'assets/taalo']) {
  await mkdir(join(out, folder), { recursive: true });
}
for (const file of files) await copyFile(join(root, file), join(out, file));
await writeFile(join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/sw.js
  Cache-Control: no-cache, must-revalidate
/manifest.json
  Cache-Control: no-cache, must-revalidate
`);
console.log(files.length + ' berkas publik Markaz siap di dist.');

