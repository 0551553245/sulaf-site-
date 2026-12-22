import { NextResponse } from "next/server";
import { cleanLines, clip, describe, totals } from "@/lib/shop";
import { DbError, OrderTotals, rpc } from "@/lib/db";
import { ORDER_COOKIE, packOrder, paymentsEnabled } from "@/lib/payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const lang = body.lang === "en" ? "en" : "ar";
  const lines = cleanLines(body.items);
  const name = clip(body.name, 80);
  const phone = clip(body.phone, 20).replace(/[^0-9]/g, "").replace(/^966/, "0");
  const address = clip(body.address, 250);
  if (!lines || !name || !address || !/^05[0-9]{8}$/.test(phone)) {
    return NextResponse.json({ error: "invalid_order" }, { status: 400 });
  }

  const channel = paymentsEnabled() ? "online" : "whatsapp";
  // A signed-in customer's token links the order to their account.
  const userToken = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || null;

  const payload = {
    items: lines,
    packs: true, // price by pack of 6 in create_order
    name,
    phone,
    city: clip(body.city, 60),
    district: clip(body.district, 80),
    address,
    location: clip(body.location, 120),
    note: clip(body.note, 250),
    lang,
  };

  let order: OrderTotals;
  try {
    const rows = await rpc<OrderTotals[]>("create_order", { p: payload, p_channel: channel }, userToken);
    order = rows[0];
  } catch (e) {
    // An expired customer session should not block the order: retry as a guest.
    if (userToken && e instanceof DbError && e.status === 401) {
      try {
        order = (await rpc<OrderTotals[]>("create_order", { p: payload, p_channel: channel }))[0];
      } catch (e2) {
        console.error("create_order failed", e2 instanceof DbError ? e2.body : e2);
        return NextResponse.json({ error: "order_failed" }, { status: 502 });
      }
    } else {
      console.error("create_order failed", e instanceof DbError ? e.body : e);
      return NextResponse.json({ error: "order_failed" }, { status: 502 });
    }
  }

  // The database sets the charged total. Stop if it disagrees with the pack prices.
  const expected = totals(lines);
  if (!order || Number(order.subtotal) !== expected.subtotal || Number(order.total) !== expected.total) {
    console.error("order total mismatch", order, expected);
    return NextResponse.json({ error: "order_failed" }, { status: 502 });
  }

  if (channel === "whatsapp") {
    return NextResponse.json({ whatsapp: true, ...order });
  }

  const out = NextResponse.json({ url: "/pay" });
  const value = packOrder({ ref: order.ref, halalas: Math.round(order.total * 100), lang, items: clip(describe(lines, lang), 300) });
  out.cookies.set(ORDER_COOKIE, value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 });
  return out;
}
