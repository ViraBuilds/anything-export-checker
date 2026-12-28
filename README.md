# anything-export-checker

A client-side static web tool to inspect your Anything (formerly Create.xyz) export ZIP before migrating to another host.

Live demo: https://virabuilds.github.io/anything-export-checker/

## Migration Deadlines

- **28 Dec 2026 (Today):** Start domain transfers immediately.
- **4 Jan 2027:** Anything (formerly Create.xyz) hosted apps go offline.
- **4 Mar 2027:** Export ZIPs (code, database, files, secrets) are available until this date, then deleted.

## What It Does

- Inventories files inside your export `.zip` directly in your browser:
  - **Code & Entry Points** (`.js`, `.jsx`, `.ts`, `.tsx`, `.html`, `.css`, `.json`, `.py`, `package.json`, etc.)
  - **Database Dumps** (`.sql`, `.db`, `.sqlite`, `.sqlite3`, `.dump`, `.bak`, or `database`/`backup` paths)
  - **Assets & Media** (images, fonts, audio, video, PDFs)
  - **Secrets / `.env` Files** (`.env`, `.env.*`, `.pem`, `.key`, `secret`/`credentials` files)
  - **Other Files**
- Flags missing-piece warnings (no database dump, no `package.json` or `index.html` entry point, no assets, no `.env`/secrets file).
- Includes an interactive 8-step migration checklist.
- Generates a downloadable Markdown report (`anything-export-report.md`) and copy-to-clipboard summary.
- Includes a **SAMPLE** mode with fictional filenames and fake key names so you can preview the tool without uploading a real export.

## How to Use

1. Open the tool in your browser.
2. Drop your Anything export `.zip` onto the drop zone (or click / press `Enter` or `Space` to browse).
3. Review the file inventory, missing-piece warnings, and `.env` key names.
4. Work through the migration checklist and download or copy your Markdown report.

## How to Run Locally

No build step or dependencies are required.

- Open `index.html` directly in your browser, or
- Serve the folder with a local HTTP server:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000 .

## Privacy

- Everything runs 100% client-side in your browser. No files are uploaded to any server.
- For `.env` and secret text files under 200 KB, only variable **key names** (the identifier before `=`) are extracted; secret values are discarded immediately and are never displayed, stored, or included in the report.
- Binary key/certificate files (`.pem`, `.key`) are flagged by filename only and their contents are never read.

## Honest Limits

This tool checks the structure and contents of your export ZIP only. It cannot redeploy your app, verify that the exported code actually runs, or recover data that was not included in the export. Always test a restore on the new host before the deadlines above.

## Screenshots

Desktop (1280x1000):  ![Anything Export Checker desktop screenshot](https://api.microlink.io/?url=https%3A%2F%2Fvirabuilds.github.io%2Fanything-export-checker%2F&screenshot=true&meta=false&embed=screenshot.url&viewport.width=1280&viewport.height=1000)  Mobile (390px):  ![Anything Export Checker mobile screenshot](https://api.microlink.io/?url=https%3A%2F%2Fvirabuilds.github.io%2Fanything-export-checker%2F&screenshot=true&meta=false&embed=screenshot.url&viewport.width=390&viewport.height=844)

## Tech

- Plain HTML, CSS, and JavaScript (no build step)
- [JSZip 3.10.1](https://cdnjs.com/libraries/jszip) loaded via cdnjs CDN

## Donate

If this tool saved you time during your migration, donations are welcome:

- TON: `UQAdlJHWw-2wkhmYEQDVb-bfsNdwKEFfF5T4MtuBSw5GJrdD`
- EVM: `0xf38cAF0757B611fD625cA2c392b24D79025D62c9`

## License

MIT
