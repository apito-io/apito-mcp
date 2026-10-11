export interface FieldTypeInfo {
    field_type: string;
    input_type: string;
    is_array?: boolean;
    is_object?: boolean;
}

export interface ParsedField {
    name: string;
    field_type: string;
    input_type: string;
    nested_fields?: ParsedField[];
    parent_field?: string;
    serial?: number;
    is_object?: boolean;
    is_array?: boolean;
    description?: string;
}

export interface ModelDefinition {
    name: string;
    fields: ParsedField[];
    single_record?: boolean;
    /** SaaS: project-wide model without tenant scoping (all tenants share rows). */
    is_common_model?: boolean;
}

export interface GraphQLResponse<T = any> {
    data?: T;
    errors?: Array<{
        message: string;
        extensions?: Record<string, any>;
        path?: (string | number)[];
    }>;
}

export interface ApitoUniqueKey {
    name: string;
    columns: string[];
}

export interface ApitoModel {
    name: string;
    fields: ApitoField[];
    connections?: any[];
    /** Composite unique indexes declared on the model. Empty means none. */
    unique_keys?: ApitoUniqueKey[];
    single_page?: boolean;
    /** SaaS: project-wide model — no tenant_id scoping; all tenants read/write shared rows. */
    is_common_model?: boolean;
}

export interface ApitoField {
    identifier: string;
    label: string;
    field_type: string;
    field_sub_type?: string;
    input_type: string;
    description?: string;
    serial: number;
    parent_field?: string;
    sub_field_info?: ApitoField[];
    validation?: {
        required?: boolean;
        unique?: boolean;
        hide?: boolean;
        is_email?: boolean;
        is_url?: boolean;
        is_gallery?: boolean;
        is_multi_choice?: boolean;
        placeholder?: string;
        locals?: string[];
        fixed_list_elements?: any[];
        fixed_list_element_type?: string;
    };
}

export interface ValidationInput {
    required?: boolean;
    unique?: boolean;
    hide?: boolean;
    is_email?: boolean;
    is_url?: boolean;
    is_gallery?: boolean;
    is_multi_choice?: boolean;
    placeholder?: string;
    locals?: string[];
    fixed_list_elements?: string[]; // Array of option strings (REQUIRED for dropdown and multiSelect)
    fixed_list_element_type?: string; // Typically "string" (REQUIRED for dropdown and multiSelect)
}

export interface ApitoConnection {
    type?: string;
    relation?: string;
    model?: string;
    known_as?: string;
}

export interface ApitoDocument {
    id: string;
    _key?: string;
    type?: string;
    data: Record<string, any>;
    meta?: {
        created_at?: string;
        updated_at?: string;
        status?: string;
    };
}

export interface GetModelDataResponse {
    count: number;
    results: ApitoDocument[];
}

export interface SchemaVersioningStatus {
    enabled: boolean;
    active_version: number;
    has_draft: boolean;
    changeset_id?: string;
    changeset_status?: string;
    pending_operations: number;
}

export type SchemaPreviewSource = 'live' | 'draft' | 'version';

export interface SchemaChangeExecutionRecord {
    id: string;
    operation_id?: string;
    sequence?: number;
    scope_kind?: string;
    scope_key?: string;
    target_kind?: string;
    target_name?: string;
    action_key?: string;
    impact?: string;
    requires_ddl?: boolean;
    retryable?: boolean;
    system_message?: string;
    project_message?: string;
    local_status?: string;
    remote_status?: string;
    status?: string;
    error?: string;
    attempt_count?: number;
    changeset_id?: string;
    schema_version_id?: string;
    created_at?: string;
}

export interface StagingMutationMeta {
    staged: boolean;
    message?: string;
    modelName?: string;
}

export interface TenantListItem {
    id: string;
    name: string;
    icon?: string;
    data?: string;
    domain?: string;
    status?: string;
    plan_tier?: string;
}

export interface AppUserItem {
    id: string;
    email?: string;
    username?: string;
    phone?: string;
    role?: string;
    provider?: string;
    tenant_id?: string;
    status?: string;
    created_at?: string;
    updated_at?: string;
}

export interface LoginAppUserPayload {
    token: string;
    user: AppUserItem;
}

export interface ProjectRole {
    name?: string;
    is_admin?: boolean;
    api_permissions?: Record<string, unknown>;
    logic_executions?: string[];
    administrative_permissions?: string[];
    system_generated?: boolean;
}

/** Tenant SaaS plan ceiling (project.Plans), not hosting/Paddle plans. */
export interface ProjectPlan {
    id?: string;
    name?: string;
    description?: string;
    api_permissions?: Record<string, unknown>;
    logic_executions?: string[];
    quotas?: Record<string, number>;
    system_generated?: boolean;
    currency?: string;
    price_monthly?: number;
    play_product_id?: string;
    play_base_plan_id?: string;
    paddle_price_id?: string;
    prices?: Array<{ currency: string; amount: number; default?: boolean }>;
    provider_products?: Array<{ provider: string; product_id: string; variant_id?: string }>;
}

export interface SchemaVersionItem {
    version: number;
    published_at?: string;
    published_by?: string;
    message?: string;
    changeset_id?: string;
}

export interface SchemaChangeEventItem {
    event_type?: string;
    actor_id?: string;
    created_at?: string;
    payload_json?: string;
}

