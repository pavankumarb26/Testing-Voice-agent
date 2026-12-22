import { Platform } from 'react-native';

export const colors = {
  bg: '#090D16',
  surface: '#111827',
  surfaceElevated: '#182235',
  surfaceMuted: '#0D1320',
  border: '#263248',
  borderFocus: '#6366F1',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  primary: '#6366F1',
  primaryHover: '#4F46E5',
  primarySoft: 'rgba(99, 102, 241, 0.16)',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  codeBg: '#070B12',
};

export const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  default: 'monospace',
});
