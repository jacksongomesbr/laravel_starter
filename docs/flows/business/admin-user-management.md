# User Management Flow

High-level view of how administrators maintain user accounts.

```mermaid
flowchart TD
    admin["Administrator"] --> directory["Open user directory"]
    directory --> activity{"What does the admin need?"}

    activity -->|"Find someone"| search["Search or browse users"]
    search --> results["Review matching accounts"]
    results --> activity

    activity -->|"View details"| inspect["Open user detail page"]
    inspect --> detailActions{"What next?"}
    detailActions -->|"Enable or disable"| toggle["Toggle account active state"]
    detailActions -->|"Resend setup link"| resend["Re-send password setup email"]
    detailActions -->|"Update account"| edit["Edit user details or role"]
    toggle --> inspect
    resend --> inspect

    activity -->|"Add account"| create["Create new user"]
    create --> accountDetails["Enter account, profile,<br/>role, and password choices"]
    accountDetails --> createReview{"Ready to create?"}
    createReview -->|"No"| reviseCreate["Fix missing or invalid details"]
    reviseCreate --> accountDetails
    createReview -->|"Yes"| accountCreated["Account is created"]
    accountCreated --> viewNew["View new user detail page"]
    viewNew --> passwordNotice{"Password auto-generated?"}
    passwordNotice -->|"Yes"| storePassword["Admin stores one-time password"]
    passwordNotice -->|"No"| viewNew
    storePassword --> viewNew
    viewNew -->|"Edit"| edit

    activity -->|"Import from CSV"| importUsers["Upload CSV file"]
    importUsers --> reviewImport["Review preview table"]
    reviewImport --> confirmImport["Authorize import"]
    confirmImport --> importComplete["Accounts created or updated"]
    importComplete --> directory

    edit --> editReview{"Changes accepted?"}
    editReview -->|"No"| reviseEdit["Fix highlighted details"]
    reviseEdit --> edit
    editReview -->|"Yes"| updated["Account updated"]
    updated --> directory

    activity -->|"Remove account"| remove["Choose user to delete"]
    remove --> confirm{"Confirm removal?"}
    confirm -->|"No"| directory
    confirm -->|"Yes"| removed["Account removed"]
    removed --> directory
```
