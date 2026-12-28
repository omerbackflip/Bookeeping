// Populate the editable bank-account configuration through the existing generic API.
// Preview: node scripts/setup-bank-accounts.cjs
// Apply:   node scripts/setup-bank-accounts.cjs --apply
// Another environment: append --api-base https://your-host/api
const http = require('http');
const https = require('https');

const TABLE_ID = 9;
const CATALOG_ID = 99;
const catalog = { table_id: CATALOG_ID, table_code: TABLE_ID, description: 'חשבונות בנק לפי חברה', textValue: '', numeric: null };
const accounts = [
  [1, 'ביצועים', 41, 'פועלים ישן - 200405'],
  [2, 'ביצועים', 72, 'פועלים חדש - 200408'],
  [3, 'ביצועים', 42, 'דיסקונט'],
  [4, 'יזמות', 41, 'פועלים ישן - 200403'],
  [5, 'יזמות', 163, 'פועלים חדש - 200406'],
  [6, 'יזמות', 160, 'דיסקונט ליווי'],
  [7, 'יזמות', 42, 'דיסקונט שוטף'],
].map(([table_code, textValue, numeric, description]) => ({ table_id: TABLE_ID, table_code, description, textValue, numeric }));

function request(apiBase, method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${apiBase.replace(/\/$/, '')}/generic/${path}`);
    const payload = body ? JSON.stringify(body) : null;
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.request(url, {
      method,
      headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {},
    }, res => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`API returned ${res.statusCode}`));
        try { resolve(JSON.parse(data)); } catch (_) { reject(new Error('Invalid API response')); }
      });
    });
    req.setTimeout(15000, () => req.destroy(new Error('API request timed out')));
    req.on('error', reject);
    req.end(payload);
  });
}

async function main() {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf('--api-base');
  if (baseIndex !== -1 && !args[baseIndex + 1]) throw new Error('--api-base needs a URL ending in /api');
  const apiBase = baseIndex === -1 ? 'http://localhost:3001/api' : args[baseIndex + 1];
  const [existingCatalog, existingAccounts] = await Promise.all([
    request(apiBase, 'GET', `entity?model=tables&table_id=${CATALOG_ID}&table_code=${TABLE_ID}`),
    request(apiBase, 'GET', `entity?model=tables&table_id=${TABLE_ID}`),
  ]);
  if (!Array.isArray(existingCatalog) || !Array.isArray(existingAccounts)) throw new Error('Expected table arrays');
  if (existingCatalog.length > 1 || (existingCatalog[0] && existingCatalog[0].description !== catalog.description)) {
    throw new Error('Table 9 is already assigned to another purpose; no changes made');
  }
  // Validate the entire plan before writing; reruns preserve account edits and add missing rows only.
  const pending = existingCatalog.length ? [] : [catalog];
  for (const account of accounts) {
    const existing = existingAccounts.filter(row => row.table_code === account.table_code);
    if (existing.length > 1 || (existing[0] && (existing[0].textValue !== account.textValue || existing[0].numeric !== account.numeric))) {
      throw new Error(`Configuration conflict at table 9 code ${account.table_code}; no changes made`);
    }
    if (!existing.length) pending.push(account);
  }
  if (!existingCatalog.length && existingAccounts.some(row => !accounts.some(account => account.table_code === row.table_code))) {
    throw new Error('Table 9 contains unrelated rows; no changes made');
  }
  console.log(JSON.stringify({ apiBase, mode: args.includes('--apply') ? 'apply' : 'preview', rowsToCreate: pending }, null, 2));
  if (!args.includes('--apply')) return;
  for (const row of pending) await request(apiBase, 'POST', 'create?model=tables', row);
  console.log(`Created ${pending.length} rows. Bank-account configuration is ready.`);
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
