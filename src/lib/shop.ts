// Single source of truth for prices. The browser's numbers are never trusted.
export const PRICES: Record<number, number> = { 250: 14, 330: 23 };
export const SHIPPING_FEE = 35;
export const FREE_SHIPPING_FROM = 100;

export const FLAVORS: Record<string, { ar: string; en: string }> = {
  grape: { ar: "عنب", en: "Grapes" },
  gg: { ar: "عنب وزنجبيل", en: "Grapes & Ginger" },
  pine: { ar: "أناناس", en: "Pineapple" },
  lemon: { ar: "ليمون وزنجبيل", en: "Lemon & Ginger" },
};

export const WHATSAPP = "966552228689";

export type Line = { f: string; s: number; n: number };

export function cleanLines(raw: unknown): Line[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const merged = new Map<string, Line>();
  for (const r of raw) {
    const f = String((r as Line)?.f ?? "");
    const s = Number((r as Line)?.s);
    const n = Number((r as Line)?.n);
    if (!FLAVORS[f] || !PRICES[s] || !Number.isInteger(n) || n < 1 || n > 200) return null;
    const k = `${f}|${s}`;
    const prev = merged.get(k);
    merged.set(k, { f, s, n: (prev?.n ?? 0) + n });
  }
  return [...merged.values()];
}

export function totals(lines: Line[]) {
  const subtotal = lines.reduce((a, l) => a + l.n * PRICES[l.s], 0);
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { subtotal, shipping, total: subtotal + shipping };
}

export function describe(lines: Line[], lang: "ar" | "en") {
  const ml = lang === "ar" ? "مل" : "ml";
  return lines.map((l) => `${FLAVORS[l.f][lang]} ${l.s}${ml} ×${l.n}`).join("، ");
}

export const clip = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
