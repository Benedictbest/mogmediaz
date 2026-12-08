MOG MEDIAZ — SHARED PROJECT PUBLISHING
=====================================

The portfolio now uses a shared Google Sheets + Google Drive publishing flow.

PUBLIC VISITORS
- The browser requests /api/projects.
- Vercel reads the Apps Script public feed and returns rows whose Status is Published.
- New published projects appear for all visitors/devices after refresh.

ADMIN PUBLISHING
- The existing owner email/password login and signed HttpOnly session remain in place.
- The browser sends project data to /api/projects.
- The Vercel API independently verifies the owner session before accepting a publish request.
- Vercel forwards the publish request to Apps Script using a server-side token.
- The Apps Script stores project metadata in the MOG MEDIAZ PROJECTS spreadsheet.
- Uploaded files up to 3 MB are saved in the owner's Google Drive and shared as Anyone with the link — Viewer. Larger videos should use an externally hosted HTTPS URL.

REQUIRED VERCEL ENVIRONMENT VARIABLES
- OWNER_EMAIL (existing)
- OWNER_PASSWORD (existing)
- OWNER_SESSION_SECRET (existing)
- MOG_PROJECTS_WEB_APP_URL (existing Apps Script Web App URL ending in /exec)
- MOG_PROJECTS_WRITE_TOKEN (private random token; same value as Apps Script Script Property MOG_WRITE_TOKEN)

Do not put MOG_PROJECTS_WRITE_TOKEN in index.html, script.js, CSS, or any public file.

ONE-TIME APPS SCRIPT SETUP
See SETUP-GOOGLE-SHEETS-PUBLISHING.md and google-apps-script/Code.gs. The Apps Script project must be bound to the correct spreadsheet, use the first sheet tab, and be redeployed as a new Web App version after updating the code.

The sheet header columns are:
ID | Title | Category | Description | Instagram Link | Date | Status

Only rows with Status = Published are shown publicly.

The website's booking form continues to use the existing Formspree endpoint. This portfolio publishing integration does not send email notifications.
