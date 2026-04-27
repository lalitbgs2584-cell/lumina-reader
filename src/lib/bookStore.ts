"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Book, Flashcard, FontSizePreset, Theme } from "@/types";

interface BookStoreState {
  books: Book[];
  bookFiles: Record<string, string>;
  pageTexts: Record<string, string[]>;
  flashcards: Record<string, Flashcard[]>;
  theme: Theme;
  fontSize: FontSizePreset;
  addBook: (book: Book, fileData?: string) => void;
  setBookFile: (bookId: string, dataUrl: string) => void;
  getBookFile: (bookId: string) => string | undefined;
  setPageText: (bookId: string, pageNumber: number, text: string) => void;
  getPageTexts: (bookId: string) => string[];
  updateLastPage: (bookId: string, page: number) => void;
  removeBook: (bookId: string) => void;
  setTheme: (theme: Theme) => void;
  setFontSize: (fontSize: FontSizePreset) => void;
  setFlashcards: (bookId: string, cards: Flashcard[]) => void;
  clearFlashcards: (bookId: string) => void;
}

export const useBookStore = create<BookStoreState>()(
  persist(
    (set, get) => ({
      books: [],
      bookFiles: {},
      pageTexts: {},
      flashcards: {},
      theme: "paper",
      fontSize: "medium",
      addBook: (book, fileData) =>
        set((state) => ({
          books: [
            book,
            ...state.books.filter((existingBook) => existingBook.id !== book.id),
          ],
          bookFiles: fileData
            ? {
                ...state.bookFiles,
                [book.id]: fileData,
              }
            : state.bookFiles,
        })),
      setBookFile: (bookId, dataUrl) =>
        set((state) => ({
          bookFiles: {
            ...state.bookFiles,
            [bookId]: dataUrl,
          },
        })),
      getBookFile: (bookId) => get().bookFiles[bookId],
      setPageText: (bookId, pageNumber, text) =>
        set((state) => {
          const existingPages = state.pageTexts[bookId]
            ? [...state.pageTexts[bookId]]
            : [];

          existingPages[pageNumber - 1] = text;

          return {
            pageTexts: {
              ...state.pageTexts,
              [bookId]: existingPages,
            },
          };
        }),
      getPageTexts: (bookId) => get().pageTexts[bookId] ?? [],
      updateLastPage: (bookId, page) =>
        set((state) => ({
          books: state.books.map((book) =>
            book.id === bookId ? { ...book, lastPage: page } : book,
          ),
        })),
      removeBook: (bookId) =>
        set((state) => {
          const nextFiles = { ...state.bookFiles };
          const nextTexts = { ...state.pageTexts };
          const nextFlashcards = { ...state.flashcards };

          delete nextFiles[bookId];
          delete nextTexts[bookId];
          delete nextFlashcards[bookId];

          return {
            books: state.books.filter((book) => book.id !== bookId),
            bookFiles: nextFiles,
            pageTexts: nextTexts,
            flashcards: nextFlashcards,
          };
        }),
      setTheme: (theme) => set({ theme }),
      setFontSize: (fontSize) => set({ fontSize }),
      setFlashcards: (bookId, cards) =>
        set((state) => ({
          flashcards: {
            ...state.flashcards,
            [bookId]: cards,
          },
        })),
      clearFlashcards: (bookId) =>
        set((state) => {
          const nextFlashcards = { ...state.flashcards };
          delete nextFlashcards[bookId];
          return { flashcards: nextFlashcards };
        }),
    }),
    {
      name: "lumina-reader-books",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
