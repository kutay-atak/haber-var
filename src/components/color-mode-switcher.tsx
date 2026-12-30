"use client";

import { useState, useTransition } from "react";
import { setColorMode } from "@/actions/color-mode";
import { useT } from "@/components/i18n";
import { COLOR_MODES, type ColorMode } from "@/lib/color-mode";
import { cn } from "@/lib/utils";

/** Otomatik | Açık | Karanlık. Görünüm hemen değişir, seçim çereze kaydedilir. */
export function ColorModeSwitcher({ initial }: { initial: ColorMode }) {
  const t = useT();
  const [current, setCurrent] = useState(initial);
  const [, startTransition] = useTransition();
  const labels: Record<ColorMode, string> = {
    auto: t("Otomatik", "Automatic"),
    light: t("Açık", "Light"),
    dark: t("Karanlık", "Dark"),
  };

  function choose(mode: ColorMode) {
    setCurrent(mode);
    document.documentElement.setAttribute("data-mode", mode);
    startTransition(() => setColorMode(mode));
  }

  return (
    <div role="group" aria-label={t("Görünüm", "Appearance")} className="inline-flex rounded-full border border-line bg-paper p-0.5 text-sm font-bold">
      {COLOR_MODES.map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={mode === current}
          onClick={() => choose(mode)}
          className={cn("rounded-full px-3 py-1.5 transition", mode === current ? "bg-ink text-on-accent" : "text-ink-soft hover:text-ink")}
        >
          {labels[mode]}
        </button>
      ))}
    </div>
  );
}
