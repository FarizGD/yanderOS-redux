# yanderOS 10

A static, browser-based Windows 10 desktop with a working application runtime. It is built with vanilla JavaScript, CSS, and Vite, and it deploys directly to GitHub Pages. No PHP, Laravel, database, API server, or backend is required.

**Live site:** https://farizgd.github.io/yanderOS-redux/

## What it does

- Windows 10 inspired desktop, wallpaper, left-aligned taskbar, Start menu, live tiles, Action Center, search, and desktop context menu.
- Draggable, resizable, snapping, maximizable, and minimizable application windows with taskbar buttons and Alt+Tab / Alt+F4 shortcuts.
- File Explorer for the static C: and D: drives, with navigation history, breadcrumbs, folder search, properties, "Open with…", and per-extension default apps.
- Built-in Notepad, Web Browser, Settings, Command Prompt, Calculator, Photos, Media Player, Recycle Bin, and About apps. The browser opens on a Google-style start page, has URL and Google search bars, history controls, an “open in real tab” button, and opens `target="_blank"` links from local documents in a new desktop browser window.
- HTML application packages: put `MyApp.exe.html` on a drive and it appears as **MyApp.exe** in Explorer, Search, Start, and Settings. Double-clicking runs it in its own desktop window.
- File associations for installed packages. An application can claim extensions such as `.note` or `.welcome`; double-clicking that file launches the application and passes the file to it.
- Upload your own files into browser storage. They appear under **D:\Uploads** and open with the same associations as drive files.
- Install `.ydr` packages (a ZIP containing `manifest.json`, an `.exe.html` entry, and an optional icon) directly in the browser. Installed packages appear in Start, Search, Explorer, and Settings.
- Right-click context menus on desktop icons, Start menu apps, pinned/running taskbar buttons, window title bars, and file items.
- Backup export/import and a Storage page showing browser quota, uploaded files, and installed packages.
- Application-to-desktop bridge for opening files, reading drive files, and showing notifications.
- Build-time drive manifest, GitHub Actions deployment, and a base path that works on project Pages sites and custom domains.

## Live demo apps

The repository includes two sample applications, a sample `.ydr` package, and three sample files:

```text
storage/app/public/c/Apps/Welcome.exe.html       -> appears as Welcome.exe
storage/app/public/c/Apps/Media Player.exe.html  -> appears as Media Player.exe
storage/app/public/d/Downloads/Quick Note.ydr    -> installable sample package
storage/app/public/d/Documents/example.welcome
storage/app/public/d/Documents/sample.ynote
storage/app/public/d/Music/chime.wav
```

- Open **Data (D:) → Documents → example.welcome** and it launches **Welcome.exe** with the file contents.
- Open **Data (D:) → Downloads → Quick Note.ydr** and choose **Install** to add the **Quick Note** app, then open **Data (D:) → Documents → sample.ynote** with it.
- Open **Data (D:) → Music → chime.wav** and it launches **Media Player.exe** and starts playing.
- Media Player registers common audio/video extensions (`.mp4`, `.webm`, `.mp3`, `.wav`, `.flac`, …) and supports drag-and-drop, a playlist, seek, volume, speed, repeat, and shuffle.

## Add files and applications

Put files in the source drive folders:

- `storage/app/public/c/` for C:
- `storage/app/public/d/` for D:

The build script (`scripts/build-drive-manifest.mjs`) copies these folders into `public/drive/c/` and `public/drive/d/`, then generates `public/drive-manifest.json` before Vite builds the site. Internet access is only needed to install the build dependency; the published desktop itself runs offline from its own static files.

```text
storage/
  app/
    public/
      c/
        Apps/
          HelloWorld.exe.html
        Documents/
          readme.txt
      d/
        Games/
          MyGame.exe.html
```

### Upload files in the browser

You do not need to rebuild the site to add personal files. Use one of these:

- **File Explorer → ↑ Upload**, or
- **Right-click the desktop → Upload files…**, or
- drag files from your computer and drop them on the desktop.

Files are saved to **D:\Uploads** in this browser using IndexedDB. They support the same file associations, Open with…, Properties, and context menus as drive files. Delete them from the file's right-click menu or from **Settings → Storage**.

Uploads are private to the current browser profile and origin. They are never committed to the repository or sent to GitHub.

### File and folder operations

Right-click a file or folder in Explorer — or a shortcut on the desktop — to use:

