import test from 'node:test';
import assert from 'node:assert/strict';
import { Books, dayBook, isFilterActive, ledgerVouchers } from '../src/index.ts';
import { nodeDb } from '../src/node-adapter.ts';

const FY = ['2026-04-01', '2027-03-31'] as const;

async function setup() {
  const books = new Books(nodeDb());
  await books.init();
  await books.createCompany({ name: 'Filter Co', fy_start: '2026-04-01', state: 'Maharashtra' });
  const groups = await books.groups();
  const g = (n: string) => groups.find((x) => x.name === n)!.id;
  const ty = (await books.voucherTypes()).reduce((m, t) => m.set(t.name, t.id), new Map<string, number>());
  const mk = async (name: string, group: string) => (await books.createLedger({ name, group_id: g(group) })).id;
  const cash = (await books.ledgers()).find((l) => l.name === 'Cash')!.id;
  const bank = await mk('HDFC', 'Bank Accounts');
  const rent = await mk('Rent', 'Indirect Expenses');
  const power = await mk('Electricity', 'Indirect Expenses');
  const sales = await mk('Sales', 'Sales Accounts');
  const sharma = await mk('Sharma Traders', 'Sundry Debtors');
  // A sub-group under Sundry Debtors, to check the group filter walks down the tree.
  const sub = await books.createGroup({ name: 'Mumbai Debtors', parent_id: g('Sundry Debtors') });
  const mehta = (await books.createLedger({ name: 'Mehta & Co', group_id: sub.id })).id;
  const pay = ty.get('Payment')!;
  const rcpt = ty.get('Receipt')!;
  const jnl = ty.get('Journal')!;
  // 1: Rent 15,000 from Cash
  await books.createVoucher({ type_id: pay, date: '2026-04-05', narration: 'April rent', entries: [{ ledger_id: rent, amount: 15000_00 }, { ledger_id: cash, amount: -15000_00 }] });
  // 2: Electricity 2,000 from Bank, cheque ref
  await books.createVoucher({ type_id: pay, date: '2026-04-10', reference: 'CHQ-77', entries: [{ ledger_id: power, amount: 2000_00 }, { ledger_id: bank, amount: -2000_00 }] });
  // 3: Sharma pays 8,000 into Cash
  await books.createVoucher({ type_id: rcpt, date: '2026-05-02', entries: [{ ledger_id: cash, amount: 8000_00 }, { ledger_id: sharma, amount: -8000_00, narration: 'part payment for INV_12' }] });
  // 4: Mehta pays 500 into Bank
  await books.createVoucher({ type_id: rcpt, date: '2026-05-20', entries: [{ ledger_id: bank, amount: 500_00 }, { ledger_id: mehta, amount: -500_00 }] });
  // 5: Journal: Sharma Dr 1,000 / Sales Cr 1,000, and a separate Cash Dr 700 / Sales Cr 700 line pair
  await books.createVoucher({
    type_id: jnl,
    date: '2026-06-01',
    narration: '100% adjustment',
    entries: [
      { ledger_id: sharma, amount: 1000_00 },
      { ledger_id: cash, amount: 700_00 },
      { ledger_id: sales, amount: -1700_00 },
    ],
  });
  return { books, ty, cash, bank, rent, sales, sharma, mehta, g, pay, rcpt, jnl };
}

const amounts = (rows: { debit: number }[]) => rows.map((r) => r.debit);

test('no filter keeps the existing day book', async () => {
  const { books } = await setup();
  assert.equal((await dayBook(books.db, ...FY)).length, 5);
  assert.equal((await dayBook(books.db, ...FY, null, {})).length, 5);
  assert.equal(isFilterActive({}), false);
  assert.equal(isFilterActive({ number: '  ' }), false);
  assert.equal(isFilterActive({ minAmount: 1 }), true);
});

test('day book: ledger, side and amount are checked on the same entry', async () => {
  const { books, cash } = await setup();
  // Cash appears in vouchers 1 (Cr 15,000), 3 (Dr 8,000) and 5 (Dr 700).
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { ledgerId: cash })), [15000_00, 8000_00, 1700_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { ledgerId: cash, side: 'dr' })), [8000_00, 1700_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { ledgerId: cash, side: 'cr' })), [15000_00]);
  // Voucher 5 totals 1,700, but its Cash entry is only 700: an amount range of 1,000+ on Cash must not match it.
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { ledgerId: cash, side: 'dr', minAmount: 1000_00 })), [8000_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { ledgerId: cash, maxAmount: 1000_00 })), [1700_00]);
});

