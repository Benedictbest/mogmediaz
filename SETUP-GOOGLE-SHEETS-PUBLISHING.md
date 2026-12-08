# MOG MEDIAZ shared project publishing — one-time setup

The website package now uses a protected Vercel API for publishing. Visitors read published projects through the same-origin `/api/projects` endpoint. Admin publishing requires the existing signed owner session. The Apps Script write token is held only in server-side settings.

## 1. Update the existing Google Apps Script

1. Open the Google Sheet **MOG MEDIAZ PROJECTS**.
2. Open **Extensions → Apps Script**.
3. Replace the Apps Script editor contents with the complete code in `google-apps-script/Code.gs` from this package.
4. Click **Project Settings** (gear icon). Under **Script Properties**, add:
   - Property: `MOG_WRITE_TOKEN`
   - Value: generate a long random value in PowerShell using the command below. Do not put this value in website JavaScript, HTML, Git, or a public document.
5. Save the project.
6. Click **Deploy → Manage deployments**, edit the existing Web App deployment, choose **New version**, and deploy. Keep the same deployment access settings that allow public visitors to read the published gallery. The web app must execute as the spreadsheet owner so it can create uploaded files in that owner's Google Drive.
7. Approve the Google permissions requested for Sheets and Drive.

Generate a token in PowerShell:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$MOG_WRITE_TOKEN = [Convert]::ToBase64String($bytes)
$MOG_WRITE_TOKEN
```

Copy that value into the Apps Script property and the Vercel environment variable in step 2. Keep it private.

## 2. Add Vercel environment variables

In **Vercel → MOG MEDIAZ project → Settings → Environment Variables**, add these variables for Production (and Preview/Development if you use them):

- `MOG_PROJECTS_WEB_APP_URL` = the existing Apps Script Web App URL ending in `/exec`.
- `MOG_PROJECTS_WRITE_TOKEN` = the exact same random value saved as the Apps Script `MOG_WRITE_TOKEN` property.

Do not change or remove `OWNER_EMAIL`, `OWNER_PASSWORD`, or `OWNER_SESSION_SECRET`. Do not add the publishing token to `.env.example` with a real value or to any browser file.

## 3. Deploy the website package

Replace the deployed website files with the contents of this package, keeping the `assets/`, `api/`, `lib/`, and `google-apps-script/` folders. Commit/push or deploy to Vercel. Redeploy after setting the environment variables.

## 4. Confirm the spreadsheet columns

The first sheet tab in the spreadsheet must have these columns in row 1:

`ID | Title | Category | Description | Instagram Link | Date | Status | Thumbnail URL`

The code uses column E for the media URL, column G for status, and column H for the optional thumbnail URL. Add the `Thumbnail URL` heading in H1. Only rows whose status is `Published` appear publicly. Admin deletion changes the row status to `Deleted`, so it disappears from the public gallery while remaining in the sheet. The script appends new records with status `Published` automatically.

## 5. Test

1. Open the live site in a private/incognito window as a visitor. The existing static gallery cards should still appear, along with any rows marked `Published` in the sheet.
2. Sign in as the owner and publish one HTTPS video link.
3. Refresh the visitor window. The new card should appear there too.
4. Test a small photo or video file (3 MB maximum). The Apps Script saves it in the owner's Google Drive, shares it as viewable by anyone with the link, and stores its link in the sheet.
5. For an external social-media/video link, optionally upload a JPG, PNG, GIF or WebP thumbnail (1 MB maximum). The thumbnail is saved to Drive and shown on the project card.
6. While signed in as admin, use the `Delete project` control on a published card. Confirm the action; the project status changes to `Deleted` and visitors will no longer see it.

## Important limits

- Direct project file uploads are limited to 3 MB per file. Optional thumbnail images for external links are limited to 1 MB. Use an externally hosted link for larger videos.
- Google Drive files uploaded by this workflow are shared as **Anyone with the link — Viewer** so site visitors can open them. Do not upload confidential or private media.
- This publishing flow does not send email notifications; it publishes the project to the website gallery.
- Apps Script uses the first tab in the bound spreadsheet. Make sure the project is attached to the correct `MOG MEDIAZ PROJECTS` spreadsheet and the first tab contains the seven columns above.
