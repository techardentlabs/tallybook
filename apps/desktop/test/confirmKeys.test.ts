import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmAction, listenConfirmKeys, type ConfirmKey } from '../src/ui/confirmKeys.ts';

const k = (key: string, mods: Partial<ConfirmKey> = {}): ConfirmKey => ({ key, altKey: false, ctrlKey: false, metaKey: false, ...mods });

function keydown(key: string, mods: Partial<ConfirmKey> = {}): Event {
  return Object.assign(new Event('keydown', { cancelable: true }), k(key, mods));
}

function harness(initial = true) {
  const target = new EventTarget();
  let sel = initial;
  const answers: boolean[] = [];
  const underneath: string[] = [];
  const stop = listenConfirmKeys(target, { sel: () => sel, toggle: () => (sel = !sel), answer: (v) => answers.push(v) });
  target.addEventListener('keydown', (e) => underneath.push((e as KeyboardEvent).key));
  return { target, answers, underneath, stop, sel: () => sel };
}

test('Return and Enter answer the highlighted choice, which starts on Yes', () => {
  assert.deepEqual(confirmAction(k('Enter'), true), { answer: true });
  assert.deepEqual(confirmAction(k('Enter'), false), { answer: false });
  assert.deepEqual(confirmAction(k('Enter', { metaKey: true }), true), { answer: true });
});

test('Esc answers No', () => {
  assert.deepEqual(confirmAction(k('Escape'), true), { answer: false });
});

test('Y and N answer directly, case-insensitive, but not with Cmd/Ctrl/Alt', () => {
  assert.deepEqual(confirmAction(k('y'), false), { answer: true });
  assert.deepEqual(confirmAction(k('Y'), false), { answer: true });
  assert.deepEqual(confirmAction(k('n'), true), { answer: false });
  assert.equal(confirmAction(k('y', { metaKey: true }), false), null);
  assert.equal(confirmAction(k('n', { ctrlKey: true }), true), null);
});

test('arrows and Tab move the highlight', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab']) assert.deepEqual(confirmAction(k(key), true), { toggle: true });
});

test('IME composition and auto-repeat never answer', () => {
  assert.equal(confirmAction(k('Enter', { isComposing: true }), true), null);
  assert.equal(confirmAction(k('Enter', { repeat: true }), true), null);
});

test('Esc then Return on a Quit prompt quits', () => {
  const h = harness();
  h.target.dispatchEvent(keydown('Enter'));
  assert.deepEqual(h.answers, [true]);
});

test('keys never reach the screen underneath while the prompt is open', () => {
  const h = harness();
  const enter = keydown('Enter');
  h.target.dispatchEvent(enter);
  assert.equal(enter.defaultPrevented, true);
  const typed = keydown('a');
  h.target.dispatchEvent(typed);
  assert.equal(typed.defaultPrevented, true);
  assert.deepEqual(h.underneath, []);
});

test('modifier presses pass through untouched', () => {
  const h = harness();
  const meta = keydown('Meta', { metaKey: true });
  h.target.dispatchEvent(meta);
  assert.equal(meta.defaultPrevented, false);
  assert.deepEqual(h.underneath, ['Meta']);
  assert.deepEqual(h.answers, []);
});

test('Tab to No then Return answers No; Esc answers No', () => {
  const a = harness();
  a.target.dispatchEvent(keydown('Tab'));
  a.target.dispatchEvent(keydown('Enter'));
  assert.deepEqual(a.answers, [false]);
  const b = harness();
  b.target.dispatchEvent(keydown('Escape'));
  assert.deepEqual(b.answers, [false]);
});

test('answers once, even if more keys arrive before the prompt closes', () => {
  const h = harness();
  h.target.dispatchEvent(keydown('Enter'));
  h.target.dispatchEvent(keydown('Escape'));
  assert.deepEqual(h.answers, [true]);
});

test('stops listening once closed', () => {
  const h = harness();
  h.stop();
  h.target.dispatchEvent(keydown('Enter'));
  assert.deepEqual(h.answers, []);
  assert.deepEqual(h.underneath, ['Enter']);
});
