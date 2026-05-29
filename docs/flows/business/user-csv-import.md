# User CSV Import Flow

High-level view of how administrators import user accounts via CSV file.

```mermaid
flowchart TD
    admin["Administrator"] --> openImport["Open import page from Users menu"]
    openImport --> uploadFile["Upload CSV file"]

    uploadFile --> validate{"File is valid?"}
    validate -->|"No"| fixFile["Show row-by-row errors<br/>correct and upload again"]
    fixFile --> uploadFile

    validate -->|"Yes"| reviewRows["Review preview table<br/>confirm the import"]
    reviewRows --> confirmImport["Authorize the import"]

    confirmImport --> processing["System processes CSV<br/>in chunks"]
    processing --> outcome{"Processing result"}
    outcome -->|"Success"| success["Users created or updated<br/>admin receives completion notice"]
    outcome -->|"Failure"| retry["Admin receives failure notice<br/>with error details"]
    retry --> openImport

    success --> done["Work complete"]
```
