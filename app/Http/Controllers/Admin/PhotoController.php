<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Album;
use App\Models\Photo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PhotoController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'album_id' => ['required', 'integer', 'exists:albums,id'],
            'title' => ['required', 'string', 'max:120'],
            'caption' => ['nullable', 'string', 'max:1000'],
            'taken_at' => ['nullable', 'date'],
            'image' => ['required', 'file', 'max:30720', 'mimes:jpg,jpeg,png,webp,gif,svg,mp4,webm,ogv,ogg,mov,m4v'],
        ], [
            'album_id.required' => 'Pilih album tujuan.',
            'image.required' => 'Pilih berkas foto atau video.',
            'image.max' => 'Ukuran berkas maksimal 30 MB.',
            'image.mimes' => 'Format harus JPG, PNG, WEBP, GIF, SVG, MP4, WEBM, OGG, atau MOV.',
            'taken_at.date' => 'Tanggal tidak valid.',
        ]);

        $album = Album::findOrFail($data['album_id']);
        $file = $request->file('image');
        $extension = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $isVideo = in_array($extension, ['mp4', 'webm', 'ogv', 'ogg', 'mov', 'm4v'], true);
        $filename = Str::slug($data['title']).'-'.Str::lower(Str::random(8)).'.'.$extension;
        $directory = 'gallery/uploads';
        $relativePath = $directory.'/'.$filename;

        Storage::disk('public')->makeDirectory($directory);
        $stored = $file->storeAs($directory, $filename, 'public');

        if (! $stored) {
            return back()->withErrors(['image' => 'Berkas tidak bisa disimpan.']);
        }

        $fullPath = Storage::disk('public')->path($relativePath);
        $bytes = is_file($fullPath) ? filesize($fullPath) : 0;

        $dimensions = null;
        $duration = null;

        if ($isVideo) {
            [$width, $height, $duration] = $this->videoInfo($fullPath);
            $dimensions = $width && $height ? $width.' × '.$height : 'Video';
        } else {
            $size = @getimagesize($fullPath);
            $dimensions = $size ? $size[0].' × '.$size[1] : 'vektor';
        }

        $takenAt = $data['taken_at'] ?? null;

        Photo::create([
            'album_id' => $album->id,
            'title' => $data['title'],
            'file' => 'gallery/uploads/'.$filename,
            'type' => $isVideo ? 'video' : 'image',
            'caption' => $data['caption'] ?? null,
            'taken_at' => $takenAt
                ? Carbon::parse($takenAt)->locale('id')->translatedFormat('j F Y')
                : Carbon::now()->locale('id')->translatedFormat('j F Y'),
            'size' => $this->humanSize($bytes),
            'dimensions' => $dimensions,
            'duration' => $duration,
            'sort' => (int) $album->photos()->max('sort') + 1,
        ]);

        $label = $isVideo ? 'Video' : 'Foto';

        return back()->with('status', "{$label} \"{$data['title']}\" ditambahkan ke album {$album->label}.");
    }

    public function destroy(Photo $photo): RedirectResponse
    {
        $this->deleteFile($photo->file);
        $title = $photo->title;
        $photo->delete();

        return back()->with('status', "Foto \"{$title}\" dihapus.");
    }

    /**
     * Best-effort MP4 metadata read (dimensions and duration) without ffprobe.
     *
     * @return array{0: int|null, 1: int|null, 2: string|null}
     */
    private function videoInfo(string $path): array
    {
        if (! is_file($path)) {
            return [null, null, null];
        }

        $data = @file_get_contents($path);

        if ($data === false || strlen($data) < 32) {
            return [null, null, null];
        }

        $width = null;
        $height = null;
        $duration = null;

        $track = strpos($data, 'tkhd');
        if ($track !== false) {
            $p = $track + 4;
            $version = ord($data[$p]);
            $widthAt = $p + ($version === 1 ? 88 : 76);

            if (strlen($data) >= $widthAt + 8) {
                $w = unpack('N', substr($data, $widthAt, 4))[1] ?? 0;
                $h = unpack('N', substr($data, $widthAt + 4, 4))[1] ?? 0;
                $width = (int) round($w / 65536);
                $height = (int) round($h / 65536);
            }
        }

        $movie = strpos($data, 'mvhd');
        if ($movie !== false) {
            $p = $movie + 4;
            $version = ord($data[$p]);

            if ($version === 0) {
                $timescale = unpack('N', substr($data, $p + 12, 4))[1] ?? 0;
                $ticks = unpack('N', substr($data, $p + 16, 4))[1] ?? 0;
            } else {
                $timescale = unpack('N', substr($data, $p + 20, 4))[1] ?? 0;
                $ticks = unpack('J', substr($data, $p + 24, 8))[1] ?? 0;
            }

            if ($timescale > 0 && $ticks > 0) {
                $seconds = (int) round($ticks / $timescale);
                $duration = sprintf('%d:%02d', intdiv($seconds, 60), $seconds % 60);
            }
        }

        return [$width ?: null, $height ?: null, $duration];
    }

    private function humanSize(int $bytes): string
    {
        if ($bytes >= 1048576) {
            return number_format($bytes / 1048576, 1, ',', '.').' MB';
        }

        if ($bytes >= 1024) {
            return number_format($bytes / 1024, 0, ',', '.').' KB';
        }

        return $bytes.' B';
    }

    private function deleteFile(?string $file): void
    {
        if (! $file || ! str_starts_with($file, 'gallery/uploads/')) {
            return;
        }

        Storage::disk('public')->delete($file);
    }
}
