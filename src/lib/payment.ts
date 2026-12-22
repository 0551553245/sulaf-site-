import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { orderSecret, rpc } from "@/lib/db";

// Card payments use Moyasar's form in the browser with the publishable key, and
// Moyasar's webhook tells us when an order is paid. The live secret key only works
// from fixed IP addresses, which Vercel does not have, so it is not used anywhere.
// Publishable keys are public by design (every customer's browser receives them).
// The live one is used only on the live site; previews and local runs take test cards only.
// If Vercel does not say which environment this is, take no payments rather than guess.
const LIVE_KEY = "pk_live_KrfR1KJrdgXDiT6vor5x4CphJHG1n3js5aErxVNq";
const TEST_KEY = "pk_test_s7DZqgyKraTLSJwqZq2nUoWgEjxwMuaX3XLvzNLE";
export const publishableKey = () =>
  process.env.MOYASAR_PUBLISHABLE_KEY || (process.env.VERCEL_ENV === "production"
    ? LIVE_KEY
    : process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development"
      ? TEST_KEY
      : "");
const webhookSecret = () => process.env.MOYASAR_WEBHOOK_SECRET || "";

// All three are needed to take a payment and record it; otherwise orders go to WhatsApp.
export const paymentsEnabled = () => /^pk_(test|live)_/.test(publishableKey()) && !!webhookSecret() && !!orderSecret();
export const isLive = () => publishableKey().startsWith("pk_live_");

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const mac = (v: string) => {
  if (!orderSecret()) throw new Error("ORDER_SECRET is not set");
  return createHmac("sha256", orderSecret()).update(v).digest("base64url");
};

export const webhookTokenOk = (t: unknown) => !!webhookSecret() && typeof t === "string" && same(t, webhookSecret());

// Binds the order number to the amount the server calculated, so a payment whose
// amount was changed in the browser is never recorded as paying the order.
export const amountSig = (ref: string, halalas: number) => mac(`amount|${ref}|${halalas}`);
export const amountSigOk = (sig: unknown, ref: string, halalas: number) =>
  typeof sig === "string" && same(sig, amountSig(ref, halalas));

export const ORDER_COOKIE = "sulaf_order";
export type PendingOrder = { ref: string; halalas: number; lang: "ar" | "en"; items: string };

export function packOrder(o: PendingOrder) {
  const v = Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${v}.${mac("order|" + v)}`;
}
export function readOrder(cookie: string | undefined): PendingOrder | null {
  const [v, sig] = (cookie || "").split(".");
  if (!v || !sig || !orderSecret() || !same(sig, mac("order|" + v))) return null;
  try {
    return JSON.parse(Buffer.from(v, "base64url").toString()) as PendingOrder;
  } catch {
    return null;
  }
}

export async function isPaid(ref: string): Promise<boolean> {
  try {
    const rows = await rpc<{ ref: string; payment_status: string }[]>("admin_orders", { p_secret: orderSecret(), p_limit: 500 });
    return rows.some((o) => o.ref === ref && o.payment_status === "paid");
  } catch (e) {
    console.error("payment lookup failed", e);
    return false;
  }
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const js = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

export function page(o: { lang: "ar" | "en"; title: string; head?: string; body: string }) {
  const html = `<!doctype html><html lang="${o.lang}" dir="${o.lang === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(o.title)} | Sulav</title><link rel="icon" href="/favicon.ico">${o.head || ""}
<style>
@font-face{font-family:"Muna";src:url(/store/a-b7ac5f956a.woff2) format("woff2");font-weight:400}
@font-face{font-family:"Muna";src:url(/store/a-9c09b2f0d5.woff2) format("woff2");font-weight:900}
:root{--sand:#EADCC3;--cream:#F3ECDD;--forest:#344038;--ink:#1F2622}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--sand);color:var(--ink);font-family:"Muna",system-ui,sans-serif;padding:24px}
main{max-width:560px;width:100%;text-align:center}
h1{font-weight:900;font-size:clamp(34px,8vw,56px);line-height:1.15;margin:0 0 18px;color:var(--forest)}
p{font-size:18px;line-height:1.7;margin:0 0 28px}
.card{background:var(--cream);padding:20px 24px;margin:0 0 28px;display:grid;gap:10px;text-align:start}
.row{display:flex;justify-content:space-between;gap:16px}.mono{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums}
.pay{background:#fff;padding:20px;margin:0 0 20px;text-align:start}
.pay button[type=submit]{background:var(--forest)!important}
a.btn{display:flex;align-items:center;justify-content:center;height:60px;padding:0 32px;background:var(--forest);color:var(--cream);font-weight:900;font-size:19px;text-decoration:none;margin-top:12px}
a.ghost{background:transparent;color:var(--forest);border:2px solid var(--forest)}
</style></head><body><main>${o.body}</main></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
