import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, monoFont } from '../theme/colors';
import { KeyValueEntry, KeyValueEntryType } from '../types/dispatch';

interface KeyValueEditorProps {
  title: string;
  description: string;
  entries: KeyValueEntry[];
  onChange: (next: KeyValueEntry[]) => void;
  error?: string;
}

const VALUE_TYPES: KeyValueEntryType[] = ['string', 'number', 'boolean', 'json'];

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function KeyValueEditor({
  title,
  description,
  entries,
  onChange,
  error,
}: KeyValueEditorProps) {
  const [rawMode, setRawMode] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [rawError, setRawError] = useState<string | null>(null);

  const addRow = () => {
    onChange([...entries, { id: makeId(), key: '', value: '', type: 'string' }]);
  };

  const updateRow = (id: string, patch: Partial<KeyValueEntry>) => {
    onChange(entries.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const removeRow = (id: string) => {
    onChange(entries.filter((row) => row.id !== id));
  };

  const toggleRawMode = () => {
    if (!rawMode) {
      const obj: Record<string, unknown> = {};
      for (const entry of entries) {
        if (!entry.key.trim()) continue;
        if (entry.type === 'number') {
          const n = Number(entry.value);
          obj[entry.key.trim()] = Number.isNaN(n) ? entry.value : n;
        } else if (entry.type === 'boolean') {
          obj[entry.key.trim()] = entry.value.trim().toLowerCase() === 'true';
        } else if (entry.type === 'json') {
          try {
            obj[entry.key.trim()] = JSON.parse(entry.value);
          } catch {
            obj[entry.key.trim()] = entry.value;
          }
        } else {
          obj[entry.key.trim()] = entry.value;
        }
      }
      setRawJson(JSON.stringify(obj, null, 2));
      setRawError(null);
      setRawMode(true);
    } else {
      setRawError(null);
      setRawMode(false);
    }
  };

  const applyRawJson = () => {
    try {
      const parsed = JSON.parse(rawJson || '{}');
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setRawError('Must be a valid JSON object (e.g. {"lead_id": "123"}).');
        return;
      }
      const nextEntries: KeyValueEntry[] = Object.entries(parsed).map(([k, v]) => {
        if (typeof v === 'number') {
          return { id: makeId(), key: k, value: String(v), type: 'number' };
        }
        if (typeof v === 'boolean') {
          return { id: makeId(), key: k, value: String(v), type: 'boolean' };
        }
        if (typeof v === 'object' && v !== null) {
          return { id: makeId(), key: k, value: JSON.stringify(v), type: 'json' };
        }
        return { id: makeId(), key: k, value: v == null ? '' : String(v), type: 'string' };
      });
      onChange(nextEntries);
      setRawError(null);
      setRawMode(false);
    } catch {
      setRawError('Invalid JSON syntax. Fix brackets/quotes and try again.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleRawMode}
            accessibilityRole="button"
            accessibilityLabel={`Toggle raw JSON editor for ${title}`}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              {rawMode ? 'Key-Value View' : 'Paste JSON'}
            </Text>
          </Pressable>
          {!rawMode ? (
            <Pressable
              onPress={addRow}
              accessibilityRole="button"
              accessibilityLabel={`Add key-value pair to ${title}`}
              style={styles.addButton}
            >
              <Text style={styles.addButtonText}>+ Add Pair</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {rawMode ? (
        <View style={styles.rawBox}>
          <TextInput
            value={rawJson}
            onChangeText={setRawJson}
            multiline
            placeholder='{"customer_name": "Alex", "priority": 1}'
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={`${title} raw JSON input`}
            style={styles.rawInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {rawError ? <Text style={styles.errorText}>{rawError}</Text> : null}
          <Pressable
            onPress={applyRawJson}
            accessibilityRole="button"
            accessibilityLabel={`Apply JSON to ${title}`}
            style={styles.applyButton}
          >
            <Text style={styles.applyButtonText}>Apply JSON to Rows</Text>
          </Pressable>
        </View>
      ) : entries.length === 0 ? (
        <Text style={styles.emptyText}>No entries added. Tap "+ Add Pair" to attach key-value data.</Text>
      ) : (
        <View style={styles.rows}>
          {entries.map((entry, idx) => (
            <View key={entry.id} style={styles.rowCard}>
              <View style={styles.rowInputs}>
                <TextInput
                  value={entry.key}
                  onChangeText={(text) => updateRow(entry.id, { key: text })}
                  placeholder="key"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel={`${title} row ${idx + 1} key`}
                  style={[styles.input, styles.keyInput]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TextInput
                  value={entry.value}
                  onChangeText={(text) => updateRow(entry.id, { value: text })}
                  placeholder={
                    entry.type === 'boolean'
                      ? 'true or false'
                      : entry.type === 'json'
                        ? '{"nested": true}'
                        : 'value'
                  }
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel={`${title} row ${idx + 1} value`}
                  style={[styles.input, styles.valueInput]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.rowFooter}>
                <View style={styles.typePills}>
                  {VALUE_TYPES.map((t) => {
                    const active = entry.type === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => updateRow(entry.id, { type: t })}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`${title} row ${idx + 1} type ${t}`}
                        style={[styles.typePill, active && styles.typePillActive]}
                      >
                        <Text style={[styles.typePillText, active && styles.typePillTextActive]}>
                          {t}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable
                  onPress={() => removeRow(entry.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove row ${idx + 1} from ${title}`}
                  style={styles.removeButton}
                >
                  <Text style={styles.removeButtonText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerText: {
    flex: 1,
    minWidth: 180,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addButtonText: {
    color: '#C7D2FE',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  rows: {
    gap: 8,
  },
  rowCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  rowInputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  input: {
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 7,
    color: colors.text,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: monoFont,
  },
  keyInput: {
    flex: 1,
    minWidth: 120,
  },
  valueInput: {
    flex: 2,
    minWidth: 160,
  },
  rowFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  typePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  typePillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  typePillText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  typePillTextActive: {
    color: '#C7D2FE',
  },
  removeButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  removeButtonText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  rawBox: {
    gap: 8,
  },
  rawInput: {
    backgroundColor: colors.codeBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.text,
    fontFamily: monoFont,
    fontSize: 12,
    minHeight: 110,
    padding: 10,
    textAlignVertical: 'top',
  },
  applyButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
});