test('day book: amount without a ledger uses the voucher total, inclusive', async () => {
  const { books } = await setup();
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { minAmount: 1700_00, maxAmount: 8000_00 })), [2000_00, 8000_00, 1700_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { minAmount: 9000_00, maxAmount: 1000_00 })), []);
  // Side needs a ledger or group to refer to; on its own it is ignored.
  assert.equal((await dayBook(books.db, ...FY, null, { side: 'cr' })).length, 5);
});

test('day book: group includes its sub-groups', async () => {
  const { books, g } = await setup();
  const rows = await dayBook(books.db, ...FY, null, { groupId: g('Sundry Debtors') });
  assert.deepEqual(rows.map((r) => r.particulars), ['Sharma Traders', 'Mehta & Co', 'Sharma Traders']);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { groupId: g('Sundry Debtors'), side: 'cr' })), [8000_00, 500_00]);
});

test('day book: type, number, reference and narration, ANDed with the register type and dates', async () => {
  const { books, pay, rcpt, cash } = await setup();
  assert.equal((await dayBook(books.db, ...FY, null, { typeId: rcpt })).length, 2);
  assert.equal((await dayBook(books.db, ...FY, null, { typeId: rcpt, ledgerId: cash })).length, 1);
  // Register fixed to Payment plus a Receipt filter: nothing satisfies both.
  assert.equal((await dayBook(books.db, ...FY, pay, { typeId: rcpt })).length, 0);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { reference: 'chq' })), [2000_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { narration: 'RENT' })), [15000_00]);
  // Entry-level narration counts, and % / _ are literal characters, not wildcards.
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { narration: 'inv_12' })), [8000_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { narration: 'inv_' })), [8000_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { narration: '100%' })), [1700_00]);
  assert.deepEqual(amounts(await dayBook(books.db, ...FY, null, { narration: '%' })), [1700_00]);
  const may = await dayBook(books.db, '2026-05-01', '2026-05-31', null, { typeId: rcpt });
  assert.equal(may.length, 2);
  assert.equal((await dayBook(books.db, '2026-05-01', '2026-05-10', null, { typeId: rcpt })).length, 1);
  const first = may[0];
  assert.equal((await dayBook(books.db, ...FY, null, { number: first.number, typeId: rcpt })).length, 1);
});

test('ledger vouchers: filtered lines keep true running balances and report filtered totals', async () => {
  const { books, cash, sharma, g, rcpt } = await setup();
  const full = await ledgerVouchers(books.db, cash, ...FY);
  assert.equal(full.lines.length, 3);
  assert.equal(full.filtered, undefined);
  const dr = await ledgerVouchers(books.db, cash, ...FY, { side: 'dr' });
  assert.deepEqual(dr.lines.map((l) => l.debit), [8000_00, 700_00]);
  // Balance after voucher 3 is -15,000 + 8,000, not just the visible lines.
  assert.deepEqual(dr.lines.map((l) => l.balance), [-7000_00, -6300_00]);
  assert.deepEqual(dr.filtered, { debit: 8700_00, credit: 0, count: 2 });
  assert.equal(dr.opening, full.opening);
  assert.equal(dr.closing, full.closing);
  assert.equal(dr.debit, full.debit);
  // Counter ledger: Cash lines from vouchers that also hit Sharma / anything under Sundry Debtors.
  assert.deepEqual((await ledgerVouchers(books.db, cash, ...FY, { ledgerId: sharma })).lines.map((l) => l.voucher_id), [3, 5]);
  assert.equal((await ledgerVouchers(books.db, cash, ...FY, { groupId: g('Sundry Debtors') })).lines.length, 2);
  // A ledger never counts as its own counter ledger.
  assert.equal((await ledgerVouchers(books.db, cash, ...FY, { ledgerId: cash })).lines.length, 0);
  // Amount applies to this ledger's line (700), not the voucher total (1,700).
  assert.deepEqual((await ledgerVouchers(books.db, cash, ...FY, { minAmount: 1000_00, maxAmount: 2000_00 })).lines, []);
  assert.deepEqual((await ledgerVouchers(books.db, cash, ...FY, { maxAmount: 700_00 })).lines.map((l) => l.debit), [700_00]);
  assert.equal((await ledgerVouchers(books.db, cash, ...FY, { typeId: rcpt, side: 'dr' })).lines.length, 1);
});
