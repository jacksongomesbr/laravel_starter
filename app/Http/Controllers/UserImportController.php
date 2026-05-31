<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessUserImport;
use App\Models\UserImport;
use App\Services\UserImportCsv;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class UserImportController extends Controller
{
    private const DRAFT_SESSION_KEY = 'users_import_draft';

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'imports' => UserImport::query()
                ->whereBelongsTo($request->user())
                ->whereNotIn('status', ['uploaded', 'previewed'])
                ->latest()
                ->take(20)
                ->get()
                ->map(fn (UserImport $import) => $this->format($import))
                ->values(),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('Users/Import', [
            'draft' => $request->session()->get(self::DRAFT_SESSION_KEY),
            'imports' => UserImport::query()
                ->whereBelongsTo($request->user())
                ->whereNotIn('status', ['uploaded', 'previewed'])
                ->latest()
                ->take(20)
                ->get()
                ->map(fn (UserImport $import) => $this->format($import))
                ->values(),
        ]);
    }

    public function preview(Request $request, UserImportCsv $csv): RedirectResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:5120', 'mimes:csv,txt'],
        ]);

        $file = $validated['file'];
        $this->deleteDraftFile($request->session()->get(self::DRAFT_SESSION_KEY));

        $token = (string) Str::uuid();
        $path = $file->storeAs("user-import-drafts/{$request->user()->id}/{$token}", 'source.csv', 'local');
        $analysis = $csv->analyze(Storage::disk('local')->path($path));
        $summary = $analysis['summary'];

        $request->session()->put(self::DRAFT_SESSION_KEY, [
            'token' => $token,
            'status' => 'previewed',
            'original_filename' => $file->getClientOriginalName(),
            'file_disk' => 'local',
            'file_path' => $path,
            'file_size' => $file->getSize(),
            'total_rows' => $summary['total_rows'],
            'valid_rows' => $summary['valid_rows'],
            'created_rows' => $summary['created_rows'],
            'updated_rows' => $summary['updated_rows'],
            'failed_rows' => $summary['failed_rows'],
            'preview_rows' => $analysis['preview_rows'],
            'error_message' => implode(' ', $analysis['errors']),
            'created_at' => now()->toISOString(),
        ]);

        return redirect()->route('users.imports.create')
            ->with('success', $summary['failed_rows'] > 0 || $analysis['errors'] !== []
                ? 'Arquivo analisado. Corrija os erros antes de confirmar a importação.'
                : 'Arquivo analisado. Confirme para iniciar a importação.');
    }

    public function confirm(Request $request, UserImportCsv $csv): RedirectResponse
    {
        $draft = $request->session()->get(self::DRAFT_SESSION_KEY);

        if (! $draft || ! isset($draft['file_disk'], $draft['file_path'])) {
            return redirect()->route('users.imports.create')
                ->with('error', 'Envie o CSV novamente para revisar e confirmar a importação.');
        }

        $disk = Storage::disk($draft['file_disk']);

        if (! $disk->exists($draft['file_path'])) {
            $request->session()->forget(self::DRAFT_SESSION_KEY);

            return redirect()->route('users.imports.create')
                ->with('error', 'O arquivo temporário expirou. Envie o CSV novamente.');
        }

        $analysis = $csv->analyze($disk->path($draft['file_path']));
        $summary = $analysis['summary'];

        if ($summary['failed_rows'] > 0 || $summary['valid_rows'] === 0 || $analysis['errors'] !== []) {
            return redirect()->route('users.imports.create')
                ->with('error', 'A importação não pode iniciar com erros no preview.');
        }

        $import = $request->user()->userImports()->create([
            'status' => 'processing',
            'original_filename' => $draft['original_filename'],
            'file_disk' => $draft['file_disk'],
            'file_path' => 'pending',
            'file_size' => $draft['file_size'],
            'total_rows' => $summary['total_rows'],
            'valid_rows' => $summary['valid_rows'],
            'created_rows' => $summary['created_rows'],
            'updated_rows' => $summary['updated_rows'],
            'failed_rows' => $summary['failed_rows'],
        ]);

        $finalPath = "user-imports/{$import->id}/source.csv";
        $disk->makeDirectory("user-imports/{$import->id}");
        $disk->move($draft['file_path'], $finalPath);

        $import->update(['file_path' => $finalPath]);
        $request->session()->forget(self::DRAFT_SESSION_KEY);

        ProcessUserImport::dispatch($import->id);

        return redirect()->route('users.imports.create')
            ->with('success', 'Importação iniciada. Você será notificado quando o processamento terminar.');
    }

    private function format(UserImport $import): array
    {
        return [
            'id' => $import->id,
            'status' => $import->status,
            'original_filename' => $import->original_filename,
            'file_size' => $import->file_size,
            'total_rows' => $import->total_rows,
            'valid_rows' => $import->valid_rows,
            'created_rows' => $import->created_rows,
            'updated_rows' => $import->updated_rows,
            'failed_rows' => $import->failed_rows,
            'preview_rows' => $import->preview_rows ?? [],
            'error_message' => $import->error_message,
            'created_at' => $import->created_at->toISOString(),
            'completed_at' => $import->completed_at?->toISOString(),
        ];
    }

    private function deleteDraftFile(?array $draft): void
    {
        if (! $draft || ! isset($draft['file_disk'], $draft['file_path'])) {
            return;
        }

        Storage::disk($draft['file_disk'])->delete($draft['file_path']);
    }
}
