/**
 * Branded HTML email for sign-up OTP (inline styles for client compatibility).
 * @param {{ code: string, expiresMinutes: number }} params
 */
export function buildSignupOtpEmailHtml({ code, expiresMinutes }) {
  const digits = String(code).split("");
  const digitCells = digits
    .map(
      (d) =>
        `<td style="width:44px;height:52px;text-align:center;vertical-align:middle;font-size:26px;font-weight:700;letter-spacing:0;color:#0f172a;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">${d}</td>`
    )
    .join('<td style="width:8px;"></td>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Verify your UniConnect email</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:#0f172a;padding:28px 32px;text-align:center;">
              <div style="display:inline-block;width:44px;height:44px;border-radius:12px;background:#ffffff;color:#0f172a;font-size:20px;font-weight:800;line-height:44px;">U</div>
              <h1 style="margin:14px 0 0;font-size:22px;font-weight:700;color:#f8fafc;letter-spacing:-0.02em;">UniConnect</h1>
              <p style="margin:6px 0 0;font-size:13px;color:#94a3b8;">University internship platform</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 8px;">
              <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Verify your email</h2>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#475569;">
                Enter this one-time code to finish creating your account. Do not share it with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" align="center">
                <tr>${digitCells}</tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 28px;">
              <p style="margin:0;font-size:13px;line-height:1.5;color:#64748b;text-align:center;">
                This code expires in <strong style="color:#0f172a;">${expiresMinutes} minutes</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                If you did not request this code, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:20px 0 0;font-size:11px;color:#94a3b8;">&copy; UniConnect</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * @param {{ code: string, expiresMinutes: number }} params
 */
export function buildSignupOtpEmailText({ code, expiresMinutes }) {
  return [
    "UniConnect — Verify your email",
    "",
    `Your verification code is: ${code}`,
    "",
    `This code expires in ${expiresMinutes} minutes.`,
    "",
    "If you did not request this code, you can ignore this email.",
  ].join("\n");
}
