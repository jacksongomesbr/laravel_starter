# User CSV Export Flow

This diagram covers the admin user export UX, queued jobs, WebSocket-driven status refresh, download delivery, and notification feedback loop.

```mermaid
flowchart TD
    admin["Admin user"] --> usersPage["Users page"]
    usersPage --> requestButton["Click Export CSV"]
    requestButton --> postExport["POST /users/exports"]
    postExport --> createExport["Create UserExport<br/>status pending"]
    createExport --> chunkIds["Load user IDs<br/>chunk by 100"]
    chunkIds --> dispatchBatch["Dispatch batch of<br/>GenerateUserExportChunk jobs"]
    dispatchBatch --> returnFlash["Redirect back<br/>success flash"]
    returnFlash --> fetchExports["Fetch /users/exports"]

    fetchExports --> exportPanel["Show CSV export panel<br/>progress and current status"]
    exportPanel --> waitEvent["Wait for private Echo notification event"]
    waitEvent --> history["Refresh status from /users/exports<br/>history sheet available"]

    dispatchBatch --> chunkJob["Chunk job runs in Horizon"]
    chunkJob --> writePart["Write CSV part file<br/>with account, profile,<br/>status, verification,<br/>and timestamp fields"]
    writePart --> allChunks{"Batch finished?"}
    allChunks -- "No" --> chunkJob
    allChunks -- "Yes" --> finalize["Dispatch FinalizeUserExport"]

    finalize --> finalizing["Set status finalizing"]
    finalizing --> combineParts["Combine part files<br/>write UTF-8 CSV with BOM"]
    combineParts --> completed["Set status completed<br/>row count, file path,<br/>file size, expiry"]
    completed --> email["Email UserExportReady<br/>with authenticated download link"]
    completed --> notifyComplete["Notify requester<br/>UserExportCompleted"]
    completed --> download["GET /users/exports/{export}/download<br/>owner-only, completed-only,<br/>not expired"]

    dispatchBatch --> batchFailure{"Batch failure?"}
    batchFailure -- "Yes" --> markFailed["MarkUserExportFailed job"]
    markFailed --> notifyFailed["Notify requester<br/>UserExportFailed"]

    notifyComplete --> bellOpen["Notification bell refreshes<br/>and opens for export events"]
    notifyFailed --> bellOpen
    bellOpen --> admin
    download --> admin
```

The exported CSV includes the current admin-facing user schema: account name, display name, email, identification document, phone, avatar URL, admin flag, active/inactive status, pending password setup flag, contact verification timestamps, password change timestamp, and user/profile created and updated timestamps.
