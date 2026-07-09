/**
 * Unit tests for event handlers (Controller layer)
 * Task 5.4: Event handler behavior tested indirectly through exported modules
 *           and DOM event dispatch after initApp()-style listener setup.
 * Requirements: 1.3, 1.5, 1.7, 2.5, 3.4, 4.1, 4.2, 4.3, 6.5, 7.6
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AppState, StorageAdapter, TaskStore, View, FilterController } from '../../src/app.js';

// ============================================================
// Full DOM setup (mirrors src/index.html structure)
// ============================================================
function setupFullDOM() {
  document.body.innerHTML = `
    <div class="app-container">
      <div id="global-error" class="global-error" role="alert" hidden>
        <span id="global-error-message"></span>
        <button id="global-error-close" class="btn-close">&times;</button>
      </div>
      <main>
        <section class="input-section">
          <div class="input-group">
            <input
              type="text"
              id="task-input"
              class="task-input"
              placeholder="Tambahkan task baru..."
              maxlength="200"
            />
            <button id="add-button" class="btn btn-primary" type="button">Tambah</button>
          </div>
          <div class="input-meta">
            <span id="input-error" class="input-error" role="alert" hidden></span>
            <span id="input-char-count" class="char-count">0 / 200</span>
          </div>
        </section>
        <section class="filter-section">
          <nav class="filter-controls" role="tablist">
            <button class="filter-btn active" role="tab" aria-selected="true" data-filter="all">Semua</button>
            <button class="filter-btn" role="tab" aria-selected="false" data-filter="active">Belum Selesai</button>
            <button class="filter-btn" role="tab" aria-selected="false" data-filter="completed">Selesai</button>
          </nav>
          <button id="clear-completed-btn" class="btn btn-danger" type="button" hidden>Hapus Selesai</button>
        </section>
        <section class="task-list-section">
          <ul id="task-list" class="task-list" role="list"></ul>
          <div id="empty-state" class="empty-state" hidden>
            <p id="empty-state-message">Tidak ada task. Tambahkan task baru!</p>
          </div>
        </section>
      </main>
      <dialog id="delete-dialog" class="confirm-dialog">
        <h2 id="dialog-title">Konfirmasi Hapus</h2>
        <p>Apakah Anda yakin ingin menghapus task ini?</p>
        <div class="dialog-actions">
          <button id="confirm-delete-btn" class="btn btn-danger" type="button">Hapus</button>
          <button id="cancel-delete-btn" class="btn btn-secondary" type="button">Batal</button>
        </div>
      </dialog>
    </div>
  `;

  // jsdom does not implement showModal/close natively — stub them
  const dialog = document.getElementById('delete-dialog');
  dialog.showModal = vi.fn(() => { dialog.setAttribute('open', ''); });
  dialog.close     = vi.fn(() => { dialog.removeAttribute('open'); });
}

/**
 * Attach the same listeners that initApp() attaches, without loading storage.
 * We import the handlers indirectly by re-creating the same event wiring logic
 * using the actual app module's exported objects.
 *
 * Because the handler functions are not exported we wire them here using the
 * same dispatch logic present in initApp():  we re-import app.js and attach
 * a DOMContentLoaded-independent copy of the listeners.
 */
