import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { colors, monoFont } from '../theme/colors';

interface JsonPanelProps {
  title: string;
  subtitle?: string;
  data: unknown;
  emptyText?: string;
  badgeText?: string;
  badgeTone?: 'neutral' | 'success' | 'danger';
}

export function JsonPanel({
  title,
  subtitle,
  data,
  emptyText = 'No data yet.',
  badgeText,
  badgeTone = 'neutral',
}: JsonPanelProps) {
  const [copied, setCopied] = useState(false);

  const formatted =
    data === null || data === undefined ? '' : JSON.stringify(data, null, 2);

  const handleCopy = async () => {
    if (!formatted) return;
    await Clipboard.setStringAsync(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const badgeStyle =
    badgeTone === 'success'
      ? styles.badgeSuccess
      : badgeTone === 'danger'
        ? styles.badgeDanger
        : styles.badgeNeutral;

  const badgeTextStyle =
    badgeTone === 'success'
      ? styles.badgeTextSuccess
      : badgeTone === 'danger'
        ? styles.badgeTextDanger
        : styles.badgeTextNeutral;

  return (
    <View style={styles.container} accessibilityLabel={title}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {badgeText ? (
            <View style={[styles.badge, badgeStyle]}>
              <Text style={[styles.badgeText, badgeTextStyle]}>{badgeText}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={handleCopy}
          disabled={!formatted}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${title} JSON`}
          accessibilityState={{ disabled: !formatted }}
          style={({ pressed }) => [
            styles.copyButton,
            !formatted && styles.copyButtonDisabled,
            pressed && formatted && styles.copyButtonPressed,
          ]}
        >
          <Text style={styles.copyButtonText}>{copied ? 'Copied' : 'Copy JSON'}</Text>
        </Pressable>
      </View>

      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      <ScrollView
        horizontal
        style={styles.codeScroll}
        contentContainerStyle={styles.codeContent}
      >
        <Text selectable style={styles.codeText}>
          {formatted || emptyText}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  title: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeNeutral: {
    backgroundColor: colors.primarySoft,
  },
  badgeSuccess: {
    backgroundColor: colors.successSoft,
  },
  badgeDanger: {
    backgroundColor: colors.dangerSoft,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextNeutral: {
    color: '#A5B4FC',
  },
  badgeTextSuccess: {
    color: colors.success,
  },
  badgeTextDanger: {
    color: colors.danger,
  },
  copyButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  copyButtonPressed: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  copyButtonDisabled: {
    opacity: 0.45,
  },
  copyButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  codeScroll: {
    backgroundColor: colors.codeBg,
    maxHeight: 280,
  },
  codeContent: {
    padding: 14,
  },
  codeText: {
    fontFamily: monoFont,
    fontSize: 12,
    lineHeight: 18,
    color: '#CBD5E1',
  },
});
