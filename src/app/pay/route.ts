import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ORDER_COOKIE, amountSig, esc, isPaid, js, page, paymentsEnabled, publishableKey, readOrder } from "@/lib/payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const order = readOrder((await cookies()).get(ORDER_COOKIE)?.value);
  if (!order || !paymentsEnabled()) return NextResponse.redirect(`${origin}/`);
  if (await isPaid(order.ref)) return NextResponse.redirect(`${origin}/api/payment/return`);

  const en = order.lang === "en";
  const T = en
    ? { title: "Complete your payment", ref: "Order number", total: "Total", sar: "SAR", back: "Back to the store", fail: "The payment form did not load. Refresh the page." }
    : { title: "أكمل الدفع", ref: "رقم الطلب", total: "المجموع", sar: "ر.س", back: "رجوع للمتجر", fail: "ما فتحت صفحة الدفع. حدّث الصفحة." };

  const config = {
    element: "#pay",
    amount: order.halalas,
    currency: "SAR",
    language: order.lang,
    description: `Sulav ${order.ref}`,
    publishable_api_key: publishableKey(),
    callback_url: `${origin}/api/payment/return`,
    methods: ["creditcard"],
    supported_networks: ["mada", "visa", "mastercard"],
    metadata: { order_ref: order.ref, sig: amountSig(order.ref, order.halalas) },
  };

  return page({
    lang: order.lang,
    title: T.title,
    head: `<link rel="stylesheet" href="/pay/moyasar-2.3.4.css">`,
    body: `<h1>${T.title}</h1>
<div class="card"><div class="row"><span>${T.ref}</span><b class="mono">${esc(order.ref)}</b></div><div>${esc(order.items)}</div><div class="row"><span>${T.total}</span><b><span class="mono">${(order.halalas / 100).toFixed(2).replace(/\.00$/, "")}</span> ${T.sar}</b></div></div>
<div class="pay"><div id="pay"></div></div>
<a class="btn ghost" href="/">${T.back}</a>
<script src="/pay/moyasar-2.3.4.js"></script>
<script>try{Moyasar.init(${js(config)})}catch(e){console.error(e);document.getElementById("pay").textContent=${js(T.fail)}}</script>`,
  });
}
