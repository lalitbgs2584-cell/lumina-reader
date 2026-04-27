"use client";

import { BookOpen, NotebookText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Book } from "@/types";

interface NotebookSidebarProps {
  books: Book[];
  annotationCounts: Record<string, number>;
  selectedBookId: string | null;
  onSelectBook: (bookId: string) => void;
}

export function NotebookSidebar({
  books,
  annotationCounts,
  selectedBookId,
  onSelectBook,
}: NotebookSidebarProps) {
  return (
    <Card className="reader-scroll h-full overflow-y-auto p-4">
      <div className="mb-4 rounded-[24px] bg-white/55 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-foreground/6 p-3">
            <NotebookText className="size-5 text-foreground" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              All books
            </p>
            <h2 className="text-lg font-semibold text-foreground">
              Notebook index
            </h2>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {books.map((book) => {
          const active = book.id === selectedBookId;
          const count = annotationCounts[book.id] ?? 0;

          return (
            <Button
              key={book.id}
              variant={active ? "default" : "secondary"}
              className="h-auto w-full justify-between rounded-[24px] px-4 py-4 text-left"
              onClick={() => onSelectBook(book.id)}
            >
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <BookOpen className="size-4 shrink-0" />
                  <span className="truncate">{book.title}</span>
                </div>
                <p className="text-xs opacity-70">{book.totalPages} pages</p>
              </div>
              <Badge variant={active ? "outline" : "soft"}>{count}</Badge>
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
