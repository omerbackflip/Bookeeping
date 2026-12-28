const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const compiler = require('../client/node_modules/vue-template-compiler');

const source = fs.readFileSync(path.join(__dirname, '../client/src/components/BookingList.vue'), 'utf8');
const parsed = compiler.parseComponent(source);
assert.deepStrictEqual(compiler.compile(parsed.template.content).errors, []);
const context = {
  module: { exports: {} }, Vue: { filter() {} }, BOOKS_MODEL: 'books', TABLE_MODEL: 'tables',
  TABLE_IDS: { BANK_CARDS: 5, BANK_ACCOUNTS: 9 }, loadTable() {},
};
vm.runInNewContext(parsed.script.content.replace(/^import .*;\r?\n/gm, '').replace('export default', 'module.exports ='), context);
const component = context.module.exports;
const categories = [{ _id: 'miluim', description: 'זיכוי מילואים', numeric: 63107080 }];
const accounts = [
  ['ביצועים', 41], ['ביצועים', 72], ['ביצועים', 42],
  ['יזמות', 41], ['יזמות', 163], ['יזמות', 160], ['יזמות', 42],
].map(([textValue, numeric]) => ({ textValue, numeric, description: `${textValue} account ${numeric}` }));
const books = [];
for (const company of ['ביצועים', 'יזמות']) {
  for (const cust_id of [41, 42, 72, 163, 6289]) {
    books.push({ _id: `${company}-${cust_id}`, company, cust_id, asmacta1: '07080',
      pratim: 'תגמולי מילואים', record_schum: 10, schum_hova: 12, schum_zchut: 2 });
  }
}
books.push({ company: 'יזמות', cust_id: 6289, asmacta1: '63107080', record_schum: 999 });
function state(company) {
  return { ...component.data(), ...component.methods, bankSummaryCompany: company, selectedCompany: company,
    bankAccounts: accounts, bankCategories: categories, bankBooks: books };
}

async function main() {
  for (const company of ['ביצועים', 'יזמות']) {
    const app = state(company);
    app.refreshBankSummary();
    assert.strictEqual(app.bankSummaryRows[0].count, 3);
    assert.strictEqual(app.bankSummaryRows[0].net, 30);
    assert.ok(app.bankSummaryRows[0].records.every(row => row.company === company && row.bankAccountName.startsWith(company)));
    app.selectedBankAccount = 41;
    app.refreshBankSummary();
    assert.strictEqual(app.bankSummaryRows[0].count, 1);
    assert.strictEqual(app.bankSummaryRows[0].records[0].company, company);
  }
  const empty = state('יזמות');
  empty.bankAccounts = accounts.filter(account => account.textValue === 'יזמות');
  assert.ok(component.computed.bankAccountOptions.call(empty).some(option => option.value === 160));
  empty.selectedBankAccount = 160;
  empty.refreshBankSummary();
  assert.strictEqual(empty.bankSummaryRows[0].count, 0);
  empty.selectedBankAccount = null;
  empty.bankAccounts = [];
  empty.refreshBankSummary();
  assert.strictEqual(empty.bankSummaryRows[0].count, 0);

  // Adding an account in configuration changes behavior without editing runtime code.
  const edited = state('ביצועים');
  edited.bankAccounts = [{ textValue: 'ביצועים', numeric: 163, description: 'New configured account' }];
  edited.refreshBankSummary();
  assert.strictEqual(edited.bankSummaryRows[0].count, 1);
  assert.strictEqual(edited.bankSummaryRows[0].records[0].cust_id, 163);

  const calls = [];
  context.apiService = { async clientGetEntities(model, filter) {
    calls.push({ model, filter });
    if (model === 'books') return { data: books }; // Deliberately include other companies to check the client guard.
    return { data: filter.table_id === 5 ? categories : accounts.filter(account => account.textValue === filter.textValue) };
  } };
  const app = state('יזמות');
  await app.openBankSummary();
  assert.strictEqual(app.bankSummaryError, '');
  assert.strictEqual(app.bankSummaryLoading, false);
  const query = JSON.parse(calls.find(call => call.model === 'books').filter.filter);
  assert.strictEqual(query.company, 'יזמות');
  assert.deepStrictEqual(query.cust_id.$in, [41, 163, 160, 42]);
  assert.strictEqual(query.year, undefined);
  assert.strictEqual(app.bankSummaryRows[0].count, 3);
  app.selectedBankSummary = app.bankSummaryRows[0];
  assert.strictEqual(component.computed.bankExportRows.call(app)[0].company, 'יזמות');
  app.selectedBankAccount = 160;
  app.refreshBankSummary();
  assert.strictEqual(app.selectedBankSummary, null);

  context.apiService = { async clientGetEntities(model) { assert.notStrictEqual(model, 'books'); return { data: [] }; } };
  await app.openBankSummary();
  assert.ok(app.bankSummaryError.includes('No bank accounts configured'));
  assert.strictEqual(app.bankSummaryLoading, false);
  console.log('PASS: template, company isolation, shared account IDs, configured account filtering, account 160 with no records, selector, export, API query, and missing configuration.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
