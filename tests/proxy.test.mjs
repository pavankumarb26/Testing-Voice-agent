import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp, validateDispatchBody } from '../server/index.mjs';

function startTestServer(options) {
  const app = createApp(options);
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('validateDispatchBody enforces required agent_id and leading + to_number', () => {
  const errors = validateDispatchBody({ agent_id: 'abc', to_number: '15551234567' });
  assert.equal(errors.length, 2);

  const ok = validateDispatchBody({
    agent_id: 158910,
    to_number: '+15551234567',
    user_id: 42,
    from_number_id: 7,
    __languages: ['en', 'es'],
  });
  assert.deepEqual(ok, []);
});

test('GET /api/health reports keyConfigured without leaking the key', async () => {
  const { server, baseUrl } = await startTestServer({ apiKey: 'secret-test-key' });
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.keyConfigured, true);
    assert.equal(JSON.stringify(body).includes('secret-test-key'), false);
  } finally {
    server.close();
  }
});

test('POST /api/calls/dispatch returns 503 when OMNIDIM_API_KEY is missing', async () => {
  const { server, baseUrl } = await startTestServer({ apiKey: '' });
  try {
    const res = await fetch(`${baseUrl}/api/calls/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: 158910, to_number: '+15551234567' }),
    });
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.equal(body.success, false);
    assert.match(body.error, /OMNIDIM_API_KEY/);
  } finally {
    server.close();
  }
});

test('POST /api/calls/dispatch forwards payload with Bearer token to OmniDimension', async () => {
  let capturedUrl = '';
  let capturedInit = null;

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedInit = init;
    return new Response(
      JSON.stringify({
        success: true,
        status: 'dispatched',
        requestId: 984125,
        custom_variables_count: 1,
        languages_applied: ['en'],
        languages_ignored: [],
        post_call_actions_applied: ['webhook', 'email'],
        post_call_actions_ignored: [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const { server, baseUrl } = await startTestServer({
    apiKey: 'omni_live_123',
    baseUrl: 'https://omnidim.io/api/v1',
    fetchImpl: mockFetch,
  });

  try {
    const payload = {
      agent_id: 158910,
      to_number: '+15551234567',
      call_context: { customer: 'Ada' },
      metadata: { lead_id: 'lead_1' },
      __languages: ['en'],
      __post_call_actions: {
        email: {
          enabled: true,
          recipients: ['ops@example.com'],
          include: ['summary', 'extracted_variables'],
          extracted_variables: [{ key: 'budget', prompt: 'What is their budget?' }],
          trigger_call_statuses: ['completed'],
        },
        webhook: {
          enabled: true,
          url: 'https://hooks.example.com/call',
          include: ['fullConversation', 'sentiment'],
          trigger_call_statuses: ['completed', 'failed'],
        },
      },
    };

    const res = await fetch(`${baseUrl}/api/calls/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(capturedUrl, 'https://omnidim.io/api/v1/calls/dispatch');
    assert.equal(capturedInit.headers.Authorization, 'Bearer omni_live_123');
    assert.equal(data.success, true);
    assert.equal(data.requestId, 984125);
    assert.deepEqual(data.post_call_actions_applied, ['webhook', 'email']);
  } finally {
    server.close();
  }
});
