# Design Document: Todo List App

## Overview

Aplikasi ini adalah single-page application (SPA) berbasis browser yang memungkinkan pengguna mengelola daftar tugas (todo list) secara personal. Aplikasi dibangun sepenuhnya menggunakan HTML, CSS, dan vanilla JavaScript — tanpa framework atau build tool eksternal — sehingga dapat dijalankan langsung di browser dengan membuka file `index.html`.

Fitur utama meliputi:
- Menambahkan task baru dengan validasi input
- Menampilkan daftar task dengan urutan kronologis
- Toggle status selesai/belum selesai
- Menghapus task individual dengan konfirmasi
- Filter tampilan berdasarkan status task
- Persistensi data via Local Storage
- Hapus semua task selesai sekaligus

Seluruh state aplikasi disimpan di memori (JavaScript object) dan disinkronkan ke `localStorage` setiap kali terjadi perubahan.

---

## Architecture

Aplikasi mengikuti pola **MVC ringan** (Model-View-Controller) tanpa library, dengan tiga lapisan tanggung jawab yang dipisahkan secara logis dalam satu file atau beberapa file terpisah:

```
┌─────────────────────────────────────────────┐
│                  index.html                  │
│  (struktur DOM, referensi CSS dan JS)        │
└────────────────┬────────────────────────────┘
                 │
        ┌────────▼────────┐
        │   style.css      │
        │  (presentasi)    │
        └─────────────────┘
                 
┌─────────────────────────────────────────────┐
│                  app.js                      │
│                                             │
│  ┌──────────────┐  ┌──────────────────────┐ │
│  │    Model     │  │     Controller       │ │
│  │  (TaskStore) │◄─│  (event handlers,    │ │
│  │              │  │   app logic)         │ │
│  └──────┬───────┘  └──────────┬───────────┘ │
│         │                     │             │
│  ┌──────▼───────┐  ┌──────────▼───────────┐ │
│  │  Storage     │  │       View           │ │
│  │  (localStorage│  │  (render functions)  │ │
│  │   adapter)   │  │                      │ │
│  └──────────────┘  └──────────────────────┘ │
└─────────────────────────────────────────────┘
```

**Alur data:**
1. Pengguna berinteraksi dengan DOM (klik, ketik, tekan Enter)
2. Event handler di Controller memanggil fungsi Model
3. Model memperbarui state in-memory dan memanggil Storage adapter
4. View merender ulang bagian DOM yang berubah berdasarkan state terbaru

**Keputusan desain:**
- Vanilla JS dipilih agar tidak ada dependency eksternal dan file dapat dibuka langsung
- State disimpan di satu array global `tasks[]` agar mudah diuji dan di-debug
- Render dilakukan secara **full re-render** pada container daftar setiap kali state berubah — cukup efisien untuk batas 100 task yang ditampilkan

---

## Components and Interfaces

### 1. TaskStore (Model)

Modul yang mengelola state in-memory task list.

```javascript
// Interface TaskStore
TaskStore = {
  tasks: Task[],              // array task in-memory

  getAll(): Task[],           // kembalikan semua task
  getById(id: string): Task | undefined,
  add(description: string): Task | null,    // null jika gagal validasi/limit
  toggleComplete(id: string): boolean,      // false jika gagal simpan
  remove(id: string): boolean,
  removeAllCompleted(): boolean,
  filter(status: FilterStatus): Task[],     // 'all' | 'active' | 'completed'
  count(): { total: number, completed: number, active: number },
  loadFromStorage(): void,    // dipanggil saat init
  saveToStorage(): boolean,   // true jika berhasil
}
```

### 2. StorageAdapter

Abstraksi tipis di atas `localStorage` untuk isolasi dan error handling.

```javascript
StorageAdapter = {
  KEY: 'todolist_tasks',

  load(): Task[] | null,        // null jika tidak ada / data rusak
  save(tasks: Task[]): boolean, // false jika gagal (misal: QuotaExceeded)
  clear(): void,
}
```

### 3. View (Render Functions)

Kumpulan fungsi render yang menghasilkan perubahan DOM berdasarkan state.

