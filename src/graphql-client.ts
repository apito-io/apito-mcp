import { GraphQLClient } from 'graphql-request';
import type {
  GraphQLResponse,
  ValidationInput,
  ApitoModel,
  ApitoField,
  ApitoConnection,
  ApitoDocument,
  GetModelDataResponse,
  SchemaVersioningStatus,
  SchemaPreviewSource,
  SchemaChangeExecutionRecord,
} from './types.js';

/** Per-request overrides (e.g. tenant scope for a single tool call). */
export type GraphQLRequestOptions = {
  projectId?: string;
  tenantId?: string;
};

/** Optional headers for SaaS / MCP (see engine pro_token_hook tenant resolution). */
export type ApitoGraphQLClientOptions = {
  /** Sent only as the canonical `X-Apito-Project-Id` header. */
  projectId?: string;
  /** Sent as `X-Apito-Tenant-ID` (preferred for per-tenant DB routing). */
  tenantId?: string;
  /** Legacy non-apt_ fallback only. Unified apt_ requests never send a tenant cookie. */
  sendTempTenantCookie?: boolean;
};

export class ApitoGraphQLClient {
  private readonly endpoint: string;
  private readonly authToken: string;
  private readonly defaultOptions: ApitoGraphQLClientOptions;

  constructor(endpoint: string, token: string, options: ApitoGraphQLClientOptions = {}) {
    this.endpoint = endpoint;
    this.authToken = token;
    this.defaultOptions = options;
  }

