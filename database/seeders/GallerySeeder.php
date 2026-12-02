<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Photo;
use Illuminate\Database\Seeder;

class GallerySeeder extends Seeder
{
    public function run(): void
    {
        $categories = config('gallery.categories', []);
        $photos = config('gallery.photos', []);
        $albumMap = [];

        $index = 0;

        foreach ($categories as $key => $category) {
            $slug = $category['slug'] ?? $key;

            $album = Album::updateOrCreate(
                ['slug' => $slug],
                [
                    'label' => $category['label'],
                    'description' => $category['desc'] ?? null,
                    'color' => $category['color'] ?? '#ff5fa2',
                    'sort' => $index,
                ]
            );

            $albumMap[$slug] = $album;
            $index++;
        }

        foreach (array_values($photos) as $index => $photo) {
            $album = $albumMap[$photo['category']] ?? null;

            if (! $album) {
                continue;
            }

            Photo::updateOrCreate(
                ['album_id' => $album->id, 'file' => 'gallery/'.$photo['file']],
                [
                    'title' => $photo['title'],
                    'type' => $photo['type'] ?? 'image',
                    'poster' => isset($photo['poster']) ? 'gallery/'.$photo['poster'] : null,
                    'caption' => $photo['caption'] ?? null,
                    'taken_at' => $photo['date'] ?? null,
                    'size' => $photo['size'] ?? null,
                    'dimensions' => $photo['dimensions'] ?? null,
                    'duration' => $photo['duration'] ?? null,
                    'sort' => $index,
                ]
            );
        }
    }
}
