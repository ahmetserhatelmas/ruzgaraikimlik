import "server-only";
import { slotDayLabel, slotTimeLabel } from "@/lib/format";

const FROM = "Rüzgar AI Kimlik <noreply@ruzgaraicast.com>";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendAppointmentEmail(input: { to: string; name: string; startsAt: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false as const };

  const day = slotDayLabel(input.startsAt);
  const time = slotTimeLabel(input.startsAt);
  const name = escapeHtml(input.name.trim());
  const html = `<!doctype html>
<html lang="tr">
  <body style="margin:0;background:#faf9fc;color:#0d0a14;font-family:Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;padding:32px 20px;">
      <div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#6d28d9;">Rüzgar AI Kimlik</div>
      <h1 style="margin:12px 0 8px;font-size:28px;line-height:1.2;">Çekim randevun alındı</h1>
      <p style="margin:0 0 20px;color:#3f3a46;line-height:1.5;">Merhaba ${name}, Beşiktaş ofisindeki çekim randevun kaydedildi.</p>
      <div style="background:#fff;border:1px solid #ece8f2;border-radius:20px;padding:20px;">
        <p style="margin:0 0 8px;"><strong>Gün:</strong> ${escapeHtml(day)}</p>
        <p style="margin:0 0 8px;"><strong>Saat:</strong> ${escapeHtml(time)}</p>
        <p style="margin:0 0 8px;"><strong>Yer:</strong> Rüzgar Ajans, Beşiktaş, İstanbul</p>
        <p style="margin:0 0 8px;"><strong>Süre:</strong> 30 dakika</p>
        <p style="margin:0;"><strong>Yanınızda getirmenizi rica ederiz:</strong> Kimlik veya pasaport</p>
      </div>
      <p style="margin:20px 0 0;color:#3f3a46;line-height:1.5;">Lütfen kimlik veya pasaportunuzu yanınızda getirin. Hesabın çekimden sonra ekibimiz tarafından açılır.</p>
    </div>
  </body>
</html>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [input.to],
      subject: `Çekim randevun: ${day} ${time}`,
      html,
    }),
  });

  if (!response.ok) {
    console.error("Randevu e-postası gönderilemedi.");
    return { ok: false as const };
  }
  return { ok: true as const };
}
