import { cookies } from "next/headers";
import { WHATSAPP } from "@/lib/shop";
import { ORDER_COOKIE, esc, isPaid, js, page, readOrder } from "@/lib/payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHECKS = 8;

// Moyasar sends the customer back here. The address can be typed by anyone, so
// "paid" is shown only once the webhook has recorded the payment on the order.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const order = readOrder((await cookies()).get(ORDER_COOKIE)?.value);
  const paid = order ? await isPaid(order.ref) : false;
  const waiting = !paid && url.searchParams.get("status") === "paid";
  const checks = Number(url.searchParams.get("n")) || 0;
  const lang = order?.lang ?? "ar";
  const en = lang === "en";

  const T = en
    ? {
        title: paid ? "Thank you, your order is in." : waiting ? "Confirming your payment." : "Payment not completed.",
        body: paid
          ? "We have received your payment. We will message you on WhatsApp to confirm the delivery time."
          : waiting
            ? "This usually takes a few seconds. Please don't pay again. If this page does not change, message us on WhatsApp."
            : "Your payment did not go through. You can try again, or message us on WhatsApp.",
        ref: "Order number", total: "Paid", sar: "SAR", wa: "Message us on WhatsApp", back: "Back to Sulav", retry: "Try again",
      }
    : {
        title: paid ? "شكراً لك، وصلنا طلبك." : waiting ? "نأكد الدفع الحين." : "ما اكتمل الدفع.",
        body: paid
          ? "استلمنا الدفع. بنتواصل معك على واتساب ونأكد موعد التوصيل."
          : waiting
            ? "عادة ياخذ ثواني. لا تدفع مرة ثانية. إذا ما تغيرت الصفحة، راسلنا على واتساب."
            : "الدفع ما تم. تقدر تحاول مرة ثانية، أو راسلنا على واتساب.",
        ref: "رقم الطلب", total: "المدفوع", sar: "ر.س", wa: "راسلنا على واتساب", back: "رجوع لسُلاف", retry: "حاول مرة ثانية",
      };

  const amount = order ? Number((order.halalas / 100).toFixed(2)) : 0;
  const waText = paid
    ? `مرحباً سُلاف، دفعت طلبي.\n${T.ref}: ${order!.ref}\n${order!.items}`
    : `مرحباً سُلاف، عندي استفسار عن الدفع.${order ? `\n${T.ref}: ${order.ref}` : ""}`;
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(waText)}`;

  const next = new URL(url);
  next.searchParams.set("n", String(checks + 1));
  const head = paid
    ? `<script async src="https://www.googletagmanager.com/gtag/js?id=G-0BRR0HJHDR"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0BRR0HJHDR');(function(){var id=${js(order!.ref)};try{if(sessionStorage.getItem('ga_p_'+id))return;sessionStorage.setItem('ga_p_'+id,'1')}catch(e){}gtag('event','purchase',{transaction_id:id,value:${amount},currency:'SAR'})})();</script>`
    : waiting && order && checks < MAX_CHECKS
      ? `<meta http-equiv="refresh" content="4;url=${esc(next.pathname + next.search)}">`
      : "";

  return page({
    lang,
    title: T.title,
    head,
    body: `<h1>${esc(T.title)}</h1><p>${esc(T.body)}</p>
${order && (paid || waiting) ? `<div class="card"><div class="row"><span>${T.ref}</span><b class="mono">${esc(order.ref)}</b></div>${paid ? `<div class="row"><span>${T.total}</span><b><span class="mono">${amount}</span> ${T.sar}</b></div>` : ""}</div>` : ""}
<a class="btn" href="${wa}" target="_blank" rel="noopener">${T.wa}</a>
<a class="btn ghost" href="${order && !paid && !waiting ? "/pay" : "/"}">${order && !paid && !waiting ? T.retry : T.back}</a>`,
  });
}
