"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Temanın süzülen süsleri sürekli hareket edip dikkat dağıtmasın diye yalnızca uygulama açıldıktan
 * sonraki ilk 5 saniye görünür. Soluşu CSS yapar (globals.css: .hv-fx); burada 5 saniye sonra
 * süsler sayfadan kaldırılır ki arka planda boşuna çalışmasınlar.
 */
export function ThemeIntro({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, []);
  return visible ? children : null;
}
