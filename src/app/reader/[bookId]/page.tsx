"use client";

import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";

import { PDFViewer } from "@/components/reader/PDFViewer";
import { Sidebar } from "@/components/reader/Sidebar";
import { Toolbar } from "@/components/reader/Toolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAnnotationStore } from "@/lib/annotationStore";
import { useBookStore } from "@/lib/bookStore";
import { extractAllPageTexts } from "@/lib/pdfLoader";
import { buildSearchResults, normalizeWhitespace } from "@/lib/utils";
import type { Annotation, SearchResult } from "@/types";

export default function ReaderPage() {
  const params = useParams<{ bookId: string }>();
  const router = useRouter();
  const bookId = params.bookId;
  const [mounted, setMounted] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1.05);
  const [tool, setTool] = useState<Annotation["tool"]>("select");
  const [highlightColor, setHighlightColor] = useState<"yellow" | "green" | "pink">("yellow");
  const [searchOpen, setSearchOpen] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchPending, setSearchPending] = useState(false);
  const [activeSearch, setActiveSearch] = useState<{
    pageNumber: number;
    query: string;
    token: number;
  } | null>(null);

  const searchPromiseRef = useRef<Promise<string[]> | null>(null);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const book = useBookStore((state) =>
    state.books.find((candidate) => candidate.id === bookId),
  );
  const bookFile = useBookStore((state) => state.bookFiles[bookId]);
  const pageTexts = useBookStore((state) => state.pageTexts[bookId] ?? []);
  const theme = useBookStore((state) => state.theme);
  const fontSize = useBookStore((state) => state.fontSize);
  const setTheme = useBookStore((state) => state.setTheme);
  const setFontSize = useBookStore((state) => state.setFontSize);
  const setPageText = useBookStore((state) => state.setPageText);
  const updateLastPage = useBookStore((state) => state.updateLastPage);
  const annotations = useAnnotationStore((state) =>
    state.annotations.filter((annotation) => annotation.bookId === bookId),
  );
  const addAnnotation = useAnnotationStore((state) => state.addAnnotation);
  const deleteAnnotation = useAnnotationStore((state) => state.deleteAnnotation);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!book) {
      return;
    }

    setCurrentPage(book.lastPage || 1);
    setTotalPages(book.totalPages);
  }, [book]);

  useEffect(() => {
    if (!book) {
      return;
    }

    updateLastPage(book.id, currentPage);
  }, [book, currentPage, updateLastPage]);

  async function ensureSearchIndex() {
    if (!bookFile || !totalPages) {
      return pageTexts;
    }

    const cachedTexts = useBookStore.getState().pageTexts[bookId] ?? [];
    const populatedPageCount = cachedTexts.filter(Boolean).length;

    if (populatedPageCount >= totalPages) {
      return cachedTexts;
    }

    if (!searchPromiseRef.current) {
      setSearchPending(true);
      searchPromiseRef.current = extractAllPageTexts(bookFile, totalPages, (page, text) => {
        setPageText(bookId, page, text);
      }).finally(() => {
        searchPromiseRef.current = null;
      });
    }

    const extracted = await searchPromiseRef.current;
    setSearchPending(false);
    return extracted;
  }

  useEffect(() => {
    let ignore = false;

    async function runSearch() {
      const query = normalizeWhitespace(deferredSearchQuery);

      if (!query) {
        setSearchResults([]);
        setSearchPending(false);
        return;
      }

      const texts = await ensureSearchIndex();

      if (ignore) {
        return;
      }

      startTransition(() => {
        setSearchResults(buildSearchResults(texts, query));
      });
    }

    void runSearch();

    return () => {
      ignore = true;
    };
  }, [bookId, deferredSearchQuery, totalPages]);

  const currentPageAnnotations = useMemo(
    () =>
      annotations.filter((annotation) => annotation.pageNumber === currentPage),
    [annotations, currentPage],
  );

  const currentPageHighlights = useMemo(
    () =>
      currentPageAnnotations.map((annotation) =>
        annotation.note
          ? `${annotation.selectedText}\nNote: ${annotation.note}`
          : annotation.selectedText,
      ),
    [currentPageAnnotations],
  );

  async function handleSummary() {
    if (!book || currentPageHighlights.length === 0) {
      setSummaryOpen(true);
      setSummaryText("");
      setSummaryError("Highlight something on this page before asking for a summary.");
      return;
    }

    setSummaryOpen(true);
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryText("");

    try {
      const response = await fetch("/api/ai-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          highlights: currentPageHighlights,
          pageNumber: currentPage,
          bookTitle: book.title,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("The AI summary route did not return a stream.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        setSummaryText((current) => current + chunk);
      }
    } catch (summaryRouteError) {
      setSummaryError(
        summaryRouteError instanceof Error
          ? summaryRouteError.message
          : "The summary could not be generated.",
      );
    } finally {
      setSummaryLoading(false);
    }
  }

  if (!mounted) {
    return null;
  }

  if (!book || !bookFile) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-[28px] border border-border bg-card/90 p-8 text-center shadow-page">
          <p className="text-lg font-semibold text-foreground">
            This book could not be found in local storage.
          </p>
          <Button className="mt-4" onClick={() => router.push("/")}>
            Back home
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col gap-6 px-3 py-4 md:px-5 lg:px-6">
      <Toolbar
        bookTitle={book.title}
        currentPage={currentPage}
        totalPages={totalPages}
        zoom={zoom}
        theme={theme}
        fontSize={fontSize}
        tool={tool}
        highlightColor={highlightColor}
        searchOpen={searchOpen}
        summaryOpen={summaryOpen}
        onNavigateHome={() => router.push("/")}
        onOpenNotebook={() => router.push("/notebook")}
        onPreviousPage={() => setCurrentPage((page) => Math.max(1, page - 1))}
        onNextPage={() => setCurrentPage((page) => Math.min(totalPages || page + 1, page + 1))}
        onZoomIn={() => setZoom((value) => Math.min(2.2, Number((value + 0.1).toFixed(2))))}
        onZoomOut={() => setZoom((value) => Math.max(0.8, Number((value - 0.1).toFixed(2))))}
        onThemeChange={setTheme}
        onFontSizeChange={setFontSize}
        onToolChange={setTool}
        onHighlightColorChange={setHighlightColor}
        onToggleSearch={() => setSearchOpen((current) => !current)}
        onToggleSummary={() => {
          if (!summaryOpen) {
            void handleSummary();
            return;
          }

          setSummaryOpen(false);
        }}
      />

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Sidebar
          book={book}
          currentPage={currentPage}
          totalAnnotations={annotations.length}
          currentPageAnnotations={currentPageAnnotations}
          searchOpen={searchOpen}
          query={searchQuery}
          isSearching={searchPending}
          results={searchResults}
          onQueryChange={setSearchQuery}
          onResultSelect={(result) => {
            setCurrentPage(result.pageNumber);
            setActiveSearch({
              pageNumber: result.pageNumber,
              query: result.match,
              token: Date.now(),
            });
          }}
          onDeleteAnnotation={deleteAnnotation}
          onCopyAnnotation={(annotation) =>
            void navigator.clipboard.writeText(annotation.selectedText)
          }
        />

        <div className="relative">
          <PDFViewer
            bookId={bookId}
            source={bookFile}
            currentPage={currentPage}
            zoom={zoom}
            theme={theme}
            fontSize={fontSize}
            tool={tool}
            highlightColor={highlightColor}
            annotations={annotations}
            searchHighlight={activeSearch}
            onTotalPages={setTotalPages}
            onPageTextExtracted={(pageNumber, text) => {
              if (!pageTexts[pageNumber - 1]) {
                setPageText(bookId, pageNumber, text);
              }
            }}
            onAddAnnotation={addAnnotation}
          />

          <AnimatePresence>
            {summaryOpen ? (
              <motion.aside
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.25 }}
                className="reader-scroll fixed bottom-4 right-4 top-4 z-30 w-[min(420px,calc(100vw-2rem))] overflow-y-auto rounded-[30px] border border-border bg-card/96 p-5 shadow-[0_24px_60px_rgba(49,32,11,0.16)] backdrop-blur-sm"
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      AI Summary
                    </p>
                    <h2 className="mt-1 text-xl font-semibold text-foreground">
                      Page {currentPage} insights
                    </h2>
                  </div>
                  <Badge variant="outline">{currentPageHighlights.length} highlights</Badge>
                </div>

                {summaryLoading ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Thinking through your highlighted passages...
                  </div>
                ) : null}

                {summaryError ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {summaryError}
                  </div>
                ) : null}

                {summaryText ? (
                  <div className="mt-4 rounded-[26px] bg-white/65 p-5">
                    <div className="mb-4 flex items-center gap-2 text-sm font-medium text-foreground">
                      <Sparkles className="size-4 text-[rgba(188,140,62,0.92)]" />
                      Streaming response
                    </div>
                    <div className="font-book whitespace-pre-wrap text-lg leading-8 text-foreground">
                      {summaryText}
                    </div>
                  </div>
                ) : null}

                {!summaryLoading && !summaryError && !summaryText ? (
                  <div className="rounded-[26px] border border-dashed border-border bg-white/40 px-5 py-8 text-center text-sm text-muted-foreground">
                    Lumina will summarize only the highlights on the page you are currently reading.
                  </div>
                ) : null}

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => void handleSummary()}
                    disabled={summaryLoading}
                  >
                    Refresh summary
                  </Button>
                  <Button variant="ghost" onClick={() => setSummaryOpen(false)}>
                    Close
                  </Button>
                </div>
              </motion.aside>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
