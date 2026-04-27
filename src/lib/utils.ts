import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import type {
  Annotation,
  Flashcard,
  FontSizePreset,
  HighlightColor,
  ReaderThemeToken,
  SearchResult,
  Theme,
} from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const THEMES: Record<Theme, ReaderThemeToken> = {
  paper: {
    shell: "#efe5d0",
    page: "#fffdf4",
    text: "#2c2416",
    panel: "#f8f1e6",
    border: "rgba(73, 54, 30, 0.14)",
    accent: "#c38b3a",
    preview: "#f1eadf",
  },
  dark: {
    shell: "#111827",
    page: "#1f2937",
    text: "#e5e7eb",
    panel: "#18212f",
    border: "rgba(229, 231, 235, 0.12)",
    accent: "#8ab4ff",
    preview: "#273142",
  },
  sepia: {
    shell: "#e9d9c0",
    page: "#f5e6d3",
    text: "#3d2b1f",
    panel: "#efe0cb",
    border: "rgba(70, 45, 29, 0.14)",
    accent: "#bf7a4c",
    preview: "#ead7bf",
  },
  mint: {
    shell: "#d9ebe4",
    page: "#e8f4f0",
    text: "#0f3d30",
    panel: "#e0efea",
    border: "rgba(15, 61, 48, 0.14)",
    accent: "#26776b",
    preview: "#d6e8e1",
  },
  nightpurple: {
    shell: "#12081f",
    page: "#1a0d30",
    text: "#d4c8f0",
    panel: "#25163f",
    border: "rgba(212, 200, 240, 0.12)",
    accent: "#b599ff",
    preview: "#201238",
  },
};

export const FONT_SIZES: Record<
  FontSizePreset,
  { label: string; value: number; className: string }
> = {
  small: { label: "Small", value: 14, className: "text-[14px] leading-7" },
  medium: { label: "Medium", value: 15, className: "text-[15px] leading-8" },
  large: { label: "Large", value: 17, className: "text-[17px] leading-8" },
  xl: { label: "XL", value: 19, className: "text-[19px] leading-9" },
};

export const HIGHLIGHT_STYLES: Record<
  HighlightColor,
  { label: string; swatch: string; background: string; border: string }
> = {
  yellow: {
    label: "Yellow",
    swatch: "#FFDC00",
    background: "rgba(255, 220, 0, 0.4)",
    border: "rgba(173, 137, 0, 0.42)",
  },
  green: {
    label: "Green",
    swatch: "#64C864",
    background: "rgba(100, 200, 100, 0.35)",
    border: "rgba(38, 117, 38, 0.32)",
  },
  pink: {
    label: "Pink",
    swatch: "#FF6496",
    background: "rgba(255, 100, 150, 0.3)",
    border: "rgba(168, 56, 97, 0.28)",
  },
};

export function cleanBookTitle(fileName: string) {
  return fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildSearchResults(pageTexts: string[], query: string) {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return [] as SearchResult[];
  }

  const results: SearchResult[] = [];

  pageTexts.forEach((pageText, index) => {
    if (!pageText) {
      return;
    }

    const normalizedPage = pageText.toLowerCase();
    let cursor = 0;

    while (cursor < normalizedPage.length) {
      const hitIndex = normalizedPage.indexOf(normalizedQuery, cursor);

      if (hitIndex === -1) {
        break;
      }

      const excerptStart = Math.max(0, hitIndex - 58);
      const excerptEnd = Math.min(
        pageText.length,
        hitIndex + normalizedQuery.length + 88,
      );
      const excerpt = pageText
        .slice(excerptStart, excerptEnd)
        .replace(/\s+/g, " ")
        .trim();

      results.push({
        pageNumber: index + 1,
        excerpt,
        match: pageText.slice(hitIndex, hitIndex + normalizedQuery.length),
        index: hitIndex,
      });

      cursor = hitIndex + normalizedQuery.length;
    }
  });

  return results;
}

export function groupAnnotationsByPage(annotations: Annotation[]) {
  return annotations.reduce<Record<number, Annotation[]>>((groups, annotation) => {
    if (!groups[annotation.pageNumber]) {
      groups[annotation.pageNumber] = [];
    }

    groups[annotation.pageNumber].push(annotation);
    return groups;
  }, {});
}

export function stripMarkdownFences(value: string) {
  return value
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

export function parseFlashcards(value: string) {
  const cleaned = stripMarkdownFences(value);
  const parsed = JSON.parse(cleaned);
  const candidate = Array.isArray(parsed) ? parsed : parsed.flashcards;

  if (!Array.isArray(candidate)) {
    return [] as Flashcard[];
  }

  return candidate
    .filter(
      (item): item is Flashcard =>
        Boolean(
          item &&
            typeof item.question === "string" &&
            typeof item.answer === "string",
        ),
    )
    .slice(0, 8);
}

export function clipText(value: string, maxLength = 160) {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}...`;
}

export function getAnnotationColor(color?: HighlightColor) {
  return color ? HIGHLIGHT_STYLES[color] : HIGHLIGHT_STYLES.yellow;
}
