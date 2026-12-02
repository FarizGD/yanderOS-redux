<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DDriveController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $path = $this->normalizePath((string) $request->query('path', ''));
        $disk = Storage::disk('public');

        $directories = collect($disk->directories($path))
            ->map(fn (string $dir) => basename($dir))
            ->filter(fn (string $name) => ! str_starts_with($name, '.') && ! ($path === '' && $name === 'c'))
            ->map(fn (string $name) => [
                'name' => $name,
                'path' => $this->joinPath($path, $name),
                'type' => 'dir',
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $files = collect($disk->files($path))
            ->map(fn (string $file) => basename($file))
            ->filter(fn (string $name) => ! str_starts_with($name, '.'))
            ->map(function (string $name) use ($disk, $path) {
                $relative = $this->joinPath($path, $name);
                $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));

                return [
                    'name' => $name,
                    'path' => $relative,
                    'type' => 'file',
                    'extension' => $extension,
                    'size' => $disk->size($relative),
                    'modified_at' => $disk->lastModified($relative),
                    'url' => asset('storage/'.$relative),
                ];
            })
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        return response()->json([
            'path' => $path,
            'items' => $directories->concat($files)->values(),
        ]);
    }

    private function normalizePath(string $path): string
    {
        $path = str_replace('\\', '/', $path);
        $path = preg_replace('#/+#', '/', $path) ?? '';
        $path = trim($path, '/');

        $parts = array_filter(
            explode('/', $path),
            fn (string $part) => $part !== '' && $part !== '.' && $part !== '..'
        );

        return implode('/', $parts);
    }

    private function joinPath(string $base, string $name): string
    {
        return $base === '' ? $name : $base.'/'.$name;
    }
}
