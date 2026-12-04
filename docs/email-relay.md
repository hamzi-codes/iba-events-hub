# Email relay (Sprint 2, SB2-02)

The deployed API sends email through a Google Apps Script web app on a dedicated team Gmail account. No domain and no SMTP are needed. This file explains the setup. It contains **no secrets**: never put the relay URL or secret in Git, Trello or an AI chat.

## API settings (Vercel environment variables, names only)

| Variable | Value |
| --- | --- |
| `EMAIL_MODE` | `relay` on the deployed API, `console` for local development |
| `EMAIL_RELAY_URL` | The web app address from the deployment step below |
| `EMAIL_RELAY_SECRET` | A long random string, the same one saved in the script as `SECRET` |

## Script

1. Sign in to the team Gmail account, open script.google.com and create a project.
2. Paste the script below.
3. Project settings, Script properties: add `SECRET` with the same random string as `EMAIL_RELAY_SECRET`.
4. Deploy, New deployment, type Web app, Execute as **Me**, Who has access **Anyone**. Copy the web app address into `EMAIL_RELAY_URL`.

```js
function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (d.secret !== secret) return out({ ok: false, error: 'forbidden' });
  var o = { to: d.to, subject: d.subject, body: d.text || '' };
  if (d.attachments && d.attachments.length) {
    o.attachments = d.attachments.map(function (a) {
      return Utilities.newBlob(Utilities.base64Decode(a.base64), a.mimeType, a.name);
    });
  }
  MailApp.sendEmail(o);
  return out({ ok: true });
}
function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
```

## How the API uses it

`services/email.js` exposes `sendEmail({ to, subject, text, attachments, type, userId, eventId })`. It posts JSON `{ secret, to, subject, text, attachments: [{ name, mimeType, base64 }] }`, follows Google's redirect, times out after 8 seconds, retries twice (after about 2 and 4 seconds), writes one row to the `emaillogs` collection (SENT or FAILED, attempts, last error) and never throws.

The body of code emails (`VERIFY_CODE`, `RESET_CODE`) is not stored in `emailLog`, so a code never sits in the database in plain text.

## Things to check

- The free Gmail sending limit (about 100 recipients a day at the time of writing).
- Whether the mail lands in spam. Check the spam folder on the first test.
- Do not send real email to the seeded fake addresses. Use `EMAIL_MODE=console` locally.

If the relay stops working, the fallback (plan C) is `emailLog` only, with a deviation logged.