- **Cut**, **Copy**, and **Paste** — paste into a folder, into empty Explorer space, or on the desktop (which pastes into `D:\Uploads`).
- **Rename** — validates Windows-reserved characters and updates open Explorer windows.
- **Delete** — removes the persistent copy from IndexedDB.
- **Create shortcut on desktop** — adds a launchable shortcut with a small arrow badge; right-click it to remove the shortcut.

On first launch (and on the first launch after a factory reset), the factory **C:** and **D:** files are copied from the static manifest into IndexedDB. From then on the persistent copies are authoritative: renames, moves, edits, deletes, and copies operate on real stored files and survive reloads. Previously created file overlays are still honored, and any factory path that could not be copied falls back to the read-only manifest entry. Shortcuts are stored in `localStorage`, are updated when their target is renamed or moved, and are removed when the target is deleted or an app is uninstalled. The clipboard survives page reloads.

Factory copies, file overlays, and desktop shortcuts are per browser, like uploads. Factory copies and uploads are included in the backup `.json`.

### Install `.ydr` packages

A `.ydr` file is a ZIP package that contains:

```text
Notes.ydr
├── manifest.json
├── Notes.exe.html
└── icon.svg          (optional; .svg, .png, .jpg, .jpeg, .webp, .gif, .ico)
```

Install it from **Settings → Installed apps → Install .ydr package**, from **Settings → Storage**, from the desktop right-click menu, or by placing the `.ydr` file on a drive and double-clicking it.

Example `manifest.json`:

```json
{
  "id": "com.example.notes",
  "name": "Notes",
  "version": "1.0.0",
  "entry": "Notes.exe.html",
  "icon": "icon.svg",
  "author": "Your name",
  "description": "A small note-taking app.",
  "fileTypes": [".note", ".todo"]
}
```

- `name` is required.
- `entry` is optional; the first `.exe.html` or `.html` file is used when omitted.
- `icon` is optional; a matching image in the package root is used when omitted.
- `fileTypes` is optional and registers extensions for associations.
- The same `id` reinstalls and updates an existing package.

The entry file must be self-contained: inline its CSS and JavaScript, and use data URLs for images or other assets. Relative files inside the ZIP are not currently extracted into the virtual drive.

Installed packages are stored in IndexedDB, appear as applications in Start/Search/Explorer/Settings, and can be removed with **Uninstall** from any app context menu or **Settings → Storage**. The package is sandboxed exactly like a repository `.exe.html` app.

Inside the app, the desktop sends a `yanderos:launch` message (and the usual `yanderos:open-file` when launched with a file). It also injects a small `window.__YANDEROS_LAUNCH__` object with the app and initial file metadata.

### Storage and backups

Factory drive copies, uploaded files, installed `.ydr` packages, and their icons live in IndexedDB because GitHub Pages has no backend. IndexedDB allows much larger data than `localStorage` and stores binary blobs directly. A `factorySeed` metadata record marks when the factory files were copied, and deleting the database (factory reset) makes the next boot copy them again. Small preferences such as the theme, default apps, pinned taskbar apps, file-operation overlays, and desktop shortcuts stay in `localStorage`.

Open **Settings → Storage** to see quota usage, delete items, and:

- **Export backup** downloads a `.json` file containing your uploads and packages.
- **Import backup** restores a previous export.
- **Keep storage** asks the browser for persistent storage so it is less likely to be evicted.

Browsers can still clear site data, so keep a backup of files you care about.

### Application packages (`.exe.html`)

An application package is a normal HTML document named with the double extension `.exe.html`. The desktop hides `.html`, so `HelloWorld.exe.html` is shown and launched as `HelloWorld.exe`.

For safety, packages run in a sandboxed iframe. They can use scripts, forms, dialogs, downloads, and pop-ups, but they cannot access the parent desktop's DOM or same-origin storage.

### Register file extensions

Add a meta tag to the application's HTML `<head>`:

```html
<meta name="yanderos-app-name" content="Notes.exe">
<meta name="yanderos-file-types" content=".note,.todo">
```

`yanderos-app-name` is optional. `yanderos-file-types` claims one or more extensions, separated by commas or spaces. The build script reads these tags and writes them into `drive-manifest.json`. A claimed extension launches the application unless the user has chosen another default app in **Settings → Default apps**.

### Receiving an opened file

When an app is launched for a file, the desktop passes metadata in the iframe URL and then sends the file with `postMessage` after the app loads:

