"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileSearch, Loader2 } from "lucide-react";

import { AnnotationPopup } from "@/components/reader/AnnotationPopup";
import { renderPdfPageToCanvas } from "@/lib/pdfLoader";
import {
  FONT_SIZES,
  HIGHLIGHT_STYLES,
  THEMES,
  clipText,
  cn,
} from "@/lib/utils";
import type { Annotation, HighlightColor, Theme, Tool } from "@/types";

interface PDFViewerProps {
  bookId: string;
  source: string;
  currentPage: number;
  zoom: number;
  theme: Theme;
  fontSize: keyof typeof FONT_SIZES;
  tool: Tool;
  highlightColor: HighlightColor;
  annotations: Annotation[];
  searchHighlight:
    | {
        pageNumber: number;
        query: string;
        token: number;
      }
    | null;
  onTotalPages: (pages: number) => void;
  onPageTextExtracted: (pageNumber: number, text: string) => void;
  onAddAnnotation: (annotation: Annotation) => void;
}

interface PendingNote {
  selectedText: string;
  startOffset: number;
  endOffset: number;
  position: {
    top: number;
    left: number;
  };
}

interface TextSegment {
  key: string;
  text: string;
  annotation?: Annotation;
  searchHit?: boolean;
}

function hasOverlap(
  annotations: Annotation[],
  startOffset: number,
  endOffset: number,
) {
  return annotations.some((annotation) => {
    if (
      typeof annotation.startOffset !== "number" ||
      typeof annotation.endOffset !== "number"
    ) {
      return false;
    }

    return (
      Math.max(startOffset, annotation.startOffset) <
      Math.min(endOffset, annotation.endOffset)
    );
  });
}

function buildSegments(
  text: string,
  annotations: Annotation[],
  searchQuery?: string,
): TextSegment[] {
  if (!text) {
    return [];
  }

  const boundaries = new Set<number>([0, text.length]);
  const searchIndex = searchQuery
    ? text.toLowerCase().indexOf(searchQuery.toLowerCase())
    : -1;
  const searchEnd =
    searchIndex >= 0 && searchQuery ? searchIndex + searchQuery.length : -1;

  annotations.forEach((annotation) => {
    if (
      typeof annotation.startOffset === "number" &&
      typeof annotation.endOffset === "number"
    ) {
      boundaries.add(annotation.startOffset);
      boundaries.add(annotation.endOffset);
    }
  });

  if (searchIndex >= 0 && searchEnd > searchIndex) {
    boundaries.add(searchIndex);
    boundaries.add(searchEnd);
  }

  const ordered = [...boundaries]
    .filter((value) => value >= 0 && value <= text.length)
    .sort((left, right) => left - right);

  const segments: TextSegment[] = [];

  for (let index = 0; index < ordered.length - 1; index += 1) {
    const start = ordered[index];
    const end = ordered[index + 1];
    const segmentText = text.slice(start, end);

    if (!segmentText) {
      continue;
    }

    const activeAnnotation = annotations.find(
      (annotation) =>
        typeof annotation.startOffset === "number" &&
        typeof annotation.endOffset === "number" &&
        start >= annotation.startOffset &&
        end <= annotation.endOffset,
    );

    const searchHit =
      searchIndex >= 0 && searchEnd > searchIndex && start >= searchIndex && end <= searchEnd;

    segments.push({
      key: `${start}-${end}`,
      text: segmentText,
      annotation: activeAnnotation,
      searchHit,
    });
  }

  return segments;
}

