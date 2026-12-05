import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fmtAmount, fmtDate, isFilterActive, type Group, type Ledger, type VoucherFilter, type VoucherType } from '@tallybook/core';
import { Form, type FieldDef, type FormHandle, type Values } from '../ui/Form.tsx';
import type { Opt } from '../ui/PickerInput.tsx';
import { useScreen, type Btn, type KeyHandler } from '../registry.ts';
import { useNav } from '../nav.tsx';
import { useStore } from '../store.tsx';

/**
 * 'daybook': ledger/group pick the entry that side and amount are checked on.
 * 'ledger': side and amount apply to the open ledger's own line; ledger/group are the counter ledger.
 */
export type FilterMode = 'daybook' | 'ledger';

export interface Dates {
  from: string;
  to: string;
}

const ANY: Opt = { id: 0, label: 'Any' };
const SIDES: Opt[] = [ANY, { id: 'dr', label: 'Debit' }, { id: 'cr', label: 'Credit' }];

interface Lists {
  ledgers: Ledger[];
  groups: Group[];
  types: VoucherType[];
}

function useLists(): Lists | null {
  const { books, version } = useStore();
  const [lists, setLists] = useState<Lists | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.all([books.ledgers(), books.groups(), books.voucherTypes()]).then(([ledgers, groups, types]) => live && setLists({ ledgers, groups, types }));
    return () => {
      live = false;
    };
  }, [books, version]);
  return lists;
}

function RangeFilterScreen({ mode, fixedType, value, dates, onApply }: { mode: FilterMode; fixedType: boolean; value: VoucherFilter; dates: Dates; onApply: (f: VoucherFilter, d: Dates) => void }) {
  const nav = useNav();
  const lists = useLists();
  const form = useRef<FormHandle>(null);

  const accept = useCallback(
    (v: Values | null = form.current?.submit() ?? null) => {
      if (!v) return;
      const side = v.side === 'dr' || v.side === 'cr' ? v.side : null;
      const hasLedger = !!v.ledger || !!v.group;
      onApply(
        {
          ledgerId: v.ledger || null,
          groupId: v.group || null,
          typeId: fixedType ? null : v.type || null,
          // On the Day Book, Debit/Credit describes the chosen ledger's entry; without one there is nothing to apply it to.
          side: mode === 'ledger' || hasLedger ? side : null,
          minAmount: v.min || null,
          maxAmount: v.max || null,
          number: v.number || '',
          reference: v.reference || '',
          narration: v.narration || '',
        },
        { from: v.from, to: v.to }
      );
      nav.pop();
    },
    [fixedType, mode, nav, onApply]
  );
  const clear = useCallback(() => {
    onApply({}, dates);
    nav.pop();
  }, [dates, nav, onApply]);

  useScreen({
    title: 'Range Filter',
    noPeriod: true,
    keys: { 'Ctrl+A': () => accept(), 'Alt+R': clear },
    buttons: [
      { key: 'Ctrl+A', label: 'Accept', run: () => accept() },
      { key: 'Alt+R', label: 'Clear All', run: clear },
    ],
  });

  const fields = useMemo((): FieldDef[] | null => {
    if (!lists) return null;
    const ledgerOpts: Opt[] = [ANY, ...lists.ledgers.map((l) => ({ id: l.id, label: l.name, sub: l.group_name }))];
    const groupOpts: Opt[] = [ANY, ...lists.groups.map((g) => ({ id: g.id, label: g.name, sub: g.parent ?? 'Primary' }))];
    const typeOpts: Opt[] = [ANY, ...lists.types.filter((t) => t.is_active).map((t) => ({ id: t.id, label: t.name, sub: t.parent }))];
    const pick = (opts: Opt[], id: unknown) => opts.find((o) => o.id === id) ?? ANY;
    const counter = mode === 'ledger';
    const f: FieldDef[] = [
      { key: 'from', label: 'From', kind: 'date', initial: dates.from, heading: 'Period' },
      { key: 'to', label: 'To', kind: 'date', initial: dates.to, validate: (v) => (v.from && v.to && v.from > v.to ? 'From date cannot be after the To date' : null) },
      {
        key: 'ledger',
        label: counter ? 'Against Ledger' : 'Ledger',
        kind: 'picker',
        title: 'List of Ledgers',
        options: ledgerOpts,
        initial: pick(ledgerOpts, value.ledgerId),
        heading: counter ? 'Other side of the voucher' : 'Entry',
        note: counter ? 'voucher also has an entry here' : undefined,
      },
      { key: 'group', label: counter ? 'Against Group' : 'Ledger under Group', kind: 'picker', title: 'List of Groups', options: groupOpts, initial: pick(groupOpts, value.groupId), note: 'includes sub-groups' },
      {
        key: 'side',
        label: counter ? 'Debit / Credit (this ledger)' : 'Debit / Credit',
        kind: 'picker',
        title: 'Side',
        options: SIDES,
        initial: pick(SIDES, value.side),
        heading: counter ? 'This ledger’s line' : undefined,
        visible: counter ? undefined : (v) => !!v.ledger || !!v.group,
      },
      {
        key: 'min',
        label: 'Amount from',
        kind: 'amount',
        initial: value.minAmount ?? 0,
        heading: counter ? undefined : 'Amount',
        note: counter ? 'of this ledger’s line; blank = no limit' : 'of the entry above, else the voucher total; blank = no limit',
      },
      {
        key: 'max',
        label: 'Amount to',
        kind: 'amount',
        initial: value.maxAmount ?? 0,
        validate: (v) => (v.min && v.max && v.min > v.max ? 'Amount from cannot be more than Amount to' : null),
      },
    ];
    if (!fixedType) f.push({ key: 'type', label: 'Voucher Type', kind: 'picker', title: 'List of Voucher Types', options: typeOpts, initial: pick(typeOpts, value.typeId), heading: 'Voucher' });
    f.push(
      { key: 'number', label: 'Voucher No. contains', kind: 'text', initial: value.number ?? '', heading: fixedType ? 'Voucher' : undefined },
      { key: 'reference', label: 'Reference contains', kind: 'text', initial: value.reference ?? '' },
      { key: 'narration', label: 'Narration contains', kind: 'text', initial: value.narration ?? '', note: 'voucher or line narration' }
    );
    return f;
  }, [lists, mode, fixedType, dates, value]);

  if (!fields) return null;
  return (
    <div className="max-w-3xl">
      <div className="mb-2 text-xs text-tb-muted">All conditions must match. Enter moves to the next field and accepts on the last one. Alt+R clears every filter.</div>
      <Form ref={form} fields={fields} labelWidth={260} onDone={(v) => accept(v)} />
    </div>
  );
}

