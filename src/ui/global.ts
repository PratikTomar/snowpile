/** Script-tag build: styles, `<wfx-*>` elements and `.wfx-*` classes, all live. */
import { defineElements } from './define';
import { enhance } from './enhance';
import { ensureStyles } from './inject';

export * from './index';

if (typeof document !== 'undefined') {
  ensureStyles();
  defineElements();
  const go = () => enhance(document);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}
