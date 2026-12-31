const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

const paragraphs = (s: string) =>
  s
    .trim()
    .split(/\n\s*\n/)
    .map((p) => esc(p.trim()).replace(/\n/g, "<br>"))
    .filter(Boolean)
    .map((p, i) => `<p style="margin:${i ? "14px" : "0"} 0 0">${p}</p>`)
    .join("");

export type EmailLayout = {
  heading: string;
  body: string;
  cta?: string;
  href?: string;
  footer?: string;
  footerLink?: { label: string; href: string };
};

export function emailHtml({ heading, body, cta, href, footer, footerLink }: EmailLayout) {
  const font = "Montserrat, Helvetica, Arial, sans-serif";
  const button =
    cta && href
      ? `<tr><td style="padding:24px 28px 32px"><a href="${esc(href)}" style="display:inline-block;background:#3B5BFF;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:15px;padding:16px 26px;border-radius:999px">${esc(cta)}</a></td></tr>`
      : `<tr><td style="padding:0 0 32px"></td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#F6F7FB;font-family:${font};color:#0B1026">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F7FB;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border:1px solid #E4E7F0;border-radius:28px">
<tr><td style="padding:32px 28px 8px;font-weight:900;font-size:15px;letter-spacing:-0.03em">Proudly Peculiar</td></tr>
<tr><td style="padding:8px 28px 0;font-weight:900;font-size:30px;line-height:1;letter-spacing:-0.05em">${esc(heading)}</td></tr>
<tr><td style="padding:16px 28px 0;font-weight:500;font-size:15px;line-height:1.55;color:#4A5068">${paragraphs(body)}</td></tr>
${button}
</table>
${
  footer
    ? `<p style="max-width:480px;margin:18px auto 0;font-size:12px;line-height:1.5;color:#4A5068">${esc(footer)}${
        footerLink ? ` <a href="${esc(footerLink.href)}" style="color:#4A5068">${esc(footerLink.label)}</a>` : ""
      }</p>`
    : ""
}
</td></tr></table></body></html>`;
}

export function emailText({ heading, body, cta, href, footer, footerLink }: EmailLayout) {
  return [heading, body.trim(), cta && href ? `${cta}: ${href}` : "", [footer, footerLink ? `${footerLink.label}: ${footerLink.href}` : ""].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join("\n\n");
}

export type NewsletterDraft = { subject: string; heading: string; body: string; ctaLabel: string; ctaUrl: string };

export function newsletterLayout(n: NewsletterDraft, unsubscribe: string): EmailLayout {
  return {
    heading: n.heading.trim() || n.subject.trim(),
    body: n.body,
    cta: n.ctaLabel.trim() || undefined,
    href: n.ctaUrl.trim() || undefined,
    footer: "You're getting this because you have an account at proudlypeculiar.org.",
    footerLink: { label: "Unsubscribe", href: unsubscribe },
  };
}
