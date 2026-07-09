/**
 * Unit tests for View error display functions
 * Task 4.2: showInputError, clearInputError, showGlobalError, clearGlobalError
 * Requirements: 1.5, 3.4, 4.4, 6.4, 7.6
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { View } from '../../src/app.js';

// ============================================================
// DOM setup helpers
// ============================================================

/**
 * Build the minimal DOM elements required by the View error functions.
 * Called in beforeEach to guarantee a clean slate for every test.
 */
function setupDOM() {
  document.body.innerHTML = `
    <input id="task-input" class="task-input" type="text" />
    <span id="input-error" class="input-error" hidden></span>
    <div id="global-error" class="global-error" hidden>
      <span id="global-error-message"></span>
      <button id="global-error-close" class="btn-close">&times;</button>
    </div>
  `;
}

// ============================================================
// showInputError
// ============================================================

describe('View.showInputError()', () => {
  beforeEach(setupDOM);

  it('makes the input-error element visible (Req 1.5)', () => {
    View.showInputError('Deskripsi task tidak boleh kosong.');
    const el = document.getElementById('input-error');
    expect(el.hidden).toBe(false);
  });

  it('displays the provided error message text', () => {
    const msg = 'Deskripsi task tidak boleh kosong.';
    View.showInputError(msg);
    const el = document.getElementById('input-error');
    expect(el.textContent).toBe(msg);
  });

  it('adds the error CSS class to the input field', () => {
    View.showInputError('Error');
    const input = document.getElementById('task-input');
    expect(input.classList.contains('error')).toBe(true);
  });

  it('overwrites any previously shown error message', () => {
    View.showInputError('Pesan pertama');
    View.showInputError('Pesan kedua');
    const el = document.getElementById('input-error');
    expect(el.textContent).toBe('Pesan kedua');
  });

  it('does not throw when DOM elements are missing', () => {
    document.body.innerHTML = ''; // remove all elements
    expect(() => View.showInputError('Error')).not.toThrow();
  });
});

// ============================================================
// clearInputError
// ============================================================

describe('View.clearInputError()', () => {
  beforeEach(setupDOM);

  it('hides the input-error element', () => {
    // First show an error, then clear it
    View.showInputError('Some error');
    View.clearInputError();
    const el = document.getElementById('input-error');
    expect(el.hidden).toBe(true);
  });

  it('removes the error text', () => {
    View.showInputError('Some error');
    View.clearInputError();
    const el = document.getElementById('input-error');
    expect(el.textContent).toBe('');
  });

  it('removes the error CSS class from the input field', () => {
    View.showInputError('Some error');
    View.clearInputError();
    const input = document.getElementById('task-input');
    expect(input.classList.contains('error')).toBe(false);
  });

  it('is safe to call when no error is currently shown', () => {
    expect(() => View.clearInputError()).not.toThrow();
    const el = document.getElementById('input-error');
    expect(el.hidden).toBe(true);
  });

  it('does not throw when DOM elements are missing', () => {
    document.body.innerHTML = '';
    expect(() => View.clearInputError()).not.toThrow();
  });
});

// ============================================================
// showGlobalError
// ============================================================

describe('View.showGlobalError()', () => {
  beforeEach(setupDOM);

  it('makes the global-error banner visible (Req 6.4, 3.4, 4.4, 7.6)', () => {
    View.showGlobalError('Gagal menyimpan perubahan. Silakan coba lagi.');
    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(false);
  });

  it('displays the provided error message text inside the banner', () => {
    const msg = 'Gagal menyimpan perubahan. Silakan coba lagi.';
    View.showGlobalError(msg);
    const msgEl = document.getElementById('global-error-message');
    expect(msgEl.textContent).toBe(msg);
  });

  it('overwrites any previously shown global error message', () => {
    View.showGlobalError('Error pertama');
    View.showGlobalError('Error kedua');
    const msgEl = document.getElementById('global-error-message');
    expect(msgEl.textContent).toBe('Error kedua');
  });

  it('keeps the close button present inside the banner', () => {
    View.showGlobalError('Error');
    const closeBtn = document.getElementById('global-error-close');
    expect(closeBtn).not.toBeNull();
  });

  it('does not throw when DOM elements are missing', () => {
    document.body.innerHTML = '';
    expect(() => View.showGlobalError('Error')).not.toThrow();
  });
});

// ============================================================
// clearGlobalError
// ============================================================

describe('View.clearGlobalError()', () => {
  beforeEach(setupDOM);

  it('hides the global-error banner after it was shown', () => {
    View.showGlobalError('Some global error');
    View.clearGlobalError();
    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(true);
  });

  it('is safe to call when the banner is already hidden', () => {
    expect(() => View.clearGlobalError()).not.toThrow();
    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(true);
  });

  it('does not throw when DOM elements are missing', () => {
    document.body.innerHTML = '';
    expect(() => View.clearGlobalError()).not.toThrow();
  });
});

// ============================================================
// Show / clear interaction
// ============================================================

describe('View error display — show/clear lifecycle', () => {
  beforeEach(setupDOM);

  it('showInputError then clearInputError leaves no error styling', () => {
    View.showInputError('Error!');
    View.clearInputError();
    const input = document.getElementById('task-input');
    const errorEl = document.getElementById('input-error');
    expect(input.classList.contains('error')).toBe(false);
    expect(errorEl.hidden).toBe(true);
    expect(errorEl.textContent).toBe('');
  });

  it('showGlobalError then clearGlobalError hides the banner', () => {
    View.showGlobalError('Storage error');
    View.clearGlobalError();
    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(true);
  });

  it('multiple showInputError calls replace each other (no duplication)', () => {
    View.showInputError('First');
    View.showInputError('Second');
    const allErrors = document.querySelectorAll('#input-error');
    expect(allErrors.length).toBe(1);
    expect(allErrors[0].textContent).toBe('Second');
  });

  it('multiple showGlobalError calls replace each other (no duplication)', () => {
    View.showGlobalError('Error A');
    View.showGlobalError('Error B');
    const allBanners = document.querySelectorAll('#global-error');
    expect(allBanners.length).toBe(1);
    expect(document.getElementById('global-error-message').textContent).toBe('Error B');
  });
});
