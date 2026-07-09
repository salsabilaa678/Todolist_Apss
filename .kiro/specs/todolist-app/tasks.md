# Implementation Plan: Todo List App

## Overview

Implementasi single-page application (SPA) todo list menggunakan HTML, CSS, dan vanilla JavaScript dengan pola MVC ringan. Aplikasi menyimpan data di local storage dan tidak memerlukan framework atau build tool eksternal — dapat dibuka langsung dengan membuka file `index.html` di browser.

## Tasks

- [x] 1. Setup project structure and core data models
  - Create `index.html`, `style.css`, dan `app.js` di directory `src/`
  - Define struktur HTML dasar dengan semantic elements untuk Input_Field, Add_Button, Task_List container, Filter_Control, dan tombol "Hapus Selesai"
  - Link CSS dan JavaScript files di `index.html`
  - Implement Task data model interface dan AppState global object di `app.js`
  - Setup test framework (Vitest) dan install fast-check untuk property-based testing
  - _Requirements: 1.1, 2.1, 2.3, 5.1_

- [x] 2. Implement StorageAdapter and TaskStore model
  - [x] 2.1 Create StorageAdapter module dengan fungsi load, save, dan clear
    - Implement JSON serialization/deserialization dengan error handling untuk data rusak
    - Add validation logic untuk memastikan loaded data adalah valid Task array
    - Implement fallback ke empty array jika parse gagal atau data tidak valid
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 2.2 Write property test for StorageAdapter
    - **Property 4: Persistensi round-trip — save lalu load menghasilkan data yang ekuivalen**
    - **Validates: Requirements 6.1, 6.2**
    - Generate arbitrary valid task arrays, save ke storage, load kembali, dan assert ekuivalen

  - [x] 2.3 Write property test for invalid storage data handling
    - **Property 5: Data storage yang tidak valid selalu menghasilkan array kosong**
    - **Validates: Requirements 6.4**
    - Generate arbitrary invalid JSON strings, corrupt data, non-array values, dan assert load() returns null/empty array

  - [x] 2.4 Implement TaskStore module dengan fungsi getAll, add, toggleComplete, remove, removeAllCompleted, filter, count
    - Generate UUID v4 untuk setiap task baru
    - Validate description (1-200 chars, non-whitespace only)
    - Implement sort by createdAt (oldest first)
    - Integrate StorageAdapter untuk auto-save setelah setiap perubahan
    - _Requirements: 1.2, 1.3, 1.5, 1.6, 1.7, 2.1, 2.5, 3.1, 3.2, 4.2, 5.3, 5.4, 5.5, 7.3_

  - [x] 2.5 Write property test for task addition
    - **Property 1: Task baru valid selalu ditambahkan ke daftar dengan status awal belum selesai**
    - **Validates: Requirements 1.2, 1.3, 1.6**
    - Generate valid task descriptions, add to store, assert task appears with completed=false

  - [x] 2.6 Write property test for whitespace-only input rejection
    - **Property 2: Input whitespace-only ditolak dan daftar tidak berubah**
    - **Validates: Requirements 1.5**
    - Generate whitespace-only strings, attempt add, assert list length unchanged

  - [x] 2.7 Write property test for toggle status round-trip
    - **Property 6: Toggle status adalah operasi round-trip (idempoten dua kali)**
    - **Validates: Requirements 3.1, 3.2**
    - Generate task with random status, toggle twice, assert status returns to original

  - [x] 2.8 Write property test for filter consistency
    - **Property 7: Filter selalu mengembalikan hanya task yang sesuai dengan kriteria**
    - **Validates: Requirements 5.3, 5.4, 5.5, 5.7**
    - Generate task array with mixed completed status, test all three filters, assert correct tasks returned

  - [x] 2.9 Write property test for task removal
    - **Property 8: Hapus task selalu menghilangkannya dari daftar**
    - **Validates: Requirements 4.2**
    - Generate task list, pick random task id, remove it, assert task not in list and length decreased by 1

  - [x] 2.10 Write property test for removeAllCompleted
    - **Property 9: Hapus semua selesai hanya menyisakan task aktif**
    - **Validates: Requirements 7.3**
    - Generate mixed task array, call removeAllCompleted, assert only active tasks remain

