export type IncludedSection =
  | 'summary'
  | 'fullConversation'
  | 'sentiment'
  | 'extracted_variables';

export type CallStatusTrigger =
  | 'completed'
  | 'voicemail_detected'
  | 'no-answer'
  | 'busy'
  | 'failed'
  | 'canceled';

export type KeyValueEntryType = 'string' | 'number' | 'boolean' | 'json';

export interface KeyValueEntry {
  id: string;
  key: string;
  value: string;
  type: KeyValueEntryType;
}

export interface ExtractedVariable {
  id: string;
  key: string;
  prompt: string;
}

export interface EmailPostCallActionState {
  enabled: boolean;
  recipientsText: string;
  include: IncludedSection[];
  extractedVariables: ExtractedVariable[];
  triggerCallStatuses: CallStatusTrigger[];
}

export interface WebhookPostCallActionState {
  enabled: boolean;
  url: string;
  include: IncludedSection[];
  extractedVariables: ExtractedVariable[];
  triggerCallStatuses: CallStatusTrigger[];
}

export type LanguagesFormat = 'array' | 'pipe';

export interface DispatchFormState {
  agentId: string;
  toNumber: string;
  userId: string;
  fromNumberId: string;
  callContextEntries: KeyValueEntry[];
  metadataEntries: KeyValueEntry[];
  languagesText: string;
  languagesFormat: LanguagesFormat;
  emailAction: EmailPostCallActionState;
  webhookAction: WebhookPostCallActionState;
}

export interface PostCallActionPayload {
  enabled: boolean;
  recipients?: string[];
  url?: string;
  include?: IncludedSection[];
  extracted_variables?: Array<{ key: string; prompt: string }>;
  trigger_call_statuses?: CallStatusTrigger[];
}

export interface DispatchCallPayload {
  agent_id: number;
  to_number: string;
  user_id?: number;
  from_number_id?: number;
  call_context?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  __languages?: string[] | string;
  __post_call_actions?: {
    email?: PostCallActionPayload;
    webhook?: PostCallActionPayload;
  };
}

export interface DispatchCallResponse {
  success?: boolean;
  status?: string;
  requestId?: number | string;
  custom_variables_count?: number;
  languages_applied?: string[];
  languages_ignored?: string[];
  post_call_actions_applied?: string[];
  post_call_actions_ignored?: string[];
  error?: string;
  message?: string;
  validationErrors?: string[];
  [key: string]: unknown;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  payload: DispatchCallPayload | null;
}
