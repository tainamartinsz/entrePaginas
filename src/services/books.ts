import { db, type Book } from '../db/database';

export type BookInput = Omit<Book, 'id' | 'createdAt' | 'updatedAt'>;

export function validateBook(b: BookInput) {
  if (!b.title?.trim()) throw new Error('Informe o título.');
  if (!Array.isArray(b.genres)) throw new Error('Gêneros inválidos.');
  if (b.status !== 'read' && b.status !== 'want') throw new Error('Status inválido.');
  if (b.status === 'read') {
    if (!Number.isInteger(b.rating) || b.rating! < 1 || b.rating! > 5)
      throw new Error('Escolha de 1 a 5 estrelas.');
    if (!/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(b.finishedOn ?? ''))
      throw new Error('Informe quando terminou a leitura.');
  }
}

export async function addBook(input: BookInput, cover?: Blob) {
  validateBook(input);
  const now = new Date().toISOString();
  const book: Book = { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  await db.transaction('rw', db.books, db.bookCovers, async () => {
    await db.books.add(book);
    if (cover) await db.bookCovers.add({ bookId: book.id, image: cover });
  });
  return book.id;
}

export async function updateBook(id: string, changes: Partial<BookInput>, cover?: Blob) {
  await db.transaction('rw', db.books, db.bookCovers, async () => {
    const old = await db.books.get(id);
    if (!old) throw new Error('Livro não encontrado.');
    const next: Book = { ...old, ...changes, updatedAt: new Date().toISOString() };
    if (next.status === 'want') {
      delete next.rating;
      delete next.finishedOn;
    }
    validateBook(next);
    await db.books.put(next);
    if (cover) await db.bookCovers.put({ bookId: id, image: cover });
  });
}

export const deleteBook = (id: string) =>
  db.transaction('rw', db.books, db.bookCovers, db.notes, async () => {
    await db.books.delete(id);
    await db.bookCovers.delete(id);
    await db.notes.where('bookId').equals(id).delete();
  });
