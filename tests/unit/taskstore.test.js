/**
 * Unit tests for TaskStore module
 * Task 2.4: getAll, add, toggleComplete, remove, removeAllCompleted, filter, count,
 *           loadFromStorage, saveToStorage, getById
 * Requirements: 1.2, 1.3, 1.5, 1.6, 1.7, 2.1, 2.5, 3.1, 3.2, 4.2, 5.3, 5.4, 5.5, 7.3
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AppState, StorageAdapter, TaskStore } from '../../src/app.js';

// Helper: reset state before each test
beforeEach(() => {
  AppState.tasks = [];
  StorageAdapter.clear();
});

// ============================================================
// getAll
// ============================================================
describe('TaskStore.getAll()', () => {
  it('returns empty array when no tasks', () => {
    expect(TaskStore.getAll()).toEqual([]);
  });

  it('returns a copy sorted oldest-first by createdAt', () => {
    // Manually push tasks in reverse chronological order
    AppState.tasks = [
      { id: 'c', description: 'Third', completed: false, createdAt: 3000 },
      { id: 'a', description: 'First', completed: false, createdAt: 1000 },
      { id: 'b', description: 'Second', completed: false, createdAt: 2000 },
    ];
    const result = TaskStore.getAll();
    expect(result[0].id).toBe('a');
    expect(result[1].id).toBe('b');
    expect(result[2].id).toBe('c');
  });

  it('returns a new array (does not mutate AppState.tasks)', () => {
    TaskStore.add('Task A');
    const result = TaskStore.getAll();
    result.push({ id: 'fake', description: 'Injected', completed: false, createdAt: 0 });
    expect(TaskStore.getAll().length).toBe(1);
  });
});

// ============================================================
// getById
// ============================================================
describe('TaskStore.getById()', () => {
  it('returns the task with the matching id', () => {
    const task = TaskStore.add('Find me');
    expect(TaskStore.getById(task.id)).toBe(task);
  });

  it('returns undefined for unknown id', () => {
    expect(TaskStore.getById('nonexistent-id')).toBeUndefined();
  });
});

// ============================================================
// add — UUID v4 & shape (Req 1.2, 1.6)
// ============================================================
describe('TaskStore.add() — task creation', () => {
  it('returns a task with a UUID-v4-formatted id', () => {
    const task = TaskStore.add('Buy milk');
    const uuidV4Pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(task).not.toBeNull();
    expect(uuidV4Pattern.test(task.id)).toBe(true);
  });

  it('returns a task with completed=false (Req 1.6)', () => {
    const task = TaskStore.add('New task');
    expect(task.completed).toBe(false);
  });

  it('returns a task with createdAt set to a recent timestamp', () => {
    const before = Date.now();
    const task = TaskStore.add('Timestamp check');
    const after = Date.now();
    expect(task.createdAt).toBeGreaterThanOrEqual(before);
    expect(task.createdAt).toBeLessThanOrEqual(after);
  });

  it('trims whitespace from description', () => {
    const task = TaskStore.add('  trimmed  ');
    expect(task.description).toBe('trimmed');
  });

  it('stores the task in AppState.tasks', () => {
    TaskStore.add('Persisted task');
    expect(AppState.tasks.length).toBe(1);
  });

  it('generates unique ids for each task', () => {
    const t1 = TaskStore.add('Task 1');
    const t2 = TaskStore.add('Task 2');
    expect(t1.id).not.toBe(t2.id);
  });
});

// ============================================================
// add — validation (Req 1.5, 1.7)
// ============================================================
describe('TaskStore.add() — validation', () => {
  it('returns null for empty string', () => {
    expect(TaskStore.add('')).toBeNull();
    expect(AppState.tasks.length).toBe(0);
  });

  it('returns null for whitespace-only string (Req 1.5)', () => {
    expect(TaskStore.add('   ')).toBeNull();
    expect(TaskStore.add('\t')).toBeNull();
    expect(TaskStore.add('\n')).toBeNull();
    expect(AppState.tasks.length).toBe(0);
  });

  it('returns null for non-string input', () => {
    expect(TaskStore.add(null)).toBeNull();
    expect(TaskStore.add(undefined)).toBeNull();
    expect(TaskStore.add(42)).toBeNull();
  });

  it('accepts description of exactly 200 chars (Req 1.7)', () => {
    const desc = 'a'.repeat(200);
    const task = TaskStore.add(desc);
    expect(task).not.toBeNull();
    expect(task.description.length).toBe(200);
  });

  it('returns null for description exceeding 200 chars (Req 1.7)', () => {
    const desc = 'a'.repeat(201);
    expect(TaskStore.add(desc)).toBeNull();
  });

  it('accepts single-character description', () => {
    const task = TaskStore.add('x');
    expect(task).not.toBeNull();
  });

  it('returns null when description is exactly whitespace making trimmed length 0', () => {
    expect(TaskStore.add(' '.repeat(10))).toBeNull();
  });
});

// ============================================================
// add — limits (Req 2.5)
// ============================================================
describe('TaskStore.add() — display & storage limits', () => {
  it('returns null when DISPLAY_LIMIT (100) is reached', () => {
    for (let i = 0; i < TaskStore.DISPLAY_LIMIT; i++) {
      AppState.tasks.push({
        id: `id-${i}`,
        description: `Task ${i}`,
        completed: false,
        createdAt: i,
      });
    }
    const result = TaskStore.add('One more');
    expect(result).toBeNull();
  });

  it('returns null when STORAGE_LIMIT (500) is reached', () => {
    for (let i = 0; i < TaskStore.STORAGE_LIMIT; i++) {
      AppState.tasks.push({
        id: `id-${i}`,
        description: `Task ${i}`,
        completed: false,
        createdAt: i,
      });
    }
    const result = TaskStore.add('One more');
    expect(result).toBeNull();
  });
});

// ============================================================
// toggleComplete (Req 3.1, 3.2)
// ============================================================
describe('TaskStore.toggleComplete()', () => {
  it('flips completed from false to true', () => {
    const task = TaskStore.add('Toggle me');
    expect(task.completed).toBe(false);
    const result = TaskStore.toggleComplete(task.id);
    expect(result).toBe(true);
    expect(TaskStore.getById(task.id).completed).toBe(true);
  });

  it('flips completed from true to false', () => {
    const task = TaskStore.add('Toggle back');
    task.completed = true; // set manually
    TaskStore.toggleComplete(task.id);
    expect(TaskStore.getById(task.id).completed).toBe(false);
  });

  it('returns false for unknown id', () => {
    expect(TaskStore.toggleComplete('no-such-id')).toBe(false);
  });

  it('rollbacks on save failure', () => {
    const task = TaskStore.add('Rollback test');
    const originalCompleted = task.completed;

    // Force save to fail
    vi.spyOn(StorageAdapter, 'save').mockReturnValueOnce(false);

    const result = TaskStore.toggleComplete(task.id);
    expect(result).toBe(false);
    // State should be rolled back
    expect(TaskStore.getById(task.id).completed).toBe(originalCompleted);

    vi.restoreAllMocks();
  });
});

// ============================================================
// remove (Req 4.2)
// ============================================================
describe('TaskStore.remove()', () => {
  it('removes the task from the list', () => {
    const task = TaskStore.add('Delete me');
    expect(TaskStore.getAll().length).toBe(1);
    const result = TaskStore.remove(task.id);
    expect(result).toBe(true);
    expect(TaskStore.getAll().length).toBe(0);
    expect(TaskStore.getById(task.id)).toBeUndefined();
  });

  it('returns false for unknown id', () => {
    expect(TaskStore.remove('ghost-id')).toBe(false);
  });

  it('saves to storage after removal', () => {
    const saveSpy = vi.spyOn(StorageAdapter, 'save');
    const task = TaskStore.add('Task to delete');
    saveSpy.mockClear(); // clear the call from add
    TaskStore.remove(task.id);
    expect(saveSpy).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

// ============================================================
// removeAllCompleted (Req 7.3)
// ============================================================
describe('TaskStore.removeAllCompleted()', () => {
  it('removes all completed tasks, leaving only active tasks', () => {
    TaskStore.add('Active 1');
    TaskStore.add('Active 2');
    const c1 = TaskStore.add('Completed 1');
    const c2 = TaskStore.add('Completed 2');
    c1.completed = true;
    c2.completed = true;

    const result = TaskStore.removeAllCompleted();
    expect(result).toBe(true);

    const remaining = TaskStore.getAll();
    expect(remaining.every((t) => !t.completed)).toBe(true);
    expect(remaining.length).toBe(2);
  });

  it('works on a list with no completed tasks (no-op)', () => {
    TaskStore.add('Active only');
    const lengthBefore = TaskStore.getAll().length;
    const result = TaskStore.removeAllCompleted();
    expect(result).toBe(true);
    expect(TaskStore.getAll().length).toBe(lengthBefore);
  });

  it('works on an empty list', () => {
    const result = TaskStore.removeAllCompleted();
    expect(result).toBe(true);
    expect(TaskStore.getAll().length).toBe(0);
  });

  it('rollbacks on save failure', () => {
    const t = TaskStore.add('Will be rolled back');
    t.completed = true;
    const snapshotLength = AppState.tasks.length;

    vi.spyOn(StorageAdapter, 'save').mockReturnValueOnce(false);
    const result = TaskStore.removeAllCompleted();
    expect(result).toBe(false);
    // Tasks should be restored
    expect(AppState.tasks.length).toBe(snapshotLength);
    vi.restoreAllMocks();
  });
});

// ============================================================
// filter (Req 5.3, 5.4, 5.5)
// ============================================================
describe('TaskStore.filter()', () => {
  beforeEach(() => {
    const t1 = TaskStore.add('Active task 1');
    const t2 = TaskStore.add('Active task 2');
    const t3 = TaskStore.add('Completed task 1');
    const t4 = TaskStore.add('Completed task 2');
    t3.completed = true;
    t4.completed = true;
  });

  it('"all" returns all tasks', () => {
    expect(TaskStore.filter('all').length).toBe(4);
  });

  it('"active" returns only non-completed tasks', () => {
    const active = TaskStore.filter('active');
    expect(active.every((t) => !t.completed)).toBe(true);
    expect(active.length).toBe(2);
  });

  it('"completed" returns only completed tasks', () => {
    const completed = TaskStore.filter('completed');
    expect(completed.every((t) => t.completed)).toBe(true);
    expect(completed.length).toBe(2);
  });

  it('results are sorted oldest-first (Req 2.1)', () => {
    const all = TaskStore.filter('all');
    for (let i = 0; i < all.length - 1; i++) {
      expect(all[i].createdAt).toBeLessThanOrEqual(all[i + 1].createdAt);
    }
  });
});

// ============================================================
// count
// ============================================================
describe('TaskStore.count()', () => {
  it('returns zeros for empty list', () => {
    expect(TaskStore.count()).toEqual({ total: 0, completed: 0, active: 0 });
  });

  it('correctly counts total, completed, and active', () => {
    TaskStore.add('A');
    TaskStore.add('B');
    const t = TaskStore.add('C');
    t.completed = true;

    expect(TaskStore.count()).toEqual({ total: 3, completed: 1, active: 2 });
  });
});

// ============================================================
// loadFromStorage
// ============================================================
describe('TaskStore.loadFromStorage()', () => {
  it('loads tasks from StorageAdapter into AppState', () => {
    const fakeTasks = [
      { id: 'abc-123', description: 'Loaded task', completed: false, createdAt: 1000 },
    ];
    StorageAdapter.save(fakeTasks);

    AppState.tasks = []; // clear in-memory
    TaskStore.loadFromStorage();

    expect(AppState.tasks.length).toBe(1);
    expect(AppState.tasks[0].description).toBe('Loaded task');
  });

  it('sets AppState.tasks to [] and overwrites storage when data is null', () => {
    // StorageAdapter.load() returns null when nothing is stored
    StorageAdapter.clear();
    AppState.tasks = [{ id: 'stale', description: 'Old', completed: false, createdAt: 0 }];

    TaskStore.loadFromStorage();

    expect(AppState.tasks).toEqual([]);
    // After overwrite, storage should have empty array
    expect(StorageAdapter.load()).toEqual([]);
  });
});

// ============================================================
// saveToStorage
// ============================================================
describe('TaskStore.saveToStorage()', () => {
  it('returns true on success', () => {
    expect(TaskStore.saveToStorage()).toBe(true);
  });

  it('persists AppState.tasks to StorageAdapter', () => {
    TaskStore.add('Save me');
    TaskStore.saveToStorage();
    const loaded = StorageAdapter.load();
    expect(loaded).not.toBeNull();
    expect(loaded.length).toBe(1);
    expect(loaded[0].description).toBe('Save me');
  });

  it('returns false when StorageAdapter.save() fails', () => {
    vi.spyOn(StorageAdapter, 'save').mockReturnValueOnce(false);
    expect(TaskStore.saveToStorage()).toBe(false);
    vi.restoreAllMocks();
  });
});
