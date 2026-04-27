"use client";

import { Copy, StickyNote, Trash2 } from "lucide-react";

import { SearchPanel } from "@/components/reader/SearchPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clipText, getAnnotationColor } from "@/lib/utils";
import type { Annotation, Book, SearchResult } from "@/types";

interface SidebarProps {
  book: Book;
  currentPage: number;
  totalAnnotations: number;
  currentPageAnnotations: Annotation[];
  searchOpen: boolean;
  query: string;
  isSearching: boolean;
  results: SearchResult[];
  onQueryChange: (value: string) => void;
  onResultSelect: (result: SearchResult) => void;
  onDeleteAnnotation: (id: string) => void;
  onCopyAnnotation: (annotation: Annotation) => void;
}

export function Sidebar({
  book,
  currentPage,
  totalAnnotations,
  currentPageAnnotations,
  searchOpen,
  query,
  isSearching,
  results,
  onQueryChange,
  onResultSelect,
  onDeleteAnnotation,
  onCopyAnnotation,
}: SidebarProps) {
  return (
    <aside className="reader-scroll flex h-full flex-col gap-4 overflow-y-auto rounded-[28px] border border-border bg-card/70 p-4 backdrop-blur-sm">
      <div className="rounded-[24px] bg-white/45 p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Reader notebook
            </p>
            <h2 className="mt-1 text-lg font-semibold text-foreground">{book.title}</h2>
          </div>
          <Badge variant="outline">{book.totalPages} pages</Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-white/65 p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
              Total marks
            </p>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {totalAnnotations}
            </p>
          </div>
          <div className="rounded-2xl bg-white/65 p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
              Current page
            </p>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {currentPageAnnotations.length}
            </p>
          </div>
        </div>
      </div>

      {searchOpen ? (
        <SearchPanel
          query={query}
          isSearching={isSearching}
          results={results}
          onQueryChange={onQueryChange}
          onResultSelect={onResultSelect}
        />
      ) : null}

      <div className="rounded-[24px] border border-border bg-white/55 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Current page highlights
            </p>
            <p className="text-xs text-muted-foreground">
              Page {currentPage} excerpts and notes
            </p>
          </div>
          <Badge variant="soft">{currentPageAnnotations.length}</Badge>
        </div>

        {currentPageAnnotations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white/40 px-4 py-5 text-sm text-muted-foreground">
            Select text with Highlight, Underline, or Note to start capturing ideas.
          </div>
        ) : null}

        <div className="space-y-3">
          {currentPageAnnotations.map((annotation) => {
            const tint = getAnnotationColor(annotation.color);

            return (
              <div
                key={annotation.id}
                className="rounded-2xl border border-border bg-white/70 p-4"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full border border-black/5"
                      style={{ background: tint.swatch }}
                    />
                    <Badge variant="outline">{annotation.tool}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0"
                      onClick={() => onCopyAnnotation(annotation)}
                      aria-label="Copy annotation"
                    >
                      <Copy className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-muted-foreground hover:text-red-600"
                      onClick={() => onDeleteAnnotation(annotation.id)}
                      aria-label="Delete annotation"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <p className="font-book text-[15px] leading-7 text-foreground">
                  "{clipText(annotation.selectedText, 180)}"
                </p>
                {annotation.note ? (
                  <div className="mt-3 flex gap-2 rounded-2xl bg-[rgba(214,172,83,0.12)] px-3 py-3 text-sm text-muted-foreground">
                    <StickyNote className="mt-0.5 size-4 shrink-0 text-[rgba(172,116,33,0.9)]" />
                    <p>{annotation.note}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
