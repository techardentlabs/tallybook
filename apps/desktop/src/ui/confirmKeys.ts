export type ConfirmKey = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'> & { isComposing?: boolean; repeat?: boolean };

export type ConfirmAction = { answer: boolean } | { toggle: true } | null;

const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn'];

export function confirmAction(e: ConfirmKey, sel: boolean): ConfirmAction {
  if (e.isComposing || e.repeat) return null;
  const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
  switch (e.key) {
    case 'Enter':
      return { answer: sel };
    case 'Escape':
      return { answer: false };
    case 'ArrowLeft':
    case 'ArrowRight':
    case 'ArrowUp':
    case 'ArrowDown':
    case 'Tab':
      return plain ? { toggle: true } : null;
  }
  if (!plain) return null;
  if (e.key === 'y' || e.key === 'Y') return { answer: true };
  if (e.key === 'n' || e.key === 'N') return { answer: false };
  return null;
}

export interface ConfirmKeyState {
  sel: () => boolean;
  toggle: () => void;
  answer: (yes: boolean) => void;
}

export function listenConfirmKeys(target: EventTarget, state: ConfirmKeyState): () => void {
  let answered = false;
  const on = (ev: Event) => {
    const e = ev as KeyboardEvent;
    if (MODIFIERS.includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (answered) return;
    const action = confirmAction(e, state.sel());
    if (!action) return;
    if ('toggle' in action) return state.toggle();
    answered = true;
    state.answer(action.answer);
  };
  target.addEventListener('keydown', on, { capture: true });
  return () => target.removeEventListener('keydown', on, { capture: true });
}
