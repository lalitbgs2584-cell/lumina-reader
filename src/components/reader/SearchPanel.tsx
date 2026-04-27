"use client";

import { Search, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SearchResult } from "@/types";

interface SearchPanelProps {
  query: string;
  isSearching: boolean;
  results: SearchResult[];
  onQueryChange: (value: string) => void;
  onResultSelect: (result: SearchResult) => void;
}

export function SearchPanel({
  query,
  isSearching,
  results,
  onQueryChange,
  onResultSelect,
}: SearchPanelProps) {
  return (
    <div className="rounded-[24px] border border-border bg-white/55 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Search inside the book</p>
          <p className="text-xs text-muted-foreground">
            Search across extracted page text and jump straight into the passage.
          </p>
        </div>
        <Badge variant="outline">{results.length} results</Badge>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Try a concept, character, or phrase"
          className="pl-11"
        />
      </div>

      <div className="mt-4 space-y-2">
        {isSearching ? (
          <div className="flex items-center gap-2 rounded-2xl bg-white/70 px-3 py-2 text-sm text-muted-foreground">
            <Sparkles className="size-4 animate-pulse" />
            Building the searchable index...
          </div>
        ) : null}

        {!query.trim() ? (
          <div className="rounded-2xl border border-dashed border-border bg-white/40 px-4 py-6 text-sm text-muted-foreground">
            Start typing to search every cached page.
          </div>
        ) : null}

        {query.trim() && !isSearching && results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white/40 px-4 py-6 text-sm text-muted-foreground">
            No matches yet. Try a shorter phrase or another chapter keyword.
          </div>
        ) : null}

        {results.map((result) => {
          const matchIndex = result.excerpt
            .toLowerCase()
            .indexOf(result.match.toLowerCase());
          const before =
            matchIndex >= 0 ? result.excerpt.slice(0, matchIndex) : result.excerpt;
          const hit =
            matchIndex >= 0
              ? result.excerpt.slice(matchIndex, matchIndex + result.match.length)
              : "";
          const after =
            matchIndex >= 0
              ? result.excerpt.slice(matchIndex + result.match.length)
              : "";

          return (
            <button
              key={`${result.pageNumber}-${result.index}`}
              className={cn(
                "w-full rounded-2xl border border-border bg-white/72 p-4 text-left hover:-translate-y-0.5 hover:bg-white",
              )}
              onClick={() => onResultSelect(result)}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-foreground">
                  Page {result.pageNumber}
                </p>
                <Badge variant="soft">Jump</Badge>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                ...{before}
                <mark className="rounded bg-[rgba(113,168,255,0.35)] px-0.5 text-foreground">
                  {hit}
                </mark>
                {after}...
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
