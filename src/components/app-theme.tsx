import type { CSSProperties, ReactNode } from "react";
import type { AppTheme } from "@/lib/theme";
import { ThemeIntro } from "@/components/theme-intro";
import { cn } from "@/lib/utils";

// Uygulama temaları (grubu kuran kişi grup ayarlarından seçer ya da tarihe göre kendiliğinden
// açılır; bkz. lib/theme.ts). Her temanın üç süsü var:
//  • ThemeEffects: ekranda süzülen kar, kalpler, konfeti ya da yarasalar (globals.css: .hv-fx);
//    dikkat dağıtmasınlar diye yalnızca uygulama açıldıktan sonraki ilk 5 saniye
//  • ThemeGarland: üst çubuğun altında asılı ışıklar, kalpler, flamalar ya da balkabakları;
//    ışıklar da ilk 5 saniye yanıp söner, sonra sabit kalır
//  • LogoAccessory: logodaki küçük gazeteye Noel Baba şapkası, kalp, parti ya da cadı şapkası
// Renk paletleri globals.css'te; ThemeEffects'in koyduğu .hv-theme-… işaretine bakarlar.

/** Sabit "rastgele" sayılar: süsler her sayfada aynı yerlerden başlar, sunucu ve tarayıcı aynı HTML'i üretir. */
const random = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const between = (i: number, salt: number, min: number, max: number) => min + random(i, salt) * (max - min);
const px = (n: number) => `${n.toFixed(1)}px`;
const sec = (n: number) => `${n.toFixed(1)}s`;
const pct = (n: number) => `${n.toFixed(1)}%`;
/** Hareketin kendisi CSS'te; burada her parçanın hızı, gecikmesi ve yana kayması CSS değişkeni olarak. */
const vars = (v: Record<string, string>) => v as CSSProperties;

const HEART = "M12 21C7 17 2 13.5 2 8.5A5 5 0 0 1 12 6a5 5 0 0 1 10 2.5C22 13.5 17 17 12 21Z";
const BAT =
  "M24 6L25.5 3.5L26.5 7Q34 3 46 4Q41 7 40 12Q37 9.5 33 11Q31 12 30 16Q28 13 26 13L24 19L22 13Q20 13 18 16Q17 12 15 11Q11 9.5 8 12Q7 7 2 4Q14 3 21.5 7L22.5 3.5Z";
const HEART_COLORS = ["#e4507e", "#c02659", "#f48fb1"];
const CONFETTI_COLORS = ["#8b5cf6", "#14b8a6", "#facc15", "#ec4899", "#f97316", "#22c55e"];

interface Piece {
  style: CSSProperties;
  shape?: ReactNode;
}

function pieces(theme: AppTheme): Piece[] {
  switch (theme) {
    case "newyear": // Yağan kar
      return Array.from({ length: 28 }, (_, i) => {
        const size = px(between(i, 2, 3, 8));
        return {
          style: {
            left: pct(random(i, 1) * 100),
            width: size,
            height: size,
            opacity: between(i, 3, 0.55, 0.95).toFixed(2),
            // Eksi gecikme: sayfa açıldığında kar zaten yağıyor olsun.
            ...vars({ "--dur": sec(between(i, 4, 10, 20)), "--delay": sec(-random(i, 5) * 20), "--drift": px((random(i, 6) - 0.5) * 80) }),
          },
        };
      });
    case "valentine": // Aşağıdan yukarı süzülen kalpler
      return Array.from({ length: 16 }, (_, i) => {
        const size = px(between(i, 2, 10, 20));
        return {
          style: {
            left: pct(random(i, 1) * 100),
            width: size,
            height: size,
            opacity: between(i, 3, 0.35, 0.7).toFixed(2),
            ...vars({ "--dur": sec(between(i, 4, 14, 24)), "--delay": sec(-random(i, 5) * 24), "--drift": px((random(i, 6) - 0.5) * 120) }),
          },
          shape: (
            <svg viewBox="0 0 24 24">
              <path d={HEART} fill={HEART_COLORS[i % HEART_COLORS.length]} />
            </svg>
          ),
        };
      });
    case "celebration": // Dönerek düşen konfeti
      return Array.from({ length: 36 }, (_, i) => {
        const width = between(i, 2, 5, 9);
        const round = i % 4 === 0;
        const spin = (random(i, 7) < 0.5 ? -1 : 1) * between(i, 8, 360, 1080);
        return {
          style: {
            left: pct(random(i, 1) * 100),
            width: px(width),
            height: px(round ? width : width * 1.6),
            borderRadius: round ? "9999px" : "2px",
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            opacity: between(i, 3, 0.75, 1).toFixed(2),
            ...vars({
              "--dur": sec(between(i, 4, 8, 14)),
              "--delay": sec(-random(i, 5) * 14),
              "--drift": px((random(i, 6) - 0.5) * 120),
              "--spin": `${Math.round(spin)}deg`,
            }),
          },
        };
      });
    case "halloween": // Kanat çırparak soldan sağa geçen yarasalar
      return Array.from({ length: 8 }, (_, i) => {
        const width = between(i, 2, 28, 42);
        return {
          style: {
            top: pct(between(i, 1, 6, 70)),
            width: px(width),
            height: px(width / 2),
            opacity: between(i, 3, 0.6, 0.9).toFixed(2),
            ...vars({
              "--dur": sec(between(i, 4, 16, 28)),
              "--delay": sec(-random(i, 5) * 28),
              "--bob": sec(between(i, 6, 1.8, 3.2)),
              "--flap": sec(between(i, 7, 0.45, 0.7)),
            }),
          },
          shape: (
            <svg viewBox="0 0 48 24">
              <path d={BAT} fill="#2e1f3e" />
            </svg>
          ),
        };
      });
  }
}

