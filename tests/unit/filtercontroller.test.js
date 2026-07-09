/**
 * Unit tests for FilterController module
 * Task 5.1: FilterController state management untuk active filter
 * Requirements: 5.2, 5.3, 5.4, 5.5, 5.6
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AppState, FilterController, TaskStore, View } from '../../src/app.js';

// Mock DOM elements for testing
function setupMockDOM() {
  document.body.innerHTML = `
    <div id="task-list"></div>
    <div id="empty-state" hidden>
      <p id="empty-state-message"></p>
    </div>
    <div class="filter-controls">
      <button class="filter-btn" data-filter="all" aria-selected="true">Semua</button>
      <button class="filter-btn" data-filter="active" aria-selected="false">Belum Selesai</button>
      <button class="filter-btn" data-filter="completed" aria-selected="false">Selesai</button>
    </div>
    <button id="clear-completed-btn" hidden>Hapus Selesai</button>
    <div id="task-counter"></div>
  `;
}

beforeEach(() => {
  // Reset state before each test
  AppState.tasks = [];
  AppState.activeFilter = 'all';
  FilterController.current = 'all';
  setupMockDOM();
});

// ============================================================
// Initialization - Default filter (Req 5.2)
// ============================================================
describe('FilterController initialization', () => {
  it('initializes with "all" as default filter', () => {
    expect(FilterController.current).toBe('all');
  });

  it('initializes with AppState.activeFilter set to "all"', () => {
    FilterController.current = 'all';
    AppState.activeFilter = 'all';
    expect(AppState.activeFilter).toBe('all');
  });
});

// ============================================================
// get() method
// ============================================================
describe('FilterController.get()', () => {
  it('returns the current filter status', () => {
    FilterController.current = 'active';
    expect(FilterController.get()).toBe('active');
  });

  it('returns "all" by default', () => {
    FilterController.current = 'all';
    expect(FilterController.get()).toBe('all');
  });
});

// ============================================================
// set() method (Req 5.3, 5.4, 5.5, 5.6)
// ============================================================
describe('FilterController.set()', () => {
  it('updates the current filter to the specified status', () => {
    FilterController.set('active');
    expect(FilterController.current).toBe('active');
    expect(FilterController.get()).toBe('active');
  });

  it('updates AppState.activeFilter when setting filter', () => {
    FilterController.set('completed');
    expect(AppState.activeFilter).toBe('completed');
  });

  it('triggers apply() which re-renders the view', () => {
    const applySpy = vi.spyOn(FilterController, 'apply');
    FilterController.set('active');
    expect(applySpy).toHaveBeenCalled();
    applySpy.mockRestore();
  });

  it('updates button states to reflect active filter', () => {
    FilterController.set('active');
    
    const allBtn = document.querySelector('[data-filter="all"]');
    const activeBtn = document.querySelector('[data-filter="active"]');
    const completedBtn = document.querySelector('[data-filter="completed"]');

    expect(allBtn.classList.contains('active')).toBe(false);
    expect(allBtn.getAttribute('aria-selected')).toBe('false');

    expect(activeBtn.classList.contains('active')).toBe(true);
    expect(activeBtn.getAttribute('aria-selected')).toBe('true');

    expect(completedBtn.classList.contains('active')).toBe(false);
    expect(completedBtn.getAttribute('aria-selected')).toBe('false');
  });

  it('can cycle through all filter states', () => {
    FilterController.set('all');
    expect(FilterController.get()).toBe('all');

    FilterController.set('active');
    expect(FilterController.get()).toBe('active');

    FilterController.set('completed');
    expect(FilterController.get()).toBe('completed');

    FilterController.set('all');
    expect(FilterController.get()).toBe('all');
  });
});

// ============================================================
// apply() method (Req 5.3, 5.4, 5.5, 5.7)
// ============================================================
describe('FilterController.apply()', () => {
  it('calls TaskStore.filter() with the current filter status', () => {
    const filterSpy = vi.spyOn(TaskStore, 'filter');
    FilterController.current = 'active';
    FilterController.apply();
    expect(filterSpy).toHaveBeenCalledWith('active');
    filterSpy.mockRestore();
  });

  it('calls View.renderTaskList() with filtered tasks', () => {
    // Add some tasks
    const t1 = TaskStore.add('Active task');
    const t2 = TaskStore.add('Completed task');
    t2.completed = true;

    const renderSpy = vi.spyOn(View, 'renderTaskList');
    FilterController.current = 'active';
    FilterController.apply();

    expect(renderSpy).toHaveBeenCalled();
    const renderedTasks = renderSpy.mock.calls[0][0];
    expect(renderedTasks.length).toBe(1);
    expect(renderedTasks[0].completed).toBe(false);

    renderSpy.mockRestore();
  });

  it('updates the empty state message based on current filter', () => {
    const emptyStateSpy = vi.spyOn(View, 'renderEmptyState');
    FilterController.current = 'completed';
    FilterController.apply();
    expect(emptyStateSpy).toHaveBeenCalledWith('completed');
    emptyStateSpy.mockRestore();
  });

  it('updates the task counter', () => {
    const counterSpy = vi.spyOn(View, 'updateTaskCounter');
    FilterController.apply();
    expect(counterSpy).toHaveBeenCalled();
    counterSpy.mockRestore();
  });

  it('updates the clear completed button visibility', () => {
    const toggleSpy = vi.spyOn(View, 'toggleClearCompletedButton');
    FilterController.apply();
    expect(toggleSpy).toHaveBeenCalled();
    toggleSpy.mockRestore();
  });
});

// ============================================================
// Integration: filter with task data (Req 5.3, 5.4, 5.5)
// ============================================================
describe('FilterController integration with TaskStore', () => {
  beforeEach(() => {
    // Create a mix of tasks
    const t1 = TaskStore.add('Active task 1');
    const t2 = TaskStore.add('Active task 2');
    const t3 = TaskStore.add('Completed task 1');
    const t4 = TaskStore.add('Completed task 2');
    t3.completed = true;
    t4.completed = true;
  });

  it('filter "all" shows all tasks (Req 5.3)', () => {
    FilterController.set('all');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(4);
  });

  it('filter "active" shows only active tasks (Req 5.4)', () => {
    FilterController.set('active');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(2);
    expect(filtered.every(t => !t.completed)).toBe(true);
  });

  it('filter "completed" shows only completed tasks (Req 5.5)', () => {
    FilterController.set('completed');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(2);
    expect(filtered.every(t => t.completed)).toBe(true);
  });

  it('changing filter updates the view without page reload', () => {
    const renderSpy = vi.spyOn(View, 'renderTaskList');
    
    FilterController.set('all');
    expect(renderSpy).toHaveBeenCalled();
    
    FilterController.set('active');
    expect(renderSpy).toHaveBeenCalledTimes(2);
    
    FilterController.set('completed');
    expect(renderSpy).toHaveBeenCalledTimes(3);
    
    renderSpy.mockRestore();
  });
});

// ============================================================
// _updateButtonStates() helper
// ============================================================
describe('FilterController._updateButtonStates()', () => {
  it('marks only the active filter button with active class', () => {
    FilterController._updateButtonStates('active');
    
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
      if (btn.dataset.filter === 'active') {
        expect(btn.classList.contains('active')).toBe(true);
      } else {
        expect(btn.classList.contains('active')).toBe(false);
      }
    });
  });

  it('sets aria-selected correctly for accessibility', () => {
    FilterController._updateButtonStates('completed');
    
    const allBtn = document.querySelector('[data-filter="all"]');
    const activeBtn = document.querySelector('[data-filter="active"]');
    const completedBtn = document.querySelector('[data-filter="completed"]');

    expect(allBtn.getAttribute('aria-selected')).toBe('false');
    expect(activeBtn.getAttribute('aria-selected')).toBe('false');
    expect(completedBtn.getAttribute('aria-selected')).toBe('true');
  });

  it('handles all three filter states correctly', () => {
    const filters = ['all', 'active', 'completed'];
    
    filters.forEach(filter => {
      FilterController._updateButtonStates(filter);
      const activeBtn = document.querySelector(`[data-filter="${filter}"]`);
      expect(activeBtn.classList.contains('active')).toBe(true);
      expect(activeBtn.getAttribute('aria-selected')).toBe('true');
    });
  });
});

// ============================================================
// Edge cases
// ============================================================
describe('FilterController edge cases', () => {
  it('handles empty task list gracefully', () => {
    AppState.tasks = [];
    FilterController.set('all');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(0);
  });

  it('handles task list with all active tasks', () => {
    TaskStore.add('Active 1');
    TaskStore.add('Active 2');
    
    FilterController.set('completed');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(0);
  });

  it('handles task list with all completed tasks', () => {
    const t1 = TaskStore.add('Done 1');
    const t2 = TaskStore.add('Done 2');
    t1.completed = true;
    t2.completed = true;
    
    FilterController.set('active');
    const filtered = TaskStore.filter(FilterController.current);
    expect(filtered.length).toBe(0);
  });

  it('does not break when DOM elements are missing', () => {
    document.body.innerHTML = ''; // Clear DOM
    
    expect(() => {
      FilterController.set('active');
    }).not.toThrow();
  });
});
