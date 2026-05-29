# Auth And Session Flow

This diagram covers the two-step self-registration process with password setup link, login, session creation, and logout.

```mermaid
flowchart TD
    guest["Guest user"] --> loginPage["GET /login<br/>Auth/Login page"]
    guest --> registerPage["GET /register<br/>Auth/Register page"]

    registerPage --> step1["Step 1: enter account name"]
    step1 --> checkName["GET /register/account-name<br/>AJAX availability check"]
    checkName --> nameTaken{"Account name available?"}
    nameTaken -- "No, pending setup" --> resendOption["Offer resend setup link"]
    resendOption --> resendSetup["POST /register/setup-link<br/>with name + email match"]
    resendSetup --> confirmResend["Confirmation: link re-sent"]
    confirmResend --> registerPage
    nameTaken -- "No, taken" --> nameError["Show 'name is taken' error"]
    nameError --> step1
    nameTaken -- "Yes" --> step2["Step 2: fill display name,<br/>email, password"]

    step2 --> submitRegister["POST /register"]
    submitRegister --> emailTaken{"Email already in use?"}
    emailTaken -- "Yes" --> emailError["Show email validation error"]
    emailError --> step2
    emailTaken -- "No" --> createPending["DB transaction<br/>create User (random password,<br/>password_setup_required=true)<br/>and UserProfile"]
    createPending --> sendLink["Send password setup link<br/>via email (PasswordSetupLink)"]
    sendLink --> registrationSuccess["Redirect to /register<br/>success flash: check your email"]
    registrationSuccess --> registerPage

    registrationSuccess --> emailCorrection{"Wrong email?"}
    emailCorrection -- "Yes, same session" --> correctEmail["POST /register/email<br/>update profile email<br/>re-send setup link"]
    correctEmail --> sendLink
    emailCorrection -- "No or new session" --> registerPage

    sendLink --> waitForEmail["User checks email<br/>clicks setup link"]
    waitForEmail --> setupPage["GET /register/setup-password/{token}?email=<br/>Auth/SetupPassword page"]
    setupPage --> tokenValid{"Token valid and<br/>not expired?"}
    tokenValid -- "No" --> expiredPage["Show expired link message<br/>offer resend setup link"]
    expiredPage --> resendSetup
    tokenValid -- "Yes" --> enterPassword["Enter and confirm new password"]
    enterPassword --> submitPassword["POST /register/setup-password"]
    submitPassword --> setPassword["Update user password<br/>clear password_setup_required<br/>clear reset token"]
    setPassword --> passwordSuccess["Redirect to /login<br/>success: password set"]
    passwordSuccess --> loginPage

    loginPage --> fillLogin["Enter account name, password,<br/>optional remember-me"]
    fillLogin --> submitLogin["POST /login"]
    submitLogin --> loginValid{"Credentials valid?"}
    loginValid -- "No" --> loginErrors["Redirect back to /login<br/>show field errors"]
    loginErrors --> fillLogin
    loginValid -- "Yes" --> inactiveCheck{"User is_active?"}
    inactiveCheck -- "No" --> inactiveError["Login blocked<br/>account is inactive"]
    inactiveError --> fillLogin
    inactiveCheck -- "Yes" --> createSession["Regenerate session<br/>authenticate user"]
    createSession --> intended["Redirect intended URL<br/>or / dashboard"]

    intended --> authenticated["Authenticated workspace"]
    authenticated --> userMenu["Open user menu"]
    userMenu --> logout["POST /logout"]
    logout --> clearSession["Logout user<br/>invalidate session<br/>regenerate CSRF token"]
    clearSession --> loginPage
```
