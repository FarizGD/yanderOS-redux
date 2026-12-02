@php
    $adminName = auth()->user()?->name ?? 'Admin';
@endphp
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#2a1530">
    <title>@yield('title', 'Panel Admin') — Galeri Sekolah</title>
    <link rel="icon" href="{{ asset('icons/folder.svg') }}" type="image/svg+xml">
    @vite(['resources/css/app.css', 'resources/css/admin.css'])
</head>
<body class="admin-page">
    <header class="admin-topbar">
        <a class="admin-brand" href="{{ route('admin.dashboard') }}">
            <img src="{{ asset('icons/folder.svg') }}" alt="">
            <span>Galeri Sekolah <b>Admin</b></span>
        </a>
        <nav class="admin-nav">
            <a href="{{ route('admin.dashboard') }}">Dashboard</a>
            <a href="{{ route('desktop') }}" target="_blank" rel="noopener">Buka desktop ↗</a>
            @auth
                <span class="admin-user">❤ {{ $adminName }}</span>
                <form method="POST" action="{{ route('admin.logout') }}">
                    @csrf
                    <button type="submit" class="admin-link">Keluar</button>
                </form>
            @endauth
        </nav>
    </header>

    <main class="admin-main">
        @if (session('status'))
            <div class="admin-flash" role="status">{{ session('status') }}</div>
        @endif

        @if ($errors->any())
            <div class="admin-flash admin-flash-error" role="alert">
                {{ $errors->first() }}
            </div>
        @endif

        @yield('content')
    </main>

    <footer class="admin-footer">
        <span>Galeri Sekolah OS · panel admin</span>
        <span class="admin-footer-note">Suka &amp; komentar terbuka untuk semua pengunjung. Login hanya untuk admin.</span>
    </footer>
</body>
</html>
