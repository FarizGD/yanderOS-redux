# yanderOS

A static, browser-based desktop environment inspired by Windows 11. Built with vanilla JavaScript, CSS, and Vite. It runs entirely on GitHub Pages. No PHP, Laravel, database, API server, or backend is required.

## Live site

https://farizgd.github.io/yanderOS-redux/

## Features

- Windows 11-inspired desktop, wallpaper, Start menu, taskbar, system tray, quick settings, and context menu.
- Draggable, resizable, maximizable, minimizable application windows.
- Static C: and D: drives, generated from files in `public/drive/c/` and `public/drive/d/`.
- Built-in Notepad, Settings, Terminal, Calculator, and media viewer.
- HTML application packages: place `MyApp.exe.html` in either drive. Explorer displays it as `MyApp.exe`; double-click launches it in its own desktop window.
- HTML app packages run in a sandboxed iframe. They are web apps, not native Windows executables.
- GitHub Actions builds and deploys the site to GitHub Pages whenever `main` is updated.

## Add files and applications

Put files into either static drive directory:

- `public/drive/c/` for C:
- `public/drive/d/` for D:

Keep your folder structure. The build script generates `public/drive-manifest.json` automatically, and Vite copies the files into the published site.

Example:

```text
public/
  drive/
    c/
      Apps/
        HelloWorld.exe.html
      Documents/
        readme.txt
    d/
      Games/
        MyGame.exe.html
```

To create an application package, make a regular HTML document and name it with the double extension `MyApp.exe.html`. The iframe sandbox allows scripts, forms, dialogs, and downloads, but does not grant same-origin access to the parent desktop or top-level navigation.

## Local development

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run build
```

The generated website is in `dist/`. To preview the production build:

```bash
npx vite preview --host 0.0.0.0
```

## Deployment

The workflow in `.github/workflows/pages.yml` builds the static site and deploys the `dist/` directory. In the repository settings, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source if it is not already selected.

Every push to `main` triggers a deployment. You can also run it manually from the Actions tab.

## Limitations

GitHub Pages is static hosting. Files are read-only website assets, so Explorer cannot upload, rename, delete, or persistently edit files on the hosted drives. Notepad can download edited text as a new file. Browser local storage is available for client-side preferences only.
