# My Diary (Local-First Website)

A simple, private diary you can open as a website. Everything is saved **only in your browser** via `localStorage` on this device.

## Features
- Add, edit, delete daily entries
- Attach multiple photos (stored as base64 in your browser)
- Search (title/content/mood)
- Filter by date
- Dark/Light mode
- Optional passcode lock (stored as a hash in localStorage)
- Export/Import JSON backup

> ⚠️ Privacy note: This is **not** end‑to‑end encrypted or server‑based auth. Data is only on the device where you use it. Anyone with access to your unlocked device/browser profile can theoretically view it. Use the export feature to back up and keep it safe.

## How to use
1. Download the ZIP and extract.
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari).
3. Click **＋ New** to start a new entry.
4. Use **🔎** to search, **⬇️ Export** / **⬆️ Import** for backups, **🌓** for theme.
5. **🔐** lets you set a simple passcode (local, not server-side).

## Deploy online (optional)
- **GitHub Pages**: Create a new repo, upload these three files, enable Pages.  
- **Netlify / Vercel**: Drag-and-drop the folder to deploy.

## Developer notes
- Entries are stored under `localStorage["mydiary.entries.v1"]`.
- Images are base64 Data URLs; heavy usage will grow localStorage size (usually ~5–10MB). Prefer smaller images.
- You can extend this to a real backend later (Node/Express + a DB).

Enjoy journaling! 📔
