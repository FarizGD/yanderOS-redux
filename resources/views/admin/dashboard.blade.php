@extends('admin.layout')

@section('title', 'Dashboard')

@section('content')
    <div class="admin-head">
        <div>
            <span class="admin-eyebrow">Panel admin</span>
            <h1>Kelola galeri</h1>
            <p>Kelola album, unggah foto &amp; video, dan moderasi komentar pengunjung.</p>
        </div>
        <a class="btn btn-primary" href="{{ route('desktop') }}" target="_blank" rel="noopener">Lihat desktop ↗</a>
    </div>

    <section class="admin-stats" aria-label="Ringkasan">
        <article class="admin-stat"><strong>{{ $stats['albums'] }}</strong><span>album</span></article>
        <article class="admin-stat"><strong>{{ $stats['photos'] }}</strong><span>media</span></article>
        <article class="admin-stat"><strong>{{ $stats['likes'] }}</strong><span>suka</span></article>
        <article class="admin-stat"><strong>{{ $stats['comments'] }}</strong><span>komentar</span></article>
        <article class="admin-stat admin-stat-muted"><strong>{{ $stats['hidden'] }}</strong><span>disembunyikan</span></article>
    </section>

    <section class="admin-panel">
        <header class="admin-panel-head">
            <div>
                <h2>Album</h2>
                <p>Album muncul sebagai folder di dalam Galeri Sekolah.</p>
            </div>
        </header>

        <div class="admin-albums">
            @forelse ($albums as $album)
                <article class="admin-album">
                    <span class="admin-album-dot" style="background: {{ $album->color }}"></span>
                    <div class="admin-album-text">
                        <strong>{{ $album->label }}</strong>
                        <small>{{ $album->description ?: 'Tanpa deskripsi' }}</small>
                    </div>
                    <span class="admin-badge">{{ $album->photos_count }} media</span>
                    <form method="POST" action="{{ route('admin.albums.destroy', $album) }}"
                          onsubmit="return confirm('Hapus album {{ $album->label }} beserta semua isinya?')">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="admin-link danger">Hapus</button>
                    </form>
                </article>
            @empty
                <p class="admin-empty">Belum ada album. Buat album pertama di bawah.</p>
            @endforelse
        </div>

        <details class="admin-details">
            <summary>+ Buat album baru</summary>
            <form method="POST" action="{{ route('admin.albums.store') }}" class="admin-form admin-form-grid">
                @csrf
                <label>
                    <span>Nama album</span>
                    <input type="text" name="label" value="{{ old('label') }}" maxlength="60" required placeholder="Contoh: Ekstrakurikuler">
                </label>
                <label>
                    <span>Deskripsi singkat</span>
                    <input type="text" name="description" value="{{ old('description') }}" maxlength="160" placeholder="Ditampilkan di bawah nama folder">
                </label>
                <label class="admin-form-color">
                    <span>Warna album</span>
                    <input type="color" name="color" value="{{ old('color', '#ff5fa2') }}" required>
                </label>
                <button type="submit" class="btn btn-primary">Buat album</button>
            </form>
        </details>
    </section>

    <section class="admin-panel">
        <header class="admin-panel-head">
            <div>
                <h2>Tambah media</h2>
                <p>Unggah foto atau video ke album. Foto: JPG, PNG, WEBP, GIF, SVG. Video: MP4, WEBM, OGG, MOV. Maksimal 30 MB.</p>
            </div>
        </header>

        <form method="POST" action="{{ route('admin.photos.store') }}" enctype="multipart/form-data" class="admin-form admin-form-grid">
            @csrf
            <label>
                <span>Album tujuan</span>
                <select name="album_id" required>
                    <option value="">— pilih album —</option>
                    @foreach ($albums as $album)
                        <option value="{{ $album->id }}" @selected(old('album_id') == $album->id)>{{ $album->label }}</option>
                    @endforeach
                </select>
            </label>
            <label>
                <span>Judul media</span>
                <input type="text" name="title" value="{{ old('title') }}" maxlength="120" required placeholder="Contoh: Upacara Senin">
            </label>
            <label>
                <span>Tanggal <small>(opsional)</small></span>
                <input type="date" name="taken_at" value="{{ old('taken_at') }}">
            </label>
            <label>
                <span>Berkas foto / video</span>
                <input type="file" name="image" accept="image/*,video/mp4,video/webm,video/ogg,video/quicktime,.svg,.mp4,.webm,.ogv,.mov" required>
            </label>
            <label class="admin-form-wide">
                <span>Caption <small>(opsional)</small></span>
                <textarea name="caption" rows="2" maxlength="1000" placeholder="Cerita singkat di balik foto atau video ini…">{{ old('caption') }}</textarea>
            </label>
            <button type="submit" class="btn btn-primary">Unggah media ❤</button>
        </form>
    </section>

    <section class="admin-panel">
        <header class="admin-panel-head">
            <div>
                <h2>Media</h2>
                <p>{{ $photos->count() }} media tersimpan. Menghapus media juga menghapus suka dan komentarnya.</p>
            </div>
        </header>

        <div class="admin-photos">
            @forelse ($photos as $photo)
                <figure class="admin-photo">
                    @if ($photo->is_video)
                        <video src="{{ $photo->src }}" poster="{{ $photo->poster_src }}" controls preload="metadata" playsinline></video>
                        <span class="admin-photo-kind">▶ video</span>
                    @else
                        <img src="{{ $photo->src }}" alt="{{ $photo->title }}" loading="lazy">
                    @endif
                    <figcaption>
                        <strong>{{ $photo->title }}</strong>
                        <small>{{ $photo->album?->label }} · {{ $photo->taken_at ?: 'tanpa tanggal' }}</small>
                        <span class="admin-photo-meta">❤ {{ $photo->likes_count }} · 💬 {{ $photo->comments_count }}</span>
                        <form method="POST" action="{{ route('admin.photos.destroy', $photo) }}"
                              onsubmit="return confirm('Hapus media {{ $photo->title }}?')">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="admin-link danger">Hapus media</button>
                        </form>
                    </figcaption>
                </figure>
            @empty
                <p class="admin-empty">Belum ada media.</p>
            @endforelse
        </div>
    </section>

    <section class="admin-panel">
        <header class="admin-panel-head">
            <div>
                <h2>Komentar pengunjung</h2>
                <p>Komentar disembunyikan tidak tampil di galeri, tetapi tetap tersimpan.</p>
            </div>
        </header>

        <div class="admin-comments">
            @forelse ($comments as $comment)
                <article class="admin-comment {{ $comment->is_hidden ? 'is-hidden' : '' }}">
                    <div class="admin-comment-head">
                        <strong>{{ $comment->name ?: 'Tamu' }}</strong>
                        <span>pada <b>{{ $comment->photo?->title }}</b></span>
                        <time>{{ $comment->created_at->diffForHumans() }}</time>
                        @if ($comment->is_hidden)
                            <span class="admin-badge admin-badge-warn">disembunyikan</span>
                        @endif
                    </div>
                    <p>{{ $comment->body }}</p>
                    <div class="admin-comment-actions">
                        <form method="POST" action="{{ route('admin.comments.toggle', $comment) }}">
                            @csrf
                            @method('PATCH')
                            <button type="submit" class="admin-link">{{ $comment->is_hidden ? 'Tampilkan' : 'Sembunyikan' }}</button>
                        </form>
                        <form method="POST" action="{{ route('admin.comments.destroy', $comment) }}"
                              onsubmit="return confirm('Hapus komentar ini permanen?')">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="admin-link danger">Hapus</button>
                        </form>
                    </div>
                </article>
            @empty
                <p class="admin-empty">Belum ada komentar. Komentar pengunjung akan muncul di sini.</p>
            @endforelse
        </div>
    </section>
@endsection
