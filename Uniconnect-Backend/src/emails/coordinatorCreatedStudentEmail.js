/**
 * Branded HTML email for coordinator-created provisional student accounts.
 * @param {{ email: string, tempPassword: string, companyName: string }} params
 */
export function buildCoordinatorCreatedStudentEmailHtml({ email, tempPassword, companyName }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Your UniConnect account</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#0f172a;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;font-size:22px;font-weight:700;color:#f8fafc;">UniConnect</h1>
              <p style="margin:6px 0 0;font-size:13px;color:#94a3b8;">Your university coordinator created an account for you</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#475569;">
                You have been recommended to <strong style="color:#0f172a;">${companyName}</strong> on UniConnect.
                Sign in with the credentials below, then change your password and complete your profile.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:16px 20px;font-size:14px;color:#64748b;">Email</td>
                  <td style="padding:16px 20px;font-size:14px;font-weight:600;color:#0f172a;text-align:right;">${email}</td>
                </tr>
                <tr>
                  <td style="padding:16px 20px;font-size:14px;color:#64748b;border-top:1px solid #e2e8f0;">Temporary password</td>
                  <td style="padding:16px 20px;font-size:14px;font-weight:600;color:#0f172a;text-align:right;font-family:monospace;">${tempPassword}</td>
                </tr>
              </table>
              <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#64748b;">
                For your security, you must set a new password the first time you sign in.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * @param {{ email: string, tempPassword: string, companyName: string }} params
 */
export function buildCoordinatorCreatedStudentEmailText({ email, tempPassword, companyName }) {
  return [
    "UniConnect — Your account is ready",
    "",
    `Your university coordinator recommended you to ${companyName}.`,
    "",
    `Email: ${email}`,
    `Temporary password: ${tempPassword}`,
    "",
    "Sign in at UniConnect, change your password, and complete your profile.",
  ].join("\n");
}
