# Workspace Navigation Flow

High-level view of how signed-in users move through the workspace.

```mermaid
flowchart TD
    user["Signed-in user"] --> dashboard["Dashboard"]
    dashboard --> overview["See workspace overview<br/>and quick actions"]

    overview --> roleCheck{"User role"}
    roleCheck -->|"Standard user"| personalWork["Personal workspace options"]
    roleCheck -->|"Administrator"| adminWork["Administrative options"]

    personalWork --> profile["Manage profile"]
    personalWork --> notifications["Review notifications"]

    adminWork --> users["Manage users"]
    adminWork --> exports["Start user data export"]
    adminWork --> notifications

    dashboard --> accountMenu["Account menu"]
    accountMenu --> profile
    accountMenu --> appearance["Choose appearance"]
    accountMenu --> signOut["Sign out"]
```
