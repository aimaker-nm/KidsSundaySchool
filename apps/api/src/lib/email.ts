const SENDER = { name: "The Growing Disciples", email: "noreply@thegrowingdisciples.com" };

/** Escape a user-supplied string for safe interpolation into HTML text or attribute values. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Send a transactional email via Brevo.
 * Resolves true when Brevo accepted the message, false otherwise (never throws).
 */
export async function sendEmail(
  apiKey: string,
  to: { email: string; name?: string },
  subject: string,
  html: string,
): Promise<boolean> {
  console.log("[email] sending to:", to.email, "subject:", subject);
  if (!apiKey) { console.error("[email] BREVO_API_KEY missing"); return false; }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ sender: SENDER, to: [to], subject, htmlContent: html }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("[email] Brevo rejected message:", res.status, body);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send failed:", err);
    return false;
  }
}

export function magicLinkEmail(childName: string, parentName: string, link: string): string {
  const child = escapeHtml(childName);
  const parent = escapeHtml(parentName);
  const href = escapeHtml(link);
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px">
      <h2 style="color:#4f46e5">Hi ${parent}!</h2>
      <p>Your child <strong>${child}</strong> has been enrolled in The Growing Disciples.</p>
      <p>Use the button below to access their lessons each week — no password needed.</p>
      <a href="${href}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        Open ${child}'s Lessons
      </a>
      <p style="color:#6b7280;font-size:13px">Keep this link safe — anyone with it can access your child's content.</p>
    </div>`;
}

export function resetLinkEmail(teacherName: string, link: string): string {
  const name = escapeHtml(teacherName);
  const href = escapeHtml(link);
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px">
      <h2 style="color:#4f46e5">Password Reset</h2>
      <p>Hi ${name}, click the button below to reset your password. This link expires in <strong>1 hour</strong>.</p>
      <a href="${href}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        Reset My Password
      </a>
      <p style="color:#6b7280;font-size:13px">If you didn't request this, ignore this email.</p>
    </div>`;
}