```javascript
View = {
  renderTaskList(tasks: Task[]): void,   // render ulang seluruh daftar
  renderTaskItem(task: Task): HTMLElement,
  renderEmptyState(filterStatus: FilterStatus): void,
  updateTaskCounter(count: CountResult): void,
  toggleClearCompletedButton(hasCompleted: boolean): void,
  showInputError(message: string): void,
  clearInputError(): void,
  showGlobalError(message: string): void,
  clearGlobalError(): void,
}
```

### 4. FilterController

Mengelola state filter aktif dan memicu re-render.

```javascript
FilterController = {
  current: FilterStatus,      // default: 'all'
  set(status: FilterStatus): void,
  get(): FilterStatus,
  apply(): void,              // terapkan filter ke View
}
```

### 5. EventHandlers (Controller)

Fungsi-fungsi yang di-attach ke elemen DOM saat `DOMContentLoaded`.

| Handler | Trigger | Aksi |
|---|---|---|
| `onAddButtonClick` | klik Add_Button | validasi & tambah task |
| `onInputKeydown` | Enter di Input_Field | sama dengan klik |
| `onInputChange` | input di Input_Field | hitung karakter, hapus error |
| `onCheckboxChange` | klik Complete_Checkbox | toggle status |
| `onDeleteClick` | klik Delete_Button | tampilkan dialog konfirmasi |
| `onConfirmDelete` | konfirmasi dialog | hapus task |
| `onCancelDelete` | batal dialog | tutup dialog |
| `onFilterChange` | klik Filter_Control | ubah filter, re-render |
| `onClearCompleted` | klik tombol "Hapus Selesai" | hapus semua selesai |

---

## Data Models

### Task

```javascript
/**
 * @typedef {Object} Task
 * @property {string} id          - UUID v4, unik per task
 * @property {string} description - teks task, 1–200 karakter, sudah di-trim
 * @property {boolean} completed  - true jika selesai
 * @property {number} createdAt   - Unix timestamp (ms) saat task dibuat
 */
const Task = {
  id: '',          // e.g. "f47ac10b-58cc-4372-a567-0e02b2c3d479"
  description: '', // e.g. "Beli bahan makanan"
  completed: false,
  createdAt: 0,
};
```

### FilterStatus

```javascript
/**
 * @typedef {'all' | 'active' | 'completed'} FilterStatus
 */
```

### AppState (State Global)

```javascript
const AppState = {
  tasks: [],              // Task[]
  activeFilter: 'all',   // FilterStatus
  pendingDeleteId: null,  // string | null — id task yang menunggu konfirmasi hapus
};
```

### Local Storage Schema

Data disimpan sebagai JSON string dengan key `todolist_tasks`:

```json
[
  {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "description": "Beli bahan makanan",
    "completed": false,
    "createdAt": 1700000000000
  }
]
```

Validasi saat load:
- Jika parse gagal (`JSON.parse` throws) → fallback ke `[]`
- Jika hasil bukan array → fallback ke `[]`
- Setiap item divalidasi: harus memiliki `id` (string), `description` (string 1–200 char), `completed` (boolean), `createdAt` (number) — item tidak valid dibuang

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task baru valid selalu ditambahkan ke daftar dengan status awal belum selesai

*For any* deskripsi task yang valid (non-empty, tidak hanya spasi, panjang 1–200 karakter setelah di-trim), setelah operasi `add(description)` berhasil, task tersebut HARUS ada di dalam `TaskStore.getAll()`, panjang daftar bertambah tepat satu, dan task yang ditambahkan HARUS memiliki `completed === false`.

**Validates: Requirements 1.2, 1.3, 1.6**

---

### Property 2: Input whitespace-only ditolak dan daftar tidak berubah

*For any* string yang kosong atau hanya terdiri dari karakter whitespace (spasi, tab, newline, dan kombinasinya), operasi `add(description)` HARUS menolak penambahan sehingga panjang `TaskStore.getAll()` tetap sama seperti sebelum operasi.

**Validates: Requirements 1.5**

---

### Property 3: Input_Field selalu dikosongkan setelah task berhasil ditambahkan

*For any* deskripsi task valid yang berhasil ditambahkan melalui antarmuka, nilai `Input_Field.value` HARUS menjadi string kosong (`""`) setelah operasi selesai.

