import Dexie, { type Table } from 'dexie';

export interface Book {
  id: string;
  title: string;
  authors: string;
  genres: string[];
  status: 'want' | 'read';
  favorite: 0 | 1; // IndexedDB não indexa booleanos
  rating?: number;
  startedOn?: string;
  finishedOn?: string; // AAAA-MM-DD ou AAAA-MM
  description?: string;
  publisher?: string;
  year?: number;
  isbn?: string;
  pages?: number;
  createdAt: string;
  updatedAt: string;
}
export interface Cover {
  bookId: string;
  image: Blob;
}
export interface Note {
  id: string;
  bookId: string;
  type: 'note' | 'review' | 'quote';
  text: string;
  updatedAt: string;
}
export interface Goal {
  year: number;
  target: number;
}

export const SCHEMA_VERSION = 1;

export class LibraryDB extends Dexie {
  books!: Table<Book, string>;
  bookCovers!: Table<Cover, string>;
  notes!: Table<Note, string>;
  readingGoals!: Table<Goal, number>;
  constructor(name = 'midnight-library') {
    super(name);
    // Nunca altere uma versão já publicada: acrescente version(2).upgrade(...)
    this.version(SCHEMA_VERSION).stores({
      books: 'id, status, favorite, finishedOn, *genres, title',
      bookCovers: 'bookId',
      notes: 'id, bookId, type',
      readingGoals: 'year'
    });
  }
}
export const db = new LibraryDB();
