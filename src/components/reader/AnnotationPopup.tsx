"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface AnnotationPopupProps {
  selectedText: string;
  position: {
    top: number;
    left: number;
  };
  onSave: (note: string) => void;
  onCancel: () => void;
}

export function AnnotationPopup({
  selectedText,
  position,
  onSave,
  onCancel,
}: AnnotationPopupProps) {
  const [value, setValue] = useState("");

  return (
    <div
      className="absolute z-20 w-80 rounded-[24px] border border-border bg-card/96 p-4 shadow-[0_18px_50px_rgba(49,32,11,0.16)] backdrop-blur-sm"
      style={{
        top: position.top,
        left: position.left,
        transform: "translate(-50%, 0)",
      }}
    >
      <p className="mb-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Note on selected text
      </p>
      <p className="mb-4 line-clamp-3 text-sm text-foreground/80">{selectedText}</p>
      <Textarea
        placeholder="Capture the insight, objection, or idea this line sparked."
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(value.trim())}>
          Save note
        </Button>
      </div>
    </div>
  );
}
