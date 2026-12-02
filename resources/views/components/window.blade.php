@props([
    'app',
    'title',
    'icon',
    'color' => '#ff5fa2',
    'width' => 800,
    'height' => 520,
    'x' => null,
    'y' => null,
])

<section
    class="window"
    data-app="{{ $app }}"
    data-title="{{ $title }}"
    data-icon="{{ asset('icons/'.$icon) }}"
    data-color="{{ $color }}"
    data-w="{{ $width }}"
    data-h="{{ $height }}"
    data-x="{{ $x }}"
    data-y="{{ $y }}"
    style="--win-color: {{ $color }}"
    hidden
>
    <div class="window-titlebar" data-drag="true">
        <img class="window-icon" src="{{ asset('icons/'.$icon) }}" alt="" draggable="false">
        <span class="window-title">{{ $title }}</span>
        <div class="window-controls">
            <button type="button" class="win-btn" data-win="minimize" aria-label="Minimalkan" title="Minimalkan">
                <span class="glyph-min"></span>
            </button>
            <button type="button" class="win-btn" data-win="maximize" aria-label="Perbesar" title="Perbesar">
                <span class="glyph-max"></span>
            </button>
            <button type="button" class="win-btn win-btn-close" data-win="close" aria-label="Tutup" title="Tutup">
                <span class="glyph-close"></span>
            </button>
        </div>
    </div>

    <div class="window-body">
        {{ $slot }}
    </div>

    @foreach (['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'] as $dir)
        <div class="resize-handle {{ $dir }}" data-resize="{{ $dir }}"></div>
    @endforeach
</section>
