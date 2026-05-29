# Authenticated Navigation Flow

This diagram covers the authenticated shell, dashboard, sidebar navigation, role-gated user management entry points, breadcrumbs, and account menu actions.

```mermaid
flowchart TD
    signedIn["Authenticated user"] --> shell["AuthenticatedLayout"]
    shell --> sidebar["AppSidebar"]
    shell --> header["Sticky header"]
    shell --> content["Current Inertia page"]

    sidebar --> appBrand["App brand button"]
    appBrand --> dashboard["GET /<br/>Home dashboard"]

    sidebar --> navMain["Primary nav"]
    navMain --> dashboardLink["Dashboard link<br/>visible to all users"]
    dashboardLink --> dashboard
    navMain --> adminCheck{"User is admin?"}
    adminCheck -- "Yes" --> usersLink["Users link<br/>GET /users"]
    adminCheck -- "No" --> noUsersLink["Users nav item hidden"]
    usersLink --> usersIndex["Users index page"]

    sidebar --> navSecondary["Secondary nav"]
    navSecondary --> profileLink["Profile settings<br/>GET /profile"]
    profileLink --> profilePage["Profile page"]

    header --> sidebarTrigger["Sidebar trigger<br/>collapse or expand"]
    header --> breadcrumbs["Breadcrumbs from URL segments"]
    header --> notificationBell["Notification bell"]
    notificationBell --> notificationDropdown["Notifications dropdown"]

    sidebar --> userFooter["User footer menu"]
    userFooter --> profileAction["Profile action"]
    profileAction --> profilePage
    userFooter --> themeAction["Theme choices"]
    themeAction --> themeFlow["Theme preference flow"]
    userFooter --> logoutAction["Log out action"]
    logoutAction --> logout["POST /logout"]
```