/**
 * Ekranın üstünde süzülen süsler: yalnızca uygulama açıldıktan (ya da tema değiştikten) sonraki ilk
 * 5 saniye. Tıklamaları engellemez. Gizli .hv-theme-… işareti sayfada kalır, renk paletini o açar.
 */
export function ThemeEffects({ theme }: { theme: AppTheme }) {
  return (
    <>
      <span hidden className={`hv-theme-${theme}`} />
      <ThemeIntro key={theme}>
        <div className={`hv-fx hv-fx-${theme}`} aria-hidden="true">
          {pieces(theme).map((p, i) => (
            <span key={i} style={p.style}>
              {p.shape}
            </span>
          ))}
        </div>
      </ThemeIntro>
    </>
  );
}

// ── Üst çubuğun altındaki süsleme: 96×18'lik desen yan yana tekrarlanır ───────────────────
// Her katman ayrı bir desen; "twinkle" (ışık gibi yanıp söner) ya da "glow" (yavaşça parlar)
// katmanlar CSS ile ilk 5 saniye canlanır. "late" katman yarım tur geriden gelir.

interface GarlandLayer {
  shapes: ReactNode;
  anim?: "twinkle" | "glow";
  late?: boolean;
}

/** Tel: 0–48 ve 48–96 arasında iki sarkık kavis. */
const wireY = (x: number, sag: number) => {
  const t = (x % 48) / 48;
  return 3 + 2 * (sag - 3) * t * (1 - t);
};
const wire = (color: string, sag = 10) => (
  <path d={`M0 3Q24 ${sag} 48 3Q72 ${sag} 96 3`} fill="none" stroke={color} strokeOpacity=".55" strokeWidth="1.2" />
);
const socket = (x: number) => <rect key={`s${x}`} x={x - 1.6} y="4.6" width="3.2" height="2.8" rx=".7" fill="#3d405b" />;
const bulb = (x: number, color: string) => (
  <g key={x}>
    <circle cx={x} cy="11" r="5.5" fill={color} fillOpacity=".22" />
    <ellipse cx={x} cy="11" rx="2.8" ry="3.8" fill={color} />
    <ellipse cx={x - 0.9} cy="9.8" rx=".8" ry="1.4" fill="#fff" fillOpacity=".65" />
  </g>
);
const heart = (x: number, color: string) => (
  <g key={x}>
    <circle cx={x} cy="8.5" r="5.5" fill={color} fillOpacity=".18" />
    <path d={HEART} transform={`translate(${x - 4.32} 4) scale(.36)`} fill={color} />
  </g>
);
const pumpkin = (x: number) => (
  <g key={x}>
    <rect x={x - 0.6} y="5.2" width="1.2" height="2.6" rx=".5" fill="#4d7c0f" />
    <ellipse cx={x - 1.7} cy="11" rx="2.3" ry="3.2" fill="#d9560b" />
    <ellipse cx={x + 1.7} cy="11" rx="2.3" ry="3.2" fill="#d9560b" />
    <ellipse cx={x} cy="11" rx="2.4" ry="3.4" fill="#f07b24" />
  </g>
);
const FLAG_X = [6, 18, 30, 42, 54, 66, 78, 90];

const GARLANDS: Record<AppTheme, GarlandLayer[]> = {
  // Renkli yılbaşı ışıkları
  newyear: [
    { shapes: <>{wire("#3d405b")}{[12, 36, 60, 84].map(socket)}</> },
    { shapes: <>{bulb(12, "#d64533")}{bulb(60, "#2e8b57")}</>, anim: "twinkle" },
    { shapes: <>{bulb(36, "#e9b531")}{bulb(84, "#3a7bd5")}</>, anim: "twinkle", late: true },
  ],
  // Telde sıra sıra kalpler
  valentine: [
    { shapes: wire("#b8235a") },
    { shapes: <>{heart(12, "#e4507e")}{heart(60, "#c02659")}</>, anim: "glow" },
    { shapes: <>{heart(36, "#f48fb1")}{heart(84, "#e4507e")}</>, anim: "glow", late: true },
  ],
  // Rengârenk flamalar
  celebration: [
    {
      shapes: (
        <>
          {wire("#5a2fb2", 8)}
          {FLAG_X.map((x, i) => (
            <path
              key={x}
              d={`M${x - 4.5} ${wireY(x - 4.5, 8).toFixed(2)}L${x + 4.5} ${wireY(x + 4.5, 8).toFixed(2)}L${x} ${(wireY(x, 8) + 9).toFixed(2)}Z`}
              fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
            />
          ))}
        </>
      ),
    },
  ],
  // Balkabakları ve mor ışıklar; arkalarındaki ışıltı yavaşça parlar
  halloween: [
    {
      shapes: (
        <>
          {[12, 60].map((x) => <circle key={x} cx={x} cy="11" r="6.5" fill="#f59e0b" fillOpacity=".3" />)}
          {[36, 84].map((x) => <circle key={x} cx={x} cy="11" r="6" fill="#a855f7" fillOpacity=".28" />)}
        </>
      ),
      anim: "glow",
    },
    {
      shapes: (
        <>
          {wire("#3a2d4c")}
          {pumpkin(12)}
          {pumpkin(60)}
          {socket(36)}
          {socket(84)}
          {bulb(36, "#8b5cf6")}
          {bulb(84, "#8b5cf6")}
        </>
      ),
    },
  ],
};

