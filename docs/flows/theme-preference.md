# Theme Preference Flow

This diagram covers light, dark, and system theme selection from the user menu.

```mermaid
flowchart TD
    appStart["App boot<br/>resources/js/app.jsx"] --> applyStored["applyStoredTheme"]
    applyStored --> readStorage["Read localStorage key: theme"]
    readStorage --> themeExists{"Stored theme exists?"}
    themeExists -- "No" --> defaultSystem["Use system preference"]
    themeExists -- "Yes" --> resolveStored["Resolve stored theme"]
    defaultSystem --> applyClass
    resolveStored --> applyClass["Apply html.dark class<br/>when resolved theme is dark"]

    user["Authenticated user"] --> userMenu["Open user menu"]
    userMenu --> themeMenu["Theme section"]
    themeMenu --> chooseLight["Choose Light"]
    themeMenu --> chooseDark["Choose Dark"]
    themeMenu --> chooseSystem["Choose System"]

    chooseLight --> setTheme["setTheme updates localStorage"]
    chooseDark --> setTheme
    chooseSystem --> setTheme
    setTheme --> notifyHooks["Notify theme subscribers"]
    notifyHooks --> resolveTheme["Resolve light, dark,<br/>or system preference"]
    resolveTheme --> applyClass

    chooseSystem --> watchSystem["Listen to prefers-color-scheme changes"]
    watchSystem --> systemChanged{"System setting changes?"}
    systemChanged -- "Yes" --> notifyHooks
    systemChanged -- "No" --> resolvedTheme["Keep current resolved theme"]
```
