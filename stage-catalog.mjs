// Run locally with Node 24+ to rehearse a D1 import using only the public catalog.
import { DatabaseSync } from 'node:sqlite';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

const client = await readFile(new URL('./supabase-client.js', import.meta.url), 'utf8');
const url = client.match(/SUPABASE_URL = '(https:\/\/[a-z0-9]+\.supabase\.co)'/)?.[1];
const publishable = client.match(/SUPABASE_PUBLISHABLE_KEY = '(sb_publishable_[^']+)'/)?.[1];
if (!url || !publishable) throw Error('Periksa konfigurasi publik Supabase.');
const timestamps = { dibuat_pada: 'TEXT', diperbarui_pada: 'TEXT' };
const named = { id: 'TEXT PRIMARY KEY NOT NULL', nama: 'TEXT NOT NULL' };
const flag = 'INTEGER NOT NULL';
const tables = {
  markaz_program: { ...named, deskripsi: 'TEXT', pendaftaran_dibuka: flag, ...timestamps },
  markaz_mata_pelajaran: { ...named, deskripsi: 'TEXT', ...timestamps },
  markaz_paket: {
    ...named, id_program: 'TEXT NOT NULL REFERENCES markaz_program(id)',
    mode_pemilihan: 'TEXT', pendaftaran_dibuka: flag, minimal_mata_pelajaran: 'INTEGER',
    maksimal_mata_pelajaran: 'INTEGER', ...timestamps
  },
  markaz_program_mata_pelajaran: {
    id: 'TEXT PRIMARY KEY NOT NULL', id_program: 'TEXT NOT NULL REFERENCES markaz_program(id)',
    id_mata_pelajaran: 'TEXT NOT NULL REFERENCES markaz_mata_pelajaran(id)', aktif: flag, ...timestamps
  }
};

async function readCatalog(name, columns) {
  const endpoint = new URL('/rest/v1/' + name, url);
  endpoint.searchParams.set('select', columns.join(','));
  endpoint.searchParams.set('order', 'id.asc');
  const response = await fetch(endpoint, {
    headers: { apikey: publishable, Prefer: 'count=exact' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw Error(name + ' HTTP ' + response.status);
  const rows = await response.json();
  const total = response.headers.get('content-range')?.split('/')[1];
  if (!rows.length || Number(total) !== rows.length) throw Error('Katalog kosong atau terpotong: ' + name);
  return rows;
}

function literal(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (Number.isSafeInteger(value)) return String(value);
  if (typeof value !== 'string' || value.includes('\0')) throw Error('Nilai katalog tidak valid.');
  return "'" + value.replaceAll("'", "''") + "'";
}

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON');
const statements = [];
for (const [name, schema] of Object.entries(tables)) {
  const columns = Object.keys(schema);
  const rows = await readCatalog(name, columns);
  const definition = columns.map(key => key + ' ' + schema[key]).join(', ');
  const create = 'CREATE TABLE ' + name + ' (' + definition + ') STRICT;';
  const inserts = rows.map(row => {
    const values = columns.map(column => literal(row[column])).join(', ');
    return 'INSERT INTO ' + name + ' (' + columns.join(', ') + ') VALUES (' + values + ');';
  });
  db.exec([create, ...inserts].join('\n'));
  const restored = db.prepare('SELECT * FROM ' + name + ' ORDER BY id').all();
  const expected = new Map(rows.map(row => [String(row.id), row]));
  if (restored.length !== rows.length) throw Error('Jumlah berbeda: ' + name);
  for (const record of restored) {
    const original = expected.get(record.id);
    for (const column of columns) {
      const value = original[column];
      const normalized = typeof value === 'boolean' ? Number(value) : value;
      if (record[column] !== normalized) throw Error('Nilai berbeda: ' + name + '.' + column);
    }
  }
  statements.push(create, ...inserts);
  console.log(name, restored.length);
}
if (db.prepare('PRAGMA foreign_key_check').all().length) throw Error('Relasi tidak valid.');
db.close();
const staging = new URL('./.migration-local/', import.meta.url);
await mkdir(staging, { recursive: true });
await writeFile(new URL('catalog.sql', staging), statements.join('\n') + '\n');
console.log('Katalog lolos uji SQLite lokal. Impor hanya ke database D1 uji kosong.');

