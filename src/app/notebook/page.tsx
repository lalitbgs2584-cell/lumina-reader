"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

import { HighlightCard } from "@/components/notebook/HighlightCard";
import { NotebookSidebar } from "@/components/notebook/NotebookSidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { useAnnotationStore } from "@/lib/annotationStore";
import { useBookStore } from "@/lib/bookStore";
import { groupAnnotationsByPage } from "@/lib/utils";
import type { HighlightColor, NotebookSort } from "@/types";

export default function NotebookPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [colorFilter, setColorFilter] = useState<"all" | HighlightColor>("all");
  const [pageFilter, setPageFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<NotebookSort>("newest");

  const books = useBookStore((state) => state.books);
  const annotations = useAnnotationStore((state) => state.annotations);
  const deleteAnnotation = useAnnotationStore((state) => state.deleteAnnotation);

  useEffect(() => {
    setMounted(true);
  }, []);

  const annotationCounts = useMemo(
    () =>
      annotations.reduce<Record<string, number>>((counts, annotation) => {
        counts[annotation.bookId] = (counts[annotation.bookId] ?? 0) + 1;
        return counts;
      }, {}),
    [annotations],
  );

  const notebookBooks = useMemo(
    () => books.filter((book) => annotationCounts[book.id]),
    [annotationCounts, books],
  );

  useEffect(() => {
    if (!selectedBookId && notebookBooks[0]) {
      setSelectedBookId(notebookBooks[0].id);
    }
  }, [notebookBooks, selectedBookId]);

  const selectedBook = notebookBooks.find((book) => book.id === selectedBookId) ?? null;
  const selectedBookAnnotations = annotations.filter(
    (annotation) => annotation.bookId === selectedBookId,
  );

  const pageOptions = useMemo(
    () =>
      Array.from(
        new Set(selectedBookAnnotations.map((annotation) => annotation.pageNumber)),
      )
        .sort((left, right) => left - right)
        .map((pageNumber) => ({
          label: `Page ${pageNumber}`,
          value: String(pageNumber),
        })),
    [selectedBookAnnotations],
  );

  const filteredAnnotations = useMemo(() => {
    const byColor =
      colorFilter === "all"
        ? selectedBookAnnotations
        : selectedBookAnnotations.filter(
            (annotation) => annotation.color === colorFilter,
          );

    const byPage =
      pageFilter === "all"
        ? byColor
        : byColor.filter(
            (annotation) => annotation.pageNumber === Number(pageFilter),
          );

    const ordered = [...byPage];

    ordered.sort((left, right) => {
      if (sortBy === "oldest") {
        return (
          new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
        );
      }

      if (sortBy === "page") {
        return left.pageNumber - right.pageNumber;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });

    return ordered;
  }, [colorFilter, pageFilter, selectedBookAnnotations, sortBy]);

  const groupedAnnotations = groupAnnotationsByPage(filteredAnnotations);

  if (!mounted) {
    return null;
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col gap-6 px-4 py-6 md:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Lumina notebook
          </p>
          <h1 className="mt-1 text-4xl font-semibold text-foreground">
            Highlights, notes, and study fragments
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
            Browse every saved excerpt, group them by page, and jump into flashcards
            when a book is ready for active recall.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => router.push("/")}>
            Home
          </Button>
          {selectedBook ? (
            <Button
              onClick={() =>
                router.push(`/notebook/flashcards/${selectedBook.id}`)
              }
            >
              <Sparkles className="size-4" />
              Flashcards
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <NotebookSidebar
          books={notebookBooks}
          annotationCounts={annotationCounts}
          selectedBookId={selectedBookId}
          onSelectBook={setSelectedBookId}
        />

        <div className="space-y-6">
          <Card className="p-5">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="mb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Color
                </p>
                <Select
                  value={colorFilter}
                  onChange={(event) =>
                    setColorFilter(event.target.value as "all" | HighlightColor)
                  }
                  options={[
                    { label: "All colors", value: "all" },
                    { label: "Yellow", value: "yellow" },
                    { label: "Green", value: "green" },
                    { label: "Pink", value: "pink" },
                  ]}
                />
              </div>

              <div>
                <p className="mb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Page
                </p>
                <Select
                  value={pageFilter}
                  onChange={(event) => setPageFilter(event.target.value)}
                  options={[
                    { label: "All pages", value: "all" },
                    ...pageOptions,
                  ]}
                />
              </div>

              <div>
                <p className="mb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Sort
                </p>
                <Select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as NotebookSort)
                  }
                  options={[
                    { label: "Newest first", value: "newest" },
                    { label: "Oldest first", value: "oldest" },
                    { label: "By page", value: "page" },
                  ]}
                />
              </div>
            </div>
          </Card>

          {!selectedBook ? (
            <Card className="p-10 text-center text-muted-foreground">
              Open a book in the reader and start highlighting to populate the notebook.
            </Card>
          ) : null}

          {selectedBook && filteredAnnotations.length === 0 ? (
            <Card className="p-10 text-center text-muted-foreground">
              No annotations match the current filters for {selectedBook.title}.
            </Card>
          ) : null}

          {selectedBook &&
            Object.entries(groupedAnnotations)
              .sort((left, right) => Number(left[0]) - Number(right[0]))
              .map(([pageNumber, pageAnnotations]) => (
                <section key={pageNumber} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-semibold text-foreground">
                      Page {pageNumber}
                    </h2>
                    <Badge variant="soft">{pageAnnotations.length}</Badge>
                  </div>
                  <div className="grid gap-4">
                    {pageAnnotations.map((annotation) => (
                      <HighlightCard
                        key={annotation.id}
                        annotation={annotation}
                        onCopy={(value) =>
                          void navigator.clipboard.writeText(value.selectedText)
                        }
                        onDelete={deleteAnnotation}
                      />
                    ))}
                  </div>
                </section>
              ))}
        </div>
      </div>
    </main>
  );
}
