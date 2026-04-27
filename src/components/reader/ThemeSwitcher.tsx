"use client";

import { Check } from "lucide-react";

import { cn, THEMES } from "@/lib/utils";
import type { Theme } from "@/types";

interface ThemeSwitcherProps {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export function ThemeSwitcher({ theme, onChange }: ThemeSwitcherProps) {
  return (
    <div className="flex items-center gap-2">
      {Object.entries(THEMES).map(([themeKey, token]) => {
        const isActive = themeKey === theme;

        return (
          <button
            key={themeKey}
            className={cn(
              "relative size-7 rounded-full border border-white/70 shadow-sm",
              isActive && "scale-110 ring-2 ring-foreground/15",
            )}
            style={{
              background: `linear-gradient(135deg, ${token.page} 0%, ${token.shell} 100%)`,
            }}
            onClick={() => onChange(themeKey as Theme)}
            aria-label={`Switch to ${themeKey} theme`}
            title={themeKey}
          >
            {isActive ? (
              <Check className="absolute inset-0 m-auto size-3.5 text-foreground/80" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
