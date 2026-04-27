"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Home,
  Minus,
  MousePointer2,
  Notebook,
  Search,
  Sparkles,
  StickyNote,
  Underline,
  ZoomIn,
} from "lucide-react";

import { ThemeSwitcher } from "@/components/reader/ThemeSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FONT_SIZES, HIGHLIGHT_STYLES } from "@/lib/utils";
import type { FontSizePreset, HighlightColor, Theme, Tool } from "@/types";

interface ToolbarProps {
  bookTitle: string;
  currentPage: number;
  totalPages: number;
  zoom: number;
  theme: Theme;
  fontSize: FontSizePreset;
  tool: Tool;
  highlightColor: HighlightColor;
  searchOpen: boolean;
  summaryOpen: boolean;
  onNavigateHome: () => void;
  onOpenNotebook: () => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onThemeChange: (theme: Theme) => void;
  onFontSizeChange: (fontSize: FontSizePreset) => void;
  onToolChange: (tool: Tool) => void;
  onHighlightColorChange: (color: HighlightColor) => void;
  onToggleSearch: () => void;
  onToggleSummary: () => void;
}

const TOOL_OPTIONS: Array<{
  icon: typeof MousePointer2;
  label: string;
  value: Tool;
}> = [
  { icon: MousePointer2, label: "Select", value: "select" },
  { icon: Highlighter, label: "Highlight", value: "highlight" },
  { icon: Underline, label: "Underline", value: "underline" },
  { icon: StickyNote, label: "Note", value: "note" },
];

export function Toolbar({
  bookTitle,
  currentPage,
  totalPages,
  zoom,
  theme,
  fontSize,
  tool,
  highlightColor,
  searchOpen,
  summaryOpen,
  onNavigateHome,
  onOpenNotebook,
  onPreviousPage,
  onNextPage,
  onZoomIn,
  onZoomOut,
  onThemeChange,
  onFontSizeChange,
  onToolChange,
  onHighlightColorChange,
  onToggleSearch,
  onToggleSummary,
}: ToolbarProps) {
  return (
    <div className="rounded-[30px] border border-border bg-card/78 p-4 shadow-[0_16px_36px_rgba(49,32,11,0.08)] backdrop-blur-sm">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" onClick={onNavigateHome}>
            <Home className="size-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={onOpenNotebook}>
            <Notebook className="size-4" />
          </Button>
          <div className="mx-1 hidden h-8 w-px bg-border md:block" />
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Currently reading
            </p>
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground" />
              <h1 className="text-lg font-semibold text-foreground">{bookTitle}</h1>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" onClick={onPreviousPage}>
            <ChevronLeft className="size-4" />
          </Button>
          <Badge variant="outline">
            Page {currentPage} / {totalPages || "--"}
          </Badge>
          <Button variant="outline" size="icon" onClick={onNextPage}>
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={onZoomOut}>
            <Minus className="size-4" />
          </Button>
          <Badge variant="soft">{Math.round(zoom * 100)}%</Badge>
          <Button variant="outline" size="icon" onClick={onZoomIn}>
            <ZoomIn className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {TOOL_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = tool === option.value;

            return (
              <Button
                key={option.value}
                variant={isActive ? "default" : "secondary"}
                size="sm"
                onClick={() => onToolChange(option.value)}
              >
                <Icon className="size-4" />
                {option.label}
              </Button>
            );
          })}

          <div className="ml-1 flex items-center gap-2 rounded-full bg-white/60 px-3 py-2">
            <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Color
            </span>
            {Object.entries(HIGHLIGHT_STYLES).map(([colorKey, value]) => (
              <button
                key={colorKey}
                className="relative size-6 rounded-full border border-black/8"
                style={{ background: value.swatch }}
                onClick={() => onHighlightColorChange(colorKey as HighlightColor)}
                aria-label={`Use ${value.label} highlight`}
              >
                {highlightColor === colorKey ? (
                  <span className="absolute inset-0 rounded-full ring-2 ring-foreground/25" />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-full bg-white/58 p-1">
            {Object.entries(FONT_SIZES).map(([fontKey, value]) => (
              <button
                key={fontKey}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  fontSize === fontKey
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-white/70"
                }`}
                onClick={() => onFontSizeChange(fontKey as FontSizePreset)}
              >
                {value.label}
              </button>
            ))}
          </div>

          <ThemeSwitcher theme={theme} onChange={onThemeChange} />

          <Button
            variant={searchOpen ? "default" : "outline"}
            size="sm"
            onClick={onToggleSearch}
          >
            <Search className="size-4" />
            Search
          </Button>

          <Button
            variant={summaryOpen ? "default" : "outline"}
            size="sm"
            onClick={onToggleSummary}
          >
            <Sparkles className="size-4" />
            AI Summary
          </Button>
        </div>
      </div>
    </div>
  );
}
