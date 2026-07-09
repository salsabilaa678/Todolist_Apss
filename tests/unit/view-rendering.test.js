/**
 * Unit tests for View rendering functions
 * Task 4.5: renderEmptyState, renderTaskList, renderTaskItem, updateTaskCounter
 * Requirements: 2.2, 2.4, 5.7
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { View } from '../../src/app.js';

// ============================================================
// DOM setup
// ============================================================
function setupDOM() {
  document.body.innerHTML = `
    <ul id="task-list" class="task-list"></ul>
    <div id="empty-state" hidden>
      <p id="empty-state-message">Tidak ada task. Tambahkan task baru!</p>
    </div>
    <span id="task-counter"></span>
  `;
}

function makeTask(overrides = {}) {
  return {
    id: 'test-id-0001',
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
// 1. renderEmptyState — correct message for each filter (Req 5.7)
// ============================================================
describe('View.renderEmptyState() — pesan sesuai filter (Req 5.7)', () => {
  it('menampilkan pesan umum untuk filter "all"', () => {
    View.renderEmptyState('all');
    expect(document.getElementById('empty-state-message').textContent).toBe(
      'Tidak ada task. Tambahkan task baru!'
    );
  });

  it('menampilkan pesan khusus untuk filter "active"', () => {
    View.renderEmptyState('active');
    expect(document.getElementById('empty-state-message').textContent).toBe(
      'Tidak ada task aktif.'
    );
  });

  it('menampilkan pesan khusus untuk filter "completed"', () => {
    View.renderEmptyState('completed');
    expect(document.getElementById('empty-state-message').textContent).toBe(
      'Tidak ada task selesai.'
    );
  });

  it('tidak melempar error jika elemen empty-state-message tidak ada', () => {
    document.getElementById('empty-state-message').remove();
    expect(() => View.renderEmptyState('all')).not.toThrow();
  });
});

// ============================================================
// 2. renderTaskList — empty list shows empty-state, non-empty hides it (Req 2.2)
// ============================================================
describe('View.renderTaskList() — visibilitas empty-state (Req 2.2)', () => {
  it('menyembunyikan task-list dan menampilkan empty-state ketika array kosong', () => {
    View.renderTaskList([]);
    expect(document.getElementById('task-list').hidden).toBe(true);
    expect(document.getElementById('empty-state').hidden).toBe(false);
  });

  it('menampilkan task-list dan menyembunyikan empty-state ketika ada task', () => {
    View.renderTaskList([makeTask()]);
    expect(document.getElementById('task-list').hidden).toBe(false);
    expect(document.getElementById('empty-state').hidden).toBe(true);
  });

  it('merender sejumlah item yang sesuai dengan jumlah task', () => {
    const tasks = [
      makeTask({ id: 'a', description: 'Task A' }),
      makeTask({ id: 'b', description: 'Task B' }),
    ];
    View.renderTaskList(tasks);
    expect(document.querySelectorAll('#task-list .task-item').length).toBe(2);
  });
});

// ============================================================
// 3. renderTaskItem — completed task: class "completed" + checked checkbox (Req 2.2)
// ============================================================
describe('View.renderTaskItem() — task selesai (Req 2.2)', () => {
  it('memberi class "completed" pada <li> untuk task yang sudah selesai', () => {
    const el = View.renderTaskItem(makeTask({ completed: true }));
    expect(el.classList.contains('completed')).toBe(true);
  });

  it('mencentang checkbox untuk task yang sudah selesai', () => {
    const el = View.renderTaskItem(makeTask({ completed: true }));
    const checkbox = el.querySelector('input[type="checkbox"]');
    expect(checkbox.checked).toBe(true);
  });
});

// ============================================================
// 4. renderTaskItem — active task: no "completed" class, unchecked checkbox (Req 2.2)
// ============================================================
describe('View.renderTaskItem() — task aktif (Req 2.2)', () => {
  it('tidak memberi class "completed" pada <li> untuk task aktif', () => {
    const el = View.renderTaskItem(makeTask({ completed: false }));
    expect(el.classList.contains('completed')).toBe(false);
  });

  it('tidak mencentang checkbox untuk task aktif', () => {
    const el = View.renderTaskItem(makeTask({ completed: false }));
    const checkbox = el.querySelector('input[type="checkbox"]');
    expect(checkbox.checked).toBe(false);
  });
});

// ============================================================
// 5. updateTaskCounter — format teks counter yang benar (Req 2.4)
// ============================================================
describe('View.updateTaskCounter() — format teks (Req 2.4)', () => {
  it('memformat counter sebagai "{active} aktif · {completed} selesai · {total} total"', () => {
    View.updateTaskCounter({ active: 3, completed: 2, total: 5 });
    expect(document.getElementById('task-counter').textContent).toBe(
      '3 aktif · 2 selesai · 5 total'
    );
  });

  it('menangani semua nilai nol tanpa error', () => {
    View.updateTaskCounter({ active: 0, completed: 0, total: 0 });
    expect(document.getElementById('task-counter').textContent).toBe(
      '0 aktif · 0 selesai · 0 total'
    );
  });

  it('tidak melempar error jika elemen task-counter tidak ada', () => {
    document.getElementById('task-counter').remove();
    expect(() => View.updateTaskCounter({ active: 1, completed: 0, total: 1 })).not.toThrow();
  });
});
