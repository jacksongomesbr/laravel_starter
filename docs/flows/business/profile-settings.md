# Profile And Security Flow

High-level view of how users keep profile and password information current.

```mermaid
flowchart TD
    user["Signed-in user"] --> profile["Open profile settings"]
    profile --> choose{"What needs updating?"}

    choose -->|"Profile details"| details["Update display name,<br/>contact details, or avatar"]
    details --> reviewDetails{"Information complete?"}
    reviewDetails -->|"No"| correctDetails["Show guidance<br/>user corrects details"]
    correctDetails --> details
    reviewDetails -->|"Yes"| saveDetails["Save profile changes"]
    saveDetails --> confirmation["Show confirmation"]

    choose -->|"Password"| password["Enter current password<br/>and new password"]
    password --> reviewPassword{"Password change accepted?"}
    reviewPassword -->|"No"| correctPassword["Show password guidance"]
    correctPassword --> password
    reviewPassword -->|"Yes"| savePassword["Update password"]
    savePassword --> confirmation
```