- [x] 3. Checkpoint - Ensure core model and storage tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement View rendering functions
  - [x] 4.1 Create View module dengan fungsi renderTaskList, renderTaskItem, renderEmptyState, updateTaskCounter
    - Implement full re-render strategy untuk task list container
    - Apply strikethrough style dan checked checkbox untuk completed tasks
    - Display appropriate empty state messages based on active filter
    - Show task counter (total, active, completed)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 5.7_

  - [x] 4.2 Implement error display functions: showInputError, clearInputError, showGlobalError, clearGlobalError
    - Display validation errors below Input_Field dengan styling merah
    - Display global storage errors sebagai dismissable banner
    - _Requirements: 1.5, 3.4, 4.4, 6.4, 7.6_

  - [x] 4.3 Implement toggleClearCompletedButton visibility logic
    - Show tombol "Hapus Selesai" hanya jika ada task dengan completed=true
    - _Requirements: 7.1, 7.2_

  - [x] 4.4 Write property test for Clear Completed button visibility
    - **Property 10: Visibilitas tombol "Hapus Selesai" selalu konsisten dengan state daftar**
    - **Validates: Requirements 7.1, 7.2**
    - Generate task arrays, assert button visible iff at least one completed task exists

  - [x] 4.5 Write unit tests for View rendering
    - Test empty state messages untuk setiap filter
    - Test strikethrough styling applied correctly to completed tasks
    - Test error message display dan dismissal
    - _Requirements: 2.2, 2.4, 5.7_

- [x] 5. Implement FilterController and event handlers
  - [x] 5.1 Create FilterController module dengan state management untuk active filter
    - Initialize dengan default "all" filter
    - Implement set, get, dan apply methods
    - Trigger re-render saat filter berubah
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 5.2 Implement EventHandlers untuk user interactions
    - `onAddButtonClick`: validate input, add task, clear input field, show error jika invalid
    - `onInputKeydown`: trigger add saat Enter ditekan
    - `onInputChange`: character counter, clear error messages
    - `onCheckboxChange`: toggle task status dengan rollback jika save gagal
    - `onDeleteClick`: show confirmation dialog
    - `onConfirmDelete`: remove task dari store dan close dialog
    - `onCancelDelete`: close dialog tanpa perubahan
    - `onFilterChange`: update active filter dan re-render
    - `onClearCompleted`: remove all completed tasks dengan rollback jika gagal
    - Attach semua handlers di DOMContentLoaded event
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.7, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 5.3, 5.4, 5.5, 5.6, 7.3, 7.4, 7.5_

  - [x] 5.3 Write property test for Input_Field clearing after add
    - **Property 3: Input_Field selalu dikosongkan setelah task berhasil ditambahkan**
    - **Validates: Requirements 1.4**
    - Simulate adding valid tasks via UI, assert input field value is empty string after each add

  - [x] 5.4 Write unit tests for event handlers
    - Test Enter key triggers add sama dengan button click
    - Test confirmation dialog muncul dan batal/konfirma berfungsi
    - Test rollback behavior saat save gagal (toggle status, removeAllCompleted)
    - Test character limit enforcement (200 chars max)
    - Test display limit enforcement (100 tasks max in UI, 500 in storage)
    - _Requirements: 1.3, 1.5, 1.7, 2.5, 3.4, 4.1, 4.2, 4.3, 6.5, 7.6_

- [x] 6. Checkpoint - Ensure all event handlers and view tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement CSS styling
  - Style Input_Field, Add_Button, Task_List container, Task_Item elements, Filter_Control buttons, dan tombol "Hapus Selesai"
  - Apply strikethrough style untuk completed tasks
  - Style error messages (input validation dan global errors)
  - Style empty state messages
  - Make UI responsive dan accessible (focus states, keyboard navigation)
  - Add character counter indicator di bawah Input_Field
  - _Requirements: 1.1, 1.5, 1.7, 2.2, 2.3, 2.4_

- [x] 8. App initialization and integration
  - [x] 8.1 Implement app initialization logic di DOMContentLoaded
    - Load tasks dari StorageAdapter
    - Initialize TaskStore dengan loaded data
    - Render initial view dengan default "all" filter
    - Attach semua event handlers
    - Display loaded tasks dalam 1 detik setelah page load
    - _Requirements: 6.2, 6.3_

  - [x] 8.2 Write integration tests untuk end-to-end flows
    - Test full flow: add task → mark complete → filter → remove
    - Test persistence: add tasks → reload page → verify tasks still present
    - Test capacity limits (100 display, 500 storage)
    - Test error recovery scenarios (localStorage full, data corrupt)
    - _Requirements: 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 4.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.4_

- [x] 9. Final checkpoint - Ensure all tests pass and app is fully functional
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Property-based tests use fast-check library dengan minimum 100 iterations per property
- Each property test references specific design property number dan requirements clauses
- Unit tests focus on edge cases, validation, error handling, dan UI interactions
- Rollback pattern digunakan untuk semua storage operations yang bisa gagal
- App menggunakan full re-render strategy — cukup efisien untuk batas 100 tasks
- Character limit: 200 chars per task, display limit: 100 tasks, storage limit: 500 tasks
- Empty state messages berbeda untuk setiap filter: "Tidak ada task", "Tidak ada task aktif", "Tidak ada task selesai"
- Semua error messages dalam bahasa Indonesia

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.4"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.5", "2.6", "2.7", "2.8", "2.9", "2.10"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "5.1"] },
    { "id": 4, "tasks": ["4.4", "4.5", "5.2"] },
    { "id": 5, "tasks": ["5.3", "5.4", "7"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2"] }
  ]
}
```