export function PDFViewer({
  bookId,
  source,
  currentPage,
  zoom,
  theme,
  fontSize,
  tool,
  highlightColor,
  annotations,
  searchHighlight,
  onTotalPages,
  onPageTextExtracted,
  onAddAnnotation,
}: PDFViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const articleRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLSpanElement | null>(null);
  const [pageText, setPageText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingNote, setPendingNote] = useState<PendingNote | null>(null);
  const themeToken = THEMES[theme];
  const currentPageAnnotations = useMemo(
    () =>
      annotations
        .filter((annotation) => annotation.pageNumber === currentPage)
        .sort((left, right) => {
          const leftStart = left.startOffset ?? 0;
          const rightStart = right.startOffset ?? 0;
          return leftStart - rightStart;
        }),
    [annotations, currentPage],
  );

  const segments = useMemo(
    () =>
      buildSegments(
        pageText,
        currentPageAnnotations,
        searchHighlight?.pageNumber === currentPage
          ? searchHighlight.query
          : undefined,
      ),
    [currentPage, currentPageAnnotations, pageText, searchHighlight],
  );

  const firstSearchKey = segments.find((segment) => segment.searchHit)?.key;

  useEffect(() => {
    let ignore = false;

    async function renderPage() {
      if (!canvasRef.current || !source) {
        return;
      }

      setIsLoading(true);
      setError(null);
      setPendingNote(null);

      try {
        const result = await renderPdfPageToCanvas({
          source,
          pageNumber: currentPage,
          scale: zoom,
          canvas: canvasRef.current,
        });

        if (ignore) {
          return;
        }

        setPageText(result.text);
        onPageTextExtracted(currentPage, result.text);
        onTotalPages(result.totalPages);
      } catch (pageError) {
        if (ignore) {
          return;
        }

        setError(
          pageError instanceof Error
            ? pageError.message
            : "Unable to render this page.",
        );
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    void renderPage();

    return () => {
      ignore = true;
    };
  }, [currentPage, onPageTextExtracted, onTotalPages, source, zoom]);

  useEffect(() => {
    if (!searchHighlight || searchHighlight.pageNumber !== currentPage) {
      return;
    }

    if (!searchRef.current) {
      return;
    }

    searchRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
  }, [currentPage, firstSearchKey, searchHighlight]);

  function handleSelection() {
    if (tool === "select" || !articleRef.current) {
      return;
    }

    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      return;
    }

    const range = selection.getRangeAt(0);

    if (!articleRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    const selectedText = selection.toString().trim();

    if (!selectedText) {
      return;
    }

    const offsetRange = range.cloneRange();
    offsetRange.selectNodeContents(articleRef.current);
    offsetRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = offsetRange.toString().length;
    const endOffset = startOffset + selection.toString().length;

    if (hasOverlap(currentPageAnnotations, startOffset, endOffset)) {
      selection.removeAllRanges();
      return;
    }

    if (tool === "note") {
      const selectionRect = range.getBoundingClientRect();
      const articleRect = articleRef.current.getBoundingClientRect();

      setPendingNote({
        selectedText,
        startOffset,
        endOffset,
        position: {
          top:
            selectionRect.bottom -
            articleRect.top +
            articleRef.current.scrollTop +
            12,
          left:
            selectionRect.left -
            articleRect.left +
            articleRef.current.scrollLeft +
            selectionRect.width / 2,
        },
      });
      return;
    }

    onAddAnnotation({
      id: crypto.randomUUID(),
      bookId,
      pageNumber: currentPage,
      selectedText,
      tool,
      color: tool === "highlight" ? highlightColor : undefined,
      createdAt: new Date().toISOString(),
      startOffset,
      endOffset,
    });

    selection.removeAllRanges();
  }

  function renderSegment(segment: TextSegment) {
    if (!segment.annotation) {
      if (segment.searchHit) {
        return (
          <mark
            key={segment.key}
            ref={segment.key === firstSearchKey ? searchRef : undefined}
            className="search-pulse rounded-md bg-[rgba(113,168,255,0.28)] px-0.5 text-foreground"
          >
            {segment.text}
          </mark>
        );
      }

      return <span key={segment.key}>{segment.text}</span>;
    }

    const tint = HIGHLIGHT_STYLES[segment.annotation.color ?? "yellow"];

    if (segment.annotation.tool === "underline") {
      return (
        <span
          key={segment.key}
          ref={segment.searchHit && segment.key === firstSearchKey ? searchRef : undefined}
          className={cn(
            "rounded-md underline decoration-2 underline-offset-4",
            segment.searchHit &&
              "search-pulse bg-[rgba(113,168,255,0.16)] px-0.5 decoration-[rgba(75,132,222,0.9)]",
          )}
          style={{ textDecorationColor: "rgba(113,84,40,0.95)" }}
        >
          {segment.text}
        </span>
      );
    }

    if (segment.annotation.tool === "note") {
      return (
        <span
          key={segment.key}
          ref={segment.searchHit && segment.key === firstSearchKey ? searchRef : undefined}
          className={cn(
            "rounded-md bg-[rgba(214,172,83,0.18)] px-0.5",
            segment.searchHit && "search-pulse ring-1 ring-[rgba(75,132,222,0.24)]",
          )}
        >
          {segment.text}
          <sup
            className="ml-1 inline-flex size-4 items-center justify-center rounded-full bg-[rgba(189,138,50,0.92)] text-[10px] font-semibold text-white"
            title={segment.annotation.note}
          >
            n
          </sup>
        </span>
      );
    }

    return (
      <span
        key={segment.key}
        ref={segment.searchHit && segment.key === firstSearchKey ? searchRef : undefined}
        className={cn(
          "rounded-md px-0.5",
          segment.searchHit && "search-pulse ring-1 ring-[rgba(75,132,222,0.2)]",
        )}
        style={{
          background: tint.background,
          boxShadow: `inset 0 -1px 0 ${tint.border}`,
        }}
      >
        {segment.text}
      </span>
    );
  }

  return (
    <div
      className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]"
      style={{ color: themeToken.text }}
    >
      <div className="rounded-[28px] border border-border p-4 shadow-page surface-noise">
        <div
          className="rounded-[22px] border border-white/55 p-4"
          style={{ background: themeToken.preview }}
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Original PDF page
            </p>
            <span className="text-xs text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
          </div>

          <div className="overflow-hidden rounded-[18px] border border-black/6 bg-white shadow-[0_10px_24px_rgba(25,20,12,0.08)]">
            <canvas ref={canvasRef} className="mx-auto block max-w-full" />
          </div>

          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            This preview keeps the source page in view while the right side reflows
            the text into a more immersive reading mode.
          </p>
        </div>
      </div>

      <div
        className="relative rounded-[30px] border border-border p-5 shadow-page"
        style={{ background: themeToken.shell }}
      >
        <div
          className="relative min-h-[760px] rounded-[26px] border p-8 md:p-12"
          style={{
            background: themeToken.page,
            borderColor: themeToken.border,
            color: themeToken.text,
          }}
        >
          {isLoading ? (
            <div className="flex min-h-[680px] items-center justify-center rounded-[22px] border border-dashed border-border bg-white/20">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Rendering page...
              </div>
            </div>
          ) : null}

          {!isLoading && error ? (
            <div className="flex min-h-[680px] items-center justify-center rounded-[22px] border border-dashed border-border bg-white/20 px-6 text-center text-sm text-muted-foreground">
              {error}
            </div>
          ) : null}

          {!isLoading && !error ? (
            <>
              <div className="mb-8 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Page {currentPage}
                  </p>
                  <h3 className="mt-1 font-book text-2xl text-foreground">
                    Reflowed reading view
                  </h3>
                </div>
                <div className="rounded-full bg-white/55 px-4 py-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  {clipText(pageText, 68) || "Text extracted from the PDF"}
                </div>
              </div>

              {pageText ? (
                <div className="relative">
                  <div
                    ref={articleRef}
                    className={cn(
                      "reader-scroll font-book whitespace-pre-wrap text-balance overflow-y-auto pr-2 text-foreground",
                      FONT_SIZES[fontSize].className,
                    )}
                    style={{ maxHeight: "calc(100vh - 20rem)" }}
                    onMouseUp={handleSelection}
                  >
                    {segments.map(renderSegment)}
                  </div>

                  {pendingNote ? (
                    <AnnotationPopup
                      selectedText={pendingNote.selectedText}
                      position={pendingNote.position}
                      onCancel={() => {
                        setPendingNote(null);
                        window.getSelection()?.removeAllRanges();
                      }}
                      onSave={(note) => {
                        onAddAnnotation({
                          id: crypto.randomUUID(),
                          bookId,
                          pageNumber: currentPage,
                          selectedText: pendingNote.selectedText,
                          tool: "note",
                          note,
                          createdAt: new Date().toISOString(),
                          startOffset: pendingNote.startOffset,
                          endOffset: pendingNote.endOffset,
                        });
                        setPendingNote(null);
                        window.getSelection()?.removeAllRanges();
                      }}
                    />
                  ) : null}
                </div>
              ) : (
                <div className="flex min-h-[680px] items-center justify-center rounded-[22px] border border-dashed border-border bg-white/20 px-6 text-center text-sm text-muted-foreground">
                  <div className="space-y-3">
                    <FileSearch className="mx-auto size-6 opacity-65" />
                    <p>
                      This page did not expose extractable text. The PDF preview still
                      renders, but search and annotations are limited on image-only pages.
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
