export type Tool = "select" | "highlight" | "underline" | "note";

export type HighlightColor = "yellow" | "green" | "pink";

export type Theme = "paper" | "dark" | "sepia" | "mint" | "nightpurple";

export type FontSizePreset = "small" | "medium" | "large" | "xl";

export type NotebookSort = "newest" | "oldest" | "page";

export interface Annotation {
  id: string;
  bookId: string;
  pageNumber: number;
  selectedText: string;
  tool: Tool;
  color?: HighlightColor;
  note?: string;
  createdAt: string;
  startOffset?: number;
  endOffset?: number;
}

export interface Book {
  id: string;
  title: string;
  fileName: string;
  totalPages: number;
  lastPage: number;
  uploadedAt: string;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface SearchResult {
  pageNumber: number;
  excerpt: string;
  match: string;
  index: number;
}

export interface ReaderThemeToken {
  shell: string;
  page: string;
  text: string;
  panel: string;
  border: string;
  accent: string;
  preview: string;
}
