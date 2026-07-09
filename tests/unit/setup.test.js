// Smoke test — verifies the module structure and data models are exported correctly
import { describe, it, expect, beforeEach } from 'vitest';
import { AppState, StorageAdapter, TaskStore, View, FilterController } from '../../src/app.js';

describe('Project setup: module exports', () => {
  it('exports AppState with correct initial shape', () => {
    expect(AppState).toBeDefined();
    expect(Array.isArray(AppState.tasks)).toBe(true);
    expect(AppState.activeFilter).toBe('all');
    expect(AppState.pendingDeleteId).toBeNull();
  });

  it('exports StorageAdapter with required methods', () => {
    expect(typeof StorageAdapter.load).toBe('function');
    expect(typeof StorageAdapter.save).toBe('function');
    expect(typeof StorageAdapter.clear).toBe('function');
    expect(StorageAdapter.KEY).toBe('todolist_tasks');
  });

  it('exports TaskStore with required methods', () => {
    expect(typeof TaskStore.getAll).toBe('function');
    expect(typeof TaskStore.getById).toBe('function');
    expect(typeof TaskStore.add).toBe('function');
    expect(typeof TaskStore.toggleComplete).toBe('function');
    expect(typeof TaskStore.remove).toBe('function');
    expect(typeof TaskStore.removeAllCompleted).toBe('function');
    expect(typeof TaskStore.filter).toBe('function');
    expect(typeof TaskStore.count).toBe('function');
    expect(typeof TaskStore.loadFromStorage).toBe('function');
    expect(typeof TaskStore.saveToStorage).toBe('function');
  });

  it('exports View with required methods', () => {
    expect(typeof View.renderTaskList).toBe('function');
    expect(typeof View.renderTaskItem).toBe('function');
    expect(typeof View.renderEmptyState).toBe('function');
    expect(typeof View.updateTaskCounter).toBe('function');
    expect(typeof View.toggleClearCompletedButton).toBe('function');
    expect(typeof View.showInputError).toBe('function');
    expect(typeof View.clearInputError).toBe('function');
    expect(typeof View.showGlobalError).toBe('function');
    expect(typeof View.clearGlobalError).toBe('function');
  });

  it('exports FilterController with required methods', () => {
    expect(typeof FilterController.set).toBe('function');
    expect(typeof FilterController.get).toBe('function');
    expect(typeof FilterController.apply).toBe('function');
  });

  it('Task data model: TaskStore.add returns correct shape', () => {
    // Reset state
    AppState.tasks = [];
    const task = TaskStore.add('Test task setup');
    expect(task).not.toBeNull();
    expect(typeof task.id).toBe('string');
    expect(task.description).toBe('Test task setup');
    expect(task.completed).toBe(false);
    expect(typeof task.createdAt).toBe('number');
    // Cleanup
    AppState.tasks = [];
  });
});
