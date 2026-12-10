import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

// Yılbaşı teması: grubu kuran kişi ayarlardan açınca üyelerin ekranında yağan kar,
// üst çubukta ışıklar (globals.css: .hv-snow, .hv-lights) ve logoda bir Noel Baba şapkası.

/** Sabit "rastgele" sayılar: kar taneleri her sayfada aynı yerlerden başlar. */
const random = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: `${(random(i, 1) * 100).toFixed(1)}%`,
  size: `${(3 + random(i, 2) * 5).toFixed(1)}px`,
  opacity: (0.55 + random(i, 3) * 0.4).toFixed(2),
  duration: `${(10 + random(i, 4) * 10).toFixed(1)}s`,
  // Eksi gecikme: sayfa açıldığında kar zaten yağıyor olsun.
  delay: `${(-random(i, 5) * 20).toFixed(1)}s`,
  drift: `${((random(i, 6) - 0.5) * 80).toFixed(0)}px`,
}));

export function Snowfall() {
  return (
    <div className="hv-snow hv-newyear" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
              "--drift": f.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Logodaki küçük gazetenin köşesine geçen şapka. */
export function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 28" className={cn("pointer-events-none", className)} aria-hidden="true">
      <path d="M5 21C7 11 12 4 20 4c5 0 8 3 9 8l-3 1c-1-3-3-4-5-3 2 3 4 7 5 11Z" fill="#c8372d" />
      <path d="M20 4c5 0 8 3 9 8l-3 1c-1-3-3-4-5-3-1-2-2-4-1-6Z" fill="#a82b23" />
      <rect x="2" y="19" width="27" height="7" rx="3.5" fill="#fffdf9" stroke="#d9cfc4" />
      <circle cx="27.5" cy="13.5" r="3.4" fill="#fffdf9" stroke="#d9cfc4" />
    </svg>
  );
}
