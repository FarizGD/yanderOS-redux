# yanderOS

A browser-based desktop environment inspired by Windows 11, built with Laravel 12, Vite, and vanilla JavaScript.

## Features

- Windows 11-inspired desktop, wallpaper, Start menu, taskbar, system tray, quick settings, and context menu.
- Draggable, resizable, maximizable, minimizable application windows.
- File Explorer for virtual **C:** and **D:** drives.
- Built-in Notepad, Settings, Terminal, Calculator, and media viewer.
- HTML application packages: put a file named `MyApp.exe.html` in either drive. Explorer displays it as `MyApp.exe`; double-click launches it in its own desktop window.
- HTML app packages run in a sandboxed iframe. They are web apps, not native Windows executables.

## Requirements

- PHP 8.2+
- Composer
- Node.js and npm

## Setup

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan storage:link
npm run build
php artisan serve
```

Open http://localhost:8000.

## Virtual drives

| Drive | Storage location |
|---|---|
| C: | `storage/app/public/c/` |
| D: | `storage/app/public/` |

Files and folders placed in these locations appear in their corresponding File Explorer windows. The D: root hides the internal `c/` directory.

## Creating an app package

Create a regular HTML document and save it with the double extension:

```text
HelloWorld.exe.html
```

Place it anywhere under either virtual drive. Explorer will show `HelloWorld.exe`. Double-click it to launch the HTML document in a managed desktop window.

The iframe sandbox permits scripts, forms, dialogs, and downloads, but does not grant same-origin access to the parent desktop or top-level navigation.
