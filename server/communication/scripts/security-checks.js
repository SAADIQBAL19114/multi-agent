/**
 * Security validation checks for the communication manager.
 * Run with: npm run test:security
 *
 * Requires the main server and dummy-processing-server to be running.
 */

const BASE_URL = process.env.COMMUNICATION_MANAGER_URL || 'http://localhost:5001';
const SERVICE_KEY = process.env.PROCESSING_SERVICE_KEY || 'dev-service-key';

const results = [];

const assert = (name, condition, detail = '') => {
  results.push({ name, passed: Boolean(condition), detail });
  const icon = condition ? 'PASS' : 'FAIL';
  console.log(`${icon} - ${name}${detail ? `: ${detail}` : ''}`);
};

const request = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const text = await response.text();
  let body = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch (_error) {
    body = { raw: text };
  }
  return { response, body };
};

const signupUser = async (label) => {
  const email = `${label}-${Date.now()}@security.test`;
  const { response, body } = await request('/api/jobs/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Sec',
      lastName: label,
      email,
      password: 'test123',
      dob: '2000-01-01',
      gender: 'other',
    }),
  });

  return { response, body, email };
};

const uploadJob = async (token) => {
  const form = new FormData();
  const blob = new Blob(['security-test-video'], { type: 'video/webm' });
  form.append('video', blob, 'security-test.webm');
  form.append('duration', '1');

  return request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
};

const run = async () => {
  console.log(`Running security checks against ${BASE_URL}\n`);

  const unauthUpload = await request('/api/jobs', { method: 'POST' });
  assert(
    'Reject unauthenticated upload',
    unauthUpload.response.status === 401,
    `status ${unauthUpload.response.status}`,
  );

  const userA = await signupUser('A');
  const userB = await signupUser('B');
  assert('Create test users', userA.response.status === 201 && userB.response.status === 201);

  const uploadA = await uploadJob(userA.body.token);
  assert('Authenticated upload works', uploadA.response.status === 201, `status ${uploadA.response.status}`);

  const jobId = uploadA.body.jobId;
  const crossAccess = await request(`/api/jobs/${jobId}`, {
    headers: { Authorization: `Bearer ${userB.body.token}` },
  });
  assert(
    'Block cross-user job access',
    crossAccess.response.status === 404,
    `status ${crossAccess.response.status}`,
  );

  const badCallback = await request(`/api/internal/jobs/${jobId}/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': 'wrong-key',
    },
    body: JSON.stringify({
      jobId,
      status: 'completed',
      result: { text: 'should not apply' },
    }),
  });
  assert(
    'Reject invalid service key on callback',
    badCallback.response.status === 403,
    `status ${badCallback.response.status}`,
  );

  const goodCallback = await request(`/api/internal/jobs/${jobId}/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': SERVICE_KEY,
    },
    body: JSON.stringify({
      jobId,
      status: 'completed',
      result: { text: 'security-check-result' },
    }),
  });
  assert(
    'Accept valid service callback',
    goodCallback.response.status === 200,
    `status ${goodCallback.response.status}`,
  );

  const ownerView = await request(`/api/jobs/${jobId}`, {
    headers: { Authorization: `Bearer ${userA.body.token}` },
  });
  assert(
    'Owner can read completed job',
    ownerView.response.status === 200 && ownerView.body.status === 'completed',
    `status ${ownerView.body.status}`,
  );

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;

  console.log(`\n${passed}/${results.length} checks passed`);
  if (failed > 0) {
    process.exit(1);
  }
};

run().catch((error) => {
  console.error('Security checks crashed:', error.message);
  process.exit(1);
});
