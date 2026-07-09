/**
 * Unit tests for View rendering functions
 * Task 4.1: renderTaskList, renderTaskItem, renderEmptyState, updateTaskCounter
 * Requirements: 2.1, 2.2, 2.3, 2.4, 5.7
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { View } from '../../src/app.js';

// ============================================================
// Helpers: build minimal DOM matching index.html structure
// ============================================================
function setupDOM() {
  document.body.innerHTML = `
    <ul id="task-list" class="task-list"></ul>
    <div id="empty-state" hidden>
      <p id="empty-state-message">Tidak ada task. Tambahkan task baru!</p>
    </div>
    <span id="task-counter"></span>
    <button id="clear-completed-btn" hidden></button>
    <span id="input-error" hidden></span>
    <input id="task-input" type="text" />
    <div id="global-error" hidden>
      <span id="global-error-message"></span>
    </div>
  `;
}

function makeTask(overrides = {}) {
  return {
    id: 'aaaaaaaa-0000-4000-a000-000000000001',
    description: 'Contoh task',
    completed: false,
    createdAt: 1700000000000,
    ...overrides,
  };
}

beforeEach(() => {
  setupDOM();
});

// ============================================================
// View.renderTaskList — Requirement 2.1, 2.3
// ============================================================
describe('View.renderTaskList()', () => {
  it('renders a list item for each task (Req 2.1)', () => {
    const tasks = [
      makeTask({ id: 'id-1', description: 'Task satu' }),
      makeTask({ id: 'id-2', description: 'Task dua' }),
      makeTask({ id: 'id-3', description: 'Task tiga' }),
    ];
    View.renderTaskList(tasks);
    const items = document.querySelectorAll('#task-list .task-item');
    expect(items.length).toBe(3);
  });

  it('shows task-list and hides empty-state when tasks exist (Req 2.3)', () => {
    View.renderTaskList([makeTask()]);
    expect(document.getElementById('task-list').hidden).toBe(false);
    expect(document.getElementById('empty-state').hidden).toBe(true);
  });

  it('hides task-list and shows empty-state when list is empty (Req 2.3)', () => {
    View.renderTaskList([]);
    expect(document.getElementById('task-list').hidden).toBe(true);
    expect(document.getElementById('empty-state').hidden).toBe(false);
  });

  it('clears previous task items on re-render', () => {
    View.renderTaskList([makeTask({ id: 'a', description: 'Old task' })]);
    View.renderTaskList([makeTask({ id: 'b', description: 'New task' })]);
    const items = document.querySelectorAll('#task-list .task-item');
    expect(items.length).toBe(1);
    expect(items[0].querySelector('.task-description').textContent).toBe('New task');
  });

  it('renders all tasks when called with an array (full re-render strategy)', () => {
    const tasks = Array.from({ length: 5 }, (_, i) =>
      makeTask({ id: `id-${i}`, description: `Task ${i}`, createdAt: i })
    );
    View.renderTaskList(tasks);
    expect(document.querySelectorAll('#task-list .task-item').length).toBe(5);
  });

  it('does not throw if list element does not exist', () => {
    document.getElementById('task-list').remove();
    expect(() => View.renderTaskList([makeTask()])).not.toThrow();
  });
});

// ============================================================
// View.renderTaskItem — Requirement 2.2, 2.4
// ============================================================
describe('View.renderTaskItem()', () => {
  it('returns an <li> element with class task-item', () => {
    const el = View.renderTaskItem(makeTask());
    expect(el.tagName).toBe('LI');
    expect(el.classList.contains('task-item')).toBe(true);
  });

  it('sets data-id attribute on the list item', () => {
    const task = makeTask({ id: 'unique-id-123' });
    const el = View.renderTaskItem(task);
    expect(el.dataset.id).toBe('unique-id-123');
  });

  it('renders a checkbox that is unchecked for active tasks (Req 2.2)', () => {
    const task = makeTask({ completed: false });
    const el = View.renderTaskItem(task);
    const checkbox = el.querySelector('input[type="checkbox"]');
    expect(checkbox).not.toBeNull();
    expect(checkbox.checked).toBe(false);
  });

  it('renders a checkbox that is checked for completed tasks (Req 2.2)', () => {
    const task = makeTask({ completed: true });
    const el = View.renderTaskItem(task);
    const checkbox = el.querySelector('input[type="checkbox"]');
    expect(checkbox.checked).toBe(true);
  });

  it('applies "completed" CSS class for completed tasks (Req 2.2, strikethrough)', () => {
    const task = makeTask({ completed: true });
    const el = View.renderTaskItem(task);
    expect(el.classList.contains('completed')).toBe(true);
  });

  it('does NOT apply "completed" CSS class for active tasks', () => {
    const task = makeTask({ completed: false });
    const el = View.renderTaskItem(task);
    expect(el.classList.contains('completed')).toBe(false);
  });

  it('renders task description text (Req 2.2)', () => {
    const task = makeTask({ description: 'Beli bahan makanan' });
    const el = View.renderTaskItem(task);
    const label = el.querySelector('.task-description');
    expect(label).not.toBeNull();
    expect(label.textContent).toBe('Beli bahan makanan');
  });

  it('renders a delete button with data-id matching the task id (Req 2.4)', () => {
    const task = makeTask({ id: 'del-id-abc' });
    const el = View.renderTaskItem(task);
    const btn = el.querySelector('.task-delete-btn');
    expect(btn).not.toBeNull();
    expect(btn.dataset.id).toBe('del-id-abc');
  });

  it('delete button has descriptive aria-label', () => {
    const task = makeTask({ description: 'Task untuk dihapus' });
    const el = View.renderTaskItem(task);
    const btn = el.querySelector('.task-delete-btn');
    expect(btn.getAttribute('aria-label')).toContain('Task untuk dihapus');
  });

  it('checkbox has descriptive aria-label', () => {
    const task = makeTask({ description: 'Task dengan label' });
    const el = View.renderTaskItem(task);
    const checkbox = el.querySelector('input[type="checkbox"]');
    expect(checkbox.getAttribute('aria-label')).toContain('Task dengan label');
  });

  it('checkbox id is linked to label via htmlFor (accessibility)', () => {
    const task = makeTask({ id: 'link-id' });
    const el = View.renderTaskItem(task);
    const checkbox = el.querySelector('input[type="checkbox"]');
    const label = el.querySelector('label');
    expect(checkbox.id).toBe('checkbox-link-id');
    expect(label.htmlFor).toBe('checkbox-link-id');
  });
});

// ============================================================
// View.renderEmptyState — Requirement 5.7
// ============================================================
describe('View.renderEmptyState()', () => {
  it('shows "Tidak ada task" message for "all" filter (Req 5.7)', () => {
    View.renderEmptyState('all');
    const msg = document.getElementById('empty-state-message').textContent;
    expect(msg).toContain('Tidak ada task');
  });

  it('shows "Tidak ada task aktif" message for "active" filter (Req 5.7)', () => {
    View.renderEmptyState('active');
    const msg = document.getElementById('empty-state-message').textContent;
    expect(msg).toContain('Tidak ada task aktif');
  });

  it('shows "Tidak ada task selesai" message for "completed" filter (Req 5.7)', () => {
    View.renderEmptyState('completed');
    const msg = document.getElementById('empty-state-message').textContent;
    expect(msg).toContain('Tidak ada task selesai');
  });

  it('does not throw if empty-state-message element does not exist', () => {
    document.getElementById('empty-state-message').remove();
    expect(() => View.renderEmptyState('all')).not.toThrow();
  });
});

// ============================================================
// View.updateTaskCounter — Requirement 2.4
// ============================================================
describe('View.updateTaskCounter()', () => {
  it('updates counter element with total, active, and completed counts', () => {
    View.updateTaskCounter({ total: 5, active: 3, completed: 2 });
    const counter = document.getElementById('task-counter');
    expect(counter.textContent).toContain('3');
    expect(counter.textContent).toContain('2');
    expect(counter.textContent).toContain('5');
  });

  it('handles zero counts without error', () => {
    expect(() => View.updateTaskCounter({ total: 0, active: 0, completed: 0 })).not.toThrow();
    const counter = document.getElementById('task-counter');
    expect(counter.textContent).toContain('0');
  });

  it('does not throw when counter element does not exist', () => {
    document.getElementById('task-counter').remove();
    expect(() => View.updateTaskCounter({ total: 1, active: 1, completed: 0 })).not.toThrow();
  });
});

// ============================================================
// View.renderTaskList integration: empty state message respects filter
// ============================================================
describe('View.renderTaskList + renderEmptyState integration (Req 5.7)', () => {
  it('shows correct empty message for "active" filter when list is empty', () => {
    View.renderEmptyState('active');
    View.renderTaskList([]);
    expect(document.getElementById('empty-state').hidden).toBe(false);
    expect(document.getElementById('empty-state-message').textContent).toContain('Tidak ada task aktif');
  });

  it('shows correct empty message for "completed" filter when list is empty', () => {
    View.renderEmptyState('completed');
    View.renderTaskList([]);
    expect(document.getElementById('empty-state').hidden).toBe(false);
    expect(document.getElementById('empty-state-message').textContent).toContain('Tidak ada task selesai');
  });
});
