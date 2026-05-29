# Access And Account Flow

High-level view of how people create an account, set a password via email link, sign in, and leave the workspace.

```mermaid
flowchart TD
    visitor["Visitor"] --> choice{"What do they need?"}
    choice -->|"Already has an account"| signIn["Sign in"]
    choice -->|"New account"| register["Create account"]

    signIn --> checkAccess{"Access approved?"}
    checkAccess -->|"No"| retry["Show clear error<br/>try again"]
    retry --> signIn
    checkAccess -->|"Yes"| workspace["Open workspace dashboard"]

    register --> checkName["Check account name availability"]
    checkName --> nameResult{"Name available?"}
    nameResult -->|"No"| tryNewName["Choose a different name"]
    tryNewName --> checkName
    nameResult -->|"Yes"| provideDetails["Provide profile and contact details"]
    provideDetails --> accountCreated["Account registered<br/>awaiting password setup"]
    accountCreated --> emailLink["Password setup link sent<br/>via email"]

    emailLink --> checkEmail["Check email inbox"]
    checkEmail --> clickLink["Click setup link"]
    clickLink --> setPassword ["Create personal password"]
    setPassword --> active["Account is now active"]
    active --> signIn

    workspace --> finish["User finishes work"]
    finish --> signOut["Sign out"]
    signOut --> visitor
```
