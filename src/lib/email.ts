import 'server-only';

// Sends email through Resend's API from the hiried.com domain.
// Never throws: a failed email must not break the action that sent it.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://hiried.com').replace(/\/$/, '');
const FROM = 'Hiried <no-reply@hiried.com>';
const REPLY_TO = 'info@hiried.com';
export const ADMIN_INBOX = 'info@hiried.com';

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

// Simple branded, right-to-left email layout. `body` is trusted HTML built
// by our own code; put any user text through escapeHtml first.
export function layout(title: string, body: string, button?: { text: string; url: string }): string {
  const btn = button
    ? `<p style="margin:28px 0 8px"><a href="${button.url}" style="display:inline-block;background:#7C3AED;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:999px">${escapeHtml(button.text)}</a></p>`
    : '';
  return `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#F6F3FF;font-family:Tahoma,Arial,sans-serif;color:#14112B">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="font-size:26px;font-weight:bold;margin:0 0 20px">Hiried<span style="color:#7C3AED">.</span></p>
<div style="background:#ffffff;border:1px solid #DDD6FE;border-radius:24px;padding:28px">
<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(title)}</h1>
<div style="font-size:16px;line-height:1.8;color:#4B4766">${body}</div>${btn}
</div>
<p style="font-size:12px;color:#4B4766;margin:20px 0 0;text-align:center">Hiried — منصة توظيف بمقابلات فيديو مباشرة · <a href="${SITE_URL}" style="color:#7C3AED">hiried.com</a></p>
</div></body></html>`;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('RESEND_API_KEY is not set; email not sent:', subject);
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject, html }),
    });
    if (!res.ok) console.error('Resend error', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('Resend request failed', e);
    return false;
  }
}

export function fmtDateAr(d: Date): string {
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Riyadh' });
}
