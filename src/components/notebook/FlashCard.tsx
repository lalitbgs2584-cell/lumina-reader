"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { RotateCw } from "lucide-react";

import type { Flashcard } from "@/types";

interface FlashCardProps {
  card: Flashcard;
  index: number;
  total: number;
}

export function FlashCard({ card, index, total }: FlashCardProps) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
  }, [card.answer, card.question]);

  return (
    <div className="flashcard-shell w-full max-w-3xl">
      <button
        type="button"
        onClick={() => setFlipped((current) => !current)}
        className="w-full rounded-[36px] text-left"
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative min-h-[420px] w-full [transform-style:preserve-3d]"
        >
          <div className="flashcard-face absolute inset-0 rounded-[36px] border border-border bg-card/95 p-8 shadow-[0_20px_50px_rgba(49,32,11,0.08)]">
            <div className="flex h-full flex-col">
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="rounded-full bg-muted px-3 py-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Card {index + 1} of {total}
                </span>
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  <RotateCw className="size-4" />
                  Tap to flip
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center">
                <p className="font-book text-3xl leading-[1.5] text-foreground md:text-4xl">
                  {card.question}
                </p>
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                Try answering in your own words before you flip.
              </p>
            </div>
          </div>

          <div className="flashcard-face flashcard-back absolute inset-0 rounded-[36px] border border-border bg-[linear-gradient(160deg,#fff9ef_0%,#f5ebd7_100%)] p-8 shadow-[0_20px_50px_rgba(49,32,11,0.08)]">
            <div className="flex h-full flex-col">
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="rounded-full bg-white/70 px-3 py-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Answer
                </span>
                <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Lumina Recall
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center">
                <p className="font-book text-2xl leading-[1.7] text-foreground md:text-3xl">
                  {card.answer}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </button>
    </div>
  );
}
