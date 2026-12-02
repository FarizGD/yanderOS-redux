<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#2a1530">
    <title>Masuk Admin — Galeri Sekolah</title>
    <link rel="icon" href="{{ asset('icons/folder.svg') }}" type="image/svg+xml">
    @vite(['resources/css/app.css', 'resources/css/admin.css'])
</head>
<body class="admin-page admin-page-login">
    <div class="admin-login-wrap">
        <div class="admin-login-card">
            <img class="admin-login-logo" src="{{ asset('icons/folder.svg') }}" alt="">
            <span class="admin-eyebrow">Galeri Sekolah OS</span>
            <h1>Masuk Admin</h1>
            <p class="admin-login-sub">Hanya admin yang perlu masuk. Pengunjung bisa melihat galeri, memberi suka, dan berkomentar tanpa akun.</p>

            @if (session('status'))
                <div class="admin-flash" role="status">{{ session('status') }}</div>
            @endif

            @if ($errors->any())
                <div class="admin-flash admin-flash-error" role="alert">{{ $errors->first() }}</div>
            @endif

            <form method="POST" action="{{ route('login.attempt') }}" class="admin-login-form">
                @csrf
                <label>
                    <span>Email admin</span>
                    <input type="email" name="email" value="{{ old('email') }}" required autofocus autocomplete="username" placeholder="admin@galeri.test">
                </label>
                <label>
                    <span>Kata sandi</span>
                    <input type="password" name="password" required autocomplete="current-password" placeholder="••••••••">
                </label>
                <label class="admin-check">
                    <input type="checkbox" name="remember" value="1">
                    <span>Ingat saya</span>
                </label>
                <button type="submit" class="btn btn-primary admin-submit">Masuk ❤</button>
            </form>

            <div class="admin-demo">
                <strong>Akun demo</strong>
                <span>admin@galeri.test · admin123</span>
            </div>

            <a class="admin-back" href="{{ route('desktop') }}">← kembali ke desktop</a>
        </div>
    </div>
</body>
</html>
