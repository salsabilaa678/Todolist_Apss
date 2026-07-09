// Unit tests for StorageAdapter
// Covers Requirements 6.1, 6.2, 6.3, 6.4

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { StorageAdapter, AppState } from '../../src/app.js';

// Helper: create a valid task object
function makeTask(overrides = {}) {
  return {
    id: 'aaaaaaaa-0000-4000-a000-000000000001',
    description: 'Task sederhana',
    completed: false,
    createdAt: 1700000000000,
    ...overrides,
  };
}

describe('StorageAdapter', () => {
  beforeEach(() => {
    localStorage.clear();
    AppState.tasks = [];
  });

  afterEach(() => {
    localStorage.clear();
    AppState.tasks = [];
  });

  // ---- KEY ----

  it('has the correct storage KEY', () => {
    expect(StorageAdapter.KEY).toBe('todolist_tasks');
  });

  // ---- load() — Requirement 6.3: no data → null ----

  it('load() returns null when localStorage has no data (Req 6.3)', () => {
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  // ---- load() — Requirement 6.2: valid data round-trip ----

  it('load() returns valid task array after saving (Req 6.2)', () => {
    const tasks = [makeTask()];
    StorageAdapter.save(tasks);
    const loaded = StorageAdapter.load();
    expect(loaded).toEqual(tasks);
  });

  it('load() returns multiple valid tasks in original order', () => {
    const tasks = [
      makeTask({ id: 'aaaaaaaa-0000-4000-a000-000000000001', createdAt: 1000 }),
      makeTask({ id: 'bbbbbbbb-0000-4000-b000-000000000002', createdAt: 2000, completed: true }),
      makeTask({ id: 'cccccccc-0000-4000-c000-000000000003', description: 'Lainnya', createdAt: 3000 }),
    ];
    StorageAdapter.save(tasks);
    const loaded = StorageAdapter.load();
    expect(loaded).toEqual(tasks);
  });

  it('load() returns empty array for an explicitly saved empty array', () => {
    StorageAdapter.save([]);
    const loaded = StorageAdapter.load();
    expect(loaded).toEqual([]);
  });

  // ---- load() — Requirement 6.4: corrupt data → null ----

  it('load() returns null for invalid JSON string (Req 6.4)', () => {
    localStorage.setItem(StorageAdapter.KEY, 'ini bukan json {{{');
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  it('load() returns null for JSON that is not an array (Req 6.4)', () => {
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify({ id: '123', description: 'x' }));
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  it('load() returns null for JSON null (Req 6.4)', () => {
    localStorage.setItem(StorageAdapter.KEY, 'null');
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  it('load() returns null for JSON number (Req 6.4)', () => {
    localStorage.setItem(StorageAdapter.KEY, '42');
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  it('load() returns null when all items in array are invalid (Req 6.4)', () => {
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([{ foo: 'bar' }, { baz: 1 }]));
    const result = StorageAdapter.load();
    expect(result).toBeNull();
  });

  it('load() drops invalid items but returns valid ones from mixed array', () => {
    const validTask = makeTask();
    const invalidItem = { foo: 'bar' };
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([validTask, invalidItem]));
    const result = StorageAdapter.load();
    expect(result).toEqual([validTask]);
  });

  it('load() never throws — always returns Task[] or null', () => {
    localStorage.setItem(StorageAdapter.KEY, 'completely broken }{][');
    expect(() => StorageAdapter.load()).not.toThrow();
  });

  // ---- Task validation in load() ----

  it('load() drops task with missing id', () => {
    const task = makeTask({ id: undefined });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with empty string id', () => {
    const task = makeTask({ id: '' });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with empty description', () => {
    const task = makeTask({ description: '' });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with whitespace-only description', () => {
    const task = makeTask({ description: '   ' });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with description exceeding 200 chars', () => {
    const task = makeTask({ description: 'a'.repeat(201) });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with non-boolean completed', () => {
    const task = makeTask({ completed: 'true' });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() drops task with non-number createdAt', () => {
    const task = makeTask({ createdAt: '1700000000000' });
    localStorage.setItem(StorageAdapter.KEY, JSON.stringify([task]));
    expect(StorageAdapter.load()).toBeNull();
  });

  it('load() accepts task with exactly 200-char description', () => {
    const task = makeTask({ description: 'x'.repeat(200) });
    StorageAdapter.save([task]);
    const loaded = StorageAdapter.load();
    expect(loaded).toEqual([task]);
  });

  it('load() accepts task with description of exactly 1 char', () => {
    const task = makeTask({ description: 'A' });
    StorageAdapter.save([task]);
    const loaded = StorageAdapter.load();
    expect(loaded).toEqual([task]);
  });

  // ---- save() — Requirement 6.1 ----

  it('save() returns true on success (Req 6.1)', () => {
    const result = StorageAdapter.save([makeTask()]);
    expect(result).toBe(true);
  });

  it('save() persists tasks that can be read back', () => {
    const tasks = [makeTask(), makeTask({ id: 'bbbbbbbb-0000-4000-b000-000000000002', description: 'Kedua', createdAt: 2000 })];
    StorageAdapter.save(tasks);
    const raw = localStorage.getItem(StorageAdapter.KEY);
    expect(JSON.parse(raw)).toEqual(tasks);
  });

  it('save() with empty array stores empty JSON array', () => {
    StorageAdapter.save([]);
    const raw = localStorage.getItem(StorageAdapter.KEY);
    expect(JSON.parse(raw)).toEqual([]);
  });

  // ---- clear() ----

  it('clear() removes the key from localStorage', () => {
    StorageAdapter.save([makeTask()]);
    StorageAdapter.clear();
    expect(localStorage.getItem(StorageAdapter.KEY)).toBeNull();
  });

  it('clear() after load() causes load() to return null', () => {
    StorageAdapter.save([makeTask()]);
    StorageAdapter.clear();
    expect(StorageAdapter.load()).toBeNull();
  });

  it('clear() does not throw when called on empty storage', () => {
    expect(() => StorageAdapter.clear()).not.toThrow();
  });
});
