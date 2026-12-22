import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, monoFont } from '../theme/colors';
import { DispatchCallResponse } from '../types/dispatch';

interface ResponseSummaryProps {
  response: DispatchCallResponse | null;
  httpStatus: number | null;
  networkError: string | null;
}

function formatList(items?: string[]): string {
  if (!items || items.length === 0) return 'None';
  return items.join(', ');
}

export function ResponseSummary({
  response,
  httpStatus,
  networkError,
}: ResponseSummaryProps) {
  if (networkError) {
    return (
      <View style={[styles.banner, styles.bannerError]} accessibilityRole="alert">
        <Text style={styles.bannerTitle}>Request Failed</Text>
        <Text style={styles.bannerText}>{networkError}</Text>
      </View>
    );
  }

  if (!response) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>Awaiting Dispatch</Text>
        <Text style={styles.emptyText}>
          Fill out the required fields and submit to inspect the OmniDimension `/calls/dispatch`
          response metrics here.
        </Text>
      </View>
    );
  }

  const isSuccess = response.success === true && (httpStatus === null || httpStatus < 400);
  const apiErrorMessage =
    response.error ||
    response.message ||
    (Array.isArray(response.validationErrors) ? response.validationErrors.join(' ') : null);

  return (
    <View style={styles.container}>
      {!isSuccess && apiErrorMessage ? (
        <View style={[styles.banner, styles.bannerError]} accessibilityRole="alert">
          <Text style={styles.bannerTitle}>
            API Error {httpStatus ? `(HTTP ${httpStatus})` : ''}
          </Text>
          <Text style={styles.bannerText}>{apiErrorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.grid}>
        <MetricTile
          label="success"
          value={response.success !== undefined ? String(response.success) : '—'}
          tone={response.success ? 'success' : 'danger'}
        />
        <MetricTile
          label="status"
          value={response.status ? String(response.status) : '—'}
          tone={isSuccess ? 'neutral' : 'danger'}
        />
        <MetricTile
          label="requestId"
          value={response.requestId !== undefined ? String(response.requestId) : '—'}
        />
        <MetricTile
          label="custom_variables_count"
          value={
            response.custom_variables_count !== undefined
              ? String(response.custom_variables_count)
              : '—'
          }
        />
      </View>

      <View style={styles.listsCard}>
        <ListRow label="languages_applied" value={formatList(response.languages_applied)} />
        <ListRow label="languages_ignored" value={formatList(response.languages_ignored)} />
        <ListRow
          label="post_call_actions_applied"
          value={formatList(response.post_call_actions_applied)}
        />
        <ListRow
          label="post_call_actions_ignored"
          value={formatList(response.post_call_actions_ignored)}
        />
      </View>
    </View>
  );
}

function MetricTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'success' | 'danger';
}) {
  const valueColor =
    tone === 'success'
      ? colors.success
      : tone === 'danger'
        ? colors.danger
        : colors.text;

  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text selectable style={[styles.tileValue, { color: valueColor }]}>
        {value}
      </Text>
    </View>
  );
}

function ListRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.listRow}>
      <Text style={styles.listLabel}>{label}</Text>
      <Text selectable style={styles.listValue}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  banner: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  bannerError: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  bannerTitle: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '700',
  },
  bannerText: {
    color: '#FECACA',
    fontSize: 13,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    flexGrow: 1,
    minWidth: 130,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  tileLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontFamily: monoFont,
  },
  tileValue: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: monoFont,
  },
  listsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 6,
  },
  listLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: monoFont,
  },
  listValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