function attachListeners() {
  // Dynamically import so each test gets a fresh call path.
  // Since app.js exports the modules but not handlers, we replicate the wiring
  // by using a fresh script-tag-like approach: dispatch events and let the
  // already-registered DOMContentLoaded from the module bootstrap handle it,
  // OR directly use the private handlers via triggering DOM events on the elements.
  //
  // The simplest approach: fire initApp manually by dispatching DOMContentLoaded.
  // But app.js registers the handler with `document.addEventListener('DOMContentLoaded', initApp)`.
  // Because the module is already loaded, DOMContentLoaded won't re-fire.
  //
  // Instead, we attach listeners manually using the same event wiring from initApp()
  // by importing and executing inline — replicating the exact lines from initApp().

  const addBtn          = document.getElementById('add-button');
  const taskInput       = document.getElementById('task-input');
  const taskList        = document.getElementById('task-list');
  const filterControls  = document.querySelector('.filter-controls');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');
  const confirmDeleteBtn  = document.getElementById('confirm-delete-btn');
  const cancelDeleteBtn   = document.getElementById('cancel-delete-btn');
  const globalErrorClose  = document.getElementById('global-error-close');

  // Re-create the same handler closures that initApp() creates.
  // These reference the same exported module singletons (AppState, TaskStore, etc.)
  // so their mutations are observable via those exports.

  function onAddButtonClick() {
    const input = document.getElementById('task-input');
    if (!input) return;

    const value = input.value;
    const trimmed = value.trim();

    View.clearInputError();
    View.clearGlobalError();

    if (trimmed.length === 0) {
      View.showInputError('Deskripsi task tidak boleh kosong.');
      input.focus();
      return;
    }

    if (trimmed.length > 200) {
      View.showInputError('Deskripsi task tidak boleh melebihi 200 karakter.');
      input.focus();
      return;
    }

    const displayCount = TaskStore.filter('all').length;
    if (displayCount >= TaskStore.DISPLAY_LIMIT) {
      View.showInputError(`Batas maksimal ${TaskStore.DISPLAY_LIMIT} task tercapai.`);
      return;
    }

    const task = TaskStore.add(trimmed);
    if (task === null) {
      View.showInputError('Gagal menambahkan task. Silakan coba lagi.');
      return;
    }

    input.value = '';
    FilterController.apply();
    input.focus();
  }

  function onInputKeydown(event) {
    if (event.key === 'Enter') {
      onAddButtonClick();
    }
  }

  function onCheckboxChange(event) {
    const li = event.target.closest('.task-item');
    if (!li) return;
    const id = li.dataset.id;
    if (!id) return;

    const success = TaskStore.toggleComplete(id);
    if (!success) {
      event.target.checked = !event.target.checked;
      View.showGlobalError('Gagal menyimpan perubahan. Silakan coba lagi.');
      return;
    }

    View.clearGlobalError();
    FilterController.apply();
  }

  function onDeleteClick(event) {
    const btn = event.target.closest('.task-delete-btn');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!id) return;

    AppState.pendingDeleteId = id;

    const dialog = document.getElementById('delete-dialog');
    if (dialog) {
      dialog.showModal();
      const cancelBtn = document.getElementById('cancel-delete-btn');
      if (cancelBtn) cancelBtn.focus();
    }
  }

  function onConfirmDelete() {
    const id = AppState.pendingDeleteId;
    AppState.pendingDeleteId = null;

    const dialog = document.getElementById('delete-dialog');
    if (dialog) dialog.close();

    if (id) {
      TaskStore.remove(id);
      View.clearGlobalError();
      FilterController.apply();
    }
  }

  function onCancelDelete() {
    AppState.pendingDeleteId = null;
    const dialog = document.getElementById('delete-dialog');
    if (dialog) dialog.close();
  }

  function onClearCompleted() {
    const success = TaskStore.removeAllCompleted();
    if (!success) {
      View.showGlobalError('Gagal menghapus task selesai. Silakan coba lagi.');
      FilterController.apply();
      return;
    }
    View.clearGlobalError();
    FilterController.apply();
  }

  if (addBtn)           addBtn.addEventListener('click', onAddButtonClick);
  if (taskInput) {
    taskInput.addEventListener('keydown', onInputKeydown);
  }
  if (taskList) {
    taskList.addEventListener('change', onCheckboxChange);
    taskList.addEventListener('click', onDeleteClick);
  }
  if (clearCompletedBtn) clearCompletedBtn.addEventListener('click', onClearCompleted);
  if (confirmDeleteBtn)  confirmDeleteBtn.addEventListener('click', onConfirmDelete);
  if (cancelDeleteBtn)   cancelDeleteBtn.addEventListener('click', onCancelDelete);
  if (globalErrorClose)  globalErrorClose.addEventListener('click', () => View.clearGlobalError());
}

