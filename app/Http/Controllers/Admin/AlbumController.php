<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Album;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AlbumController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:160'],
            'color' => ['required', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ], [
            'label.required' => 'Nama album wajib diisi.',
            'color.regex' => 'Warna harus berupa kode hex, misalnya #ff5fa2.',
        ]);

        $slug = Str::slug($data['label']);
        $base = $slug ?: 'album';
        $slug = $base;
        $counter = 2;

        while (Album::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$counter;
            $counter++;
        }

        Album::create([
            'slug' => $slug,
            'label' => $data['label'],
            'description' => $data['description'] ?? null,
            'color' => $data['color'],
            'sort' => (int) Album::max('sort') + 1,
        ]);

        return back()->with('status', "Album \"{$data['label']}\" dibuat.");
    }

    public function update(Request $request, Album $album): RedirectResponse
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:160'],
            'color' => ['required', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        $album->update($data);

        return back()->with('status', 'Album diperbarui.');
    }

    public function destroy(Album $album): RedirectResponse
    {
        foreach ($album->photos as $photo) {
            $this->deleteFile($photo->file);
        }

        $label = $album->label;
        $album->delete();

        return back()->with('status', "Album \"{$label}\" beserta fotonya dihapus.");
    }

    private function deleteFile(?string $file): void
    {
        if (! $file || ! str_starts_with($file, 'gallery/uploads/')) {
            return;
        }

        Storage::disk('public')->delete($file);
    }
}