```js
window.addEventListener('message', event => {
    if (event.data?.type === 'yanderos:open-file') {
        const file = event.data.file;
        // file.name, file.displayName, file.extension, file.path,
        // file.drive, file.url, file.size and (for text files) file.content
        console.log(file);
    }
});
```

When the app is loaded with `src`, the URL also contains `yanderos-file`, `yanderos-file-url`, `yanderos-file-type`, and `yanderos-file-path` query parameters. Apps loaded with `srcdoc` (installed `.ydr` packages and injected repository packages) should use the `yanderos:open-file` message or `window.__YANDEROS_LAUNCH__`, because query parameters are not available there. All packages also receive a `yanderos:launch` message with `{ app, file }` and a `window.__YANDEROS_LAUNCH__` object containing the same metadata. For files uploaded into browser storage, `file.url` is sent as a data URL (when under ~20 MB) plus `file.dataUrl`, because sandboxed iframes may not be allowed to load the parent's `blob:` URLs.

### Reading more files

A package can ask the desktop to read a file from a drive:

```js
parent.postMessage({
    type: 'yanderos:read-file',
    drive: 'c',
    path: 'Documents/notes.txt',
    requestId: 'read-1',
}, '*');

window.addEventListener('message', event => {
    if (event.data?.type === 'yanderos:file-content' && event.data.requestId === 'read-1') {
        console.log(event.data.file.content);
    }
});
```

Other bridge messages:

```js
parent.postMessage({ type: 'yanderos:open', drive: 'd', path: 'Documents/readme.txt' }, '*');
parent.postMessage({ type: 'yanderos:notify', message: 'Saved!' }, '*');
```

## YDS scripts and the Win32-style API

YDS (yanderOS Script) is a small, sandboxed scripting language. Double-clicking a `.yds` file (for example `D:\Scripts\hello.yds`) runs it immediately in the background and reports completion or errors with a toast; right-click the file and choose **Edit with YDS Script Host** to open it in the editor. You can also open **YDS Script Host** from the Start menu or with the `yds` command in Command Prompt. The editor has **Run**, **Stop**, **Copy logs**, **Save**, examples, and a live console. `Ctrl+Enter` runs the current script, and **Copy logs** copies the full console output with line breaks.

Scripts use the same API that packages receive through the bridge:

```js
// Draw on the sandboxed GDI canvas.
let dc = GetDC(0);
let pen = CreatePen(0, 2, RGB(255, 0, 0));
SelectObject(dc, pen);
MoveToEx(dc, 20, 20);
LineTo(dc, 400, 240);

// A simulated Windows message box (returns the clicked button ID).
let answer = MessageBox(0, "Hello from YDS", "YDS", 64);

// user32-style window control.
Run("notepad");
sleep(300);
MoveWindow("Notepad", 120, 90, 640, 420, 1);
SetWindowText("Notepad", "Moved by a script");
let rect = GetWindowRect("Notepad");

// Desktop icons and safe full-screen effects.
CreateDesktopIcon("My Script", "script", "yds");
StartCursorTrail(18);
StartGlitch(0.18, 4000); // intensity, duration in ms
ShakeScreen(900);
```

