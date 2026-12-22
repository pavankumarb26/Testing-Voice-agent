import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { JsonPanel } from '../components/JsonPanel';
import { KeyValueEditor } from '../components/KeyValueEditor';
import { PostCallActionCard } from '../components/PostCallActionCard';
import { ResponseSummary } from '../components/ResponseSummary';
import { dispatchCall, fetchProxyHealth, ProxyHealthResponse } from '../services/dispatchApi';
import { colors, monoFont } from '../theme/colors';
import { DispatchCallResponse, DispatchFormState } from '../types/dispatch';
import {
  buildAndValidateDispatchPayload,
  createInitialFormState,
} from '../utils/dispatchValidation';

export function DispatchCallScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 960;

  const [form, setForm] = useState<DispatchFormState>(() => createInitialFormState());
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [proxyHealth, setProxyHealth] = useState<ProxyHealthResponse | null>(null);
  const [healthChecked, setHealthChecked] = useState(false);

  const [responseData, setResponseData] = useState<DispatchCallResponse | null>(null);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchProxyHealth().then((health) => {
      if (mounted) {
        setProxyHealth(health);
        setHealthChecked(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const validation = useMemo(() => buildAndValidateDispatchPayload(form), [form]);
  const visibleErrors = submittedOnce ? validation.errors : {};

  const handleDispatch = async () => {
    setSubmittedOnce(true);
    setNetworkError(null);

    if (!validation.valid || !validation.payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await dispatchCall(validation.payload);
      setHttpStatus(result.httpStatus);
      setResponseData(result.data);
    } catch (error) {
      setHttpStatus(null);
      setResponseData(null);
      setNetworkError(
        error instanceof Error
          ? error.message
          : 'Could not reach the local API proxy server.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(createInitialFormState());
    setSubmittedOnce(false);
    setResponseData(null);
    setHttpStatus(null);
    setNetworkError(null);
  };

  const statusTone = !healthChecked
    ? 'neutral'
    : !proxyHealth
      ? 'danger'
      : proxyHealth.keyConfigured
        ? 'success'
        : 'warning';

  const statusText = !healthChecked
    ? 'Checking API proxy...'
    : !proxyHealth
      ? 'Proxy Offline (start server)'
      : proxyHealth.keyConfigured
        ? 'Proxy Connected • Key Loaded'
        : 'Proxy Connected • Missing .env Key';

  const responseBadge =
    httpStatus !== null ? `HTTP ${httpStatus}` : networkError ? 'Network Error' : undefined;

  const responseBadgeTone =
    httpStatus !== null && httpStatus < 400 && responseData?.success !== false
      ? 'success'
      : httpStatus !== null || networkError
        ? 'danger'
        : 'neutral';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          {/* Top Header */}
          <View style={styles.headerCard}>
            <View style={styles.headerTop}>
              <View style={styles.headerTitleBlock}>
                <View style={styles.endpointRow}>
                  <View style={styles.methodPill}>
                    <Text style={styles.methodText}>POST</Text>
                  </View>
                  <Text style={styles.endpointText}>/calls/dispatch</Text>
                </View>
                <Text style={styles.pageTitle} accessibilityRole="header">
                  OmniDimension Dispatch Call
                </Text>
                <Text style={styles.pageSubtitle}>
                  Trigger outbound voice AI calls via your secure server-side API proxy.
                </Text>
              </View>

              <View
                style={[
                  styles.healthPill,
                  statusTone === 'success' && styles.healthSuccess,
                  statusTone === 'warning' && styles.healthWarning,
                  statusTone === 'danger' && styles.healthDanger,
                ]}
              >
                <Text
                  style={[
                    styles.healthText,
                    statusTone === 'success' && styles.healthTextSuccess,
                    statusTone === 'warning' && styles.healthTextWarning,
                    statusTone === 'danger' && styles.healthTextDanger,
                  ]}
                >
                  {statusText}
                </Text>
              </View>
            </View>
          </View>

          {/* Main Responsive Grid */}
          <View style={[styles.columns, isWide && styles.columnsWide]}>
            {/* Left Column: Dispatch Form */}
            <View style={[styles.formColumn, isWide && styles.formColumnWide]}>
              {/* Required Fields */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Required Parameters</Text>

                <View style={styles.fieldRow}>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>
                      agent_id <Text style={styles.required}>*</Text>
                    </Text>
                    <TextInput
                      value={form.agentId}
                      onChangeText={(agentId) => setForm((prev) => ({ ...prev, agentId }))}
                      placeholder="158910"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      accessibilityLabel="Agent ID (required integer)"
                      style={[styles.input, visibleErrors.agentId ? styles.inputError : null]}
                    />
                    {visibleErrors.agentId ? (
                      <Text style={styles.errorText}>{visibleErrors.agentId}</Text>
                    ) : null}
                  </View>

                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>
                      to_number <Text style={styles.required}>*</Text>
                    </Text>
                    <TextInput
                      value={form.toNumber}
                      onChangeText={(toNumber) => setForm((prev) => ({ ...prev, toNumber }))}
                      placeholder="+15551234567"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="phone-pad"
                      autoCapitalize="none"
                      accessibilityLabel="Destination phone number with leading plus and country code"
                      style={[styles.input, visibleErrors.toNumber ? styles.inputError : null]}
                    />
                    {visibleErrors.toNumber ? (
                      <Text style={styles.errorText}>{visibleErrors.toNumber}</Text>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Optional Routing & Language Fields */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Optional Routing & Languages</Text>

                <View style={styles.fieldRow}>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>user_id (reseller accounts only)</Text>
                    <TextInput
                      value={form.userId}
                      onChangeText={(userId) => setForm((prev) => ({ ...prev, userId }))}
                      placeholder="Optional integer"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      accessibilityLabel="User ID for reseller accounts"
                      style={[styles.input, visibleErrors.userId ? styles.inputError : null]}
                    />
                    {visibleErrors.userId ? (
                      <Text style={styles.errorText}>{visibleErrors.userId}</Text>
                    ) : null}
                  </View>

                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>from_number_id</Text>
                    <TextInput
                      value={form.fromNumberId}
                      onChangeText={(fromNumberId) =>
                        setForm((prev) => ({ ...prev, fromNumberId }))
                      }
                      placeholder="Optional integer"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      accessibilityLabel="From Number ID"
                      style={[
                        styles.input,
                        visibleErrors.fromNumberId ? styles.inputError : null,
                      ]}
                    />
                    {visibleErrors.fromNumberId ? (
                      <Text style={styles.errorText}>{visibleErrors.fromNumberId}</Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <View style={styles.langHeader}>
                    <Text style={styles.label}>__languages</Text>
                    <View style={styles.formatToggle}>
                      <Pressable
                        onPress={() =>
                          setForm((prev) => ({ ...prev, languagesFormat: 'array' }))
                        }
                        accessibilityRole="radio"
                        accessibilityState={{ selected: form.languagesFormat === 'array' }}
                        style={[
                          styles.formatPill,
                          form.languagesFormat === 'array' && styles.formatPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.formatPillText,
                            form.languagesFormat === 'array' && styles.formatPillTextActive,
                          ]}
                        >
                          Array
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setForm((prev) => ({ ...prev, languagesFormat: 'pipe' }))
                        }
                        accessibilityRole="radio"
                        accessibilityState={{ selected: form.languagesFormat === 'pipe' }}
                        style={[
                          styles.formatPill,
                          form.languagesFormat === 'pipe' && styles.formatPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.formatPillText,
                            form.languagesFormat === 'pipe' && styles.formatPillTextActive,
                          ]}
                        >
                          Pipe String
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                  <TextInput
                    value={form.languagesText}
                    onChangeText={(languagesText) =>
                      setForm((prev) => ({ ...prev, languagesText }))
                    }
                    placeholder="en, es  or  en|es|fr"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Languages list, comma or pipe separated"
                    style={styles.input}
                  />
                </View>
              </View>

              {/* Dynamic Key-Value JSON Editors */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Context & Tracking Metadata</Text>
                <KeyValueEditor
                  title="call_context"
                  description="Dynamic key-value context passed to the voice agent during the call."
                  entries={form.callContextEntries}
                  onChange={(callContextEntries) =>
                    setForm((prev) => ({ ...prev, callContextEntries }))
                  }
                  error={visibleErrors.call_context}
                />
                <KeyValueEditor
                  title="metadata"
                  description="Internal tracking key-value pairs echoed back in post-call webhooks."
                  entries={form.metadataEntries}
                  onChange={(metadataEntries) =>
                    setForm((prev) => ({ ...prev, metadataEntries }))
                  }
                  error={visibleErrors.metadata}
                />
              </View>

              {/* Post-Call Actions */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Post-Call Action Overrides</Text>
                <PostCallActionCard
                  kind="email"
                  state={form.emailAction}
                  onChange={(emailAction) => setForm((prev) => ({ ...prev, emailAction }))}
                  targetError={visibleErrors.emailRecipients}
                  variablesError={visibleErrors.emailVariables}
                />
                <PostCallActionCard
                  kind="webhook"
                  state={form.webhookAction}
                  onChange={(webhookAction) =>
                    setForm((prev) => ({ ...prev, webhookAction }))
                  }
                  targetError={visibleErrors.webhookUrl}
                  variablesError={visibleErrors.webhookVariables}
                />
              </View>

              {/* Validation Alert & Submit Bar */}
              {submittedOnce && !validation.valid ? (
                <View style={styles.validationBanner} accessibilityRole="alert">
                  <Text style={styles.validationTitle}>
                    Please fix the highlighted fields before dispatching:
                  </Text>
                  {Object.values(validation.errors).map((msg, i) => (
                    <Text key={i} style={styles.validationItem}>
                      • {msg}
                    </Text>
                  ))}
                </View>
              ) : null}

              <View style={styles.actionBar}>
                <Pressable
                  onPress={handleDispatch}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Dispatch Call"
                  accessibilityState={{ busy: isSubmitting }}
                  style={({ pressed }) => [
                    styles.submitButton,
                    pressed && !isSubmitting && styles.submitButtonPressed,
                    isSubmitting && styles.submitButtonDisabled,
                  ]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : null}
                  <Text style={styles.submitButtonText}>
                    {isSubmitting ? 'Dispatching Call...' : 'Dispatch Call'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleReset}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Reset Form"
                  style={styles.resetButton}
                >
                  <Text style={styles.resetButtonText}>Reset</Text>
                </Pressable>
              </View>
            </View>

            {/* Right Column: Live Request & Response Panels */}
            <View style={[styles.inspectorColumn, isWide && styles.inspectorColumnWide]}>
              <JsonPanel
                title="Request Payload"
                subtitle="Live JSON sent to POST /api/calls/dispatch"
                data={validation.payload}
                emptyText="Enter a valid agent_id to preview the request JSON."
                badgeText={validation.valid ? 'Valid' : 'Incomplete'}
                badgeTone={validation.valid ? 'success' : 'neutral'}
              />

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Dispatch Response</Text>
                <ResponseSummary
                  response={responseData}
                  httpStatus={httpStatus}
                  networkError={networkError}
                />
              </View>

              <JsonPanel
                title="Response Payload"
                subtitle="Raw JSON returned from OmniDimension"
                data={responseData}
                emptyText="Submit a dispatch request to inspect the response JSON."
                badgeText={responseBadge}
                badgeTone={responseBadgeTone}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1, backgroundColor: colors.bg },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 1320,
    gap: 16,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 18,
  },
  headerTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerTitleBlock: {
    flex: 1,
    minWidth: 240,
    gap: 6,
  },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodPill: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  methodText: {
    color: '#A5B4FC',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: monoFont,
  },
  endpointText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '600',
  },
  pageTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  healthPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
  },
  healthSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  healthWarning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
  healthDanger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  healthText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  healthTextSuccess: { color: '#6EE7B7' },
  healthTextWarning: { color: '#FCD34D' },
  healthTextDanger: { color: '#FCA5A5' },
  columns: {
    flexDirection: 'column',
    gap: 16,
  },
  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  formColumn: {
    gap: 16,
  },
  formColumnWide: {
    flex: 1.25,
  },
  inspectorColumn: {
    gap: 16,
  },
  inspectorColumnWide: {
    flex: 0.95,
  },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  fieldRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  fieldHalf: {
    flex: 1,
    minWidth: 200,
    gap: 6,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: monoFont,
  },
  required: {
    color: colors.danger,
  },
  input: {
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: monoFont,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
  langHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  formatToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  formatPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  formatPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  formatPillText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  formatPillTextActive: {
    color: '#C7D2FE',
  },
  validationBanner: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  validationTitle: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '700',
  },
  validationItem: {
    color: '#FECACA',
    fontSize: 12,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  submitButtonPressed: {
    backgroundColor: colors.primaryHover,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resetButton: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  resetButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
