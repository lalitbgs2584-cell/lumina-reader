"use client";

import { Copy, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateLabel, getAnnotationColor } from "@/lib/utils";
import type { Annotation } from "@/types";

interface HighlightCardProps {
  annotation: Annotation;
  onCopy: (annotation: Annotation) => void;
  onDelete: (annotationId: string) => void;
}

export function HighlightCard({
  annotation,
  onCopy,
  onDelete,
}: HighlightCardProps) {
  const color = getAnnotationColor(annotation.color);

  return (
    <Card className="overflow-hidden">
      <div
        className="h-1.5 w-full"
        style={{ background: color.swatch }}
      />
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline">Page {annotation.pageNumber}</Badge>
            <Badge variant="soft">{annotation.tool}</Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="size-8 p-0"
              onClick={() => onCopy(annotation)}
            >
              <Copy className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="size-8 p-0 text-muted-foreground hover:text-red-600"
              onClick={() => onDelete(annotation.id)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>

        <p className="font-book text-lg leading-8 text-foreground">
          "{annotation.selectedText}"
        </p>

        {annotation.note ? (
          <p className="mt-4 rounded-2xl bg-muted/70 px-4 py-3 text-sm leading-6 text-muted-foreground">
            {annotation.note}
          </p>
        ) : null}

        <p className="mt-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Added {formatDateLabel(annotation.createdAt)}
        </p>
      </div>
    </Card>
  );
}