  buildHeaders(reqOpts?: GraphQLRequestOptions): Record<string, string> {
    // Unified apt_ access token sent as a standard bearer credential.
    // X-Use-Cookies: false tells the engine this is a headless API call (no
    // browser session cookies). Legacy mcp-/cli-/sdk- prefixed keys and the
    // dual X-Apito-Key/X-Apito-Sync-Key header pair are retired — hard cut,
    // no compatibility fallback.
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.authToken}`,
      'Content-Type': 'application/json',
      'X-Use-Cookies': 'false',
    };
    const projectId = (reqOpts?.projectId ?? this.defaultOptions.projectId)?.trim();
    if (projectId) {
      headers['X-Apito-Project-Id'] = projectId;
    }
    const tid = (reqOpts?.tenantId ?? this.defaultOptions.tenantId)?.trim();
    if (tid) {
      headers['X-Apito-Tenant-ID'] = tid;
    }
    const sendCookie =
      this.defaultOptions.sendTempTenantCookie ||
      (typeof process !== 'undefined' && process.env?.APITO_MCP_TEMP_TENANT_COOKIE === 'true');
    if (sendCookie && tid && !this.authToken.startsWith('apt_')) {
      headers['Cookie'] = `temp_tenant_id=${encodeURIComponent(tid)}`;
    }
    return headers;
  }

  /** Execute GraphQL with optional per-request tenant override. */
  async request<T = unknown>(
    query: string,
    variables?: Record<string, unknown>,
    reqOpts?: GraphQLRequestOptions
  ): Promise<T> {
    const projectId = (reqOpts?.projectId ?? this.defaultOptions.projectId)?.trim();
    const variableProjectId =
      typeof variables?.project_id === 'string' ? variables.project_id.trim() : '';
    if (projectId && variableProjectId && projectId !== variableProjectId) {
      throw new Error(
        `PROJECT_SCOPE_MISMATCH: GraphQL project_id "${variableProjectId}" does not match X-Apito-Project-Id "${projectId}"`
      );
    }
    const client = new GraphQLClient(this.endpoint, {
      headers: this.buildHeaders(reqOpts),
    });
    try {
      const response = await client.request<unknown>(query, variables);

      if (
        response &&
        typeof response === 'object' &&
        'errors' in response &&
        Array.isArray((response as { errors?: unknown[] }).errors) &&
        (response as { errors: unknown[] }).errors.length > 0
      ) {
        const errors = (response as { errors: Array<{ message?: string; path?: unknown[]; extensions?: { code?: string } }> }).errors;
        const errorMessages = errors
          .map((e) => {
            const path = e.path ? ` (path: ${(e.path as string[]).join('.')})` : '';
            const code = e.extensions?.code ? ` [${e.extensions.code}]` : '';
            const msg = e.message ?? '';
            if (msg.includes('CAPABILITY_DENIED')) {
              return `${msg}${code}${path}`;
            }
            return `${msg}${code}${path}`;
          })
          .join('; ');
        throw new Error(`GraphQL errors: ${errorMessages}`);
      }

      return response as T;
    } catch (error: unknown) {
      const err = error as { response?: { errors?: unknown[] }; message?: string };
      if (err.response) {
        const errors = err.response.errors || [];
        const errorMessages = (errors as Array<{ message?: string; path?: unknown[]; extensions?: { code?: string } }>)
          .map((e) => {
            const path = e.path ? ` (path: ${(e.path as string[]).join('.')})` : '';
            const code = e.extensions?.code ? ` [${e.extensions.code}]` : '';
            return `${e.message}${code}${path}`;
          })
          .join('; ');
        throw new Error(`GraphQL request failed: ${errorMessages || JSON.stringify(err.response)}`);
      }
      if (err.message) {
        throw new Error(`Request failed: ${err.message}`);
      }
      throw new Error(`Request failed: ${JSON.stringify(error)}`);
    }
  }

  private async execute<T = unknown>(
    query: string,
    variables?: Record<string, unknown>,
    reqOpts?: GraphQLRequestOptions
  ): Promise<T> {
    return this.request<T>(query, variables, reqOpts);
  }

  async addModelToProject(
    name: string,
    singleRecord?: boolean,
    isCommonModel?: boolean
  ): Promise<ApitoModel[]> {
    const mutation = `
      mutation AddModelToProject($name: String!, $single_record: Boolean, $is_common_model: Boolean) {
        addModelToProject(name: $name, single_record: $single_record, is_common_model: $is_common_model) {
          name
          is_common_model
          fields {
            identifier
            label
            field_type
            input_type
            serial
          }
        }
      }
    `;

    const variables: Record<string, unknown> = { name, single_record: singleRecord };
    if (isCommonModel !== undefined) {
      variables.is_common_model = isCommonModel;
    }

    const result = await this.execute<{ addModelToProject: ApitoModel[] }>(
      mutation,
      variables
    );

    return result.addModelToProject;
  }

  async upsertFieldToModel(
    modelName: string,
    fieldLabel: string,
    fieldType: string,
    inputType: string,
    options: {
      parentField?: string;
      isObjectField?: boolean;
      isUpdate?: boolean;
      serial?: number;
      fieldDescription?: string;
      fieldSubType?: string;
      validation?: ValidationInput;
    } = {}
  ): Promise<ApitoField> {
    const mutation = `
      mutation UpsertFieldToModel(
        $model_name: String!
        $field_label: String!
        $field_type: FIELD_TYPE_ENUM
        $field_sub_type: FIELD_SUB_TYPE_ENUM
        $input_type: INPUT_TYPE_ENUM
        $parent_field: String
        $is_object_field: Boolean
        $is_update: Boolean
        $serial: Int
        $field_description: String
        $validation: module_validation_payload
      ) {
        upsertFieldToModel(
          model_name: $model_name
          field_label: $field_label
          field_type: $field_type
          field_sub_type: $field_sub_type
          input_type: $input_type
          parent_field: $parent_field
          is_object_field: $is_object_field
          is_update: $is_update
          serial: $serial
          field_description: $field_description
          validation: $validation
        ) {
          identifier
          label
          field_type
          field_sub_type
          input_type
          description
          serial
          parent_field
        }
      }
    `;

    const variables: Record<string, any> = {
      model_name: modelName,
      field_label: fieldLabel,
      field_type: fieldType,
      input_type: inputType,
    };

    if (options.fieldSubType) variables.field_sub_type = options.fieldSubType;
    if (options.parentField) variables.parent_field = options.parentField;
    if (options.isObjectField !== undefined) variables.is_object_field = options.isObjectField;
    if (options.isUpdate !== undefined) variables.is_update = options.isUpdate;
    if (options.serial !== undefined) variables.serial = options.serial;
    if (options.fieldDescription) variables.field_description = options.fieldDescription;
    if (options.validation) variables.validation = options.validation;

    const result = await this.execute<{ upsertFieldToModel: ApitoField }>(
      mutation,
      variables
    );

    return result.upsertFieldToModel;
  }

  async updateModel(
    type: 'update' | 'rename' | 'duplicate' | 'delete' | 'convert',
    modelName: string,
    options: {
      newName?: string;
      singlePageModel?: boolean;
      isCommonModel?: boolean;
      commonModelMigration?: string;
    } = {}
  ): Promise<ApitoModel> {
    const mutation = `
      mutation UpdateModel(
        $type: UpdateModelTypeEnum!
        $model_name: String!
        $new_name: String
        $single_page_model: Boolean
        $is_common_model: Boolean
        $common_model_migration: String
      ) {
        updateModel(
          type: $type
          model_name: $model_name
          new_name: $new_name
          single_page_model: $single_page_model
          is_common_model: $is_common_model
          common_model_migration: $common_model_migration
        ) {
          name
          is_common_model
          fields {
            identifier
            label
            field_type
            input_type
            serial
          }
        }
      }
    `;

    const variables: Record<string, any> = {
      type,
      model_name: modelName,
    };

    if (options.newName) variables.new_name = options.newName;
    if (options.singlePageModel !== undefined) variables.single_page_model = options.singlePageModel;
    if (options.isCommonModel !== undefined) variables.is_common_model = options.isCommonModel;
    if (options.commonModelMigration) variables.common_model_migration = options.commonModelMigration;

    const result = await this.execute<{ updateModel: ApitoModel }>(
      mutation,
      variables
    );

    return result.updateModel;
  }

  async modelFieldOperation(
    type: string,
    modelName: string,
    fieldName: string,
    options: {
      newName?: string;
      parentField?: string;
      singlePageModel?: boolean;
      knownAs?: string;
      movedTo?: string;
      changedType?: string;
    } = {}
  ): Promise<ApitoField> {
    const mutation = `
      mutation ModelFieldOperation(
        $type: FIELD_OPERATION_TYPE_ENUM!
        $model_name: String!
        $field_name: String!
        $new_name: String
        $parent_field: String
        $single_page_model: Boolean
        $known_as: String
        $moved_to: String
        $changed_type: String
      ) {
        modelFieldOperation(
          type: $type
          model_name: $model_name
          field_name: $field_name
          new_name: $new_name
          parent_field: $parent_field
          single_page_model: $single_page_model
          known_as: $known_as
          moved_to: $moved_to
          changed_type: $changed_type
        ) {
          identifier
          label
          field_type
          input_type
          serial
        }
      }
    `;

    const variables: Record<string, any> = {
      type,
      model_name: modelName,
      field_name: fieldName,
    };

    if (options.newName) variables.new_name = options.newName;
    if (options.parentField) variables.parent_field = options.parentField;
    if (options.singlePageModel !== undefined) variables.single_page_model = options.singlePageModel;
    if (options.knownAs !== undefined) variables.known_as = options.knownAs;
    if (options.movedTo) variables.moved_to = options.movedTo;
    if (options.changedType) variables.changed_type = options.changedType;

    const result = await this.execute<{ modelFieldOperation: ApitoField }>(
      mutation,
      variables
    );

    return result.modelFieldOperation;
  }

  /** System mutation `deleteConnectionFromModel` — removes schema connection (inverse of upsertConnectionToModel). */
  async deleteConnectionFromModel(
    fromModel: string,
    toModel: string,
    knownAs?: string
  ): Promise<ApitoConnection[]> {
    const mutation = `
      mutation DeleteConnectionFromModel(
        $from: String!
        $to: String!
        $known_as: String
      ) {
        deleteConnectionFromModel(from: $from, to: $to, known_as: $known_as) {
          type
          relation
          model
          known_as
        }
      }
    `;

    const variables: Record<string, any> = {
      from: fromModel,
      to: toModel,
    };
    if (knownAs !== undefined && knownAs !== '') {
      variables.known_as = knownAs;
    }

    const result = await this.execute<{ deleteConnectionFromModel: ApitoConnection[] }>(
      mutation,
      variables
    );

    return result.deleteConnectionFromModel;
  }

  async upsertConnectionToModel(
    fromModel: string,
    toModel: string,
    forwardConnectionType: 'has_many' | 'has_one',
    reverseConnectionType: 'has_many' | 'has_one',
    knownAs?: string
  ): Promise<ApitoConnection[]> {
    const mutation = `
      mutation UpsertConnectionToModel(
        $forward_connection_type: RELATION_TYPE_ENUM!
        $from: String!
        $reverse_connection_type: RELATION_TYPE_ENUM!
        $to: String!
        $known_as: String
      ) {
        upsertConnectionToModel(
          forward_connection_type: $forward_connection_type
          from: $from
          reverse_connection_type: $reverse_connection_type
          to: $to
          known_as: $known_as
        ) {
          type
          relation
          model
          known_as
        }
      }
    `;

    const variables: Record<string, any> = {
      forward_connection_type: forwardConnectionType, // Keep lowercase: has_many or has_one
      from: fromModel,
      reverse_connection_type: reverseConnectionType, // Keep lowercase: has_many or has_one
      to: toModel,
    };

    if (knownAs) variables.known_as = knownAs;

    const result = await this.execute<{ upsertConnectionToModel: ApitoConnection[] }>(
      mutation,
      variables
    );

    return result.upsertConnectionToModel;
  }

  async previewRelationTransition(input: {
    from_model: string;
    to_model: string;
    known_as?: string;
    from_relation: string;
    to_relation: string;
    target_from_relation: string;
    target_to_relation: string;
  }): Promise<Record<string, unknown>> {
    const query = `
      query PreviewSchemaRelationTransition(
        $from_model: String!
        $to_model: String!
        $known_as: String
        $from_relation: String
        $to_relation: String
        $target_from_relation: String!
        $target_to_relation: String!
      ) {
        previewSchemaRelationTransition(
          from_model: $from_model
          to_model: $to_model
          known_as: $known_as
          from_relation: $from_relation
          to_relation: $to_relation
          target_from_relation: $target_from_relation
          target_to_relation: $target_to_relation
        ) {
          plan_hash
          kind
          safety
          reversibility
          blocked
          backup_required
          source_storage
          target_storage
          required_acknowledgement
          preview_json
          disclaimers
          warnings
          blockers
        }
      }
    `;
    const result = await this.execute<{ previewSchemaRelationTransition: Record<string, unknown> }>(query, input);
    return result.previewSchemaRelationTransition;
  }

  async stageRelationTransition(input: {
    from_model: string;
    to_model: string;
    known_as?: string;
    from_relation: string;
    to_relation: string;
    target_from_relation: string;
    target_to_relation: string;
    plan_hash: string;
    acknowledgement?: string;
  }): Promise<Record<string, unknown>> {
    const mutation = `
      mutation StageRelationTransition(
        $from_model: String!
        $to_model: String!
        $known_as: String
        $from_relation: String
        $to_relation: String
        $target_from_relation: String!
        $target_to_relation: String!
        $plan_hash: String!
        $acknowledgement: String
      ) {
        stageRelationTransition(
          from_model: $from_model
          to_model: $to_model
          known_as: $known_as
          from_relation: $from_relation
          to_relation: $to_relation
          target_from_relation: $target_from_relation
          target_to_relation: $target_to_relation
          plan_hash: $plan_hash
          acknowledgement: $acknowledgement
        ) {
          staged
          message
          plan_hash
        }
      }
    `;
    const result = await this.execute<{ stageRelationTransition: Record<string, unknown> }>(mutation, input);
    return result.stageRelationTransition;
  }

  async upsertUniqueKey(modelName: string, name: string, columns: string[]): Promise<Record<string, unknown>> {
    const mutation = `
      mutation UpsertUniqueKey($model_name: String!, $name: String!, $columns: [String!]!) {
        upsertUniqueKey(model_name: $model_name, name: $name, columns: $columns) {
          name
          columns
          model_name
          staged
          changeset_id
          message
        }
      }
    `;
    const result = await this.execute<{ upsertUniqueKey: Record<string, unknown> }>(mutation, {
      model_name: modelName,
      name,
      columns,
    });
    return result.upsertUniqueKey;
  }

  async deleteUniqueKey(modelName: string, name: string): Promise<Record<string, unknown>> {
    const mutation = `
      mutation DeleteUniqueKey($model_name: String!, $name: String!) {
        deleteUniqueKey(model_name: $model_name, name: $name) {
          name
          columns
          model_name
          staged
          changeset_id
          message
        }
      }
    `;
    const result = await this.execute<{ deleteUniqueKey: Record<string, unknown> }>(mutation, {
      model_name: modelName,
      name,
    });
    return result.deleteUniqueKey;
  }

  async getProjectModelsInfo(modelName?: string): Promise<ApitoModel[]> {
    // Nested selection covers deep repeated/object trees (e.g.
    // exam.routine.details.date_and_time). Engine SubFieldInfo is recursive.
    // Depth 5 under root; keep validation fields aligned with CLI sync.
    const fieldSelection = `
            identifier
            label
            field_type
            field_sub_type
            input_type
            description
            serial
            parent_field
            validation {
              required
              unique
              hide
              as_title
              placeholder
              locals
              fixed_list_elements
              fixed_list_element_type
              is_multi_choice
              is_email
              is_gallery
              is_url
            }
    `;
    const query = `
      query GetProjectModelsInfo($model_name: String) {
        projectModelsInfo(model_name: $model_name) {
          name
          single_page
          is_common_model
          fields {
            ${fieldSelection}
            sub_field_info {
              ${fieldSelection}
              sub_field_info {
                ${fieldSelection}
                sub_field_info {
                  ${fieldSelection}
                  sub_field_info {
                    ${fieldSelection}
                    sub_field_info {
                      ${fieldSelection}
                    }
                  }
                }
              }
            }
          }
          connections {
            model
            relation
            known_as
          }
        }
      }
    `;

    const result = await this.execute<{ projectModelsInfo: ApitoModel[] }>(
      query,
      modelName ? { model_name: modelName } : {}
    );

    if (!result || !result.projectModelsInfo) {
      throw new Error('Invalid response structure from GraphQL API');
    }

    return result.projectModelsInfo;
  }

  async getCurrentProject(): Promise<any> {
    const query = `
      query GetCurrentProject {
        currentProject {
          id
          name
          description
        }
      }
    `;

    const result = await this.execute<{ currentProject: any }>(query);
    return result.currentProject;
  }

  /**
   * Current project metadata for MCP / tooling. Tries Pro extended fields when available.
   */
  async getProjectContextForMCP(): Promise<Record<string, unknown>> {
    const extended = `
      query GetProjectContextMCP {
        currentProject {
          id
          name
          description
          project_type
          tenant_model_name
          per_tenant_separate_database
        }
      }
    `;
    try {
      const result = await this.execute<{ currentProject: Record<string, unknown> }>(extended);
      return result.currentProject ?? {};
    } catch {
      const basic = `
        query GetProjectContextBasic {
          currentProject {
            id
            name
            description
            project_type
          }
        }
      `;
      const result = await this.execute<{ currentProject: Record<string, unknown> }>(basic);
      return result.currentProject ?? {};
    }
  }

  /**
   * Single-call relation overview (system GraphQL). Returns JSON: project_id, models, edges, mermaid.
   */
  async getProjectSchemaRelationGraph(projectId?: string): Promise<Record<string, unknown>> {
    const query = `
      query ProjectSchemaRelationGraph($_id: String) {
        projectSchemaRelationGraph(_id: $_id)
      }
    `;
    const variables: Record<string, unknown> = {};
    if (projectId !== undefined && projectId !== '') {
      variables._id = projectId;
    }
    const result = await this.execute<{ projectSchemaRelationGraph: Record<string, unknown> }>(
      query,
      variables
    );
    return (result.projectSchemaRelationGraph ?? {}) as Record<string, unknown>;
  }

  async upsertModelData(
    modelName: string,
    payload: Record<string, any>,
    options: {
      _id?: string;
      status?: string;
      local?: string;
      connect?: Record<string, any>;
      disconnect?: Record<string, any>;
    } = {},
    reqOpts?: GraphQLRequestOptions
  ): Promise<ApitoDocument> {
    const status = options.status || 'published';
    const hasId = !!options._id;
    const hasLocal = !!options.local;
    const hasConnect = !!options.connect && Object.keys(options.connect).length > 0;
    const hasDisconnect = !!options.disconnect && Object.keys(options.disconnect).length > 0;

    const varDecls: string[] = ['$model_name: String!', '$payload: JSON', '$status: String!'];
    const argList: string[] = ['model_name: $model_name', 'payload: $payload', 'status: $status'];
    const variables: Record<string, any> = {
      model_name: modelName,
      payload,
      status,
    };

    if (hasId) {
      varDecls.push('$_id: String!');
      argList.push('_id: $_id');
      variables._id = options._id;
    }
    if (hasLocal) {
      varDecls.push('$local: String!');
      argList.push('local: $local');
      variables.local = options.local;
    }
    if (hasConnect) {
      varDecls.push('$connect: JSON!');
      argList.push('connect: $connect');
      variables.connect = options.connect;
    }
    if (hasDisconnect) {
      varDecls.push('$disconnect: JSON!');
      argList.push('disconnect: $disconnect');
      variables.disconnect = options.disconnect;
    }

    const mutation = `
      mutation UpsertModelData(${varDecls.join(', ')}) {
        upsertModelData(${argList.join(', ')}) {
          id
          _key
          type
          data
          meta {
            created_at
            updated_at
            status
          }
        }
      }
    `;

    const result = await this.execute<{ upsertModelData: ApitoDocument }>(
      mutation,
      variables,
      reqOpts
    );
    return result.upsertModelData;
  }

  async getModelData(
    modelName: string,
    options: {
      page?: number;
      limit?: number;
      where?: Record<string, any>;
      status?: string;
      search?: string;
    } = {},
    reqOpts?: GraphQLRequestOptions
  ): Promise<GetModelDataResponse> {
    const query = `
      query GetModelData(
        $model: String!
        $page: Int
        $limit: Int
        $where: JSON
        $status: FILTER_STATUS_TYPE_ENUM
        $search: String
      ) {
        getModelData(
          model: $model
          page: $page
          limit: $limit
          where: $where
          status: $status
          search: $search
        ) {
          count
          results {
            id
            _key
            type
            data
            meta {
              created_at
              updated_at
              status
            }
          }
        }
      }
    `;

    const variables: Record<string, any> = {
      model: modelName,
    };
    if (options.page !== undefined) variables.page = options.page;
    if (options.limit !== undefined) variables.limit = options.limit;
    if (options.where) variables.where = options.where;
    const validStatus = ['all', 'draft', 'published'];
    if (options.status && validStatus.includes(options.status)) {
      variables.status = options.status;
    }
    if (options.search) variables.search = options.search;

    const result = await this.execute<{ getModelData: GetModelDataResponse }>(
      query,
      variables,
      reqOpts
    );
    return result.getModelData;
  }

  async deleteModelData(
    modelName: string,
    id: string,
    reqOpts?: GraphQLRequestOptions
  ): Promise<{ id: string }> {
    const mutation = `
      mutation DeleteModelData($_id: String, $model_name: String!) {
        deleteModelData(_id: $_id, model_name: $model_name) {
          id
        }
      }
    `;

    const result = await this.execute<{ deleteModelData: { id: string } }>(
      mutation,
      { _id: id, model_name: modelName },
      reqOpts
    );
    return result.deleteModelData;
  }

  async getModelPhysicalHealth(modelName: string): Promise<Record<string, unknown>> {
    const query = `
      query ModelPhysicalHealth($model_name: String!) {
        modelPhysicalHealth(model_name: $model_name) {
          model_name
          table_exists
          physical_columns
          expected_columns
          missing_columns
          extra_columns
          is_common_model
          warnings
        }
      }
    `;
    const result = await this.execute<{ modelPhysicalHealth: Record<string, unknown> }>(query, {
      model_name: modelName,
    });
    return result.modelPhysicalHealth ?? {};
  }

  async reconcileCommonModels(modelName?: string): Promise<Record<string, unknown>> {
    const mutation = `
      mutation ReconcileCommonModels($model_name: String) {
        reconcileCommonModels(model_name: $model_name) {
          promoted
          shadows_fixed
          orphans_removed
          tables_reduced
        }
      }
    `;
    const result = await this.execute<{ reconcileCommonModels: Record<string, unknown> }>(mutation, {
      model_name: modelName || null,
    });
    return result.reconcileCommonModels ?? {};
  }

  async getProjectPhysicalHealth(modelNames?: string[]): Promise<Record<string, unknown>[]> {
    const query = `
      query ProjectPhysicalHealth($model_names: [String!]) {
        projectPhysicalHealth(model_names: $model_names) {
          model_name
          table_exists
          physical_columns
          expected_columns
          missing_columns
          extra_columns
          is_common_model
          warnings
        }
      }
    `;
    const variables: Record<string, unknown> = {};
    if (modelNames && modelNames.length > 0) {
      variables.model_names = modelNames;
    }
    const result = await this.execute<{ projectPhysicalHealth: Record<string, unknown>[] }>(
      query,
      variables
    );
    return result.projectPhysicalHealth ?? [];
  }

  async getSchemaVersioningStatus(): Promise<SchemaVersioningStatus> {
    const query = `
      query SchemaVersioningStatus {
        schemaVersioningStatus {
          enabled
          active_version
          has_draft
          changeset_id
          changeset_status
          pending_operations
        }
      }
    `;
    const result = await this.execute<{ schemaVersioningStatus: SchemaVersioningStatus }>(query);
    return result.schemaVersioningStatus ?? {
      enabled: false,
      active_version: 0,
      has_draft: false,
      pending_operations: 0,
    };
  }

  async getSchemaPreview(source: SchemaPreviewSource = 'live', version?: number): Promise<string> {
    const query = `
      query SchemaPreview($source: String, $version: Int) {
        schemaPreview(source: $source, version: $version)
      }
    `;
    const variables: Record<string, unknown> = { source };
    if (version !== undefined) {
      variables.version = version;
    }
    const result = await this.execute<{ schemaPreview: string }>(query, variables);
    return result.schemaPreview ?? '{}';
  }

  async getSchemaDiff(changesetId?: string): Promise<string> {
    const query = `
      query SchemaDiff($changeset_id: String) {
        schemaDiff(changeset_id: $changeset_id)
      }
    `;
    const variables: Record<string, unknown> = {};
    if (changesetId) {
      variables.changeset_id = changesetId;
    }
    const result = await this.execute<{ schemaDiff: string }>(query, variables);
    return result.schemaDiff ?? '{}';
  }

  async getSchemaChangeExecutionRecords(
    changesetId?: string,
    options: { version?: number; limit?: number; offset?: number } = {}
  ): Promise<SchemaChangeExecutionRecord[]> {
    const query = `
      query SchemaChangeExecutionRecords(
        $changeset_id: String
        $version: Int
        $limit: Int
        $offset: Int
      ) {
        schemaChangeExecutionRecords(
          changeset_id: $changeset_id
          version: $version
          limit: $limit
          offset: $offset
        ) {
          id
          operation_id
          sequence
          scope_kind
          scope_key
          target_kind
          target_name
          action_key
          impact
          requires_ddl
          retryable
          system_message
          project_message
          local_status
          remote_status
          status
          error
          attempt_count
          changeset_id
          schema_version_id
          created_at
        }
      }
    `;
    const variables: Record<string, unknown> = {};
    if (changesetId) {
      variables.changeset_id = changesetId;
    }
    if (options.version !== undefined) {
      variables.version = options.version;
    }
    if (options.limit !== undefined) {
      variables.limit = options.limit;
    }
    if (options.offset !== undefined) {
      variables.offset = options.offset;
    }
    const result = await this.execute<{ schemaChangeExecutionRecords: SchemaChangeExecutionRecord[] }>(
      query,
      variables
    );
    return result.schemaChangeExecutionRecords ?? [];
  }

  async duplicateModelData(
    modelName: string,
    id: string,
    reqOpts?: GraphQLRequestOptions
  ): Promise<{ id: string }> {
    const mutation = `
      mutation DuplicateModelData($_id: String, $model_name: String!) {
        duplicateModelData(_id: $_id, model_name: $model_name) {
          id
        }
      }
    `;

    const result = await this.execute<{ duplicateModelData: { id: string } }>(
      mutation,
      { _id: id, model_name: modelName },
      reqOpts
    );
    return result.duplicateModelData;
  }

  /**
   * Derive the engine REST base from the GraphQL endpoint by stripping the
   * `/system/graphql` (or `/secured/graphql`) suffix. Honors an explicit
   * `APITO_REST_ENDPOINT` override for Studio / non-standard path layouts.
   */
  restBaseUrl(): string {
    const override =
      typeof process !== 'undefined' ? process.env?.APITO_REST_ENDPOINT?.trim() : undefined;
    if (override) {
      return override.replace(/\/+$/, '');
    }
    return this.endpoint
      .replace(/\/system\/graphql\/?$/, '')
      .replace(/\/secured\/graphql\/?$/, '')
      .replace(/\/graphql\/?$/, '')
      .replace(/\/+$/, '');
  }

  /**
   * Public project GraphQL endpoint (`/secured/graphql`). Override with
   * `APITO_PUBLIC_GRAPHQL_ENDPOINT` when the system URL layout is non-standard.
   */
  publicGraphqlEndpoint(): string {
    const override =
      typeof process !== 'undefined'
        ? process.env?.APITO_PUBLIC_GRAPHQL_ENDPOINT?.trim()
        : undefined;
    if (override) return override.replace(/\/+$/, '');
    if (this.endpoint.includes('/secured/graphql')) {
      return this.endpoint.replace(/\/+$/, '');
    }
    return this.endpoint
      .replace(/\/system\/graphql\/?$/, '/secured/graphql')
      .replace(/\/+$/, '');
  }

  /**
   * Execute a query against **public** project GraphQL (not system).
   * Uses the same Bearer / project / tenant headers as system calls.
   * Does not fall back to system `getModelData` on auth failure.
   */
  async executePublicGraphQL<T = unknown>(
    query: string,
    variables?: Record<string, unknown>,
    reqOpts?: GraphQLRequestOptions
  ): Promise<T> {
    const endpoint = this.publicGraphqlEndpoint();
    const client = new GraphQLClient(endpoint, {
      headers: this.buildHeaders(reqOpts),
    });
    try {
      return await client.request<T>(query, variables);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Public GraphQL (${endpoint}): ${message}`);
    }
  }

  /**
   * GET `/system/access-tokens/me` — self-introspect the configured apt_ Bearer.
   * Never returns the raw secret.
   */
  async inspectAccessTokenMe(opts?: {
    operation?: string;
    projectId?: string;
    tenantId?: string;
  }): Promise<Record<string, unknown>> {
    const url = new URL(`${this.restBaseUrl()}/system/access-tokens/me`);
    if (opts?.operation?.trim()) {
      url.searchParams.set('operation', opts.operation.trim());
    }
    if (opts?.projectId?.trim()) {
      url.searchParams.set('project_id', opts.projectId.trim());
    }
    if (opts?.tenantId?.trim()) {
      url.searchParams.set('tenant_id', opts.tenantId.trim());
    }
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: this.buildHeaders({
        projectId: opts?.projectId,
        tenantId: opts?.tenantId,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const msg =
        typeof body.message === 'string'
          ? body.message
          : `HTTP ${res.status} from /system/access-tokens/me`;
      throw new Error(msg);
    }
    return body;
  }

  /**
   * Invoke a deployed function via the public REST callable endpoint
   * `POST {base}/function/{projectId}/{name}`. Sends `X-Fn-Hash` (the function's
   * `rest_api_secret_url_key`) and optional `X-Apito-Tenant-ID` for SaaS routing.
   * Runs the active (deployed) revision — not the draft.
   */
  async executeFunctionREST(args: {
    projectId: string;
    name: string;
    secret: string;
    payload?: unknown;
    /** @deprecated Live SaaS uses appUserToken claims; do not send as identity. */
    tenantId?: string;
    /** App end-user JWT sent as Authorization Bearer for SaaS live calls. */
    appUserToken?: string;
  }): Promise<{ status: number; ok: boolean; body: unknown }> {
    const url = `${this.restBaseUrl()}/function/${encodeURIComponent(
      args.projectId
    )}/${encodeURIComponent(args.name)}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Fn-Hash': args.secret,
    };
    const bearer = args.appUserToken?.trim();
    if (bearer) {
      headers['Authorization'] = `Bearer ${bearer}`;
    }
    // Intentionally omit X-Apito-Tenant-ID for live execute — tenant comes from JWT claims.

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(args.payload ?? {}),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`Function REST request failed (${url}): ${msg}`);
    }

    const text = await res.text();
    let body: unknown = text;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    return { status: res.status, ok: res.ok, body };
  }
}

