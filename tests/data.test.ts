import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { db } from '../src/db/database';
import { addBook, updateBook, deleteBook } from '../src/services/books';
import { saveNote, setGoal } from '../src/services/library';
import { exportBackup, readBackup, restoreBackup } from '../src/services/backup';
import { zipSync, unzipSync, strToU8 } from 'fflate';

const base = {
  title: 'Livro',
  authors: 'Autora',
  genres: ['Romance'],
  status: 'want' as const,
  favorite: 0 as const
};
const cover = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
beforeEach(async () => {
  await db.delete();
  await db.open();
});

test('lido exige estrelas e data; aceita só mês e ano', async () => {
  const id = await addBook(base);
  await expect(updateBook(id, { status: 'read' })).rejects.toThrow('estrelas');
  await expect(updateBook(id, { status: 'read', rating: 4 })).rejects.toThrow('terminou');
  await updateBook(id, { status: 'read', rating: 4, finishedOn: '2019-03' });
  expect((await db.books.get(id))?.status).toBe('read');
});

test('excluir remove capa e anotações', async () => {
  const id = await addBook(base, cover());
  await saveNote({ bookId: id, type: 'quote', text: 'frase' });
  await deleteBook(id);
  expect([await db.books.count(), await db.bookCovers.count(), await db.notes.count()]).toEqual([
    0, 0, 0
  ]);
});

test('backup restaura livros, capa, notas e metas', async () => {
  const id = await addBook({ ...base, favorite: 1 }, cover());
  await saveNote({ bookId: id, type: 'note', text: 'nota' });
  await setGoal(2027, 24);
  const zip = await exportBackup();
  await deleteBook(id);
  await restoreBackup(await readBackup(zip));
  expect((await db.books.get(id))?.favorite).toBe(1);
  expect(new Uint8Array(await (await db.bookCovers.get(id))!.image.arrayBuffer())).toEqual(
    new Uint8Array([1, 2, 3])
  );
  expect(await db.notes.count()).toBe(1);
  expect((await db.readingGoals.get(2027))?.target).toBe(24);
});

test('backup adulterado é recusado', async () => {
  await addBook(base);
  const files = unzipSync(await exportBackup());
  files['data.json'] = strToU8('{}');
  await expect(readBackup(zipSync(files))).rejects.toThrow('corrompido');
});
