export interface UserProfile {
    id: number;
    user_id: number;
    display_name: string | null;
    identification_document: string | null;
    email: string | null;
    phone_number: string | null;
    avatar_url: string | null;
    email_verified_at: string | null;
    phone_number_verified_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface User {
    id: number;
    name: string;
    is_admin: boolean;
    is_active: boolean;
    password_setup_required: boolean;
    password_changed_at: string | null;
    created_at: string;
    updated_at: string;
    user_profile?: UserProfile | null;
}

export interface SharedPageProps {
    flash: {
        success: string | null;
        error: string | null;
    };
    auth: {
        user: User | null;
        unread_count: number;
    };
    app: {
        name: string;
    };
}