// ============================================================
// Global beforeEach / afterEach
// ============================================================
beforeEach(() => {
  AppState.tasks = [];
  AppState.activeFilter = 'all';
  AppState.pendingDeleteId = null;
  FilterController.current = 'all';
  StorageAdapter.clear();
  setupFullDOM();
  attachListeners();
  // Initial render so the task list is up to date
  FilterController.apply();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ============================================================
// 1. Enter key → same result as clicking Add button (Req 1.3)
// ============================================================
describe('Enter key on input triggers add (Req 1.3)', () => {
  it('adds a task when Enter is pressed with valid input', () => {
    const input = document.getElementById('task-input');
    input.value = 'Task via Enter';

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(TaskStore.getAll().length).toBe(1);
    expect(TaskStore.getAll()[0].description).toBe('Task via Enter');
  });

  it('produces the same result as clicking the Add button', () => {
    const input = document.getElementById('task-input');

    // Add via Enter
    input.value = 'Task via Enter';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const countAfterEnter = TaskStore.getAll().length;

    // Add via button click
    input.value = 'Task via Button';
    document.getElementById('add-button').click();
    const countAfterClick = TaskStore.getAll().length;

    expect(countAfterEnter).toBe(1);
    expect(countAfterClick).toBe(2);
  });

  it('clears the input field after adding via Enter', () => {
    const input = document.getElementById('task-input');
    input.value = 'Will be cleared';

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(input.value).toBe('');
  });

  it('does NOT add a task when another key is pressed', () => {
    const input = document.getElementById('task-input');
    input.value = 'Draft';

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));

    expect(TaskStore.getAll().length).toBe(0);
  });

  it('shows error and does NOT add when Enter is pressed with empty input (Req 1.5)', () => {
    const input = document.getElementById('task-input');
    input.value = '';

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(TaskStore.getAll().length).toBe(0);
    const errorEl = document.getElementById('input-error');
    expect(errorEl.hidden).toBe(false);
  });
});

// ============================================================
// 2. Confirmation dialog — open, confirm, cancel (Req 4.1, 4.2, 4.3)
// ============================================================
describe('Delete confirmation dialog (Req 4.1, 4.2, 4.3)', () => {
  let task;
  beforeEach(() => {
    task = TaskStore.add('Task to delete');
    FilterController.apply(); // render task into DOM
  });

  it('clicking delete button sets pendingDeleteId and opens dialog (Req 4.1)', () => {
    const taskList = document.getElementById('task-list');
    const deleteBtn = taskList.querySelector('.task-delete-btn');
    expect(deleteBtn).not.toBeNull();

    deleteBtn.click();

    expect(AppState.pendingDeleteId).toBe(task.id);
    const dialog = document.getElementById('delete-dialog');
    expect(dialog.showModal).toHaveBeenCalled();
  });

  it('confirming delete removes the task and closes the dialog (Req 4.2)', () => {
    // Simulate opening the dialog
    AppState.pendingDeleteId = task.id;

    const confirmBtn = document.getElementById('confirm-delete-btn');
    confirmBtn.click();

    expect(TaskStore.getById(task.id)).toBeUndefined();
    expect(AppState.pendingDeleteId).toBeNull();
    const dialog = document.getElementById('delete-dialog');
    expect(dialog.close).toHaveBeenCalled();
  });

  it('cancelling delete keeps the task and closes the dialog (Req 4.3)', () => {
    // Simulate opening the dialog
    AppState.pendingDeleteId = task.id;

    const cancelBtn = document.getElementById('cancel-delete-btn');
    cancelBtn.click();

    expect(TaskStore.getById(task.id)).toBeDefined();
    expect(AppState.pendingDeleteId).toBeNull();
    const dialog = document.getElementById('delete-dialog');
    expect(dialog.close).toHaveBeenCalled();
  });

  it('confirmed delete triggers a re-render removing the item from the list', () => {
    AppState.pendingDeleteId = task.id;
    document.getElementById('confirm-delete-btn').click();

    const taskList = document.getElementById('task-list');
    const remaining = taskList.querySelectorAll('.task-item');
    expect(remaining.length).toBe(0);
  });
});

