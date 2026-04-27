"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";

import { FlashCard } from "@/components/notebook/FlashCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAnnotationStore } from "@/lib/annotationStore";
import { useBookStore } from "@/lib/bookStore";
import { parseFlashcards } from "@/lib/utils";
import type { Flashcard } from "@/types";

export default function FlashcardsPage() {
  const params = useParams<{ bookId: string }>();
  const router = useRouter();
  const bookId = params.bookId;
  const [mounted, setMounted] = useState(false);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const book = useBookStore((state) =>
    state.books.find((candidate) => candidate.id === bookId),
  );
  const storedCards = useBookStore((state) => state.flashcards[bookId] ?? []);
  const setFlashcards = useBookStore((state) => state.setFlashcards);
  const annotations = useAnnotationStore((state) =>
    state.annotations.filter((annotation) => annotation.bookId === bookId),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (storedCards.length > 0) {
      setCards(storedCards);
    }
  }, [storedCards]);

  const highlights = useMemo(
    () =>
      annotations.map((annotation) =>
        annotation.note
          ? `${annotation.selectedText}\nNote: ${annotation.note}`
          : annotation.selectedText,
      ),
    [annotations],
  );

  async function generateCards() {
    if (!book || highlights.length === 0) {
      setError("Add a few highlights or notes before generating flashcards.");
      return;
    }

    setLoading(true);
    setError(null);
    setCards([]);
    setIndex(0);

    try {
      const response = await fetch("/api/flashcards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          highlights,
          bookTitle: book.title,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("The flashcard route did not return a stream.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        text += decoder.decode(value, { stream: true });
      }

      const parsed = parseFlashcards(text);

      if (parsed.length === 0) {
        throw new Error("The model returned no usable flashcards.");
      }

      setCards(parsed);
      setFlashcards(bookId, parsed);
    } catch (flashcardError) {
      setError(
        flashcardError instanceof Error
          ? flashcardError.message
          : "The flashcards could not be generated.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!mounted || storedCards.length > 0 || highlights.length === 0) {
      return;
    }

    void generateCards();
  }, [highlights.length, mounted, storedCards.length]);

  if (!mounted) {
    return null;
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col items-center gap-8 px-4 py-8 md:px-8">
      <div className="w-full max-w-4xl text-center">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Lumina flashcards
        </p>
        <h1 className="mt-2 text-4xl font-semibold text-foreground">
          {book?.title ?? "Study deck"}
        </h1>
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          Each deck is generated from your saved highlights so the questions test meaning,
          not just memory.
        </p>
      </div>

      {error ? (
        <div className="w-full max-w-3xl rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex min-h-[320px] w-full max-w-3xl items-center justify-center rounded-[32px] border border-border bg-card/80 shadow-page">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Generating your study deck...
          </div>
        </div>
      ) : null}

      {!loading && cards.length > 0 ? (
        <>
          <FlashCard card={cards[index]} index={index} total={cards.length} />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => setIndex((current) => Math.max(0, current - 1))}
              disabled={index === 0}
            >
              Previous
            </Button>
            <Badge variant="outline">
              Card {index + 1} of {cards.length}
            </Badge>
            <Button
              variant="outline"
              onClick={() =>
                setIndex((current) => Math.min(cards.length - 1, current + 1))
              }
              disabled={index === cards.length - 1}
            >
              Next
            </Button>
          </div>
        </>
      ) : null}

      {!loading && cards.length === 0 && !error ? (
        <div className="rounded-[28px] border border-dashed border-border bg-card/70 px-6 py-10 text-center text-muted-foreground">
          Generate a deck once this book has some saved highlights.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" onClick={() => router.push("/notebook")}>
          Back to notebook
        </Button>
        <Button onClick={() => void generateCards()} disabled={loading}>
          <RefreshCw className="size-4" />
          Generate new set
        </Button>
      </div>
    </main>
  );
}
