# Profile Settings Flow

This diagram covers the profile details form and password-change form available from `/profile`.

```mermaid
flowchart TD
    user["Authenticated user"] --> openProfile["Open /profile<br/>from sidebar or user menu"]
    openProfile --> loadProfile["UserProfileController@edit<br/>load current UserProfile"]
    loadProfile --> profilePage["Profile/Edit page"]

    profilePage --> profileForm["Profile details form<br/>display name, document,<br/>phone, avatar URL"]
    profileForm --> submitProfile["PATCH /profile"]
    submitProfile --> profileValid{"Profile input valid?"}
    profileValid -- "No" --> profileErrors["Show field errors<br/>keep user on page"]
    profileErrors --> profileForm
    profileValid -- "Yes" --> saveProfile["updateOrCreate UserProfile"]
    saveProfile --> profileFlash["Redirect to /profile<br/>success toast"]

    profilePage --> passwordForm["Change password form<br/>current password, new password,<br/>confirmation"]
    passwordForm --> submitPassword["PATCH /profile/password"]
    submitPassword --> passwordValid{"Password input valid?"}
    passwordValid -- "No" --> passwordErrors["Show password field errors"]
    passwordErrors --> passwordForm
    passwordValid -- "Yes" --> savePassword["Hash and save new password"]
    savePassword --> resetPasswordForm["Reset password form fields"]
    resetPasswordForm --> passwordFlash["Redirect to /profile<br/>success toast"]
```