// ============================================================
// 3. Rollback — toggleComplete when save fails (Req 3.4)
// ============================================================
describe('Checkbox change rollback on save failure (Req 3.4)', () => {
  it('rolls back checkbox when StorageAdapter.save returns false', () => {
    const task = TaskStore.add('Rollback checkbox');
    FilterController.apply(); // render into DOM

    const taskList = document.getElementById('task-list');
    const checkbox = taskList.querySelector('.task-checkbox');
    expect(checkbox).not.toBeNull();
    expect(checkbox.checked).toBe(false);

    // Spy AFTER add() so the mock is not consumed by the add's internal save.
    // mockReturnValue (persistent) ensures the next save call from toggleComplete fails.
    const saveSpy = vi.spyOn(StorageAdapter, 'save').mockReturnValue(false);

    // Simulate what the browser does: it flips checked to true BEFORE firing change.
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));

    // Restore spy
    saveSpy.mockRestore();

    // The handler should have rolled back: event.target.checked = !event.target.checked
    // which flips it back to false.
    expect(checkbox.checked).toBe(false);
    // The task in memory must also remain unchanged
    expect(TaskStore.getById(task.id).completed).toBe(false);
  });

  it('shows global error banner when toggleComplete save fails', () => {
    TaskStore.add('Failing toggle');
    FilterController.apply();

    const saveSpy = vi.spyOn(StorageAdapter, 'save').mockReturnValue(false);

    const checkbox = document.querySelector('.task-checkbox');
    // Simulate real browser: checkbox flips to true before change fires
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    saveSpy.mockRestore();

    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(false);
    expect(document.getElementById('global-error-message').textContent).toContain('Gagal');
  });

  it('does NOT show global error when save succeeds', () => {
    TaskStore.add('Successful toggle');
    FilterController.apply();

    const checkbox = document.querySelector('.task-checkbox');
    // Simulate real browser behavior: checkbox flips before change fires
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));

    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(true);
  });
});

// ============================================================
// 4. Rollback — removeAllCompleted when save fails (Req 7.6)
// ============================================================
describe('Clear completed rollback on save failure (Req 7.6)', () => {
  it('rolls back AppState.tasks when StorageAdapter.save fails', () => {
    const t1 = TaskStore.add('Active task');
    const t2 = TaskStore.add('Completed task');
    t2.completed = true;
    FilterController.apply();

    const countBefore = AppState.tasks.length;

    // Make the next save (from removeAllCompleted) fail
    vi.spyOn(StorageAdapter, 'save').mockReturnValue(false);

    const clearBtn = document.getElementById('clear-completed-btn');
    clearBtn.hidden = false; // make it clickable
    clearBtn.click();

    // Tasks must be restored
    expect(AppState.tasks.length).toBe(countBefore);
    expect(TaskStore.getById(t2.id)).toBeDefined();
  });

  it('shows global error banner when removeAllCompleted save fails', () => {
    const t = TaskStore.add('Done task');
    t.completed = true;
    FilterController.apply();

    vi.spyOn(StorageAdapter, 'save').mockReturnValue(false);

    const clearBtn = document.getElementById('clear-completed-btn');
    clearBtn.hidden = false;
    clearBtn.click();

    const banner = document.getElementById('global-error');
    expect(banner.hidden).toBe(false);
    expect(document.getElementById('global-error-message').textContent).toContain('Gagal');
  });
});

