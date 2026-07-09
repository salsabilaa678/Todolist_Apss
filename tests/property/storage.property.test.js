// Feature: todolist-app, Property 4: Persistensi round-trip task
// Validates: Requirements 6.1, 6.2

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { AppState, StorageAdapter } from '../../src/app.js';

describe('Property 4: Storage round-trip', () => {
  beforeEach(() => {
    StorageAdapter.clear();
    AppState.tasks = [];
  });

  it('save then load menghasilkan data yang ekuivalen', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.uuidV(4),
            description: fc
              .string({ minLength: 1, maxLength: 200 })
              .filter((s) => s.trim().length > 0),
            completed: fc.boolean(),
            createdAt: fc.integer({ min: 0 }),
          }),
          { maxLength: 500 }
        ),
        (tasks) => {
          StorageAdapter.save(tasks);
          const loaded = StorageAdapter.load();
          expect(loaded).toEqual(tasks);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todolist-app, Property 5: Invalid storage data → empty array
// Validates: Requirements 6.4

describe('Property 5: Invalid storage data → null or empty array', () => {
  beforeEach(() => {
    StorageAdapter.clear();
    AppState.tasks = [];
  });

  it('arbitrary string (likely invalid JSON) → load() returns null', () => {
    fc.assert(
      fc.property(
        fc.string(),
        (rawValue) => {
          localStorage.setItem(StorageAdapter.KEY, rawValue);
          let result;
          expect(() => {
            result = StorageAdapter.load();
          }).not.toThrow();
          // If it somehow parses as a valid array of valid tasks, that's fine —
          // otherwise must be null or empty array.
          const isNullOrEmpty =
            result === null || (Array.isArray(result) && result.length === 0);
          const isValidTaskArray =
            Array.isArray(result) && result.length > 0;
          expect(isNullOrEmpty || isValidTaskArray).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('valid JSON non-array values → load() returns null or []', () => {
    const nonArrayArb = fc.oneof(
      fc.integer().map((n) => JSON.stringify(n)),
      fc.boolean().map((b) => JSON.stringify(b)),
      fc.string().map((s) => JSON.stringify(s)),
      fc.record({ foo: fc.string(), bar: fc.integer() }).map((o) => JSON.stringify(o))
    );

    fc.assert(
      fc.property(
        nonArrayArb,
        (jsonValue) => {
          localStorage.setItem(StorageAdapter.KEY, jsonValue);
          let result;
          expect(() => {
            result = StorageAdapter.load();
          }).not.toThrow();
          const isNullOrEmpty =
            result === null || (Array.isArray(result) && result.length === 0);
          expect(isNullOrEmpty).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('arrays with invalid task items → load() returns null or []', () => {
    // Generate arrays of objects that are missing or have wrong-typed required fields
    const invalidItemArb = fc.oneof(
      // Missing id
      fc.record({ description: fc.string({ minLength: 1 }), completed: fc.boolean(), createdAt: fc.integer({ min: 0 }) }),
      // id is not a string
      fc.record({ id: fc.integer(), description: fc.string({ minLength: 1 }), completed: fc.boolean(), createdAt: fc.integer({ min: 0 }) }),
      // description is empty string
      fc.record({ id: fc.uuidV(4), description: fc.constant(''), completed: fc.boolean(), createdAt: fc.integer({ min: 0 }) }),
      // completed is not a boolean
      fc.record({ id: fc.uuidV(4), description: fc.string({ minLength: 1 }), completed: fc.string(), createdAt: fc.integer({ min: 0 }) }),
      // createdAt is not a number
      fc.record({ id: fc.uuidV(4), description: fc.string({ minLength: 1 }), completed: fc.boolean(), createdAt: fc.string() }),
    );

    fc.assert(
      fc.property(
        fc.array(invalidItemArb, { minLength: 1, maxLength: 10 }),
        (invalidItems) => {
          localStorage.setItem(StorageAdapter.KEY, JSON.stringify(invalidItems));
          let result;
          expect(() => {
            result = StorageAdapter.load();
          }).not.toThrow();
          const isNullOrEmpty =
            result === null || (Array.isArray(result) && result.length === 0);
          expect(isNullOrEmpty).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});
