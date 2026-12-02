<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Photo extends Model
{
    use HasFactory;

    protected $fillable = [
        'album_id',
        'title',
        'file',
        'type',
        'poster',
        'caption',
        'taken_at',
        'size',
        'dimensions',
        'duration',
        'sort',
    ];

    protected $appends = ['src', 'poster_src'];

    public function album(): BelongsTo
    {
        return $this->belongsTo(Album::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(PhotoLike::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(PhotoComment::class);
    }

    public function getSrcAttribute(): string
    {
        return asset('storage/'.$this->file);
    }

    public function getPosterSrcAttribute(): ?string
    {
        return $this->poster ? asset('storage/'.$this->poster) : null;
    }

    public function getIsVideoAttribute(): bool
    {
        return $this->type === 'video';
    }
}