// ============================================================
// 5. Character limit enforcement — 200 chars max (Req 1.7)
// ============================================================
describe('Character limit enforcement: 200 chars max (Req 1.7)', () => {
  it('shows error and does NOT add task when input exceeds 200 characters', () => {
    const input = document.getElementById('task-input');
    input.value = 'a'.repeat(201);

    document.getElementById('add-button').click();

    expect(TaskStore.getAll().length).toBe(0);
    const errorEl = document.getElementById('input-error');
    expect(errorEl.hidden).toBe(false);
    expect(errorEl.textContent).toContain('200');
  });

  it('adds task successfully when input is exactly 200 characters', () => {
    const input = document.getElementById('task-input');
    input.value = 'a'.repeat(200);

    document.getElementById('add-button').click();

    expect(TaskStore.getAll().length).toBe(1);
    expect(TaskStore.getAll()[0].description.length).toBe(200);
  });

  it('shows error for 201 chars entered via Enter key', () => {
    const input = document.getElementById('task-input');
    input.value = 'x'.repeat(201);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(TaskStore.getAll().length).toBe(0);
    expect(document.getElementById('input-error').hidden).toBe(false);
  });
});

// ============================================================
// 6. Display limit enforcement — 100 tasks max in UI (Req 2.5)
// ============================================================
describe('Display limit enforcement: 100 tasks max in UI (Req 2.5)', () => {
  it('shows limit error when 100 tasks already exist and user tries to add more', () => {
    // Fill up to DISPLAY_LIMIT
    for (let i = 0; i < TaskStore.DISPLAY_LIMIT; i++) {
      AppState.tasks.push({
        id: `id-${i}`,
        description: `Task ${i}`,
        completed: false,
        createdAt: i,
      });
    }
    FilterController.apply();

    const input = document.getElementById('task-input');
    input.value = 'One too many';
    document.getElementById('add-button').click();

    const errorEl = document.getElementById('input-error');
    expect(errorEl.hidden).toBe(false);
    expect(errorEl.textContent).toContain('100');
    // Task count must remain at DISPLAY_LIMIT
    expect(TaskStore.getAll().length).toBe(TaskStore.DISPLAY_LIMIT);
  });

  it('does NOT add a 101st task via Enter key', () => {
    for (let i = 0; i < TaskStore.DISPLAY_LIMIT; i++) {
      AppState.tasks.push({
        id: `id-${i}`,
        description: `Task ${i}`,
        completed: false,
        createdAt: i,
      });
    }

    const input = document.getElementById('task-input');
    input.value = 'Overflow task';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(TaskStore.getAll().length).toBe(TaskStore.DISPLAY_LIMIT);
  });

  it('adds a task normally when count is below the limit', () => {
    const input = document.getElementById('task-input');
    input.value = 'Valid task';
    document.getElementById('add-button').click();

    expect(TaskStore.getAll().length).toBe(1);
    const errorEl = document.getElementById('input-error');
    expect(errorEl.hidden).toBe(true);
  });
});

// ============================================================
// 7. Empty / whitespace input rejected (Req 1.5)
// ============================================================
describe('Empty and whitespace input rejected (Req 1.5)', () => {
  it('shows error for empty input when Add button is clicked', () => {
    const input = document.getElementById('task-input');
    input.value = '';
    document.getElementById('add-button').click();

    expect(TaskStore.getAll().length).toBe(0);
    expect(document.getElementById('input-error').hidden).toBe(false);
  });

  it('shows error for whitespace-only input', () => {
    const input = document.getElementById('task-input');
    input.value = '   ';
    document.getElementById('add-button').click();

    expect(TaskStore.getAll().length).toBe(0);
    expect(document.getElementById('input-error').hidden).toBe(false);
  });
});

// ============================================================
// 8. Global error close button (Req 6.5)
// ============================================================
describe('Global error close button (Req 6.5)', () => {
  it('hides the global error banner when close button is clicked', () => {
    View.showGlobalError('Some error occurred');
    expect(document.getElementById('global-error').hidden).toBe(false);

    document.getElementById('global-error-close').click();

    expect(document.getElementById('global-error').hidden).toBe(true);
  });
});