/** Üst çubuğun altına asılan süsleme (yalnızca uygulama içindeki üst çubukta). */
export function ThemeGarland({ theme }: { theme: AppTheme }) {
  const layers = GARLANDS[theme];
  return (
    // key: tema değişince süsleme yeniden kurulur, ışıklar yeniden 5 saniye yanıp söner.
    <svg key={theme} className="hv-garland" aria-hidden="true" focusable="false">
      <defs>
        {layers.map((layer, i) => (
          <pattern key={i} id={`hv-garland-${i}`} width="96" height="18" patternUnits="userSpaceOnUse">
            {layer.shapes}
          </pattern>
        ))}
      </defs>
      {layers.map((layer, i) => (
        <rect
          key={i}
          width="100%"
          height="18"
          fill={`url(#hv-garland-${i})`}
          className={cn(layer.anim && `hv-${layer.anim}`, layer.late && "hv-late")}
        />
      ))}
    </svg>
  );
}

// ── Logodaki küçük gazeteye takılan aksesuarlar ──────────────────────────────────────────

function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 28" className={cn("pointer-events-none", className)} aria-hidden="true">
      <path d="M5 21C7 11 12 4 20 4c5 0 8 3 9 8l-3 1c-1-3-3-4-5-3 2 3 4 7 5 11Z" fill="#c8372d" />
      <path d="M20 4c5 0 8 3 9 8l-3 1c-1-3-3-4-5-3-1-2-2-4-1-6Z" fill="#a82b23" />
      <rect x="2" y="19" width="27" height="7" rx="3.5" fill="#fffdf9" stroke="#d9cfc4" />
      <circle cx="27.5" cy="13.5" r="3.4" fill="#fffdf9" stroke="#d9cfc4" />
    </svg>
  );
}

function HeartBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("pointer-events-none", className)} aria-hidden="true">
      <path d={HEART} fill="#e4507e" stroke="#fffdf9" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}

function PartyHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 30" className={cn("pointer-events-none", className)} aria-hidden="true">
      <path d="M12 5 3 27.5Q12 30.5 21 27.5Z" fill="#8b5cf6" />
      <path d="M8.6 13.6Q12 14.8 15.4 13.6L16.8 17.2Q12 18.8 7.2 17.2Z" fill="#facc15" />
      <path d="M5.9 20.4Q12 22.4 18.1 20.4L19.5 24Q12 26.4 4.5 24Z" fill="#14b8a6" />
      <circle cx="12" cy="4.2" r="3.2" fill="#ec4899" />
    </svg>
  );
}

function WitchHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 28" className={cn("pointer-events-none", className)} aria-hidden="true">
      <ellipse cx="16" cy="24" rx="15" ry="3.6" fill="#2e1f3e" />
      <path d="M8 23.5Q10 13 15 8.5Q19 5 23 2.5Q21 7.5 21.5 12Q22.5 18 24 23.5Z" fill="#3a2d4c" />
      <path d="M8.9 19.5Q16 21 23.1 19.5L23.6 22.2Q16 23.8 8.4 22.2Z" fill="#e2620d" />
      <rect x="14.4" y="19.9" width="3.2" height="2.6" rx=".4" fill="none" stroke="#f6c453" strokeWidth=".9" />
    </svg>
  );
}

/** Temanın logo aksesuarı; yerini ve eğimini de kendisi belirler. */
export function LogoAccessory({ theme }: { theme: AppTheme }) {
  switch (theme) {
    case "newyear":
      return <SantaHat className="absolute -left-2 -top-3 w-6 -rotate-[20deg]" />;
    case "valentine":
      return <HeartBadge className="absolute -right-1.5 -top-1.5 w-4 rotate-12" />;
    case "celebration":
      return <PartyHat className="absolute -left-1 -top-3 w-4 -rotate-[18deg]" />;
    case "halloween":
      return <WitchHat className="absolute -left-2.5 -top-3 w-7 -rotate-[14deg]" />;
  }
}
