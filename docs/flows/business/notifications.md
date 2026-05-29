# Notifications Flow

High-level view of how users discover, review, and clear notifications.

```mermaid
flowchart TD
    event["Important workspace event"] --> notify["Notification is created"]
    notify --> alertUser["User sees badge or live update"]

    alertUser --> action{"How does the user review it?"}
    action -->|"Quick look"| dropdown["Open notification menu"]
    action -->|"Full review"| inbox["Open notifications page"]

    dropdown --> item["Choose a notification"]
    inbox --> item
    item --> read{"Already reviewed?"}
    read -->|"No"| markRead["Mark as read"]
    read -->|"Yes"| followUp
    markRead --> followUp{"Has a related action?"}

    followUp -->|"Yes"| relatedPage["Go to related page"]
    followUp -->|"No"| done["Return to current work"]

    inbox --> clearAll["Mark all as read"]
    clearAll --> done
```
