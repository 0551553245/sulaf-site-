import { NextResponse } from "next/server";
import { DbError, orderSecret, rpc } from "@/lib/db";
import { amountSigOk, isLive, isPaid, webhookTokenOk } from "@/lib/payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Event = {
  type?: string;
  live?: boolean;
  secret_token?: string;
  data?: { id?: string; status?: string; amount?: number; currency?: string; metadata?: Record<string, string> | null; verification_code?: string };
};

const errBody = (e: unknown) => (e instanceof DbError ? e.body : e);

// Moyasar calls this when a payment changes. It retries for a few hours unless we answer 2xx.
export async function POST(req: Request) {
  const ev = (await req.json().catch(() => null)) as Event | null;
  if (!ev || !webhookTokenOk(ev.secret_token)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (ev.type === "webhook_verification") {
    // Typed into Moyasar's dashboard once, when the webhook is added.
    console.log("MOYASAR VERIFICATION CODE:", ev.data?.verification_code);
    return NextResponse.json({ ok: true });
  }
  if (ev.type !== "payment_paid") return NextResponse.json({ ok: true });

  const p = ev.data;
  const ref = p?.metadata?.order_ref;
  if (!p?.id || !ref || p.status !== "paid") return NextResponse.json({ ok: true });
  // A test-card payment must never mark a real order as paid.
  if (ev.live !== isLive()) {
    console.error("payment ignored: test/live mismatch", ref, p.id);
    return NextResponse.json({ ok: true });
  }
  if (p.currency !== "SAR" || !Number.isInteger(p.amount) || !amountSigOk(p.metadata?.sig, ref, p.amount!)) {
    console.error("payment ignored: amount does not match the order", ref, p.id, p.amount, p.currency);
    return NextResponse.json({ ok: true });
  }

  try {
    await rpc("attach_invoice", { p_ref: ref, p_invoice: p.id, p_secret: orderSecret() });
    const marked = await rpc<string | null>("mark_invoice", { p_invoice: p.id, p_paid: true, p_secret: orderSecret() });
    // Null means a repeated notice, a second payment for the same order, or an order we do not have.
    if (!marked) {
      const known = await isPaid(ref);
      console.error(known ? "payment notice for an already paid order (check for a double payment)" : "paid order not found", ref, p.id);
      if (!known) return NextResponse.json({ error: "order_not_found" }, { status: 500 });
    }
  } catch (e) {
    console.error("recording payment failed", ref, p.id, errBody(e));
    return NextResponse.json({ error: "db" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