**Validates: Requirements 1.4**

---

### Property 4: Persistensi round-trip — save lalu load menghasilkan data yang ekuivalen

*For any* array task yang valid (setiap task memiliki id, description, completed, dan createdAt yang valid), setelah `StorageAdapter.save(tasks)` kemudian `StorageAdapter.load()`, hasil yang dikembalikan HARUS ekuivalen (deep equal) dengan array yang disimpan.

**Validates: Requirements 6.1, 6.2**

---

### Property 5: Data storage yang tidak valid selalu menghasilkan array kosong

*For any* nilai yang disimpan di storage yang bukan merupakan JSON array of valid Task objects (string rusak, JSON yang bukan array, array dengan item yang field-nya tidak valid), `StorageAdapter.load()` HARUS mengembalikan `null` atau array kosong `[]`, dan tidak boleh melempar exception.

**Validates: Requirements 6.4**

---

### Property 6: Toggle status adalah operasi round-trip (idempoten dua kali)

*For any* task dalam daftar, melakukan `toggleComplete(id)` dua kali berturut-turut HARUS mengembalikan task ke status `completed` semula — yaitu `completed` setelah dua toggle HARUS sama dengan `completed` sebelum toggle pertama.

**Validates: Requirements 3.1, 3.2**

---

### Property 7: Filter selalu mengembalikan hanya task yang sesuai dengan kriteria

*For any* daftar task dengan kombinasi status selesai/belum selesai: `TaskStore.filter('all')` HARUS mengembalikan semua task, `TaskStore.filter('active')` HARUS mengembalikan hanya task dengan `completed === false`, dan `TaskStore.filter('completed')` HARUS mengembalikan hanya task dengan `completed === true`. Tidak boleh ada task yang salah status muncul di hasil filter manapun.

**Validates: Requirements 5.3, 5.4, 5.5, 5.7**

---

### Property 8: Hapus task selalu menghilangkannya dari daftar

*For any* daftar task yang tidak kosong dan id task yang ada di dalamnya, setelah `TaskStore.remove(id)` berhasil, task dengan id tersebut HARUS tidak ada lagi di `TaskStore.getAll()` dan panjang daftar berkurang tepat satu.

**Validates: Requirements 4.2**

---

### Property 9: Hapus semua selesai hanya menyisakan task aktif

*For any* daftar task (termasuk daftar yang semua tasknya selesai, campuran, atau semua aktif), setelah `TaskStore.removeAllCompleted()`, `TaskStore.getAll()` HARUS hanya berisi task dengan `completed === false`. Tidak boleh ada task dengan `completed === true` tersisa.

**Validates: Requirements 7.3**

---

### Property 10: Visibilitas tombol "Hapus Selesai" selalu konsisten dengan state daftar

*For any* state daftar task, visibilitas tombol "Hapus Selesai" HARUS selalu konsisten: tombol HARUS tampil (visible) jika dan hanya jika terdapat setidaknya satu task dengan `completed === true` dalam `TaskStore.getAll()`. Tidak ada kondisi di mana tombol tampil padahal tidak ada task selesai, atau tombol tersembunyi padahal ada task selesai.

**Validates: Requirements 7.1, 7.2**

---

## Error Handling

### Strategi Umum

Semua operasi yang berpotensi gagal (terutama yang menyentuh `localStorage`) dibungkus dengan `try/catch`. Kegagalan tidak boleh menyebabkan aplikasi crash — selalu ada fallback.

### Skenario Error dan Penanganannya

| Skenario | Penanganan |
|---|---|
| Input kosong/hanya spasi | Pesan error di bawah Input_Field, tidak tambah task |
| Input melebihi 200 karakter | Cegah input tambahan, tampilkan indikator batas |
| Task_List mencapai 100 item | Nonaktifkan Add_Button, tampilkan pesan batas |
| `localStorage` penuh (QuotaExceededError) | Rollback state in-memory, tampilkan pesan error global |
| `localStorage` data rusak saat load | Fallback ke `[]`, overwrite data rusak dengan `[]` |
| Toggle status gagal simpan | Rollback status checkbox ke nilai sebelumnya, tampilkan pesan error |
| Hapus semua selesai gagal simpan | Rollback daftar ke kondisi sebelum operasi, tampilkan pesan error |
| `JSON.parse` gagal saat load | Tangkap exception, kembalikan `[]` |