Language features: `let`/`var`/`const`, `if`/`else`, `while`, `for`, `repeat (n)`, arrays, objects, arithmetic, string concatenation, comparison, logical and bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`, `>>>`), `break`/`continue`, `Print`/`Log`, `sleep`, and math helpers (`random`, `round`, `min`, `max`, `len`, `str`, `num`, and more). Scripts run asynchronously so `sleep()` does not freeze the desktop.

### Available functions

- **GDI:** `GetDC`, `ReleaseDC`, `CreateCompatibleDC`, `CreateCompatibleBitmap`, `CreatePen`, `CreateSolidBrush`, `CreateFont`, `SelectObject`, `DeleteObject`, `DeleteDC`, `SetTextColor`, `SetBkColor`, `SetBkMode`, `MoveToEx`, `LineTo`, `Polyline`, `SetPixel`, `GetPixel`, `Rectangle`, `RoundRect`, `Ellipse`, `FillRect`, `FrameRect`, `TextOut`, `DrawText`, `PatBlt`, `BitBlt`, `StretchBlt`, `GetDeviceCaps`, `Clear`, `InvalidateRect`/`ClearRect`/`RedrawRect`. Screen-DC drawing stays on top until the desktop repaints it: opening, moving, resizing, minimizing or closing a window, or selecting a desktop icon erases only the updated rectangle, so art elsewhere is kept. Call `InvalidateRect({left, top, right, bottom})` (or `InvalidateRect(left, top, right, bottom)`) to erase a region yourself.
- **Message boxes:** `MessageBox(owner, text, caption, type)`, `MessageBoxA`, `MessageBoxW`, `MessageBoxAsync` (shows the dialog and returns immediately), `MsgBox`, plus the `MB_OK`, `MB_YESNO`, `MB_ICONERROR`-style numeric flags.
- **user32:** `FindWindow`, `GetForegroundWindow`, `SetForegroundWindow`, `IsWindow`, `GetWindows`, `ShowWindow`, `MoveWindow`, `SetWindowPos`, `GetWindowRect`, `GetClientRect`, `GetWindowText`, `SetWindowText`, `CloseWindow`, `GetDesktopWindow`, `GetSystemMetrics`, `GetCursorPos`, `SetCursorPos`, `ShowCursor`, `MoveCursor`, `HideCursor`, `ShowFakeCursor`, `MoveFakeCursor`, `HideFakeCursor`, `GetTickCount`.
- **Desktop:** `Run`/`OpenApp`, `OpenFile`, `OpenURL`/`OpenWebsite`, `CreateDesktopIcon`, `DeleteDesktopIcon`, `CreateShortcut`, `RefreshDesktop`, `SetTheme`, `SetWallpaper`, `TypeText`/`SendKeys`, `Sleep`, `Beep`, `MessageBeep`.
- **Safe effects:** `StartCursorTrail`, `StopCursorTrail`, `StartGlitch`, `StopGlitch`, `InvertScreen`, `ShakeScreen`, `StopAll`.
- **Bytebeat:** `PlayBytebeat`, `StartBytebeat`, `Bytebeat`, `PlayRandomBytebeat`/`RandomBytebeat`/`RandomizeBytebeat`, `StopBytebeat`, `SetBytebeatVolume`, `GetBytebeat`, `IsBytebeatPlaying`, `OpenBytebeat`.
- **Monoxide audio:** `PlayMonoxideSequence(index, options)` / `StartMonoxideSequence` — synthesises sequences `1`–`16`, or `25` for the final sequence.

### Bytebeat audio

Bytebeat turns a math expression into procedural audio, one sample at a time. The desktop includes **Bytebeat Studio** in the Start menu, available with the `bytebeat` Command Prompt command. It has presets, an expression editor, sample rate, byte/signed mode, duration, loop, volume, waveform preview, and Play/Stop controls.

Scripts can start audio directly:

```js
PlayBytebeat("t*(t>>5|t>>8)>>(t>>16)", {
    sampleRate: 8000,   // 4000-48000
    duration: 10,       // 0.1-60 seconds
    mode: "byte",       // "byte" (0-255) or "signed"
    loop: false,
    volume: 0.2,        // 0-0.5
});

sleep(10000);
StopBytebeat();
```

Inside the expression, `t` is the sample index and `sr` is the sample rate. Bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`, `>>>`), arithmetic, comparisons, ternaries, constants (`PI`, `E`), and safe Math functions (`sin`, `cos`, `floor`, `min`, `max`, `pow`, and others) are supported. Expressions are parsed and compiled from an allowlist, so uploaded scripts cannot execute arbitrary JavaScript. Expressions can also be saved as `.bb` or `.bytebeat` files and opened in Bytebeat Studio.

To generate a fresh track instead of replaying a fixed one, call `PlayRandomBytebeat(options)`. It builds a random but always-valid bytebeat expression and accepts the same `sampleRate`, `duration`, `loop` and `volume` options. The `Solaris` port uses this because the Solaris wiki describes its sound as randomly generated.

`PlayMonoxideSequence(index, options)` plays the ported Monoxide audio. `index` is `1`–`16`, or `25` for `FinalAudioSequence`; `options` accepts `seconds`, `seed` and `volume`. The samples are synthesised with the original `FastSine` table, `xorshift32`, and wave macros, and share the same single voice as bytebeat (so starting one stops the other).

Press **Ctrl+Shift+Esc** or call `StopAll()` to stop scripts, bytebeat audio, and screen effects together.

### MEMZ (Clean) demo

`D:\Scripts\memz.yds` is a single-file, safe port of the non-destructive MEMZ payloads. Double-click it from **Data (D:)** to run it in the background. It asks for confirmation, then cycles through random programs and searches, simulated cursor movement, beeps, screen flashes, GDI error icons, message boxes, simulated typing, reversed window titles, a StretchBlt tunnel, BitBlt screen tearing, glitches, a cursor trail, and finally a full-screen fake blue screen drawn entirely on the GDI canvas.

