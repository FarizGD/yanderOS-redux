<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#202a44">
    <meta name="csrf-token" content="{{ $csrf }}">
    <title>yanderOS | Windows 11 Desktop</title>
    <link rel="icon" href="{{ asset('icons/folder.svg') }}" type="image/svg+xml">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="os-booting">
<div id="boot-screen" class="boot-screen" aria-label="Starting yanderOS">
    <div class="boot-brand"><span class="boot-mark">▦</span><strong>yanderOS</strong></div>
    <div class="boot-spinner"></div>
    <span>Starting</span>
</div>

<main id="desktop" class="desktop" aria-label="Windows 11 desktop">
    <div class="wallpaper" aria-hidden="true">
        <div class="wallpaper-orb orb-one"></div>
        <div class="wallpaper-orb orb-two"></div>
        <div class="wallpaper-glow"></div>
    </div>

    <section class="desktop-icons" aria-label="Desktop shortcuts">
        <button class="desktop-icon" data-launch="explorer-c">
            <span class="desktop-icon-art icon-pc">▣</span><span>This PC</span>
        </button>
        <button class="desktop-icon" data-launch="explorer-d">
            <span class="desktop-icon-art icon-folder">📁</span><span>Data (D:)</span>
        </button>
        <button class="desktop-icon" data-launch="recycle">
            <span class="desktop-icon-art icon-bin">♲</span><span>Recycle Bin</span>
        </button>
        <button class="desktop-icon" data-launch="notepad">
            <span class="desktop-icon-art icon-note">▤</span><span>Notepad</span>
        </button>
    </section>

    <section id="windows" class="windows" aria-live="polite"></section>

    <section id="start-menu" class="start-menu flyout" hidden>
        <div class="start-search"><span>⌕</span><input id="start-search-input" type="search" placeholder="Search for apps, settings, and documents"></div>
        <div class="start-section-head"><strong>Pinned</strong><button type="button" id="all-apps">All apps&nbsp; ›</button></div>
        <div class="pinned-grid">
            <button data-launch="explorer-c"><span class="app-icon pc">▣</span><span>File Explorer</span></button>
            <button data-launch="notepad"><span class="app-icon note">▤</span><span>Notepad</span></button>
            <button data-launch="settings"><span class="app-icon settings">⚙</span><span>Settings</span></button>
            <button data-launch="terminal"><span class="app-icon terminal">›_</span><span>Terminal</span></button>
            <button data-launch="calculator"><span class="app-icon calc">＋</span><span>Calculator</span></button>
            <button data-launch="about"><span class="app-icon about">ⓘ</span><span>About yanderOS</span></button>
        </div>
        <div class="start-section-head recommended-head"><strong>Recommended</strong><span>Recently opened</span></div>
        <div id="recommended-list" class="recommended-list"><p>Your recent files will appear here.</p></div>
        <footer class="start-footer"><span class="user-avatar">F</span><strong>Fariz</strong><button id="power-button" title="Power">⏻</button></footer>
        <div id="all-apps-list" class="all-apps-list" hidden>
            <button data-launch="explorer-c">File Explorer</button><button data-launch="notepad">Notepad</button>
            <button data-launch="settings">Settings</button><button data-launch="terminal">Terminal</button>
            <button data-launch="calculator">Calculator</button><button data-launch="about">About yanderOS</button>
        </div>
    </section>

    <section id="search-panel" class="search-panel flyout" hidden>
        <div class="start-search"><span>⌕</span><input id="global-search" type="search" placeholder="Search"></div>
        <div class="search-panel-content"><strong>Start typing to search</strong><p>Find apps and open files on your drives.</p></div>
    </section>

    <section id="quick-panel" class="quick-panel flyout" hidden>
        <div class="quick-grid">
            <button class="quick-tile active" data-toggle="wifi"><span>◉</span><b>Wi-Fi</b></button>
            <button class="quick-tile active" data-toggle="bluetooth"><span>ᛒ</span><b>Bluetooth</b></button>
            <button class="quick-tile" data-toggle="airplane"><span>✈</span><b>Airplane mode</b></button>
            <button class="quick-tile" data-toggle="battery"><span>▰</span><b>Battery saver</b></button>
        </div>
        <div class="quick-slider"><span>☼</span><input type="range" min="20" max="100" value="80" aria-label="Brightness"></div>
        <div class="quick-slider"><span>◖))</span><input type="range" min="0" max="100" value="65" aria-label="Volume"></div>
        <div class="quick-footer"><span>◉&nbsp; Accessibility</span><button id="quick-settings">All settings</button></div>
    </section>

    <div id="context-menu" class="context-menu" hidden>
        <button data-context="refresh">↻&nbsp; Refresh</button>
        <button data-context="settings">⚙&nbsp; Personalize</button>
        <hr><button data-context="about">ⓘ&nbsp; About yanderOS</button>
    </div>

    <footer class="taskbar">
        <div class="taskbar-center">
            <button class="taskbar-button start-button" id="start-button" aria-label="Start"><span class="windows-logo"><i></i><i></i><i></i><i></i></span></button>
            <button class="taskbar-button search-button" id="search-button" aria-label="Search">⌕</button>
            <button class="taskbar-button pinned-task" data-launch="explorer-c" title="File Explorer"><span class="task-icon folder-icon">📁</span></button>
            <button class="taskbar-button pinned-task" data-launch="notepad" title="Notepad"><span class="task-icon notepad-icon">▤</span></button>
            <div id="taskbar-running" class="taskbar-running"></div>
        </div>
        <div class="system-tray">
            <button id="tray-expand" class="tray-button" aria-label="Quick settings">⌃</button>
            <span class="tray-status">◉</span><span class="tray-status">◖))</span>
            <button id="clock-button" class="clock-button"><span id="clock-time">--:--</span><span id="clock-date">--/--/----</span></button>
            <button id="notifications-button" class="tray-button" aria-label="Notifications">◧</button>
        </div>
    </footer>
</main>

<script id="os-data" type="application/json">@json([
    'cDriveUrl' => route('c-drive.index'),
    'dDriveUrl' => route('d-drive.index'),
    'csrf' => $csrf,
])</script>
</body>
</html>
