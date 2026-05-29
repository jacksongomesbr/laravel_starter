# Appearance Preference Flow

High-level view of how users choose the workspace appearance.

```mermaid
flowchart TD
    user["Signed-in user"] --> menu["Open account menu"]
    menu --> appearance["Choose appearance setting"]
    appearance --> options{"Preferred mode"}

    options -->|"Light"| light["Use light appearance"]
    options -->|"Dark"| dark["Use dark appearance"]
    options -->|"System"| system["Follow device setting"]

    light --> remember["Preference is remembered"]
    dark --> remember
    system --> remember

    remember --> apply["Workspace updates appearance"]
    apply --> future["Same preference applies<br/>on future visits"]

    system --> deviceChange{"Device setting changes?"}
    deviceChange -->|"Yes"| apply
    deviceChange -->|"No"| future
```
