
import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { connect } from '@tidbcloud/serverless';

const maxFileSize = 5 * 1024 * 1024;
const maxBatchSize = 50 * 1024 * 1024;
const allowedGrades = ['4', '5', '6', '7', '8'];

/** @param {FormDataEntryValue | null} value */
function readText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** @param {File} file */
async function encodeFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 8192;
  let binary = '';
  for (let start = 0; start < bytes.length; start += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(start, start + chunkSize));
  }
  return btoa(binary);
}

/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    error(400, 'The submission could not be read. Please choose your files again.');
  }

  const isTeacher = form.get('source') === 'teacher';
  const email = readText(form.get('email'));
  const school = readText(form.get('schoolname')) || readText(form.get('school'));
  const teacher = readText(form.get('teacher'));
  const blurb = readText(form.get('blurb'));
  const files = form.getAll('file');
  const titles = form.getAll('title').map(readText);
  // one list of authors (and their grades) per story
  const names = isTeacher ? files.map((_, index) => form.getAll(`info-${index}`).map(readText)) : [form.getAll('info').map(readText)];
  const grades = isTeacher ? files.map((_, index) => form.getAll(`grade-${index}`).map(readText)) : [form.getAll('grade').map(readText)];

  if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 255) {
    error(400, 'Please enter a valid email address.');
  }
  if (!school || school.length > 255) error(400, 'Please enter a school.');
  if (!files.length || titles.length !== files.length || names.length !== files.length) {
    error(400, 'Please provide a file, title, and author name for each story.');
  }
  if (names.some((authors, index) => !authors.length || authors.length !== grades[index].length)) {
    error(400, 'Please provide a name and grade for each author.');
  }
  if (titles.some((title) => !title || title.length > 255) || names.flat().some((name) => !name || name.length > 1000)) {
    error(400, 'Please enter a title and author name for each story.');
  }
  if (grades.flat().some((grade) => !allowedGrades.includes(grade))) {
    error(400, 'Please choose a grade from 4 through 8 for each author.');
  }

  if (isTeacher) {
    if (!teacher || teacher.length > 1000) error(400, 'Please enter the teacher’s name.');
  } else {
    if (files.length !== 1) error(400, 'Please submit one story at a time.');
    if (!blurb || blurb.split(/\s+/).length > 50 || new TextEncoder().encode(blurb).length > 65535) {
      error(400, 'Please enter a blurb of up to 50 words.');
    }
    if (form.get('terms') !== 'true') error(400, 'Please agree to the Terms of Publication.');
  }

  let totalSize = 0;
  const stories = [];
  for (const [index, file] of files.entries()) {
    if (!(file instanceof File) || !file.size) error(400, 'Please choose a non-empty file for each story.');
    if (!/\.(pdf|doc|docx)$/i.test(file.name) || file.name.length > 255) {
      error(400, 'Only .pdf, .doc, and .docx files are allowed, with filenames up to 255 characters.');
    }
    if (file.size > maxFileSize) error(400, 'Each file must be 5 MB or smaller.');
    totalSize += file.size;
    if (totalSize > maxBatchSize) error(400, 'Files must total 50 MB or less per submission.');

    const authors = names[index].map((name, author) => `${name} (Grade ${grades[index][author]})`);
    const authorInfo = [...authors, `School: ${school}`];
    if (isTeacher) authorInfo.push(`Teacher: ${teacher}`);
    else authorInfo.push('Publication terms accepted: Yes');
    stories.push({ file, title: titles[index], authorInfo: authorInfo.join('\n') });
  }

  const conn = connect({ url: env.TIDB_URL });
  const transaction = await conn.begin();
  try {
    for (const { file, title, authorInfo } of stories) {
      await transaction.execute(
        `INSERT INTO submissions (email, title, author_info, blurb, file_name, file_type, file_data)
         VALUES (?, ?, ?, ?, ?, ?, FROM_BASE64(?))`,
        [email, title, authorInfo, isTeacher ? null : blurb, file.name, file.type, await encodeFile(file)]
      );
    }
    await transaction.commit();
  } catch (cause) {
    await transaction.rollback().catch(() => {});
    throw cause;
  }

  return json({ ok: true, count: stories.length });
}
