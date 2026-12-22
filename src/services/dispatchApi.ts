import { Platform } from 'react-native';
import { DispatchCallPayload, DispatchCallResponse } from '../types/dispatch';

export interface ProxyHealthResponse {
  ok: boolean;
  keyConfigured: boolean;
  baseUrl: string;
}

export interface DispatchApiResult {
  httpStatus: number;
  ok: boolean;
  data: DispatchCallResponse;
}

/**
 * Resolves the server-side proxy base URL.
 * On web, defaults to relative same-origin if served by the proxy, or EXPO_PUBLIC_API_URL.
 * On iOS/Android, uses EXPO_PUBLIC_API_URL (defaulting to http://localhost:3001).
 */
export function getProxyBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    // When running via Expo dev server (port 8081), point to the local proxy on 3001.
    if (window.location.port === '8081') {
      return `${window.location.protocol}//${window.location.hostname}:3001`;
    }
    return '';
  }
  return 'http://localhost:3001';
}

export async function fetchProxyHealth(): Promise<ProxyHealthResponse | null> {
  try {
    const base = getProxyBaseUrl();
    const res = await fetch(`${base}/api/health`);
    if (!res.ok) return null;
    return (await res.json()) as ProxyHealthResponse;
  } catch {
    return null;
  }
}

export async function dispatchCall(payload: DispatchCallPayload): Promise<DispatchApiResult> {
  const base = getProxyBaseUrl();
  const response = await fetch(`${base}/api/calls/dispatch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  let data: DispatchCallResponse;
  try {
    data = (await response.json()) as DispatchCallResponse;
  } catch {
    data = {
      success: false,
      error: `Proxy returned HTTP ${response.status} with an empty or non-JSON body.`,
    };
  }

  return {
    httpStatus: response.status,
    ok: response.ok && data.success !== false,
    data,
  };
}
