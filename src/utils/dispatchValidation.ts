import {
  CallStatusTrigger,
  DispatchCallPayload,
  DispatchFormState,
  ExtractedVariable,
  IncludedSection,
  KeyValueEntry,
  PostCallActionPayload,
  ValidationResult,
} from '../types/dispatch';

export const INCLUDED_SECTIONS: Array<{ value: IncludedSection; label: string }> = [
  { value: 'summary', label: 'Summary' },
  { value: 'fullConversation', label: 'Full Conversation' },
  { value: 'sentiment', label: 'Sentiment' },
  { value: 'extracted_variables', label: 'Extracted Variables' },
];

export const CALL_STATUS_TRIGGERS: Array<{ value: CallStatusTrigger; label: string }> = [
  { value: 'completed', label: 'Completed' },
  { value: 'voicemail_detected', label: 'Voicemail Detected' },
  { value: 'no-answer', label: 'No Answer' },
  { value: 'busy', label: 'Busy' },
  { value: 'failed', label: 'Failed' },
  { value: 'canceled', label: 'Canceled' },
];

const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createInitialFormState(): DispatchFormState {
  return {
    agentId: '',
    toNumber: '',
    userId: '',
    fromNumberId: '',
    callContextEntries: [],
    metadataEntries: [],
    languagesText: '',
    languagesFormat: 'array',
    emailAction: {
      enabled: false,
      recipientsText: '',
      include: ['summary', 'extracted_variables'],
      extractedVariables: [],
      triggerCallStatuses: ['completed', 'voicemail_detected'],
    },
    webhookAction: {
      enabled: false,
      url: '',
      include: ['summary', 'fullConversation', 'sentiment', 'extracted_variables'],
      extractedVariables: [],
      triggerCallStatuses: ['completed', 'voicemail_detected'],
    },
  };
}

function parsePositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

