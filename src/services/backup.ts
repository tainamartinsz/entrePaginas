import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { db, SCHEMA_VERSION, type Book, type Note, type Goal, type Cover } from '../db/database';
import { validateBook } from './books';

interface Data {
  books: Book[];
  notes: Note[];
  goals: Goal[];
  covers: { bookId: string; type: string }[];
}

const sha256 = async (bytes: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

export async function exportBackup(): Promise<Uint8Array> {
  // leitura numa só transação, para o backup sair consistente
  const [books, notes, goals, covers] = await db.transaction(
    'r',
    [db.books, db.notes, db.readingGoals, db.bookCovers],
    () =>
      Promise.all([
        db.books.toArray(),
        db.notes.toArray(),
        db.readingGoals.toArray(),
        db.bookCovers.toArray()
      ])
  );
  const data: Data = {
    books,
    notes,
    goals,
    covers: covers.map((c) => ({ bookId: c.bookId, type: c.image.type }))
  };
  const files: Record<string, Uint8Array> = { 'data.json': strToU8(JSON.stringify(data)) };
  for (const c of covers) files[`covers/${c.bookId}`] = new Uint8Array(await c.image.arrayBuffer());
  const hashes: Record<string, string> = {};
  for (const [path, bytes] of Object.entries(files)) hashes[path] = await sha256(bytes);
  files['manifest.json'] = strToU8(
    JSON.stringify({
      app: 'midnight-library',
      schemaVersion: SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      hashes
    })
  );
  return zipSync(files);
}

/** Lê e valida sem tocar no banco. A tela mostra o resumo antes de restaurar. */
export async function readBackup(zip: Uint8Array) {
  const files = unzipSync(zip);
  if (!files['manifest.json']) throw new Error('Este arquivo não é um backup da Midnight Library.');
  const manifest = JSON.parse(strFromU8(files['manifest.json']));
  if (manifest.app !== 'midnight-library') throw new Error('Backup de outro aplicativo.');
  if (manifest.schemaVersion !== SCHEMA_VERSION) throw new Error('Versão de backup não suportada.');
  for (const [path, hash] of Object.entries(manifest.hashes))
    if (!files[path] || (await sha256(files[path])) !== hash)
      throw new Error('Backup corrompido ou incompleto.');
  if (!manifest.hashes['data.json']) throw new Error('Backup sem dados.');
  const data: Data = JSON.parse(strFromU8(files['data.json']));
  data.books.forEach(validateBook);
  const ids = new Set(data.books.map((b) => b.id));
  if ([...data.notes, ...data.covers].some((x) => !ids.has(x.bookId)))
    throw new Error('Backup com registros soltos.');
  const covers: Cover[] = data.covers.map((c) => {
    const bytes = files[`covers/${c.bookId}`];
    if (!bytes) throw new Error('Falta uma capa no backup.');
    return { bookId: c.bookId, image: new Blob([new Uint8Array(bytes)], { type: c.type }) };
  });
  return { createdAt: manifest.createdAt as string, data, covers };
}

/** Substitui tudo. Se algo falhar, a transação mantém os dados anteriores. */
export async function restoreBackup({ data, covers }: Awaited<ReturnType<typeof readBackup>>) {
  await db.transaction('rw', [db.books, db.notes, db.readingGoals, db.bookCovers], async () => {
    await Promise.all([
      db.books.clear(),
      db.notes.clear(),
      db.readingGoals.clear(),
      db.bookCovers.clear()
    ]);
    await db.books.bulkAdd(data.books);
    await db.notes.bulkAdd(data.notes);
    await db.readingGoals.bulkAdd(data.goals);
    await db.bookCovers.bulkAdd(covers);
  });
}
