"use server";

import { cookies } from "next/headers";
import { COLOR_MODE_COOKIE, toColorMode, type ColorMode } from "@/lib/color-mode";

export async function setColorMode(mode: ColorMode) {
  (await cookies()).set(COLOR_MODE_COOKIE, toColorMode(mode), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
