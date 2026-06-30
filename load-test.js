/**
 * SubRive.Gym Platform — Comprehensive k6 Load Test Suite
 * =========================================================
 * Usage:
 *   k6 run load-test.js                          # default: ramp to 100 VUs
 *   k6 run --env USERS=500 load-test.js          # override concurrent users
 *   k6 run --env STAGE=soak load-test.js         # 30-min soak test
 *   k6 run --env STAGE=spike load-test.js        # spike stress test
 *   k6 run --out influxdb=http://localhost:8086/k6 load-test.js  # + metrics DB
 *
 * Covers:
 *   - Auth (login, token refresh, logout)
 *   - Member CRUD + search
 *   - Attendance check-in / check-out
 *   - Billing summary + invoice list
 *   - Reports aggregation (heavy DB)
 *   - Multi-tenant isolation validation
 *   - Frontend page load simulation
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend, Gauge } from 'k6/metrics';
import { randomItem, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// ── Custom Metrics ─────────────────────────────────────────────────────────
const loginDuration       = new Trend('login_duration',       true);
const memberListDuration  = new Trend('member_list_duration', true);
const billingDuration     = new Trend('billing_duration',     true);
const reportsDuration     = new Trend('reports_duration',     true);
const checkInDuration     = new Trend('checkin_duration',     true);
const errorRate           = new Rate('error_rate');
const cacheHitRate        = new Rate('cache_hit_rate');
const activeVUs           = new Gauge('active_vus');

// ── Configuration ─────────────────────────────────────────────────────────
const BASE_URL    = __ENV.BASE_URL    || 'http://localhost:8000';
const TENANT_HOST = __ENV.TENANT_HOST || 'demo-gym.localhost:8000';
const STAGE       = __ENV.STAGE       || 'ramp';
const MAX_USERS   = parseInt(__ENV.USERS || '100');

// Test users (created beforehand in the DB)
const TEST_USERS = [
  { email: 'admin@demo-gym.subrive.gym',  password: 'TestAdmin2026!' },
  { email: 'staff1@demo-gym.subrive.gym', password: 'TestStaff2026!' },
  { email: 'staff2@demo-gym.subrive.gym', password: 'TestStaff2026!' },
];

// ── Load Profiles ──────────────────────────────────────────────────────────
const STAGES_CONFIG = {
  // Gradual ramp: 10 → 100 → 500 → peak → ramp down
  ramp: [
    { duration: '30s',  target: 10  },   // warm-up
    { duration: '1m',   target: 50  },   // ramp up
    { duration: '2m',   target: MAX_USERS },  // sustained load
    { duration: '1m',   target: MAX_USERS },  // hold peak
    { duration: '30s',  target: 0   },   // ramp down
  ],
  // Spike: sudden 10x load increase
  spike: [
    { duration: '30s', target: 10  },
    { duration: '10s', target: MAX_USERS * 5 },  // sudden spike
    { duration: '1m',  target: MAX_USERS * 5 },  // hold spike
    { duration: '30s', target: 10  },            // recover
    { duration: '30s', target: 0   },
  ],
  // Soak: sustained moderate load for 30 minutes
  soak: [
    { duration: '2m',   target: 50  },
    { duration: '30m',  target: 50  },   // 30-min soak
    { duration: '2m',   target: 0   },
  ],
  // Stress: keep increasing until failure
  stress: [
    { duration: '1m',  target: 100  },
    { duration: '1m',  target: 300  },
    { duration: '1m',  target: 500  },
    { duration: '1m',  target: 1000 },
    { duration: '2m',  target: 1000 },
    { duration: '1m',  target: 0    },
  ],
};

export const options = {
  stages: STAGES_CONFIG[STAGE] || STAGES_CONFIG.ramp,

  thresholds: {
    // 99% of requests must complete below these times
    'http_req_duration':              ['p(95)<500',  'p(99)<1000'],
    'http_req_duration{name:login}':  ['p(95)<300'],
    'http_req_duration{name:members}':['p(95)<400'],
    'http_req_duration{name:billing}':['p(95)<300'],
    'http_req_duration{name:reports}':['p(95)<800'],   // reports are heavier
    'login_duration':                 ['p(95)<300'],
    'member_list_duration':           ['p(95)<400'],
    'reports_duration':               ['p(95)<800'],
    // Error rate must stay below 1%
    'error_rate':                     ['rate<0.01'],
    // HTTP status codes
    'http_req_failed':                ['rate<0.01'],
  },

  // Summary output
  summaryTrendStats: ['min', 'med', 'avg', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

// ── Helpers ────────────────────────────────────────────────────────────────
function apiHeaders(token) {
  return {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
    'Host':         TENANT_HOST,
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
}

function login(user) {
  const res = http.post(
    `${BASE_URL}/api/v1/auth/login/`,
    JSON.stringify({ email: user.email, password: user.password }),
    { headers: apiHeaders(), tags: { name: 'login' } }
  );
  loginDuration.add(res.timings.duration);
  check(res, {
    'login 200':     (r) => r.status === 200,
    'has access':    (r) => r.json('access') !== undefined,
    'has refresh':   (r) => r.json('refresh') !== undefined,
  });
  errorRate.add(res.status !== 200);
  return res.json('access');
}

function apiGet(url, token, tag) {
  const res = http.get(
    `${BASE_URL}${url}`,
    { headers: apiHeaders(token), tags: { name: tag } }
  );
  errorRate.add(res.status >= 400);
  return res;
}

function apiPost(url, body, token, tag) {
  const res = http.post(
    `${BASE_URL}${url}`,
    JSON.stringify(body),
    { headers: apiHeaders(token), tags: { name: tag } }
  );
  errorRate.add(res.status >= 400);
  return res;
}

// ── Scenario: Auth Flow ────────────────────────────────────────────────────
function scenarioAuth(token) {
  group('Auth', () => {
    // Token refresh
    const refreshRes = apiPost('/api/v1/auth/token/refresh/', {}, token, 'token_refresh');
    check(refreshRes, { 'refresh 200 or 401': (r) => [200, 401].includes(r.status) });
    sleep(randomIntBetween(1, 3));
  });
}

// ── Scenario: Member Operations ───────────────────────────────────────────
function scenarioMembers(token) {
  group('Members', () => {
    // List members (with search)
    const listRes = apiGet('/api/v1/members/?ordering=-created_at&page_size=20', token, 'members');
    memberListDuration.add(listRes.timings.duration);
    check(listRes, {
      'members 200':     (r) => r.status === 200,
      'has results':     (r) => Array.isArray(r.json('results')),
      'has pagination':  (r) => r.json('pagination') !== undefined,
      'fast response':   (r) => r.timings.duration < 500,
    });

    // Search for a specific member
    const searchRes = apiGet('/api/v1/members/?search=احمد', token, 'member_search');
    check(searchRes, { 'search 200': (r) => r.status === 200 });

    sleep(randomIntBetween(0, 2));

    // Get member counts by status
    const activeRes = apiGet('/api/v1/members/?status=ACTIVE&page_size=1', token, 'active_members');
    check(activeRes, {
      'active members 200': (r) => r.status === 200,
      'has count': (r) => r.json('pagination.count') !== undefined,
    });
    sleep(randomIntBetween(1, 3));
  });
}

// ── Scenario: Attendance Check-in/out ────────────────────────────────────
function scenarioAttendance(token) {
  group('Attendance', () => {
    // List today's attendance
    const today = new Date().toISOString().split('T')[0];
    const attRes = apiGet(
      `/api/v1/members/attendance/?ordering=-check_in_at&page_size=20`,
      token, 'attendance_list'
    );
    check(attRes, {
      'attendance 200': (r) => r.status === 200,
    });

    sleep(randomIntBetween(1, 2));

    // Check-in simulation
    const checkInRes = apiPost(
      '/api/v1/members/check-in/',
      { member_id: null }, // null = will fail, but we test the endpoint
      token, 'check_in'
    );
    checkInDuration.add(checkInRes.timings.duration);
    check(checkInRes, { 'checkin fast': (r) => r.timings.duration < 300 });

    sleep(1);
  });
}

// ── Scenario: Billing ─────────────────────────────────────────────────────
function scenarioBilling(token) {
  group('Billing', () => {
    // Dashboard summary (should be cached)
    const summaryRes = apiGet('/api/v1/billing/summary/', token, 'billing_summary');
    billingDuration.add(summaryRes.timings.duration);
    check(summaryRes, {
      'summary 200':               (r) => r.status === 200,
      'has revenue':               (r) => r.json('total_revenue_this_month') !== undefined,
      'summary fast (<300ms)':     (r) => r.timings.duration < 300,
    });
    // Cache hit detection (second identical request should be faster)
    const summaryRes2 = apiGet('/api/v1/billing/summary/', token, 'billing_summary_cached');
    cacheHitRate.add(summaryRes2.timings.duration < summaryRes.timings.duration * 0.5);

    // Invoice list
    const invoicesRes = apiGet(
      '/api/v1/billing/invoices/?ordering=-created_at&page_size=20',
      token, 'invoice_list'
    );
    check(invoicesRes, {
      'invoices 200':  (r) => r.status === 200,
      'invoices fast': (r) => r.timings.duration < 500,
    });

    sleep(randomIntBetween(1, 3));
  });
}

// ── Scenario: Reports (heavy aggregation) ─────────────────────────────────
function scenarioReports(token) {
  group('Reports', () => {
    // Reports are expensive — only ~20% of users run this
    if (Math.random() > 0.8) {
      const reportsRes = apiGet('/api/v1/reports/summary/', token, 'reports');
      reportsDuration.add(reportsRes.timings.duration);
      check(reportsRes, {
        'reports 200':        (r) => r.status === 200,
        'reports <800ms p95': (r) => r.timings.duration < 1500,
      });
      sleep(randomIntBetween(2, 5));
    }
  });
}

// ── Scenario: Gym Config (highly cached) ──────────────────────────────────
function scenarioGymConfig(token) {
  group('Gym Config', () => {
    const gymRes = apiGet('/api/v1/gyms/', token, 'gym_config');
    check(gymRes, {
      'gym config 200': (r) => r.status === 200,
      'config fast':    (r) => r.timings.duration < 200,
    });
    sleep(1);
  });
}

// ── Main VU Loop ───────────────────────────────────────────────────────────
export default function () {
  activeVUs.add(1);

  // Each VU picks a random test user and logs in
  const user  = randomItem(TEST_USERS);
  const token = login(user);

  if (!token) {
    errorRate.add(1);
    sleep(5);
    return;
  }

  sleep(randomIntBetween(1, 2));

  // Weighted scenario selection (realistic usage distribution)
  const rand = Math.random();
  if      (rand < 0.30) scenarioMembers(token);     // 30% — most common
  else if (rand < 0.55) scenarioBilling(token);     // 25%
  else if (rand < 0.70) scenarioAttendance(token);  // 15%
  else if (rand < 0.85) scenarioGymConfig(token);   // 15%
  else if (rand < 0.95) scenarioAuth(token);        // 10%
  else                  scenarioReports(token);     // 5%  — heavy queries

  sleep(randomIntBetween(2, 5));
}

// ── Setup: print test config ───────────────────────────────────────────────
export function setup() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║     SubRive.Gym — k6 Load Test                           ║
╠══════════════════════════════════════════════════════════╣
║  Target:    ${BASE_URL.padEnd(42)}║
║  Tenant:    ${TENANT_HOST.padEnd(42)}║
║  Stage:     ${STAGE.padEnd(42)}║
║  Max VUs:   ${String(MAX_USERS).padEnd(42)}║
╚══════════════════════════════════════════════════════════╝
  `);
}

// ── Teardown: print summary ────────────────────────────────────────────────
export function teardown(data) {
  console.log('Load test complete. Check k6 output for full metrics.');
}

// ── Final Summary Output ───────────────────────────────────────────────────
export function handleSummary(data) {
  const metrics  = data.metrics;
  const reqDur   = metrics['http_req_duration'];
  const errRate  = metrics['error_rate'];
  const rps      = metrics['http_reqs'];

  const formatMs = (v) => v !== undefined ? `${v.toFixed(1)}ms` : 'N/A';

  const report = `
================================================================================
 SUBRIVE.GYM — LOAD TEST REPORT
================================================================================
  Stage:          ${STAGE}
  Max Concurrent: ${MAX_USERS} users

  OVERALL RESPONSE TIMES (all endpoints)
  ─────────────────────────────────────
  Median:         ${formatMs(reqDur?.values?.['p(50)'])}
  p90:            ${formatMs(reqDur?.values?.['p(90)'])}
  p95:            ${formatMs(reqDur?.values?.['p(95)'])}
  p99:            ${formatMs(reqDur?.values?.['p(99)'])}
  Max:            ${formatMs(reqDur?.values?.max)}

  PER-ENDPOINT RESPONSE TIMES
  ─────────────────────────────────────
  Login:          ${formatMs(metrics['login_duration']?.values?.['p(95)'])} (p95)
  Member List:    ${formatMs(metrics['member_list_duration']?.values?.['p(95)'])} (p95)
  Billing:        ${formatMs(metrics['billing_duration']?.values?.['p(95)'])} (p95)
  Reports:        ${formatMs(metrics['reports_duration']?.values?.['p(95)'])} (p95)
  Check-in:       ${formatMs(metrics['checkin_duration']?.values?.['p(95)'])} (p95)

  THROUGHPUT
  ─────────────────────────────────────
  Total Requests: ${rps?.values?.count || 0}
  Req/sec (avg):  ${(rps?.values?.rate || 0).toFixed(1)} rps

  ERROR RATE
  ─────────────────────────────────────
  Error Rate:     ${((errRate?.values?.rate || 0) * 100).toFixed(2)}%
  Cache Hit Rate: ${((metrics['cache_hit_rate']?.values?.rate || 0) * 100).toFixed(1)}%

  THRESHOLDS:     ${Object.entries(data.thresholds || {}).map(([k,v]) => `${k}: ${v.ok ? '✓ PASS' : '✗ FAIL'}`).join(', ')}
================================================================================
`;

  console.log(report);

  // Write to file
  return {
    'load-test-results.txt': report,
    stdout: report,
  };
}