Nothing in the script touches the real operating system, files, cursor, keyboard, or network. It uses only yanderOS APIs. Press **Ctrl+Shift+Esc**, run `StopAll()`, or stop the script with the YDS Script Host **Stop** button to clear the canvas and effects.

### Monoxide and Solaris (Clean)

`D:\Scripts\Monoxide.yds` ports Monoxide's GDI shaders, cursor and window abuse, and all 16 `AudioSequence` payloads plus `FinalAudioSequence` (synthesised sample-for-sample). `D:\Scripts\Solaris.yds` ports every Solaris GDI routine and generates a random bytebeat soundtrack on each phase, matching the wiki's description of randomly generated sound. Both remove the MBR/boot payloads and only draw on the sandboxed canvas.

The ports keep the original timing instead of flashing through every effect: MEMZ starts its ten payloads after the original cumulative delays (30 s, 60 s, 80 s … 305 s) and reuses each payload's own delay formula, Monoxide runs for 180 s and switches shaders every 2.5–10 s while playing 30-second audio sequences, and Solaris holds each routine for its native cadence (1000 ms PATINVERT steps, 10 ms circle steps, 2100 ms CircleR flips, 50 ms shake frames, a 30 s LAST2 phase, and the 180 s/120 s/120 s rotate proportions). The Monoxide port also runs `FinalGdiShader` for the 30-second final audio before leaving a static safety message instead of rebooting.

### Using the bridge from an app

Every package now receives a bridge. Global aliases are installed inside the iframe:

```js
await window.YanderOS.MessageBox(0, "Hello from an app", "App", 64);
window.gdi32.SetPixel(window.gdi32.GetDC(0), 10, 10, window.RGB(255, 0, 0));
window.user32.MoveWindow("Notepad", 40, 40, 500, 360, 1);
```

Calls return promises resolved by the desktop. Installed `.ydr` apps and repository `.exe.html` apps both get the bridge; repository packages are fetched and injected into the sandbox with a `<base>` tag so relative assets keep working.

### Safety limits

These APIs only affect the simulated yanderOS desktop. They cannot touch the real filesystem, launch native processes, or read the parent page outside the bridge. `OpenURL` can navigate the sandboxed Web Browser, but that iframe still cannot read the desktop DOM or storage. Drawings stay on a transparent canvas above the desktop, message boxes are simulated HTML windows, and "prank" effects are CSS/JS animations. A script is capped at 250,000 steps; **Ctrl+Shift+Esc** anywhere, the **Stop** button, or `StopAll()` stops all scripts, closes effects, and clears the GDI canvas.

## Default apps

Open **Settings → Default apps** to choose which application opens each extension. Overrides are stored in the browser's local storage. If no override exists, the desktop uses an installed package that claims the extension, then the built-in association (Notepad for text, Browser for HTML, Photos/Media Player for media). Both repository `.exe.html` packages and browser-installed `.ydr` packages participate in associations.

## Context menus

Right-click:

- a desktop icon or a Start menu app/tile to **Open**, **Pin to taskbar**, view **Properties**, or **Uninstall** a browser-installed package;
- a pinned or running taskbar button to restore/minimize/maximize/close its window;
- a window title bar for the same window actions;
- a file or folder for **Open**, **Open with…**, **Set default app**, **Copy path**, **Delete** (uploads), **Uninstall** (installed apps), and **Properties**;
- empty desktop space for **Refresh**, **Upload files…**, **Install .ydr package…**, **Personalize**, Command Prompt, and About.

## Settings

Settings is a full Windows 10–style hub. Open it from the Start menu, the quick-action panel, or `Settings` on the desktop, and use the left navigation to reach:

- **System** — device overview plus Display (brightness, night light, resolution, desktop icons), Sound (output device, volume, mute, microphone), Notifications, and Power pages.
- **Devices** — Bluetooth, audio output, touchpad, and connected-device placeholders.
- **Network & Internet** — Wi-Fi, airplane mode, sync, and a live connection status card.
- **Personalization** — light/dark/blue theme, five wallpapers, six accent colors, transparency, desktop icons, reduced motion, and high contrast.
- **Apps** — installed `.exe.html` packages and `.ydr` packages, with shortcuts to Default apps and Storage.
- **Accounts** — edit the local user name shown across the desktop, sign-in, and sync toggles.
- **Time & Language** — 24-hour clock, seconds, date format, and locale.
- **Gaming**, **Privacy**, and **Update & Security** — simulated toggles, permissions, update checks, and security options. Update & Security → **Recovery** contains **Reset this PC**.
- **Default apps**, **Storage**, and **About**.