### Rollback Pattern

Untuk operasi yang mengubah state kemudian menyimpan ke storage:

```javascript
function toggleComplete(id) {
  const task = findById(id);
  const previousCompleted = task.completed;

  // 1. Ubah state in-memory
  task.completed = !task.completed;
  View.renderTaskList(AppState.tasks);

  // 2. Coba simpan ke storage
  const saved = StorageAdapter.save(AppState.tasks);
  if (!saved) {
    // 3. Rollback jika gagal
    task.completed = previousCompleted;
    View.renderTaskList(AppState.tasks);
    View.showGlobalError('Gagal menyimpan perubahan. Silakan coba lagi.');
  }
}
```

### Pesan Error

Semua pesan error ditampilkan dalam bahasa Indonesia:
- Validasi input: tepat di bawah `Input_Field` dengan warna merah
- Error global (storage gagal): banner di bagian atas area konten, dapat ditutup
- Empty state per filter: pesan netral di tengah area daftar

---

## Testing Strategy

### Pendekatan Dual Testing

Pengujian menggunakan dua pendekatan komplementer:
- **Unit tests**: verifikasi contoh spesifik, edge case, dan kondisi error
- **Property-based tests**: verifikasi properti universal di seluruh input

### Library

- **Property-based testing**: [fast-check](https://fast-check.io/) — library PBT modern untuk JavaScript/TypeScript
- **Test runner**: [Vitest](https://vitest.dev/) — kompatibel dengan fast-check, ringan, dan cepat

### Konfigurasi Property Test

Setiap property test dikonfigurasi dengan:
- Minimum **100 iterasi** per properti (fast-check default)
- Setiap test diberi tag komentar yang mereferensikan properti di design document
- Format tag: `// Feature: todolist-app, Property <N>: <deskripsi singkat>`

### Unit Tests

Fokus unit test:
- Validasi input (kosong, hanya spasi, melebihi 200 karakter)
- Batas kapasitas (100 task di UI, 500 di storage)
- Skenario rollback saat storage gagal
- Empty state per filter
- Dialog konfirmasi hapus (batal vs konfirmasi)
- Format data storage (JSON valid)

### Property Tests

Setiap properti dari section Correctness Properties diimplementasikan sebagai satu property test:

| Property | Generator | Assertion |
|---|---|---|
| P1: Task baru ditambahkan | `fc.string({ minLength: 1, maxLength: 200 })` non-whitespace | `getAll().length === prev + 1` dan task ada |
| P2: Input tidak valid ditolak | `fc.string()` di-filter hanya whitespace | `getAll()` tidak berubah |
| P3: Input_Field dikosongkan | deskripsi valid acak | `inputField.value === ''` |
| P4: Persistensi round-trip | array Task acak | `load(save(tasks))` ekuivalen |
| P5: Data rusak → daftar kosong | arbitrary string rusak | `load()` kembalikan `null`/`[]` |
| P6: Toggle round-trip | task acak | status kembali ke awal setelah 2x toggle |
| P7: Filter konsisten | array Task dengan completed acak | filter('active') hanya `completed===false` |
| P8: Hapus task | daftar task acak, id acak | id tidak ada di `getAll()` setelahnya |
| P9: Hapus semua selesai | array Task campuran | `getAll()` hanya `completed===false` |
| P10: Visibilitas tombol | array Task acak | tombol tampil ↔ ada task `completed===true` |

### Struktur File Test

```
src/
├── index.html
├── style.css
└── app.js

tests/
├── unit/
│   ├── validation.test.js
│   ├── storage.test.js
│   └── filters.test.js
└── property/
    ├── task-store.property.test.js
    └── storage.property.test.js
```

### Contoh Property Test

```javascript
// Feature: todolist-app, Property 4: Persistensi round-trip task
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { StorageAdapter } from '../src/app.js';

describe('Property 4: Storage round-trip', () => {
  it('save then load menghasilkan data yang ekuivalen', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.uuidV(4),
            description: fc.string({ minLength: 1, maxLength: 200 }),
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
```
