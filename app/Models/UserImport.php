<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'status',
    'original_filename',
    'file_disk',
    'file_path',
    'file_size',
    'total_rows',
    'valid_rows',
    'created_rows',
    'updated_rows',
    'failed_rows',
    'preview_rows',
    'error_message',
    'completed_at',
])]
class UserImport extends Model
{
    protected function casts(): array
    {
        return [
            'preview_rows' => 'array',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
