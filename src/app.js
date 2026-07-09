// ============================================================
// Data Models
// ============================================================

/**
 * @typedef {Object} Task
 * @property {string}  id          - UUID v4, unik per task
 * @property {string}  description - teks task, 1–200 karakter, sudah di-trim
 * @property {boolean} completed   - true jika selesai
 * @property {number}  createdAt   - Unix timestamp (ms) saat task dibuat
 */

/**
 * @typedef {'all' | 'active' | 'completed'} FilterStatus
 */

/**
 * Global application state.
 * @type {{ tasks: Task[], activeFilter: FilterStatus, pendingDeleteId: string | null }}
 */
const AppState = {
  tasks: [],
  activeFilter: 'all',
  pendingDeleteId: null,
};

// ============================================================
// StorageAdapter
// ============================================================

/**
 * Thin abstraction over localStorage with error handling.
 */
const StorageAdapter = {
  KEY: 'todolist_tasks',

  /**
   * Load tasks from localStorage.
   * Returns null if no data exists or data is invalid/corrupt.
   * Never throws.
   * @returns {Task[] | null}
   */
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw === null) return null;

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;

      // Validate and filter items — drop any that are malformed
      const valid = parsed.filter((item) => this._isValidTask(item));

      // If every item was invalid and original array was non-empty, treat as corrupt
      if (parsed.length > 0 && valid.length === 0) return null;

      return valid;
    } catch {
      return null;
    }
  },

  /**
   * Save tasks array to localStorage.
   * Returns false if saving fails (e.g. QuotaExceededError).
   * @param {Task[]} tasks
   * @returns {boolean}
   */
  save(tasks) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(tasks));
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Remove the stored task list from localStorage.
   */
  clear() {
    try {
      localStorage.removeItem(this.KEY);
    } catch {
      // ignore
    }
  },

  /**
   * Validate a single task object.
   * @param {unknown} item
   * @returns {boolean}
   */
  _isValidTask(item) {
    if (!item || typeof item !== 'object') return false;
    if (typeof item.id !== 'string' || item.id.trim() === '') return false;
    if (
      typeof item.description !== 'string' ||
      item.description.trim().length === 0 ||
      item.description.length > 200
    )
      return false;
    if (typeof item.completed !== 'boolean') return false;
    if (typeof item.createdAt !== 'number') return false;
    return true;
  },
};

// ============================================================
// TaskStore (Model)
// ============================================================

/**
 * In-memory task store backed by StorageAdapter.
 */
const TaskStore = {
  /** Maximum tasks that can be displayed in the UI */
  DISPLAY_LIMIT: 100,
  /** Maximum tasks that can be stored */
  STORAGE_LIMIT: 500,

  // ---- Accessors ----

  /** @returns {Task[]} all tasks sorted oldest-first */
  getAll() {
    return [...AppState.tasks].sort((a, b) => a.createdAt - b.createdAt);
  },

  /**
   * @param {string} id
   * @returns {Task | undefined}
   */
  getById(id) {
    return AppState.tasks.find((t) => t.id === id);
  },

  /**
   * @returns {{ total: number, completed: number, active: number }}
   */
  count() {
    const total = AppState.tasks.length;
    const completed = AppState.tasks.filter((t) => t.completed).length;
    return { total, completed, active: total - completed };
  },

  // ---- Mutations ----

  /**
   * Add a new task. Returns the new task, or null on validation/limit failure.
   * @param {string} description
   * @returns {Task | null}
   */
  add(description) {
    const trimmed = typeof description === 'string' ? description.trim() : '';

    if (trimmed.length === 0 || trimmed.length > 200) return null;

    const displayCount = this.getAll().length;
    if (displayCount >= this.DISPLAY_LIMIT) return null;
    if (AppState.tasks.length >= this.STORAGE_LIMIT) return null;

    /** @type {Task} */
    const task = {
      id: _generateUUID(),
      description: trimmed,
      completed: false,
      createdAt: Date.now(),
    };

    AppState.tasks.push(task);
    this.saveToStorage();
    return task;
  },

  /**
   * Toggle the completed status of a task.
   * Returns false if the task is not found or saving fails (caller should rollback UI).
   * @param {string} id
   * @returns {boolean}
   */
  toggleComplete(id) {
    const task = this.getById(id);
    if (!task) return false;

    const previous = task.completed;
    task.completed = !task.completed;

    const saved = this.saveToStorage();
    if (!saved) {
      task.completed = previous; // rollback
      return false;
    }
    return true;
  },

  /**
   * Remove a task by id.
   * @param {string} id
   * @returns {boolean}
   */
  remove(id) {
    const idx = AppState.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return false;

    AppState.tasks.splice(idx, 1);
    this.saveToStorage();
    return true;
  },

  /**
   * Remove all completed tasks.
   * Returns false if saving fails (caller should rollback).
   * @returns {boolean}
   */
  removeAllCompleted() {
    const before = [...AppState.tasks];
    AppState.tasks = AppState.tasks.filter((t) => !t.completed);

    const saved = this.saveToStorage();
    if (!saved) {
      AppState.tasks = before; // rollback
      return false;
    }
    return true;
  },

  /**
   * Return tasks matching the given filter.
   * @param {FilterStatus} status
   * @returns {Task[]}
   */
  filter(status) {
    const all = this.getAll();
    if (status === 'active') return all.filter((t) => !t.completed);
    if (status === 'completed') return all.filter((t) => t.completed);
    return all; // 'all'
  },

  // ---- Storage helpers ----

  /** Load state from StorageAdapter into AppState. */
  loadFromStorage() {
    const loaded = StorageAdapter.load();
    if (loaded === null) {
      AppState.tasks = [];
      StorageAdapter.save([]); // overwrite corrupt data
    } else {
      AppState.tasks = loaded;
    }
  },

  /**
   * Persist current AppState.tasks to StorageAdapter.
   * @returns {boolean}
   */
  saveToStorage() {
    return StorageAdapter.save(AppState.tasks);
  },
};

