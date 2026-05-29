# User Data Export Flow

High-level view of how administrators request and receive user CSV exports.

```mermaid
flowchart TD
    admin["Administrator"] --> users["Open user directory"]
    users --> request["Request CSV export"]
    request --> accepted["System accepts request<br/>and starts work in background"]

    accepted --> progress["Admin sees export status<br/>and progress"]
    progress --> running{"Export finished?"}
    running -->|"No"| continueWork["Admin can keep working"]
    continueWork --> progress
    running -->|"Yes"| outcome{"Result"}

    outcome -->|"Successful"| delivered["CSV is prepared with<br/>account, profile, status,<br/>verification, and audit dates<br/>then stored for download"]
    delivered --> successNotice["Admin receives completion notice"]
    successNotice --> download["Admin downloads CSV<br/>through authenticated link"]
    download --> history["Export appears in history"]

    outcome -->|"Failed"| failed["Issue is recorded"]
    failed --> failureNotice["Admin receives failure notice"]
    failureNotice --> history
```

The CSV is intended for administrative review. It includes account identity, profile contact data, account status, pending password setup state, verification dates, password change date, and user/profile audit timestamps.
