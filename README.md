# Wapole Studios Website/App

## Included
- Home/About/Founder
- Services and pricing
- Multi-service order form with automatic total
- Optional audio upload
- Optional image/video reference uploads
- Lyrics field shown when Lyrics Video is selected
- LIPA NAMBA / MIXX BY YAS payment instructions
- Transaction reference and payment name
- Automatic Order Number (WA001, WA002...)
- Customer access without registration: Order Number + phone + email
- Private completed-file download endpoint
- Admin dashboard for status changes and completed-file uploads
- Responsive mobile/desktop design

## Run locally
1. Install Node.js 18+.
2. Open this folder in Terminal/Command Prompt.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000`

## Admin
Open `http://localhost:3000/admin.html`
Default admin key: `WAPOLE-ADMIN-2026`

For production, change the admin key with an environment variable:
`ADMIN_KEY=your-strong-secret npm start`

## Important
This is a working starter/full-stack local app. Before public launch, use HTTPS, a production database, secure authentication/secret management, cloud/private file storage, backups, file scanning, rate limiting, and a real payment verification integration if automatic verification is required.
