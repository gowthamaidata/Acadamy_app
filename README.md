# Chanakya’s IAS Academy demo
Upload the **contents** of this extracted folder to your GitHub repo. In Vercel import that repo and select its root (the directory containing package.json and vercel.json). Framework preset: Other. Build command: npm run build. Output: dist. No credentials, environment variables, install dependencies or database required.
For local preview run npm run build and serve dist over HTTP (for example python -m http.server 8000 --directory dist). Open localhost:8000.

## Walkthrough
1. Enter Office Admin. The 100 fictional records include 45 Morning students, 35 Evening students and 20 enquiries. Search CA-081, choose Review / admit and set its batch to Morning Batch. The record count stays 100.
2. Switch to Faculty, open Morning Batch, and publish a PDF (up to 1.5 MB per file) or a YouTube video link. A small example PDF is in assets/.
3. Switch to Student in the same browser. Select CA-081 and download the new PDF. Choose an Evening student to compare the material lists.
4. On another phone use the same URL to try the original example materials. Browser-only changes and uploads stay in the originating browser profile. The example video opens a Khan Academy percentage lesson on YouTube.
5. Reload to retain records and uploads. To restore the original dataset, delete this site's browser data. This also removes local edits and uploaded demo PDFs.

The role picker and batch filtering illustrate the workflow. Bundled files are public, demo roles are freely selectable, and anyone with access to this browser can view its demo data. Use fictional data only. Attendance, payments, online testing and notifications are future features.
