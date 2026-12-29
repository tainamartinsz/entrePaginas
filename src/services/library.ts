import { db, type Note } from '../db/database';
import { addBook, updateBook, type BookInput } from './books';

export async function saveNote(note: Omit<Note, 'id' | 'updatedAt'> & { id?: string }) {
  const id = note.id ?? crypto.randomUUID();
  await db.transaction('rw', db.books, db.notes, async () => {
    if (!(await db.books.get(note.bookId))) throw new Error('Livro não encontrado.');
    await db.notes.put({ ...note, id, updatedAt: new Date().toISOString() });
  });
  return id;
}

export async function setGoal(year: number, target: number) {
  if (!Number.isInteger(target) || target < 1) throw new Error('A meta deve ser pelo menos 1.');
  await db.readingGoals.put({ year, target });
}

/** Pede armazenamento persistente. Mesmo concedido, não substitui o backup. */
export async function requestPersistence(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!globalThis.navigator?.storage?.persist) return 'unsupported';
  const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  return ok ? 'granted' : 'denied';
}

export async function loadShelf() {
  const [books, covers, goals] = await Promise.all([
    db.books.toArray(),
    db.bookCovers.toArray(),
    db.readingGoals.toArray()
  ]);
  return { books, goals, covers: new Map(covers.map((c) => [c.bookId, c.image])) };
}

export type Texts = { review: string; note: string; quote: string };
export async function loadTexts(bookId?: string): Promise<Texts> {
  const t: Texts = { review: '', note: '', quote: '' };
  if (bookId)
    for (const n of await db.notes.where('bookId').equals(bookId).toArray())
      t[n.type] += (t[n.type] ? '\n' : '') + n.text;
  return t;
}
/** Livro, capa e textos numa única transação. */
export async function saveAll(input: BookInput, texts: Texts, id?: string, cover?: Blob) {
  await db.transaction('rw', db.books, db.bookCovers, db.notes, async () => {
    let bookId = id;
    if (bookId) await updateBook(bookId, input, cover);
    else bookId = await addBook(input, cover);
    await db.notes.where('bookId').equals(bookId).delete();
    for (const type of ['review', 'note', 'quote'] as const)
      if (texts[type].trim()) await saveNote({ bookId, type, text: texts[type] });
  });
}
export const toggleFavorite = (id: string, favorite: 0 | 1) =>
  updateBook(id, { favorite: favorite ? 0 : 1 });
