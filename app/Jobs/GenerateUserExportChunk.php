<?php

namespace App\Jobs;

use App\Models\User;
use App\Models\UserExport;
use Illuminate\Bus\Batchable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;

class GenerateUserExportChunk implements ShouldQueue
{
    use Batchable, Queueable;

    /**
     * @param  list<int>  $userIds
     */
    public function __construct(
        public int $exportId,
        public int $sequence,
        public array $userIds,
    ) {}

    public function handle(): void
    {
        if ($this->batch()?->cancelled()) {
            return;
        }

        $export = UserExport::findOrFail($this->exportId);
        $export->update(['status' => 'processing']);

        $handle = fopen('php://temp', 'r+');

        User::query()
            ->with('userProfile')
            ->whereIn('id', $this->userIds)
            ->orderBy('id')
            ->lazy()
            ->each(function (User $user) use ($handle): void {
                $profile = $user->userProfile;

                fputcsv($handle, [
                    $user->id,
                    $user->name,
                    $profile?->display_name,
                    $profile?->email,
                    $profile?->identification_document,
                    $profile?->phone_number,
                    $profile?->avatar_url,
                    $user->is_admin ? 'sim' : 'não',
                    $user->is_active ? 'ativa' : 'inativa',
                    $user->password_setup_required ? 'sim' : 'não',
                    $profile?->email_verified_at?->toISOString(),
                    $profile?->phone_number_verified_at?->toISOString(),
                    $user->password_changed_at?->toISOString(),
                    $user->created_at?->toISOString(),
                    $user->updated_at?->toISOString(),
                    $profile?->created_at?->toISOString(),
                    $profile?->updated_at?->toISOString(),
                ], escape: '');
            });

        rewind($handle);

        Storage::disk('local')->put(
            "user-exports/{$this->exportId}/parts/{$this->sequence}.csv",
            stream_get_contents($handle)
        );

        fclose($handle);
    }
}