// ============================================================
// View
// ============================================================

/**
 * Render functions — pure DOM mutations, no state changes.
 */
const View = {
  // ---- Task list rendering ----

  /**
   * Full re-render of the task list container.
   * @param {Task[]} tasks
   */
  renderTaskList(tasks) {
    const list = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    if (!list || !emptyState) return;

    list.innerHTML = '';

    if (tasks.length === 0) {
      list.hidden = true;
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
      list.hidden = false;
      tasks.forEach((task) => {
        list.appendChild(this.renderTaskItem(task));
      });
    }
  },

  /**
   * Create a task item element.
   * @param {Task} task
   * @returns {HTMLLIElement}
   */
  renderTaskItem(task) {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;
    li.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.id = `checkbox-${task.id}`;
    checkbox.setAttribute('aria-label', `Tandai selesai: ${task.description}`);

    const label = document.createElement('label');
    label.htmlFor = `checkbox-${task.id}`;
    label.className = 'task-description';
    label.textContent = task.description;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'task-delete-btn';
    deleteBtn.dataset.id = task.id;
    deleteBtn.setAttribute('aria-label', `Hapus task: ${task.description}`);
    deleteBtn.textContent = '×';

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(deleteBtn);

    return li;
  },

  /**
   * Update the empty-state message text based on the current filter.
   * @param {FilterStatus} filterStatus
   */
  renderEmptyState(filterStatus) {
    const msg = document.getElementById('empty-state-message');
    if (!msg) return;
    if (filterStatus === 'active') {
      msg.textContent = 'Tidak ada task aktif.';
    } else if (filterStatus === 'completed') {
      msg.textContent = 'Tidak ada task selesai.';
    } else {
      msg.textContent = 'Tidak ada task. Tambahkan task baru!';
    }
  },

  /**
   * Update the task counter display (if a counter element exists).
   * @param {{ total: number, completed: number, active: number }} count
   */
  updateTaskCounter(count) {
    // Reserved for a counter element — not rendered in current HTML but kept for extensibility
    const el = document.getElementById('task-counter');
    if (!el) return;
    el.textContent = `${count.active} aktif · ${count.completed} selesai · ${count.total} total`;
  },

  /**
   * Show or hide the "Hapus Selesai" button.
   * @param {boolean} hasCompleted
   */
  toggleClearCompletedButton(hasCompleted) {
    const btn = document.getElementById('clear-completed-btn');
    if (!btn) return;
    btn.hidden = !hasCompleted;
  },

  // ---- Error display ----

  /**
   * @param {string} message
   */
  showInputError(message) {
    const el = document.getElementById('input-error');
    const input = document.getElementById('task-input');
    if (el) {
      el.textContent = message;
      el.hidden = false;
    }
    if (input) input.classList.add('error');
  },

  clearInputError() {
    const el = document.getElementById('input-error');
    const input = document.getElementById('task-input');
    if (el) {
      el.textContent = '';
      el.hidden = true;
    }
    if (input) input.classList.remove('error');
  },

  /**
   * @param {string} message
   */
  showGlobalError(message) {
    const banner = document.getElementById('global-error');
    const msg = document.getElementById('global-error-message');
    if (banner) banner.hidden = false;
    if (msg) msg.textContent = message;
  },

  clearGlobalError() {
    const banner = document.getElementById('global-error');
    if (banner) banner.hidden = true;
  },
};

