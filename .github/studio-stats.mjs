// Google Analytics -> Firestore stats/site, for the studio desk. Run by .github/workflows/studio-stats.yml.
// The robot account can read Analytics and write to the database, but not read the database (setup: studio-desk notes).
const PROJECT = 'nile-crafted-studio', NUMBER = '557986122676', PROPERTY = '572084379';
const ROBOT = `studio-stats@${PROJECT}.iam.gserviceaccount.com`;
const POOL = `//iam.googleapis.com/projects/${NUMBER}/locations/global/workloadIdentityPools/github/providers/site`;
export const RANGES = [7, 28, 90];

async function call(what, url, body, headers = {}, method = 'POST') {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(`${what}: ${r.status} ${(e.error && (e.error.status || e.error)) || ''}`); } // never the whole answer: the log is public
  return r.json();
}

async function token() {
  const env = process.env, me = await call('GitHub', `${env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${encodeURIComponent('https:' + POOL)}`, null, { Authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` }, 'GET');
  const sts = await call('Google sign-in', 'https://sts.googleapis.com/v1/token', { grantType: 'urn:ietf:params:oauth:grant-type:token-exchange', audience: POOL, scope: 'https://www.googleapis.com/auth/cloud-platform', requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token', subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt', subjectToken: me.value });
  const t = await call('Robot account', `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${ROBOT}:generateAccessToken`, { scope: ['https://www.googleapis.com/auth/analytics.readonly', 'https://www.googleapis.com/auth/datastore'], lifetime: '600s' }, { Authorization: `Bearer ${sts.access_token}` });
  return t.accessToken;
}

// the questions, in a fixed order: one for the days, then seven for each range
export function questions() {
  const q = (dims, metric, dateRanges, extra) => ({ dimensions: dims.map((name) => ({ name })), metrics: [].concat(metric).map((name) => ({ name })), dateRanges, limit: 25, orderBys: [{ metric: { metricName: [].concat(metric)[0] }, desc: true }], ...extra });
  const out = [q(['date'], 'activeUsers', [{ startDate: '89daysAgo', endDate: 'today' }], { limit: 100, orderBys: [{ dimension: { dimensionName: 'date' } }] })];
  for (const d of RANGES) {
    const now = [{ startDate: `${d - 1}daysAgo`, endDate: 'today' }], before = [{ startDate: `${2 * d - 1}daysAgo`, endDate: `${d}daysAgo` }];
    out.push(q([], ['activeUsers', 'sessions', 'screenPageViews'], now), q([], ['activeUsers', 'sessions', 'screenPageViews'], before),
      q(['sessionSource'], 'sessions', now), q(['pagePath'], 'screenPageViews', now), q(['city', 'region'], 'activeUsers', now), q(['deviceCategory'], 'activeUsers', now), q(['eventName'], 'eventCount', now), q(['eventName'], 'eventCount', before));
  }
  return out;
}

export function shape(reports, today) {
  const list = (r) => (r.rows || []).map((x) => [x.dimensionValues.map((v) => v.value).join('|'), +x.metricValues[0].value]);
  const sums = (r) => (r.rows && r.rows[0] ? r.rows[0].metricValues.map((v) => +v.value) : [0, 0, 0]);
  const seen = Object.fromEntries(list(reports[0])), daily = [];
  for (let i = 89; i >= 0; i--) { const k = new Date(today.getTime() - i * 864e5).toISOString().slice(0, 10).replace(/-/g, ''); daily.push([k, seen[k] || 0]); } // Google leaves out empty days
  const ranges = {};
  RANGES.forEach((d, i) => {
    const [now, before, sources, pages, places, devices, events, old] = reports.slice(1 + i * 8, 9 + i * 8);
    ranges[d] = { now: sums(now), before: [...sums(before), (list(old).find((e) => e[0] === 'order_request') || [0, 0])[1]], sources: list(sources), pages: list(pages), places: list(places), devices: list(devices), events: list(events) };
  });
  return { at: Date.now(), daily, ranges };
}

async function main() {
  const auth = { Authorization: `Bearer ${await token()}` }, all = questions(), reports = [];
  for (let i = 0; i < all.length; i += 5) reports.push(...(await call('Analytics', `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY}:batchRunReports`, { requests: all.slice(i, i + 5) }, auth)).reports);
  const newYork = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  const data = JSON.stringify(shape(reports, new Date(newYork + 'T12:00:00Z')));
  const root = `projects/${PROJECT}/databases/(default)/documents`;
  await call('Database', `https://firestore.googleapis.com/v1/${root}:commit`, { writes: [{ update: { name: `${root}/stats/site`, fields: { data: { stringValue: data } } } }] }, auth);
  console.log('Copied.');
}
if (process.env.ACTIONS_ID_TOKEN_REQUEST_URL) main().catch((e) => { console.error(e.message); process.exit(1); });
