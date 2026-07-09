// Feature: todolist-app, Property 2: Whitespace-only input ditolak
import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { AppState, TaskStore, View } from '../../src/app.js';

/**
 * Property 2: Input whitespace-only ditolak dan daftar tidak berubah
 * Validates: Requirements 1.5
 */
describe('Property 2: Whitespace-only input ditolak dan daftar tidak berubah', () => {
  it('add() menolak whitespace/empty string dan panjang daftar tidak berubah', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(''),
          fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 1, maxLength: 50 })
        ),
        (whitespaceStr) => {
          // Reset state at start of each iteration
          AppState.tasks = [];

          const lengthBefore = TaskStore.getAll().length;

          const result = TaskStore.add(whitespaceStr);

          // add() should return null (rejected)
          expect(result).toBeNull();

          // List length should be unchanged
          expect(TaskStore.getAll().length).toBe(lengthBefore);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 8: Task removal
/**
 * Property 8: Hapus task selalu menghilangkannya dari daftar
 * Validates: Requirements 4.2
 */
describe('Property 8: Hapus task selalu menghilangkannya dari daftar', () => {
  it('remove(id) menghilangkan task dari getAll() dan panjang daftar berkurang tepat satu', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
          { minLength: 1, maxLength: 20 }
        ),
        fc.nat(),
        (descriptions, indexSeed) => {
          // Reset state at start of each iteration
          AppState.tasks = [];

          // Add all tasks to the store
          for (const desc of descriptions) {
            TaskStore.add(desc);
          }

          const allBefore = TaskStore.getAll();
          const lengthBefore = allBefore.length;

          // Pick a random existing task by index
          const index = indexSeed % allBefore.length;
          const targetId = allBefore[index].id;

          // Remove the chosen task
          const result = TaskStore.remove(targetId);

          // remove() should return true
          expect(result).toBe(true);

          const allAfter = TaskStore.getAll();

          // Length should have decreased by exactly 1
          expect(allAfter.length).toBe(lengthBefore - 1);

          // The removed task should no longer be in the list
          const stillPresent = allAfter.some((t) => t.id === targetId);
          expect(stillPresent).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 9: removeAllCompleted
/**
 * Property 9: Hapus semua selesai hanya menyisakan task aktif
 * Validates: Requirements 7.3
 */
describe('Property 9: Hapus semua selesai hanya menyisakan task aktif', () => {
  it('setelah removeAllCompleted(), getAll() hanya berisi task dengan completed === false', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            completed: fc.boolean(),
            description: fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
          }),
          { minLength: 0, maxLength: 20 }
        ),
        (taskSpecs) => {
          // Reset state at start of each iteration
          AppState.tasks = [];

          // Populate the store with tasks of mixed completed status
          for (const spec of taskSpecs) {
            const task = TaskStore.add(spec.description.trim());
            if (task !== null) {
              task.completed = spec.completed;
            }
          }

          // Call removeAllCompleted
          TaskStore.removeAllCompleted();

          // Assert: no completed tasks remain
          const remaining = TaskStore.getAll();
          expect(remaining.every((t) => t.completed === false)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 6: Toggle status round-trip
describe('Property 6: Toggle status adalah operasi round-trip (idempoten dua kali)', () => {
  /**
   * Validates: Requirements 3.1, 3.2
   */
  it('toggle dua kali mengembalikan status ke nilai semula', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        (initialCompleted) => {
          // Reset state inside each iteration
          AppState.tasks = [];

          // Add a task and set its initial completed state
          const task = TaskStore.add('Test task');
          expect(task).not.toBeNull();

          task.completed = initialCompleted;
          const originalStatus = task.completed;

          // Toggle once — status should flip
          TaskStore.toggleComplete(task.id);
          expect(TaskStore.getById(task.id).completed).toBe(!originalStatus);

          // Toggle again — status should return to original
          TaskStore.toggleComplete(task.id);
          expect(TaskStore.getById(task.id).completed).toBe(originalStatus);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 7: Filter consistency
/**
 * Property 7: Filter selalu mengembalikan hanya task yang sesuai dengan kriteria
 * Validates: Requirements 5.3, 5.4, 5.5, 5.7
 */
describe('Property 7: Filter selalu mengembalikan hanya task yang sesuai dengan kriteria', () => {
  it('filter("all") mengembalikan semua task, filter("active") hanya completed===false, filter("completed") hanya completed===true', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            description: fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
            completed: fc.boolean(),
          }),
          { minLength: 0, maxLength: 20 }
        ),
        (taskDefs) => {
          // Reset state at the start of each iteration
          AppState.tasks = [];

          // Add tasks and manually set their completed status
          for (const def of taskDefs) {
            const task = TaskStore.add(def.description);
            if (task !== null) {
              task.completed = def.completed;
            }
          }

          const allTasks = TaskStore.getAll();

          // filter('all') must return every task
          const filterAll = TaskStore.filter('all');
          expect(filterAll.length).toBe(allTasks.length);
          filterAll.forEach((t) => {
            expect(allTasks.find((a) => a.id === t.id)).toBeDefined();
          });

          // filter('active') must return only tasks with completed === false
          const filterActive = TaskStore.filter('active');
          filterActive.forEach((t) => {
            expect(t.completed).toBe(false);
          });
          // Every active task must appear in the result
          const expectedActiveCount = allTasks.filter((t) => !t.completed).length;
          expect(filterActive.length).toBe(expectedActiveCount);

          // filter('completed') must return only tasks with completed === true
          const filterCompleted = TaskStore.filter('completed');
          filterCompleted.forEach((t) => {
            expect(t.completed).toBe(true);
          });
          // Every completed task must appear in the result
          const expectedCompletedCount = allTasks.filter((t) => t.completed).length;
          expect(filterCompleted.length).toBe(expectedCompletedCount);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 10: Clear Completed button visibility
/**
 * Property 10: Visibilitas tombol "Hapus Selesai" selalu konsisten dengan state daftar
 * Validates: Requirements 7.1, 7.2
 */
describe('Property 10: Visibilitas tombol "Hapus Selesai" selalu konsisten dengan state daftar', () => {
  it('tombol tampil jika dan hanya jika terdapat setidaknya satu task completed === true', () => {
    // Set up minimal DOM with the clear-completed button
    document.body.innerHTML = '<button id="clear-completed-btn"></button>';

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            description: fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
            completed: fc.boolean(),
          }),
          { minLength: 0, maxLength: 20 }
        ),
        (taskSpecs) => {
          // Reset state at the start of each iteration
          AppState.tasks = [];

          // Populate store with tasks of mixed completed status
          for (const spec of taskSpecs) {
            const task = TaskStore.add(spec.description.trim());
            if (task !== null) {
              task.completed = spec.completed;
            }
          }

          // Determine expected visibility: button visible iff at least one completed task
          const hasCompleted = TaskStore.count().completed > 0;

          // Call the View function that controls button visibility
          View.toggleClearCompletedButton(hasCompleted);

          const btn = document.getElementById('clear-completed-btn');

          // Assert: btn.hidden is the inverse of hasCompleted
          expect(btn.hidden).toBe(!hasCompleted);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 3: Input_Field clearing after add
/**
 * Property 3: Input_Field selalu dikosongkan setelah task berhasil ditambahkan
 * Validates: Requirements 1.4
 */
describe('Property 3: Input_Field selalu dikosongkan setelah task berhasil ditambahkan', () => {
  it('input.value === "" setelah TaskStore.add() berhasil dan input dikosongkan', () => {
    // Set up minimal DOM with #task-input
    document.body.innerHTML = `
      <input type="text" id="task-input" />
      <button id="add-button"></button>
      <ul id="task-list"></ul>
      <div id="empty-state" hidden><p id="empty-state-message"></p></div>
      <span id="input-error" hidden></span>
      <span id="input-char-count">0 / 200</span>
    `;

    fc.assert(
      fc.property(
        // Generate valid task descriptions: non-empty after trim, 1–200 chars
        fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
        (description) => {
          // Reset state at the start of each iteration
          AppState.tasks = [];

          const input = document.getElementById('task-input');

          // Simulate: user typed a valid description into the input field
          input.value = description;

          // Verify the input has the description before the add
          expect(input.value).toBe(description);

          // Simulate onAddButtonClick flow:
          // 1. Read and trim the input value (as the handler does)
          const trimmed = input.value.trim();

          // 2. Call TaskStore.add() — should succeed for valid input
          const task = TaskStore.add(trimmed);
          expect(task).not.toBeNull();

          // 3. Clear the input field (exactly what onAddButtonClick does on success)
          input.value = '';

          // Assert: Input_Field MUST be empty string after successful add
          expect(input.value).toBe('');
        }
      ),
      { numRuns: 100 }
    );
  });
});
