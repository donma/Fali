// k6 load test. Run only against an approved test deployment; mind Free Plan daily quotas.
// k6 run -e BASE=https://fali-test.example.workers.dev -e HASH=token -e RATE=20 -e DURATION=10s tests/load/k6.js
import http from 'k6/http';
import { check } from 'k6';
import { md5 } from 'k6/crypto';

const BASE = __ENV.BASE;
const HASH = __ENV.HASH;
const VALUE_BYTES = Number(__ENV.VALUE_BYTES || 1024);
const HOT = __ENV.HOT === '1';
const READ_RATIO = Number(__ENV.READ_RATIO || 0.9);
const payload = 'x'.repeat(VALUE_BYTES);

export const options = {
  scenarios: {
    fixed_rate: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.RATE || 20),
      timeUnit: '1s',
      duration: __ENV.DURATION || '10s',
      preAllocatedVUs: Number(__ENV.VUS || 50),
      maxVUs: Number(__ENV.MAX_VUS || 500),
    },
  },
  thresholds: { http_req_failed: ['rate<0.001'], http_req_duration: ['p(95)<100'] },
};

const sign = (g, i) => md5('maindata' + g + i + ',' + HASH + 'no2don', 'hex');
const headers = { headers: { 'Content-Type': 'application/json' } };

export default function () {
  const id = HOT ? 'hot' : 'k' + Math.floor(Math.random() * 10000);
  const g = 'load';
  if (Math.random() < READ_RATIO) {
    const r = http.post(`${BASE}/api/Qu/GetFullData`, JSON.stringify({ Table: 'maindata', Group: g, Id: id, Sign: sign(g, id) }), headers);
    check(r, { ok: (x) => x.status === 200 && JSON.parse(x.body).Status === 'SUCCESS' });
  } else {
    const body = { Table: 'maindata', Group: g, Id: id, Data: payload, Sign: md5('maindata' + g + id + ',' + HASH + 'no2don', 'hex') };
    const r = http.post(`${BASE}/api/Op/Update`, JSON.stringify(body), headers);
    check(r, { ok: (x) => x.status === 200 && JSON.parse(x.body).Status === 'SUCCESS' });
  }
}