export function parseKeyValueEntries(
  entries: KeyValueEntry[],
  fieldPrefix: string,
  errors: Record<string, string>
): Record<string, unknown> | undefined {
  const nonEmpty = entries.filter((e) => e.key.trim().length > 0 || e.value.trim().length > 0);
  if (nonEmpty.length === 0) return undefined;

  const result: Record<string, unknown> = {};
  for (let i = 0; i < nonEmpty.length; i += 1) {
    const entry = nonEmpty[i];
    const key = entry.key.trim();
    if (!key) {
      errors[fieldPrefix] = `Row ${i + 1} in ${fieldPrefix} is missing a key name.`;
      continue;
    }

    if (entry.type === 'number') {
      const num = Number(entry.value.trim());
      if (!entry.value.trim() || Number.isNaN(num)) {
        errors[fieldPrefix] = `Key "${key}" in ${fieldPrefix} must be a valid number.`;
        continue;
      }
      result[key] = num;
    } else if (entry.type === 'boolean') {
      const lower = entry.value.trim().toLowerCase();
      if (lower !== 'true' && lower !== 'false') {
        errors[fieldPrefix] = `Key "${key}" in ${fieldPrefix} must be "true" or "false".`;
        continue;
      }
      result[key] = lower === 'true';
    } else if (entry.type === 'json') {
      try {
        result[key] = JSON.parse(entry.value);
      } catch {
        errors[fieldPrefix] = `Key "${key}" in ${fieldPrefix} contains invalid JSON.`;
      }
    } else {
      result[key] = entry.value;
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

function buildExtractedVariables(
  vars: ExtractedVariable[],
  errorKey: string,
  errors: Record<string, string>
): Array<{ key: string; prompt: string }> | undefined {
  const active = vars.filter((v) => v.key.trim().length > 0 || v.prompt.trim().length > 0);
  if (active.length === 0) return undefined;

  const validVars: Array<{ key: string; prompt: string }> = [];
  for (let i = 0; i < active.length; i += 1) {
    const item = active[i];
    if (!item.key.trim() || !item.prompt.trim()) {
      errors[errorKey] = `Extracted variable #${i + 1} requires both a key and a prompt.`;
      continue;
    }
    validVars.push({ key: item.key.trim(), prompt: item.prompt.trim() });
  }
  return validVars.length > 0 ? validVars : undefined;
}

export function buildAndValidateDispatchPayload(state: DispatchFormState): ValidationResult {
  const errors: Record<string, string> = {};

  const agentId = parsePositiveInt(state.agentId);
  if (agentId === null) {
    errors.agentId = 'Agent ID is required and must be a positive integer.';
  }

  const normalizedPhone = state.toNumber.trim().replace(/[\s()-]/g, '');
  if (!PHONE_E164_REGEX.test(normalizedPhone)) {
    errors.toNumber =
      'Destination number must start with "+" and include a country code (e.g. +15551234567).';
  }

  let userId: number | undefined;
  if (state.userId.trim()) {
    const parsed = parsePositiveInt(state.userId);
    if (parsed === null) {
      errors.userId = 'User ID must be a positive integer (reseller accounts only).';
    } else {
      userId = parsed;
    }
  }

  let fromNumberId: number | undefined;
  if (state.fromNumberId.trim()) {
    const parsed = parsePositiveInt(state.fromNumberId);
    if (parsed === null) {
      errors.fromNumberId = 'From Number ID must be a positive integer.';
    } else {
      fromNumberId = parsed;
    }
  }

  const callContext = parseKeyValueEntries(state.callContextEntries, 'call_context', errors);
  const metadata = parseKeyValueEntries(state.metadataEntries, 'metadata', errors);

  let languages: string[] | string | undefined;
  if (state.languagesText.trim()) {
    const items = state.languagesText
      .split(/[,|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length > 0) {
      languages = state.languagesFormat === 'pipe' ? items.join('|') : items;
    }
  }

  let emailPayload: PostCallActionPayload | undefined;
  if (state.emailAction.enabled) {
    const recipients = state.emailAction.recipientsText
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (recipients.length === 0) {
      errors.emailRecipients = 'Enter at least one recipient email address when Email action is enabled.';
    } else {
      const invalidEmail = recipients.find((email) => !EMAIL_REGEX.test(email));
      if (invalidEmail) {
        errors.emailRecipients = `Invalid email address: "${invalidEmail}".`;
      }
    }

    const extracted = buildExtractedVariables(
      state.emailAction.extractedVariables,
      'emailVariables',
      errors
    );

    emailPayload = {
      enabled: true,
      recipients,
      ...(state.emailAction.include.length > 0 ? { include: state.emailAction.include } : {}),
      ...(extracted ? { extracted_variables: extracted } : {}),
      ...(state.emailAction.triggerCallStatuses.length > 0
        ? { trigger_call_statuses: state.emailAction.triggerCallStatuses }
        : {}),
    };
  }

  let webhookPayload: PostCallActionPayload | undefined;
  if (state.webhookAction.enabled) {
    const url = state.webhookAction.url.trim();
    if (!/^https?:\/\/.+/i.test(url)) {
      errors.webhookUrl = 'Enter a valid http:// or https:// webhook URL when Webhook action is enabled.';
    }

    const extracted = buildExtractedVariables(
      state.webhookAction.extractedVariables,
      'webhookVariables',
      errors
    );

    webhookPayload = {
      enabled: true,
      url,
      ...(state.webhookAction.include.length > 0 ? { include: state.webhookAction.include } : {}),
      ...(extracted ? { extracted_variables: extracted } : {}),
      ...(state.webhookAction.triggerCallStatuses.length > 0
        ? { trigger_call_statuses: state.webhookAction.triggerCallStatuses }
        : {}),
    };
  }

  const payload: DispatchCallPayload | null =
    agentId !== null
      ? {
          agent_id: agentId,
          to_number: normalizedPhone,
          ...(userId !== undefined ? { user_id: userId } : {}),
          ...(fromNumberId !== undefined ? { from_number_id: fromNumberId } : {}),
          ...(callContext ? { call_context: callContext } : {}),
          ...(metadata ? { metadata } : {}),
          ...(languages !== undefined ? { __languages: languages } : {}),
          ...(emailPayload || webhookPayload
            ? {
                __post_call_actions: {
                  ...(emailPayload ? { email: emailPayload } : {}),
                  ...(webhookPayload ? { webhook: webhookPayload } : {}),
                },
              }
            : {}),
        }
      : null;

  return {
    valid: Object.keys(errors).length === 0 && payload !== null,
    errors,
    payload,
  };
}
