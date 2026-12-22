import React from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, monoFont } from '../theme/colors';
import {
  CallStatusTrigger,
  EmailPostCallActionState,
  ExtractedVariable,
  IncludedSection,
  WebhookPostCallActionState,
} from '../types/dispatch';
import {
  CALL_STATUS_TRIGGERS,
  INCLUDED_SECTIONS,
} from '../utils/dispatchValidation';

type ActionKind = 'email' | 'webhook';

interface BaseProps {
  kind: ActionKind;
  targetError?: string;
  variablesError?: string;
}

type PostCallActionCardProps =
  | (BaseProps & {
      kind: 'email';
      state: EmailPostCallActionState;
      onChange: (next: EmailPostCallActionState) => void;
    })
  | (BaseProps & {
      kind: 'webhook';
      state: WebhookPostCallActionState;
      onChange: (next: WebhookPostCallActionState) => void;
    });

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toggleItem<T extends string>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function PostCallActionCard(props: PostCallActionCardProps) {
  const { kind, state, targetError, variablesError } = props;
  const isEmail = kind === 'email';
  const title = isEmail ? 'Email Post-Call Action' : 'Webhook Post-Call Action';
  const fieldPath = isEmail ? '__post_call_actions.email' : '__post_call_actions.webhook';

  const updateShared = (
    patch: Partial<{
      enabled: boolean;
      include: IncludedSection[];
      extractedVariables: ExtractedVariable[];
      triggerCallStatuses: CallStatusTrigger[];
    }>
  ) => {
    if (props.kind === 'email') {
      props.onChange({ ...props.state, ...patch });
    } else {
      props.onChange({ ...props.state, ...patch });
    }
  };

  const addVariable = () => {
    updateShared({
      extractedVariables: [
        ...state.extractedVariables,
        { id: makeId(), key: '', prompt: '' },
      ],
    });
  };

  const updateVariable = (id: string, patch: Partial<ExtractedVariable>) => {
    updateShared({
      extractedVariables: state.extractedVariables.map((v) =>
        v.id === id ? { ...v, ...patch } : v
      ),
    });
  };

  const removeVariable = (id: string) => {
    updateShared({
      extractedVariables: state.extractedVariables.filter((v) => v.id !== id),
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.codePath}>{fieldPath}</Text>
        </View>
        <View style={styles.switchWrap}>
          <Text style={styles.switchLabel}>{state.enabled ? 'Enabled' : 'Disabled'}</Text>
          <Switch
            value={state.enabled}
            onValueChange={(enabled) => updateShared({ enabled })}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
            accessibilityLabel={`Enable ${title}`}
          />
        </View>
      </View>

      {state.enabled ? (
        <View style={styles.body}>
          {props.kind === 'email' ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Recipients (comma or space separated)</Text>
              <TextInput
                value={props.state.recipientsText}
                onChangeText={(recipientsText) =>
                  props.onChange({ ...props.state, recipientsText })
                }
                placeholder="sales@company.com, ops@company.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Email recipients"
                style={[styles.input, targetError ? styles.inputError : null]}
              />
              {targetError ? <Text style={styles.errorText}>{targetError}</Text> : null}
            </View>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Webhook URL</Text>
              <TextInput
                value={props.state.url}
                onChangeText={(url) => props.onChange({ ...props.state, url })}
                placeholder="https://hooks.example.com/omnidim/post-call"
                placeholderTextColor={colors.textMuted}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Webhook URL"
                style={[styles.input, targetError ? styles.inputError : null]}
              />
              {targetError ? <Text style={styles.errorText}>{targetError}</Text> : null}
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Included Sections</Text>
            <View style={styles.pillWrap}>
              {INCLUDED_SECTIONS.map((sec) => {
                const selected = state.include.includes(sec.value);
                return (
                  <Pressable
                    key={sec.value}
                    onPress={() =>
                      updateShared({ include: toggleItem(state.include, sec.value) })
                    }
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`${title} include ${sec.label}`}
                    style={[styles.pill, selected && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, selected && styles.pillTextActive]}>
                      {sec.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Trigger Call Statuses</Text>
            <View style={styles.pillWrap}>
              {CALL_STATUS_TRIGGERS.map((status) => {
                const selected = state.triggerCallStatuses.includes(status.value);
                return (
                  <Pressable
                    key={status.value}
                    onPress={() =>
                      updateShared({
                        triggerCallStatuses: toggleItem(
                          state.triggerCallStatuses,
                          status.value
                        ),
                      })
                    }
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`${title} trigger on ${status.label}`}
                    style={[styles.pill, selected && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, selected && styles.pillTextActive]}>
                      {status.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.varHeader}>
              <Text style={styles.label}>Extracted Variables (key & prompt)</Text>
              <Pressable
                onPress={addVariable}
                accessibilityRole="button"
                accessibilityLabel={`Add extracted variable to ${title}`}
                style={styles.addVarButton}
              >
                <Text style={styles.addVarText}>+ Add Variable</Text>
              </Pressable>
            </View>

            {state.extractedVariables.length === 0 ? (
              <Text style={styles.mutedText}>
                No custom extracted variables configured.
              </Text>
            ) : (
              <View style={styles.varList}>
                {state.extractedVariables.map((item, idx) => (
                  <View key={item.id} style={styles.varCard}>
                    <TextInput
                      value={item.key}
                      onChangeText={(key) => updateVariable(item.id, { key })}
                      placeholder="variable_key (e.g. budget_confirmed)"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      accessibilityLabel={`${title} variable ${idx + 1} key`}
                      style={[styles.input, styles.monoInput]}
                    />
                    <TextInput
                      value={item.prompt}
                      onChangeText={(prompt) => updateVariable(item.id, { prompt })}
                      placeholder="Extraction prompt (e.g. Did the caller confirm their budget?)"
                      placeholderTextColor={colors.textMuted}
                      multiline
                      accessibilityLabel={`${title} variable ${idx + 1} prompt`}
                      style={[styles.input, styles.promptInput]}
                    />
                    <Pressable
                      onPress={() => removeVariable(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove extracted variable ${idx + 1}`}
                      style={styles.removeVarBtn}
                    >
                      <Text style={styles.removeVarText}>Remove Variable</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
            {variablesError ? <Text style={styles.errorText}>{variablesError}</Text> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  codePath: {
    color: colors.textMuted,
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 2,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.text,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  monoInput: {
    fontFamily: monoFont,
  },
  promptInput: {
    minHeight: 54,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.danger,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pillText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  pillTextActive: {
    color: '#E0E7FF',
    fontWeight: '700',
  },
  varHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  addVarButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addVarText: {
    color: '#C7D2FE',
    fontSize: 12,
    fontWeight: '700',
  },
  mutedText: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  varList: {
    gap: 8,
  },
  varCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  removeVarBtn: {
    alignSelf: 'flex-end',
  },
  removeVarText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
});
