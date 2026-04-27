"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Annotation } from "@/types";

interface AnnotationStoreState {
  annotations: Annotation[];
  addAnnotation: (annotation: Annotation) => void;
  deleteAnnotation: (id: string) => void;
  removeByBook: (bookId: string) => void;
  getByBook: (bookId: string) => Annotation[];
  getByPage: (bookId: string, page: number) => Annotation[];
}

export const useAnnotationStore = create<AnnotationStoreState>()(
  persist(
    (set, get) => ({
      annotations: [],
      addAnnotation: (annotation) =>
        set((state) => ({
          annotations: [annotation, ...state.annotations],
        })),
      deleteAnnotation: (id) =>
        set((state) => ({
          annotations: state.annotations.filter(
            (annotation) => annotation.id !== id,
          ),
        })),
      removeByBook: (bookId) =>
        set((state) => ({
          annotations: state.annotations.filter(
            (annotation) => annotation.bookId !== bookId,
          ),
        })),
      getByBook: (bookId) =>
        get().annotations.filter((annotation) => annotation.bookId === bookId),
      getByPage: (bookId, page) =>
        get().annotations.filter(
          (annotation) =>
            annotation.bookId === bookId && annotation.pageNumber === page,
        ),
    }),
    {
      name: "lumina-reader-annotations",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
