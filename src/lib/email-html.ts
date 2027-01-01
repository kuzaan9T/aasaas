const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The same email in the colours of Aasaas. Every word comes from the plain text, which is always sent as well.
 * Two lines such as "Choose a new password:" and a link to our own site become a button.
 */
export function emailHtml(text: string, appUrl: string) {
  const parts = text.split("\n\n").map((part) => {
    const [label = "", url = "", ...more] = part.split("\n");
    if (more.length === 0 && label.endsWith(":") && url.startsWith(`${appUrl}/`)) {
      return `<p style="margin:28px 0"><a href="${escape(url)}" style="display:inline-block;padding:13px 24px;border-radius:10px;background:#f56b32;color:#171717;font-weight:bold;text-decoration:none">${escape(label.slice(0, -1))}</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#626262">If the button does not work, open this link:<br><span style="word-break:break-all">${escape(url)}</span></p>`;
    }
    return `<p style="margin:0 0 16px">${escape(part).replaceAll("\n", "<br>")}</p>`;
  });
  return `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f4f4f4;font-family:Manrope,Arial,sans-serif;font-size:16px;line-height:1.6;color:#171717">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<p style="margin:0;padding:20px 28px;background:#101010;color:#ffffff;font-size:20px;font-weight:bold">Aasaas</p>
<div style="padding:28px 28px 12px">${parts.join("\n")}</div>
</div></body></html>`;
}
