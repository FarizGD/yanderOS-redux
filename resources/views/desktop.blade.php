<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#1a0d2a">
    <meta name="csrf-token" content="{{ $csrf }}">
    <title>Galeri Sekolah OS — {{ $school['name'] }}</title>
    <link rel="icon" href="{{ asset('icons/folder.svg') }}" type="image/svg+xml">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body data-wallpaper="dusk" data-accent="pink" class="boot-lock">

{{-- ============================== BOOT ============================== --}}
<div id="boot-screen" class="boot-screen" role="status" aria-label="Memuat sistem">
    <div class="boot-inner">
        <div class="boot-logo">
            <span class="boot-heart">❤</span>
        </div>
        <h1 class="boot-title">GALERI SEKOLAH<span>OS</span></h1>
        <p class="boot-sub">SMK TI Dwiguna · versi 1.0</p>
        <div class="boot-bar"><span id="boot-progress"></span></div>
        <p class="boot-status" id="boot-status">memuat ruang kelas…</p>
        <p class="boot-hint">klik atau tekan tombol apa saja untuk melewati</p>
    </div>
</div>

{{-- ============================ DESKTOP ============================ --}}
<div id="desktop" class="desktop">

    <div class="wallpaper" aria-hidden="true">
        <div class="wp-stars"></div>
        <div class="wp-grid"></div>
        <div class="wp-heart">❤</div>
    </div>
    <div class="crt-vignette" aria-hidden="true"></div>
    <div class="scanlines" aria-hidden="true"></div>

    {{-- Desktop icons --}}
    <div id="desktop-icons" class="desktop-icons" role="list" aria-label="Ikon desktop">
        @foreach ($apps as $app)
            @if ($app['desktop'] ?? false)
                <button
                    type="button"
                    class="desk-icon"
                    role="listitem"
                    data-open="{{ $app['id'] }}"
                    data-label="{{ $app['title'] }}"
                    aria-label="Buka {{ $app['title'] }}"
                >
                    <span class="desk-icon-img">
                        <img src="{{ asset('icons/'.$app['icon']) }}" alt="" draggable="false">
                    </span>
                    <span class="desk-icon-label">{{ $app['title'] }}</span>
                </button>
            @endif
        @endforeach
    </div>

    {{-- Windows --}}
    <div id="windows" class="windows">

        <x-window app="gallery" title="Galeri Sekolah" icon="folder.svg" color="#ff5fa2" :width="960" :height="610">
            <div class="explorer" id="explorer">
                <div class="explorer-toolbar">
                    <div class="nav-buttons" role="group" aria-label="Navigasi">
                        <button type="button" class="tool-btn" data-nav="back" title="Kembali" aria-label="Kembali">◀</button>
                        <button type="button" class="tool-btn" data-nav="forward" title="Maju" aria-label="Maju">▶</button>
                        <button type="button" class="tool-btn" data-nav="up" title="Naik satu tingkat" aria-label="Naik satu tingkat">▲</button>
                    </div>
                    <div class="address-bar">
                        <img src="{{ asset('icons/folder.svg') }}" alt="" class="address-icon">
                        <div class="address-path" id="address-path"></div>
                    </div>
                    <label class="explorer-search">
                        <span class="search-glyph" aria-hidden="true">⌕</span>
                        <input type="search" id="explorer-search" placeholder="Cari di folder ini…" aria-label="Cari di folder ini">
                    </label>
                </div>

                <div class="explorer-main">
                    <aside class="explorer-sidebar" aria-label="Folder">
                        <div class="side-title">Favorit</div>
                        <button type="button" class="side-item" data-goto="root">
                            <img src="{{ asset('icons/folder.svg') }}" alt="">Galeri Sekolah
                        </button>
                        @foreach ($categories as $category)
                            <button type="button" class="side-item side-item-sub" data-goto="{{ $category['slug'] }}">
                                <span class="side-dot" style="background: {{ $category['color'] }}"></span>{{ $category['label'] }}
                            </button>
                        @endforeach
                        <div class="side-title">Sistem</div>
                        <button type="button" class="side-item" data-open="trash">
                            <img src="{{ asset('icons/trash.svg') }}" alt="">Tong Sampah
                        </button>
                        <button type="button" class="side-item" data-open="settings">
                            <img src="{{ asset('icons/settings.svg') }}" alt="">Pengaturan
                        </button>
                    </aside>

                    <div class="explorer-content">
                        <div class="explorer-crumbs" id="explorer-crumbs"></div>
                        <div class="explorer-items" id="explorer-items" role="listbox" aria-label="Isi folder"></div>
                        <div class="explorer-empty" id="explorer-empty" hidden>
                            <span class="empty-glyph">❤</span>
                            <strong>Folder ini masih kosong</strong>
                            <p>Coba kembali ke folder sebelumnya.</p>
                        </div>
                    </div>

                    <aside class="explorer-details" id="explorer-details" aria-label="Detail item">
                        <div class="details-placeholder">
                            <span class="details-heart">❤</span>
                            <p>Pilih sebuah item untuk melihat detailnya.</p>
                        </div>
                    </aside>
                </div>

                <div class="explorer-status">
                    <span id="explorer-count">0 item</span>
                    <span id="explorer-selected" class="status-muted"></span>
                    <div class="view-toggle" role="group" aria-label="Tampilan">
                        <button type="button" class="tool-btn is-on" data-view="grid" title="Tampilan ikon" aria-label="Tampilan ikon">▦</button>
                        <button type="button" class="tool-btn" data-view="list" title="Tampilan daftar" aria-label="Tampilan daftar">☰</button>
                    </div>
                </div>
            </div>
        </x-window>

        <x-window app="cdrive" title="C:" icon="terminal.svg" color="#94a3b8" :width="860" :height="560">
            <div class="explorer" id="cdrive">
                <div class="explorer-toolbar">
                    <div class="nav-buttons" role="group" aria-label="Navigasi">
                        <button type="button" class="tool-btn" data-cnav="back" title="Kembali" aria-label="Kembali">◀</button>
                        <button type="button" class="tool-btn" data-cnav="forward" title="Maju" aria-label="Maju">▶</button>
                        <button type="button" class="tool-btn" data-cnav="up" title="Naik satu tingkat" aria-label="Naik satu tingkat">▲</button>
                    </div>
                    <div class="address-bar">
                        <img src="{{ asset('icons/terminal.svg') }}" alt="" class="address-icon">
                        <div class="address-path" id="cdrive-address-path"></div>
                    </div>
                    <label class="explorer-search">
                        <span class="search-glyph" aria-hidden="true">⌕</span>
                        <input type="search" id="cdrive-search" placeholder="Cari di drive ini…" aria-label="Cari di drive ini">
                    </label>
                </div>

                <div class="explorer-main">
                    <aside class="explorer-sidebar" aria-label="Drive">
                        <div class="side-title">Drive</div>
                        <button type="button" class="side-item is-active" data-cgoto="root">
                            <img src="{{ asset('icons/terminal.svg') }}" alt="">Drive C:
                        </button>
                        <div class="side-title">Sistem</div>
                        <button type="button" class="side-item" data-open="trash">
                            <img src="{{ asset('icons/trash.svg') }}" alt="">Tong Sampah
                        </button>
                        <button type="button" class="side-item" data-open="settings">
                            <img src="{{ asset('icons/settings.svg') }}" alt="">Pengaturan
                        </button>
                    </aside>

                    <div class="explorer-content">
                        <div class="explorer-crumbs" id="cdrive-crumbs"></div>
                        <div class="explorer-items" id="cdrive-items" role="listbox" aria-label="Isi drive C:"></div>
                        <div class="explorer-empty" id="cdrive-empty" hidden>
                            <span class="empty-glyph">❤</span>
                            <strong>Folder ini masih kosong</strong>
                            <p>Coba kembali ke folder sebelumnya.</p>
                        </div>
                    </div>

                    <aside class="explorer-details" id="cdrive-details" aria-label="Detail item">
                        <div class="details-placeholder">
                            <span class="details-heart">❤</span>
                            <p>Pilih sebuah item untuk melihat detailnya.</p>
                        </div>
                    </aside>
                </div>

                <div class="explorer-status">
                    <span id="cdrive-count">0 item</span>
                    <span id="cdrive-selected" class="status-muted"></span>
                    <div class="view-toggle" role="group" aria-label="Tampilan">
                        <button type="button" class="tool-btn is-on" data-cview="grid" title="Tampilan ikon" aria-label="Tampilan ikon">▦</button>
                        <button type="button" class="tool-btn" data-cview="list" title="Tampilan daftar" aria-label="Tampilan daftar">☰</button>
                    </div>
                </div>
            </div>
        </x-window>

        <x-window app="ddrive" title="D:" icon="folder.svg" color="#3ddc84" :width="900" :height="580">
            <div class="explorer" id="ddrive">
                <div class="explorer-toolbar">
                    <div class="nav-buttons" role="group" aria-label="Navigasi">
                        <button type="button" class="tool-btn" data-dnav="back" title="Kembali" aria-label="Kembali">◀</button>
                        <button type="button" class="tool-btn" data-dnav="forward" title="Maju" aria-label="Maju">▶</button>
                        <button type="button" class="tool-btn" data-dnav="up" title="Naik satu tingkat" aria-label="Naik satu tingkat">▲</button>
                    </div>
                    <div class="address-bar">
                        <img src="{{ asset('icons/folder.svg') }}" alt="" class="address-icon">
                        <div class="address-path" id="ddrive-address-path"></div>
                    </div>
                    <label class="explorer-search">
                        <span class="search-glyph" aria-hidden="true">⌕</span>
                        <input type="search" id="ddrive-search" placeholder="Cari di drive ini…" aria-label="Cari di drive ini">
                    </label>
                </div>

                <div class="explorer-main">
                    <aside class="explorer-sidebar" aria-label="Drive">
                        <div class="side-title">Drive</div>
                        <button type="button" class="side-item is-active" data-dgoto="root">
                            <img src="{{ asset('icons/folder.svg') }}" alt="">Drive D:
                        </button>
                        <div class="side-title">Sistem</div>
                        <button type="button" class="side-item" data-open="trash">
                            <img src="{{ asset('icons/trash.svg') }}" alt="">Tong Sampah
                        </button>
                        <button type="button" class="side-item" data-open="settings">
                            <img src="{{ asset('icons/settings.svg') }}" alt="">Pengaturan
                        </button>
                    </aside>

                    <div class="explorer-content">
                        <div class="explorer-crumbs" id="ddrive-crumbs"></div>
                        <div class="explorer-items" id="ddrive-items" role="listbox" aria-label="Isi drive D:"></div>
                        <div class="explorer-empty" id="ddrive-empty" hidden>
                            <span class="empty-glyph">❤</span>
                            <strong>Folder ini masih kosong</strong>
                            <p>Coba kembali ke folder sebelumnya.</p>
                        </div>
                    </div>

                    <aside class="explorer-details" id="ddrive-details" aria-label="Detail item">
                        <div class="details-placeholder">
                            <span class="details-heart">❤</span>
                            <p>Pilih sebuah item untuk melihat detailnya.</p>
                        </div>
                    </aside>
                </div>

                <div class="explorer-status">
                    <span id="ddrive-count">0 item</span>
                    <span id="ddrive-selected" class="status-muted"></span>
                    <div class="view-toggle" role="group" aria-label="Tampilan">
                        <button type="button" class="tool-btn is-on" data-dview="grid" title="Tampilan ikon" aria-label="Tampilan ikon">▦</button>
                        <button type="button" class="tool-btn" data-dview="list" title="Tampilan daftar" aria-label="Tampilan daftar">☰</button>
                    </div>
                </div>
            </div>
        </x-window>

        <x-window app="viewer" title="Penampil Media" icon="image.svg" color="#7c5cff" :width="1020" :height="660">
            <div class="viewer">
                <div class="viewer-main">
                    <div class="viewer-stage">
                        <figure class="viewer-frame">
                            <img id="viewer-img" src="" alt="">
                            <video id="viewer-video" controls playsinline preload="metadata" hidden></video>
                        </figure>
                        <span class="viewer-counter" id="viewer-counter">1 / {{ count($photos) }}</span>
                        <button type="button" class="viewer-nav viewer-prev" id="viewer-prev" aria-label="Foto sebelumnya">‹</button>
                        <button type="button" class="viewer-nav viewer-next" id="viewer-next" aria-label="Foto berikutnya">›</button>
                    </div>
                    <div class="viewer-info">
                        <div class="viewer-caption">
                            <span class="viewer-kind" id="viewer-kind">Foto</span>
                            <h3 id="viewer-title">—</h3>
                            <p id="viewer-caption"></p>
                        </div>
                        <dl class="viewer-meta">
                            <div><dt>Kategori</dt><dd id="viewer-category">—</dd></div>
                            <div><dt>Tanggal</dt><dd id="viewer-date">—</dd></div>
                            <div><dt>Ukuran</dt><dd id="viewer-size">—</dd></div>
                            <div><dt>Dimensi</dt><dd id="viewer-dimensions">—</dd></div>
                            <div id="viewer-duration-row" hidden><dt>Durasi</dt><dd id="viewer-duration">—</dd></div>
                        </dl>
                        <div class="viewer-actions">
                            <button type="button" class="viewer-like" id="viewer-like" aria-label="Sukai foto ini" aria-pressed="false">
                                <span class="viewer-like-heart" aria-hidden="true">❤</span>
                                <span>Suka</span>
                                <span class="viewer-like-count" id="viewer-like-count">0</span>
                            </button>
                            <button type="button" class="btn btn-soft" id="viewer-comments-toggle" aria-expanded="false" aria-controls="viewer-social">
                                💬 Komentar <span id="viewer-comment-count">0</span>
                            </button>
                            <button type="button" class="btn btn-soft" id="viewer-open-folder">Folder asal</button>
                        </div>
                    </div>
                </div>

                <aside class="viewer-social" id="viewer-social" aria-label="Suka dan komentar" hidden>
                    <header class="viewer-social-head">
                        <div>
                            <span class="social-eyebrow">Tanpa login</span>
                            <h4>Suka &amp; komentar</h4>
                        </div>
                        <button type="button" class="tool-btn" id="viewer-social-close" aria-label="Tutup komentar">×</button>
                    </header>

                    <div class="viewer-social-summary">
                        <span class="social-heart" aria-hidden="true">❤</span>
                        <strong id="viewer-social-likes">0 suka</strong>
                        <span id="viewer-social-comments">0 komentar</span>
                    </div>

                    <form class="comment-form" id="comment-form" autocomplete="off">
                        <input type="text" id="comment-name" maxlength="40" placeholder="Nama kamu (opsional)" aria-label="Nama kamu">
                        <textarea id="comment-body" rows="3" maxlength="500" placeholder="Tulis komentar yang sopan…" aria-label="Isi komentar" required></textarea>
                        <div class="comment-form-foot">
                            <span id="comment-status">Terbuka untuk semua pengunjung ❤</span>
                            <button type="submit" class="btn btn-primary" id="comment-submit">Kirim</button>
                        </div>
                    </form>

                    <div class="comment-list" id="comment-list" aria-live="polite"></div>
                </aside>
            </div>
        </x-window>

        <x-window app="notepad" title="Catatan" icon="notepad.svg" color="#f0b429" :width="640" :height="480">
            <div class="notepad">
                <div class="notepad-toolbar">
                    <button type="button" class="btn btn-soft" data-note="new">Baru</button>
                    <button type="button" class="btn btn-soft" data-note="save">Simpan</button>
                    <button type="button" class="btn btn-soft" data-note="download">Unduh .txt</button>
                    <span class="notepad-save" id="notepad-save">Tersimpan otomatis</span>
                </div>
                <textarea id="notepad-text" spellcheck="false" aria-label="Isi catatan"></textarea>
                <div class="app-statusbar">
                    <span id="note-pos">Ln 1, Col 1</span>
                    <span id="note-count">0 karakter</span>
                </div>
            </div>
        </x-window>

        <x-window app="guestbook" title="Papan Pesan" icon="guestbook.svg" color="#38bdf8" :width="600" :height="560">
            <div class="guestbook">
                <div class="guestbook-head">
                    <div>
                        <h3>Buku tamu galeri</h3>
                        <p>Tinggalkan kesanmu setelah berkeliling.</p>
                    </div>
                    <span class="counter" id="guest-count">0</span>
                </div>
                <div class="guest-list" id="guest-list"></div>
                <form class="guest-form" id="guest-form" autocomplete="off">
                    <input type="text" id="guest-name" maxlength="24" placeholder="Nama kamu" required>
                    <textarea id="guest-message" maxlength="180" rows="2" placeholder="Tulis pesan singkat…" required></textarea>
                    <button type="submit" class="btn btn-primary">Kirim pesan ❤</button>
                </form>
            </div>
        </x-window>

        <x-window app="terminal" title="Terminal" icon="terminal.svg" color="#3ddc84" :width="680" :height="430">
            <div class="terminal" id="terminal">
                <div class="term-output" id="term-output"></div>
                <form class="term-line" id="term-form" autocomplete="off">
                    <span class="term-prompt">siswa@dwiguna:~$</span>
                    <input type="text" id="term-input" spellcheck="false" aria-label="Perintah terminal">
                </form>
            </div>
        </x-window>

        <x-window app="about" title="Informasi" icon="info.svg" color="#c084fc" :width="720" :height="560">
            <div class="about app-scroll">
                <div class="about-hero">
                    <img src="{{ asset('storage/gallery/mplb/mplb-01.jpg') }}" alt="Kegiatan MPLB SMK TI Dwiguna">
                    <div class="about-hero-text">
                        <span class="eyebrow">Tentang</span>
                        <h2>{{ $school['name'] }}</h2>
                        <p>{{ $school['tagline'] }}</p>
                    </div>
                </div>

                <div class="stat-row">
                    <div class="stat"><strong>{{ number_format($school['students'], 0, ',', '.') }}</strong><span>siswa aktif</span></div>
                    <div class="stat"><strong>{{ number_format($school['alumni'], 0, ',', '.') }}</strong><span>alumni</span></div>
                    <div class="stat"><strong>{{ $school['competencies'] }}</strong><span>kompetensi keahlian</span></div>
                    <div class="stat"><strong>{{ $school['founded'] }}</strong><span>berdiri</span></div>
                </div>

                <div class="about-body">
                    @foreach (explode("\n\n", $texts['about']) as $paragraph)
                        <p>{{ $paragraph }}</p>
                    @endforeach
                </div>

                <div class="info-list">
                    <div><span>Alamat</span><strong>{{ $school['address'] }}</strong></div>
                    <div><span>Telepon</span><strong>{{ $school['phone'] }}</strong></div>
                    <div><span>Surel</span><strong>{{ $school['email'] }}</strong></div>
                    <div><span>Website</span><strong>{{ $school['website'] }}</strong></div>
                    <div><span>Kepala sekolah</span><strong>{{ $school['principal'] }}</strong></div>
                </div>

                <div class="about-credits">
                    <span>Galeri Sekolah OS v1.0</span>
                    <span>dibuat dengan <b>❤</b> dan sedikit nostalgia</span>
                </div>
            </div>
        </x-window>

        <x-window app="settings" title="Pengaturan" icon="settings.svg" color="#ff8fab" :width="640" :height="560">
            <div class="settings app-scroll">
                <div class="settings-head">
                    <span class="eyebrow">Personalisasi</span>
                    <h2>Tampilan desktop</h2>
                    <p>Semua pilihan tersimpan di peramban ini.</p>
                </div>

                <section class="settings-section">
                    <h3>Wallpaper</h3>
                    <div class="swatch-row" id="wallpaper-swatches">
                        <button type="button" class="swatch swatch-dusk" data-wallpaper="dusk" aria-label="Wallpaper senja"><span>Senja</span></button>
                        <button type="button" class="swatch swatch-lavender" data-wallpaper="lavender" aria-label="Wallpaper lavender"><span>Lavender</span></button>
                        <button type="button" class="swatch swatch-mint" data-wallpaper="mint" aria-label="Wallpaper mint"><span>Mint</span></button>
                        <button type="button" class="swatch swatch-midnight" data-wallpaper="midnight" aria-label="Wallpaper tengah malam"><span>Midnight</span></button>
                    </div>
                </section>

                <section class="settings-section">
                    <h3>Warna aksen</h3>
                    <div class="accent-row" id="accent-swatches">
                        <button type="button" class="accent-dot" style="--dot:#ff5fa2" data-accent="pink" aria-label="Aksen pink"></button>
                        <button type="button" class="accent-dot" style="--dot:#a855f7" data-accent="purple" aria-label="Aksen ungu"></button>
                        <button type="button" class="accent-dot" style="--dot:#2dd4bf" data-accent="teal" aria-label="Aksen teal"></button>
                        <button type="button" class="accent-dot" style="--dot:#f59e0b" data-accent="amber" aria-label="Aksen amber"></button>
                    </div>
                </section>

                <section class="settings-section">
                    <h3>Efek layar</h3>
                    <label class="switch-row">
                        <span><strong>Scanline</strong><small>Garis halus ala monitor lama</small></span>
                        <input type="checkbox" id="toggle-scanlines" checked>
                        <span class="switch" aria-hidden="true"></span>
                    </label>
                    <label class="switch-row">
                        <span><strong>Cahaya sudut</strong><small>Vignette lembut di tepi layar</small></span>
                        <input type="checkbox" id="toggle-glow" checked>
                        <span class="switch" aria-hidden="true"></span>
                    </label>
                    <label class="switch-row">
                        <span><strong>Efek suara</strong><small>Bunyi kecil saat jendela dibuka</small></span>
                        <input type="checkbox" id="toggle-sound" checked>
                        <span class="switch" aria-hidden="true"></span>
                    </label>
                </section>

                <section class="settings-section">
                    <h3>Sistem</h3>
                    <div class="info-list compact">
                        <div><span>Versi</span><strong>Galeri Sekolah OS 1.0</strong></div>
                        <div><span>Peramban</span><strong id="settings-browser">—</strong></div>
                        <div><span>Penyimpanan</span><strong>localStorage</strong></div>
                    </div>
                    <button type="button" class="btn btn-danger" id="settings-reset">Kembalikan pengaturan awal</button>
                </section>
            </div>
        </x-window>

        <x-window app="trash" title="Tong Sampah" icon="trash.svg" color="#94a3b8" :width="520" :height="380">
            <div class="trash">
                <img src="{{ asset('icons/trash.svg') }}" alt="" class="trash-icon">
                <h3>Tong sampah kosong</h3>
                <p>Tidak ada item yang dihapus. Galeri ini terlalu sayang untuk dibuang.</p>
                <button type="button" class="btn btn-soft" data-open="gallery">Buka Galeri Sekolah</button>
            </div>
        </x-window>

        <x-window app="winver" title="winver" icon="info.svg" color="#94a3b8" :width="470" :height="400">
            <div class="winver">
                <div class="winver-logo">
                    <img src="{{ asset('icons/folder.svg') }}" alt="">
                    <strong>Galeri Sekolah OS</strong>
                </div>
                <p class="winver-version">Versi 1.0</p>
                <dl class="winver-meta">
                    <div><dt>Sekolah</dt><dd>SMK TI Dwiguna</dd></div>
                    <div><dt>Alamat</dt><dd>Jl. Raya Citayam, Gg. H. Dul No.100, Cipayung, Kota Depok</dd></div>
                    <div><dt>Foto</dt><dd>{{ count($photos) }} dokumentasi resmi</dd></div>
                    <div><dt>Dibuat oleh</dt><dd><a href="https://github.com/FarizGD">FarizGD</a> & Aru ❤</dd></div>
                </dl>
                <p class="winver-copy">Hak cipta © {{ date('Y') }} SMK TI Dwiguna.<br>Dibuat dengan ❤ dan sedikit nostalgia.</p>
                <button type="button" class="btn btn-primary winver-ok" id="winver-ok">OK</button>
            </div>
        </x-window>

    </div>

    {{-- selection marquee + snap preview --}}
    <div id="marquee" class="marquee" hidden></div>
    <div id="snap-preview" class="snap-preview" hidden></div>

    {{-- ============================ START MENU ============================ --}}
    <div id="start-shade" class="start-shade" hidden></div>
    <div id="start-menu" class="start-menu" hidden role="dialog" aria-label="Menu mulai">
        <div class="start-header">
            <div class="start-avatar">❤</div>
            <div class="start-user">
                <strong>siswa@dwiguna</strong>
                <span>Galeri Sekolah OS</span>
            </div>
            <span class="start-version">v1.0</span>
        </div>
        <label class="start-search">
            <span aria-hidden="true">⌕</span>
            <input type="search" id="start-search" placeholder="Cari aplikasi…" aria-label="Cari aplikasi">
        </label>
        <div class="start-grid" id="start-grid">
            @foreach ($apps as $app)
                @if ($app['id'] !== 'viewer')
                    <button type="button" class="start-app" data-open="{{ $app['id'] }}" data-name="{{ strtolower($app['title']) }}">
                        <img src="{{ asset('icons/'.$app['icon']) }}" alt="">
                        <span>{{ $app['title'] }}</span>
                    </button>
                @endif
            @endforeach
        </div>
        <div class="start-footer">
            <button type="button" class="start-footer-btn" data-open="settings">⚙ Pengaturan</button>
            <button type="button" class="start-footer-btn" data-open="about">ⓘ Informasi</button>
            <a class="start-footer-btn start-admin" href="{{ $admin['logged_in'] ? $admin['dashboard_url'] : $admin['login_url'] }}">🔑 {{ $admin['logged_in'] ? 'Panel Admin' : 'Login Admin' }}</a>
            <button type="button" class="start-footer-btn start-shutdown" id="shutdown-button">⏻ Matikan</button>
        </div>
    </div>

    {{-- ============================== TASKBAR ============================== --}}
    <footer class="taskbar" role="contentinfo">
        <button type="button" id="start-button" class="start-button" aria-haspopup="true" aria-expanded="false">
            <span class="start-logo">❤</span>
            <span class="start-label">Mulai</span>
        </button>
        <div class="taskbar-divider" aria-hidden="true"></div>
        <div id="taskbar-apps" class="taskbar-apps" aria-label="Jendela yang terbuka"></div>
        <div class="tray">
            <span class="tray-icons" aria-hidden="true">
                <svg viewBox="0 0 16 16" class="tray-icon"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5.5a4 4 0 010 5M12.6 4a6 6 0 010 8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
                <svg viewBox="0 0 16 16" class="tray-icon"><path d="M2 11.5a1.6 1.6 0 013.2 0M5.8 9.2a4 4 0 015.2 0M9.2 6.6a6.6 6.6 0 017 0" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="3.5" cy="12.6" r="1" fill="currentColor"/></svg>
                <svg viewBox="0 0 20 16" class="tray-icon tray-battery"><rect x="1.5" y="3.5" width="14" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="3.5" y="5.5" width="9" height="5" fill="currentColor"/><rect x="16.5" y="6.5" width="2" height="3" rx=".8" fill="currentColor"/></svg>
            </span>
            <div class="tray-clock">
                <strong id="clock-time">--:--</strong>
                <span id="clock-date">—</span>
            </div>
        </div>
    </footer>

    <div id="toast-stack" class="toast-stack" aria-live="polite"></div>
    <div id="modal-root"></div>

    {{-- ============================== SHUTDOWN ============================== --}}
    <div id="shutdown-screen" class="shutdown-screen" hidden>
        <div class="shutdown-inner">
            <span class="shutdown-heart">❤</span>
            <h2>Sekarang aman untuk mematikan komputer.</h2>
            <p>Terima kasih sudah berkunjung ke Galeri Sekolah.</p>
            <button type="button" class="btn btn-primary" id="restart-button">Nyalakan kembali</button>
            <span class="shutdown-version">Galeri Sekolah OS · v1.0</span>
        </div>
    </div>

</div>

<script type="application/json" id="app-data">{!! json_encode([
    'apps' => $apps,
    'photos' => $photos,
    'categories' => $categories,
    'school' => $school,
    'texts' => $texts,
    'admin' => $admin,
    'csrf' => $csrf,
], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
</body>
</html>
