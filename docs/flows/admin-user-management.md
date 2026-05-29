# Admin User Management Flow

This diagram covers admin-only user directory access, search, create, detail page, edit, enable/disable status, generated-password handling, import entry, and delete confirmation.

```mermaid
flowchart TD
    signedIn["Authenticated user"] --> openUsers["Navigate to /users"]
    openUsers --> adminGate{"Admin middleware passes?"}
    adminGate -- "No" --> forbidden["403 forbidden"]
    adminGate -- "Yes" --> usersIndex["Users index<br/>paginated directory"]

    usersIndex --> search["Search by account name or email"]
    search --> searchSubmit["router.visit /users<br/>with search query"]
    searchSubmit --> filteredResults["Filtered paginated results"]
    filteredResults --> usersIndex

    usersIndex --> importButton["Import CSV"]
    importButton --> importPage["GET /users/imports/create<br/>dedicated import page"]

    usersIndex --> createButton["Create user"]
    createButton --> createPage["GET /users/create"]
    createPage --> createForm["Fill account, profile,<br/>password options, admin flag"]
    createForm --> generatedChoice{"Auto-generate password?"}
    generatedChoice -- "Yes" --> generatedPassword["Disable password field<br/>server creates random password"]
    generatedChoice -- "No" --> manualPassword["Admin enters password"]
    generatedPassword --> submitCreate["POST /users"]
    manualPassword --> submitCreate
    submitCreate --> createValid{"Create input valid?"}
    createValid -- "No" --> createErrors["Show form errors"]
    createErrors --> createForm
    createValid -- "Yes" --> persistUser["DB transaction<br/>create User and UserProfile"]
    persistUser --> showCreated["Redirect to users.show<br/>user detail page"]
    showCreated --> passwordDialog{"Generated password exists?"}
    passwordDialog -- "Yes" --> showPassword["Show one-time generated<br/>password dialog"]
    passwordDialog -- "No" --> showPage
    showPassword --> showPage["User detail page"]

    usersIndex --> showAction["View user detail"]
    showAction --> showPage
    showPage --> statusToggle["Toggle enable/disable"]
    statusToggle --> toggleStatus["PATCH /users/{id}/status"]
    toggleStatus --> showPage
    showPage --> resendSetupLink["Resend setup link<br/>for pending users"]
    resendSetupLink --> postSetupLink["POST /users/{id}/password-setup-link"]
    postSetupLink --> showPage
    showPage --> editAction["Edit user"]

    editAction --> editPage["GET /users/{id}/edit"]
    editPage --> editForm["Update account, profile,<br/>optional new password, admin flag"]
    editForm --> submitEdit["PUT /users/{id}"]
    submitEdit --> editValid{"Edit input valid?"}
    editValid -- "No" --> editErrors["Show form errors"]
    editErrors --> editForm
    editValid -- "Yes" --> updateUser["Update User and UserProfile"]
    updateUser --> editRedirect["Redirect to users.edit<br/>with success flash"]
    editRedirect --> editPage

    usersIndex --> deleteAction["Delete user action"]
    deleteAction --> confirmDelete["Alert dialog confirmation"]
    confirmDelete --> deleteDecision{"Confirm delete?"}
    deleteDecision -- "Cancel" --> usersIndex
    deleteDecision -- "Delete" --> destroyUser["DELETE /users/{id}"]
    destroyUser --> usersIndex
```