Every change is saved to `localStorage` and applied immediately: the brightness slider dims the whole desktop, night light warms the screen, the taskbar clock and tray follow Time/Sound settings, and theme, wallpaper, and accent changes update open windows. **System → Reset all settings** restores the defaults without touching uploaded files or installed apps.

### Reset PC

Open **Settings → System → Reset this PC** or **Settings → Update & Security → Recovery → Reset this PC**. The confirmation dialog requires an explicit acknowledgement, then shows a full-screen reset progress screen. A reset permanently removes uploaded files, installed `.ydr` applications, desktop icons, shortcuts, clipboard contents, and every preference, then restarts yanderOS and copies a fresh set of factory **C:** and **D:** files back into IndexedDB. Export a backup from **Storage** first if you want to keep anything. The underlying IndexedDB database is cleared and deleted, and all `yanderos.*` local storage keys are removed.

## Local development

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Build the production site:

```bash
npm run build
```

The generated website is in `dist/`. Preview it with:

```bash
npx vite preview --host 0.0.0.0
```

Application packages live under `public/drive` at runtime. A small Vite plugin (`servePublicHtml` in `vite.config.js`) serves those `.html` packages directly in dev and preview; without it, Vite's SPA fallback would return the main `index.html` and an `.exe.html` window would show yanderOS inside itself. Missing drive HTML files now return `404` instead of the desktop shell.

The Vite base path is detected from `GITHUB_REPOSITORY` during CI. For a local build or a custom domain, set it explicitly if needed:

```bash
BASE_PATH=/yanderOS-redux/ npm run build
BASE_PATH=/ npm run build
```

## GitHub Pages deployment

The workflow in `.github/workflows/pages.yml`:

1. runs `npm run build`, which syncs `storage/app/public/c` and `d` into `public/drive`, generates the drive manifest, and bundles the site,
2. uploads `dist/` and deploys it to GitHub Pages.

To publish your own copy:

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Set **Build and deployment → Source** to **GitHub Actions**.
4. Push to `main`, or run the workflow manually from the Actions tab.

Every push to `main` triggers a new deployment. The workflow passes the repository name as `BASE_PATH`, so forks work without editing the config.

## Project structure

```text
index.html                         desktop shell
resources/css/app.css              stylesheet entry point
resources/css/desktop.css          Windows 10 desktop and app styles
resources/js/desktop.js            window manager, app runtime, associations, built-in apps
resources/js/storage.js            IndexedDB uploads/packages, .ydr parser, backups
resources/js/gdi.js                sandboxed GDI canvas, drawing objects, safe effects
resources/js/yds.js                YDS tokenizer, parser and sandboxed interpreter
resources/js/bytebeat.js           safe bytebeat compiler, renderer and Web Audio playback
scripts/build-drive-manifest.mjs   scans drives and application metadata
public/drive/                      build-time C: and D: contents
public/icons/                      desktop icon set
storage/app/public/c|d/            source files copied into the drives
.github/workflows/pages.yml        GitHub Pages build and deploy
```

## Limitations

GitHub Pages is static hosting, so there is no server-side upload or database. The factory drive files are served read-only, then copied into IndexedDB on first launch; uploads, edits, and installed `.ydr` packages are stored client-side in IndexedDB for the current browser and origin. Installing a `.ydr` package, uploading a file, or clearing browser data never changes the deployed site. Use **Settings → Storage → Export backup** before clearing browser data. Application preferences and pinned apps are saved in browser local storage. `.exe.html` packages are web applications, not native Windows executables, and they run in a sandboxed iframe without same-origin access to the desktop.

The Web Browser embeds Google search results and other sites that allow iframe embedding. Some sites refuse to load in a frame because of their `X-Frame-Options` or Content Security Policy; Google's consent, sign-in, and “unusual traffic” pages are common examples. This is a restriction of the remote site, not of the local dev server. The browser starts on its own Google-style page so it never tries to embed Google's redirecting home page, and the **↗** button opens the current page in a real browser tab when a site refuses to be framed. Because cross-origin sites cannot be inspected by the desktop, routing `target="_blank"` links into new browser windows is guaranteed for local drive documents and application pages; some external sites may block the popup instead.
