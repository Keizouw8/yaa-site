# YAA Site

To run the site locally:
1. Install dependencies
2. Start development server
3. The site will be accessible from any browser at [localhost:5173](http://localhost:5173)

## Installing dependencies
Get Bun.js from their [website](https://bun.sh/). Then run bun install from this folder.
```sh
bun install
```

## Start development server
Once you've created a project and installed dependencies with `bun install`, start a development server:
```sh
bun run dev

# or start the server and open the app in a new browser tab
bun run dev -- --open
```

## Google Drive sync

`scripts/drive-sync` runs separately from the site. Every five minutes it checks TiDB for submission IDs missing from column A and adds up to 30 stories with links to their files. Keep the ID column intact. Edits and deletions aren't mirrored.

### Setup

1. From `scripts/drive-sync`, run `bunx wrangler deploy`. Set the Worker secrets with `bunx wrangler secret put TIDB_URL` and `bunx wrangler secret put SYNC_TOKEN`. Use a random token (`openssl rand -hex 32`). Anyone with it can read all submissions.
2. Create a private Drive folder and a Google Sheet with a tab named `Submissions`. Put ID, story title, file, author details, contact email and blurb in A1:F1.
3. Copy `Code.gs` into a private [Apps Script](https://script.google.com/) project. Set the Worker URL (no trailing slash), folder ID and spreadsheet ID at the top. Add the same `SYNC_TOKEN` in Project Settings under Script Properties.
4. Run `setup` once and authorize it. Check Executions for errors. To stop syncing, remove the `syncSubmissions` trigger. Updating the site doesn't update the Worker or Apps Script.