/** Human summary of an active filter, for the bar above the report. */
function describe(f: VoucherFilter, mode: FilterMode, lists: Lists | null): string[] {
  const out: string[] = [];
  const name = <T extends { id: number; name: string }>(xs: T[] | undefined, id: number) => xs?.find((x) => x.id === id)?.name ?? `#${id}`;
  const pre = mode === 'ledger' ? 'Against ' : '';
  if (f.ledgerId) out.push(`${pre}Ledger: ${name(lists?.ledgers, f.ledgerId)}`);
  if (f.groupId) out.push(`${pre}Group: ${name(lists?.groups, f.groupId)}`);
  if (f.side) out.push(f.side === 'dr' ? 'Debit' : 'Credit');
  if (f.minAmount && f.maxAmount) out.push(`Amount ${fmtAmount(f.minAmount)} to ${fmtAmount(f.maxAmount)}`);
  else if (f.minAmount) out.push(`Amount ≥ ${fmtAmount(f.minAmount)}`);
  else if (f.maxAmount) out.push(`Amount ≤ ${fmtAmount(f.maxAmount)}`);
  if (f.typeId) out.push(`Type: ${name(lists?.types, f.typeId)}`);
  if (f.number?.trim()) out.push(`Vch No. “${f.number.trim()}”`);
  if (f.reference?.trim()) out.push(`Ref “${f.reference.trim()}”`);
  if (f.narration?.trim()) out.push(`Narration “${f.narration.trim()}”`);
  return out;
}

/**
 * Alt+F12 range filter for a voucher list. The report owns the dates (so a register can keep its own range);
 * `setDates` is called when the period in the filter screen changes.
 */
export function useRangeFilter({ mode, fixedType = false, dates, setDates }: { mode: FilterMode; fixedType?: boolean; dates: Dates; setDates: (d: Dates) => void }) {
  const nav = useNav();
  const lists = useLists();
  const [filter, setFilter] = useState<VoucherFilter>({});
  const active = isFilterActive(filter);
  const apply = useCallback(
    (f: VoucherFilter, d: Dates) => {
      setFilter(f);
      if (d.from !== dates.from || d.to !== dates.to) setDates(d);
    },
    [dates.from, dates.to, setDates]
  );
  const open = useCallback(
    () => nav.push(<RangeFilterScreen mode={mode} fixedType={fixedType} value={filter} dates={dates} onApply={apply} />),
    [apply, dates, filter, fixedType, mode, nav]
  );
  const bar: ReactNode = active ? (
    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#ffe3b0] px-2 py-1 text-[13px]">
      <span className="font-bold">Range filter:</span>
      <span>{describe(filter, mode, lists).join('  ·  ')}</span>
      <span className="text-xs italic text-[#7a7a7a]">
        {fmtDate(dates.from)} to {fmtDate(dates.to)}   Alt+F12: change
      </span>
    </div>
  ) : null;
  return {
    filter,
    active,
    bar,
    key: { 'Alt+F12': open } as Record<string, KeyHandler>,
    button: { key: 'Alt+F12', label: active ? 'Range (on)' : 'Range', run: open } as Btn,
  };
}