// ============================================================
// FilterController
// ============================================================

const FilterController = {
  /** @type {FilterStatus} */
  current: 'all',

  /**
   * @param {FilterStatus} status
   */
  set(status) {
    this.current = status;
    AppState.activeFilter = status;
    this._updateButtonStates(status);
    this.apply();
  },

  /** @returns {FilterStatus} */
  get() {
    return this.current;
  },

  /** Apply the current filter to the View. */
  apply() {
    const filtered = TaskStore.filter(this.current);
    View.renderEmptyState(this.current);
    View.renderTaskList(filtered);
    View.updateTaskCounter(TaskStore.count());
    View.toggleClearCompletedButton(TaskStore.count().completed > 0);
  },

  /**
   * Update aria-selected / active class on filter buttons.
   * @param {FilterStatus} status
   */
  _updateButtonStates(status) {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach((btn) => {
      const active = btn.dataset.filter === status;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  },
};

// ============================================================
// Utility: UUID v4 generator
// ============================================================

/**
 * Generate a RFC 4122-compliant UUID v4.
 * Uses crypto.randomUUID() when available, falls back to Math.random().
 * @returns {string}
 */
function _generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================
// Event Handlers (Controller)
// ============================================================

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
  _updateCharCount('');
  FilterController.apply();
  input.focus();
}

function onInputKeydown(event) {
  if (event.key === 'Enter') {
    onAddButtonClick();
  }
}

function onInputChange(event) {
  const value = event.target.value;
  _updateCharCount(value);
  View.clearInputError();

  const addBtn = document.getElementById('add-button');
  if (addBtn) {
    addBtn.disabled = TaskStore.filter('all').length >= TaskStore.DISPLAY_LIMIT;
  }
}

function onCheckboxChange(event) {
  const li = event.target.closest('.task-item');
  if (!li) return;
  const id = li.dataset.id;
  if (!id) return;

  const success = TaskStore.toggleComplete(id);
  if (!success) {
    // Rollback checkbox state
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

function onFilterChange(event) {
  const btn = event.target.closest('.filter-btn');
  if (!btn) return;
  const status = btn.dataset.filter;
  if (status === 'all' || status === 'active' || status === 'completed') {
    FilterController.set(status);
  }
}

function onClearCompleted() {
  const snapshot = [...AppState.tasks];
  const success = TaskStore.removeAllCompleted();
  if (!success) {
    // Rollback already done inside TaskStore.removeAllCompleted
    View.showGlobalError('Gagal menghapus task selesai. Silakan coba lagi.');
    FilterController.apply();
    return;
  }
  View.clearGlobalError();
  FilterController.apply();
}

// ============================================================
// Helpers
// ============================================================

/**
 * Update the character counter display.
 * @param {string} value
 */
function _updateCharCount(value) {
  const counter = document.getElementById('input-char-count');
  if (!counter) return;
  const len = value.length;
  counter.textContent = `${len} / 200`;
  counter.classList.toggle('limit-reached', len >= 200);
}

// ============================================================
// App Initialization
// ============================================================

function initApp() {
  // Load persisted data
  TaskStore.loadFromStorage();

  // Set default filter
  FilterController.current = 'all';
  AppState.activeFilter = 'all';

  // Initial render
  FilterController.apply();
  FilterController._updateButtonStates('all');

  // Attach event listeners
  const addBtn = document.getElementById('add-button');
  const taskInput = document.getElementById('task-input');
  const taskList = document.getElementById('task-list');
  const filterControls = document.querySelector('.filter-controls');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
  const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
  const globalErrorClose = document.getElementById('global-error-close');

  if (addBtn) addBtn.addEventListener('click', onAddButtonClick);
  if (taskInput) {
    taskInput.addEventListener('keydown', onInputKeydown);
    taskInput.addEventListener('input', onInputChange);
  }
  if (taskList) {
    taskList.addEventListener('change', onCheckboxChange);
    taskList.addEventListener('click', onDeleteClick);
  }
  if (filterControls) filterControls.addEventListener('click', onFilterChange);
  if (clearCompletedBtn) clearCompletedBtn.addEventListener('click', onClearCompleted);
  if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', onConfirmDelete);
  if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', onCancelDelete);
  if (globalErrorClose) globalErrorClose.addEventListener('click', () => View.clearGlobalError());
}

// Bootstrap
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', initApp);
}

// ============================================================
// Exports for testing (ESM)
// ============================================================
export { AppState, StorageAdapter, TaskStore, View, FilterController };
