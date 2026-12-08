// downloads every story submission


import { connect } from '@tidbcloud/serverless';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = 'submissions-export';

if (!process.env.TIDB_URL) {
  console.error('TIDB_URL is not set. Put it in .env or export it first.');
  process.exit(1);
}

const conn = connect({ url: process.env.TIDB_URL });


const safe = (s) =>
  String(s ?? '').replace(/[^a-zA-Z0-9._ -]/g, '_').trim().slice(0, 80) || 'untitled';

const rows = await conn.execute(
  'SELECT id, email, title, author_info, blurb, file_name, file_type FROM submissions ORDER BY id'
);

console.log(`Found ${rows.length} submission(s).`);
await mkdir(OUT_DIR, { recursive: true });

for (const row of rows) {
  const folder = join(OUT_DIR, `${String(row.id).padStart(4, '0')} - ${safe(row.title)}`);
  await mkdir(folder, { recursive: true });

  const info = [
    `ID:        ${row.id}`,
    `Title:     ${row.title}`,
    `Email:     ${row.email}`,
    `File:      ${row.file_name ?? '(none)'} (${row.file_type ?? 'unknown type'})`,
    '',
    'Author info:',
    row.author_info ?? '',
    '',
    'Blurb:',
    row.blurb ?? '',
    ''
  ].join('\n');
  await writeFile(join(folder, 'info.txt'), info);


  const [fileRow] = await conn.execute(
    'SELECT TO_BASE64(file_data) AS b64 FROM submissions WHERE id = ?',
    [row.id]
  );

  if (fileRow?.b64) {
    const bytes = Buffer.from(fileRow.b64, 'base64'); // ignores the newlines TO_BASE64 adds
    await writeFile(join(folder, safe(row.file_name ?? 'story')), bytes);
    console.log(`  #${row.id} "${row.title}" -> ${folder} (${bytes.length} bytes)`);
  } else {
    console.log(`  #${row.id} "${row.title}" -> ${folder} (no file attached)`);
  }
}

console.log(`\nDone. Open the "${OUT_DIR}" folder to see them.`);
