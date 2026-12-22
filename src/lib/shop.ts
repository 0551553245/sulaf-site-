// Single source of truth for prices. The browser's numbers are never trusted.
// Bottles are sold only in packs of 6 of one size; the customer mixes the flavors.
export const PACK_SIZE = 6;
export const PACK_PRICES: Record<number, number> = { 250: 72, 330: 123 };
export const MAX_PACKS = 10; // per order, both sizes together
export const SHIPPING_FEE = 35;
export const FREE_SHIPPING_FROM = 100;

export const FLAVORS: Record<string, { ar: string; en: string }> = {
  grape: { ar: "عنب", en: "Grapes" },
  gg: { ar: "عنب وزنجبيل", en: "Grapes & Ginger" },
  pine: { ar: "أناناس", en: "Pineapple" },
};

export const WHATSAPP = "966552228689";

// n counts bottles, not packs.
export type Line = { f: string; s: number; n: number };

export function cleanLines(raw: unknown): Line[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const merged = new Map<string, Line>();
  for (const r of raw) {
    const f = String((r as Line)?.f ?? "");
    const s = Number((r as Line)?.s);
    const n = Number((r as Line)?.n);
    if (!FLAVORS[f] || !PACK_PRICES[s] || !Number.isInteger(n) || n < 1 || n > PACK_SIZE * MAX_PACKS) return null;
    const k = `${f}|${s}`;
    const prev = merged.get(k);
    merged.set(k, { f, s, n: (prev?.n ?? 0) + n });
  }
  const lines = [...merged.values()];
  const bySize = bottlesBySize(lines);
  if ([...bySize.values()].some((n) => n % PACK_SIZE !== 0)) return null;
  if (packCount(lines) > MAX_PACKS) return null;
  return lines;
}

function bottlesBySize(lines: Line[]) {
  const m = new Map<number, number>();
  for (const l of lines) m.set(l.s, (m.get(l.s) ?? 0) + l.n);
  return m;
}

export const packCount = (lines: Line[]) => lines.reduce((a, l) => a + l.n, 0) / PACK_SIZE;

export function totals(lines: Line[]) {
  const subtotal = [...bottlesBySize(lines)].reduce((a, [s, n]) => a + (n / PACK_SIZE) * PACK_PRICES[s], 0);
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { subtotal, shipping, total: subtotal + shipping };
}

export function describe(lines: Line[], lang: "ar" | "en") {
  const ml = lang === "ar" ? "مل" : "ml";
  return lines.map((l) => `${FLAVORS[l.f][lang]} ${l.s}${ml} ×${l.n}`).join("، ");
}

export const clip = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
