<?php

namespace App\Http\Controllers;

use App\Jobs\FinalizeUserExport;
use App\Jobs\GenerateUserExportChunk;
use App\Jobs\MarkUserExportFailed;
use App\Models\User;
use App\Models\UserExport;
use Illuminate\Bus\Batch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class UserExportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'exports' => UserExport::query()
                ->whereBelongsTo($request->user())
                ->latest()
                ->take(20)
                ->get()
                ->map(fn (UserExport $export) => $this->format($export))
                ->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $export = $request->user()->userExports()->create([
            'status' => 'pending',
        ]);

        $jobs = User::query()
            ->orderBy('id')
            ->pluck('id')
            ->chunk(100)
            ->values()
            ->map(fn ($ids, int $index) => new GenerateUserExportChunk(
                exportId: $export->id,
                sequence: $index + 1,
                userIds: $ids->all(),
            ))
            ->all();

        if ($jobs === []) {
            $jobs[] = new GenerateUserExportChunk($export->id, 1, []);
        }

        $export->update(['part_count' => count($jobs)]);
        $exportId = $export->id;

        $batch = Bus::batch($jobs)
            ->name("Exportação CSV de usuários #{$exportId}")
            ->then(function (Batch $batch) use ($exportId): void {
                FinalizeUserExport::dispatch($exportId);
            })
            ->catch(function (Batch $batch, Throwable $exception) use ($exportId): void {
                MarkUserExportFailed::dispatch($exportId, $exception->getMessage());
            })
            ->dispatch();

        $export->update(['batch_id' => $batch->id]);

        return redirect()->back()
            ->with('success', 'Exportação de usuários solicitada. Você será notificado quando o CSV estiver disponível para download.');
    }

    public function download(Request $request, UserExport $export): StreamedResponse
    {
        abort_unless($export->user_id === $request->user()->id, 404);
        abort_unless($export->status === 'completed', 404);
        abort_if($export->expires_at?->isPast(), 410);
        abort_unless($export->file_disk && $export->file_path, 404);

        $disk = Storage::disk($export->file_disk);

        abort_unless($disk->exists($export->file_path), 404);

        return $disk->download(
            $export->file_path,
            "users-export-{$export->id}.csv",
            [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ],
        );
    }

    private function format(UserExport $export): array
    {
        $batch = $export->batch_id ? Bus::findBatch($export->batch_id) : null;

        return [
            'id' => $export->id,
            'status' => $this->status($export, $batch),
            'progress' => $batch?->progress() ?? ($export->status === 'completed' ? 100 : 0),
            'row_count' => $export->row_count,
            'file_size' => $export->file_size,
            'error_message' => $export->error_message,
            'created_at' => $export->created_at->toISOString(),
            'completed_at' => $export->completed_at?->toISOString(),
            'expires_at' => $export->expires_at?->toISOString(),
            'download_url' => $export->status === 'completed' && ! $export->expires_at?->isPast()
                ? route('users.exports.download', $export)
                : null,
            'batch' => $batch ? [
                'id' => $batch->id,
                'total_jobs' => $batch->totalJobs,
                'pending_jobs' => $batch->pendingJobs,
                'failed_jobs' => $batch->failedJobs,
                'processed_jobs' => $batch->processedJobs(),
                'finished' => $batch->finished(),
                'cancelled' => $batch->cancelled(),
            ] : null,
        ];
    }

    private function status(UserExport $export, ?Batch $batch): string
    {
        if (in_array($export->status, ['completed', 'failed', 'finalizing'], true)) {
            return $export->status;
        }

        if ($batch?->cancelled() || ($batch && $batch->failedJobs > 0)) {
            return 'failed';
        }

        if ($batch && $batch->processedJobs() > 0) {
            return 'processing';
        }

        return $export->status;
    }
}
