# Notifications Flow

This diagram covers the notification bell, dropdown, full notifications page, read state, and real-time broadcast updates.

```mermaid
flowchart TD
    user["Authenticated user"] --> layout["AuthenticatedLayout header"]
    layout --> bell["NotificationBell"]
    bell --> initialFetch["GET /notifications/dropdown"]
    initialFetch --> badge["Render latest 5 notifications<br/>and unread badge"]

    user --> openBell["Open bell dropdown"]
    openBell --> refreshDropdown["Refresh dropdown data"]
    refreshDropdown --> dropdown["Dropdown list"]

    dropdown --> clickItem["Click notification item"]
    clickItem --> unreadDecision{"Unread?"}
    unreadDecision -- "Yes" --> markReadAjax["PATCH /notifications/{id}/read<br/>XHR"]
    markReadAjax --> updateLocal["Update local read state<br/>decrement unread badge"]
    updateLocal --> linkDecision{"Notification has link?"}
    unreadDecision -- "No" --> linkDecision
    linkDecision -- "Yes" --> visitLink["router.visit notification link"]
    linkDecision -- "No" --> closeDropdown["Close dropdown"]

    dropdown --> viewAll["View all notifications"]
    viewAll --> indexPage["GET /notifications<br/>paginated table"]
    indexPage --> markOne["Mark one as read"]
    markOne --> patchOne["PATCH /notifications/{id}/read"]
    patchOne --> indexPage
    indexPage --> markAll["Mark all as read"]
    markAll --> patchAll["PATCH /notifications/read-all"]
    patchAll --> indexPage

    bell --> privateChannel["Subscribe to private user channel<br/>App.Models.User.{id}"]
    privateChannel -->     broadcastEvent["NewUserRegistered<br/>UserExportCompleted<br/>UserExportFailed<br/>UserImportCompleted<br/>UserImportFailed"]
    broadcastEvent --> refreshBell["Refresh dropdown count"]
    refreshBell --> exportEvent{"Export notification?"}
    exportEvent -- "Yes" --> autoOpen["Open notification dropdown"]
    exportEvent -- "No" --> badge
```
