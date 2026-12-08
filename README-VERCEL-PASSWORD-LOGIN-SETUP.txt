MOG MEDIAZ — ADMIN EMAIL + PASSWORD LOGIN
==========================================

WHAT CHANGED
- Removed Google OAuth sign-in and the previous email OTP login.
- Admin now signs in with the exact OWNER_EMAIL and OWNER_PASSWORD configured in Vercel.
- Password checking happens only in the Vercel serverless function; the password is not included in browser JavaScript.
- The server creates an 8-hour HttpOnly, Secure-in-production, SameSite=Lax signed session cookie.
- Add Project stays hidden until /api/auth/session confirms the owner session.
- Existing site layout, booking flow, gallery, project upload interface, and external video links are retained.

VERCEL ENVIRONMENT VARIABLES
Open Vercel > MOG MEDIAZ project > Settings > Environment Variables. Add these exact variables:

1. OWNER_EMAIL
   Your administrator email address, e.g. akpokiniovobenedict@gmail.com.

2. OWNER_PASSWORD
   Create a unique password of at least 16 characters. Use upper/lowercase letters, numbers and symbols. Do not reuse your Gmail or Vercel password. The password is stored as a server-side Vercel environment variable and is never sent to the browser.

3. OWNER_SESSION_SECRET
   A unique random secret of at least 32 bytes. You already generated this value in PowerShell. Use the value generated for OWNER_SESSION_SECRET, not the OTP_SECRET value.

Apply the variables to Production. Also select Preview/Development if you use those environments. Save all variables.

DEPLOY
1. Replace the website project files with the contents of this package folder. Keep assets/.
2. Commit/push to the connected Git repository or upload the project to Vercel.
3. Redeploy after setting/changing environment variables.
4. Open the live website in a private/incognito browser window.
5. Choose Owner of this Site, enter OWNER_EMAIL and OWNER_PASSWORD, then click LOGIN AS ADMIN.
6. Test that a visitor/client cannot see Add project and cannot access the upload dialog.

REMOVE OLD VARIABLES
After the new password login deployment is working, you may delete these obsolete variables if present:
- OTP_SECRET
- GMAIL_USER
- GMAIL_APP_PASSWORD
- GOOGLE_CLIENT_ID
- GOOGLE_CLIENT_SECRET
- GOOGLE_REDIRECT_URI
Do not delete OWNER_EMAIL or OWNER_SESSION_SECRET.

SECURITY NOTES
- Never put OWNER_PASSWORD or OWNER_SESSION_SECRET in index.html, script.js, Git, or a public file.
- Do not share these values or screenshots of them.
- Login has best-effort per-function-instance throttling. For stronger distributed brute-force protection, add a shared rate-limit store such as Vercel KV/Redis.
- Project records and uploaded media are still stored in IndexedDB in the admin's browser only. This login change does not publish them to all visitors/devices. Shared publishing requires cloud storage/database and protected server-side project APIs.
