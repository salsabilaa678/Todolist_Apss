# Requirements Document

## Introduction

Aplikasi frontend sederhana untuk mengelola daftar tugas (todo list). Pengguna dapat menambahkan tugas baru, menandai tugas sebagai selesai, menghapus tugas, serta melihat daftar semua tugas. Data tugas disimpan di local storage browser agar tetap ada saat halaman di-refresh. Aplikasi dibangun sebagai single-page application (SPA) menggunakan HTML, CSS, dan JavaScript.

## Glossary

- **App**: Aplikasi frontend todo list secara keseluruhan
- **Task**: Satu item tugas yang memiliki teks deskripsi dan status penyelesaian
- **Task_List**: Kumpulan semua Task yang dimiliki pengguna
- **Input_Field**: Elemen antarmuka tempat pengguna mengetik teks Task baru
- **Add_Button**: Tombol yang memicu penambahan Task baru ke Task_List
- **Task_Item**: Tampilan satu Task di antarmuka, beserta kontrol untuk menandai selesai dan menghapus
- **Complete_Checkbox**: Elemen centang pada setiap Task_Item untuk mengubah status selesai
- **Delete_Button**: Tombol pada setiap Task_Item untuk menghapus Task dari Task_List
- **Filter_Control**: Elemen antarmuka untuk menyaring tampilan Task berdasarkan status
- **Local_Storage**: Mekanisme penyimpanan data browser yang digunakan untuk menyimpan Task_List

---

## Requirements

### Requirement 1: Menambahkan Task Baru

**User Story:** Sebagai pengguna, saya ingin menambahkan task baru ke daftar, agar saya dapat mencatat tugas yang perlu dikerjakan.

#### Acceptance Criteria

1. THE App SHALL menampilkan Input_Field dan Add_Button pada halaman utama, dengan Input_Field menerima teks hingga maksimal 200 karakter.
2. WHEN pengguna mengetik teks pada Input_Field dan menekan Add_Button, THE App SHALL menambahkan Task baru dengan teks tersebut ke Task_List.
3. WHEN pengguna menekan tombol Enter pada Input_Field, THE App SHALL menambahkan Task baru dengan teks yang diketik ke Task_List.
4. WHEN Task baru berhasil ditambahkan, THE App SHALL mengosongkan Input_Field.
5. IF teks pada Input_Field hanya berisi spasi atau kosong saat Add_Button ditekan atau Enter ditekan, THEN THE App SHALL menampilkan pesan kesalahan yang terlihat di bawah Input_Field dan tidak menambahkan Task ke Task_List.
6. WHEN Task baru ditambahkan, THE Task SHALL memiliki status awal "belum selesai".
7. IF teks pada Input_Field melebihi 200 karakter, THEN THE App SHALL mencegah input tambahan dan menampilkan indikator batas karakter.

---

### Requirement 2: Menampilkan Daftar Task

**User Story:** Sebagai pengguna, saya ingin melihat semua task yang telah saya tambahkan, agar saya dapat memantau tugas-tugas saya.

#### Acceptance Criteria

1. THE App SHALL menampilkan seluruh Task dalam Task_List sebagai daftar Task_Item, diurutkan berdasarkan waktu penambahan dengan Task terlama di posisi paling atas.
2. WHEN Task_List kosong, THE App SHALL menyembunyikan elemen daftar dan menampilkan pesan "Tidak ada task. Tambahkan task baru!" di area daftar.
3. THE Task_Item SHALL menampilkan teks deskripsi Task (maksimal 200 karakter), Complete_Checkbox yang mencerminkan status selesai Task, dan Delete_Button.
4. IF Task berstatus "selesai", THEN THE Task_Item SHALL menampilkan teks dengan gaya coret (strikethrough) dan Complete_Checkbox dalam keadaan tercentang untuk membedakannya dari Task yang belum selesai.
5. THE App SHALL membatasi Task_List hingga maksimal 100 Task_Item yang dapat ditampilkan; WHEN batas tercapai, THE App SHALL mencegah penambahan Task baru dan menampilkan pesan batas kepada pengguna.

---

### Requirement 3: Menandai Task sebagai Selesai atau Belum Selesai

**User Story:** Sebagai pengguna, saya ingin menandai task sebagai selesai atau membatalkannya, agar saya dapat melacak progres pekerjaan saya.

#### Acceptance Criteria

1. WHEN pengguna mengklik Complete_Checkbox pada sebuah Task_Item yang berstatus "belum selesai", THE App SHALL mengubah status Task tersebut menjadi "selesai" dalam waktu kurang dari 500 milidetik.
2. WHEN pengguna mengklik Complete_Checkbox pada Task_Item yang berstatus "selesai", THE App SHALL mengubah status Task tersebut kembali menjadi "belum selesai" dalam waktu kurang dari 500 milidetik.
3. WHEN status Task berubah, THE App SHALL memperbarui tampilan Task_Item dengan indikator visual yang membedakan status "selesai" (teks coret, checkbox tercentang) dari "belum selesai" tanpa memuat ulang halaman.
4. IF penyimpanan perubahan status ke Local_Storage gagal, THEN THE App SHALL menampilkan pesan kesalahan dan mengembalikan status checkbox ke kondisi sebelum perubahan.

---

### Requirement 4: Menghapus Task

**User Story:** Sebagai pengguna, saya ingin menghapus task yang tidak relevan, agar daftar saya tetap bersih dan terorganisir.

#### Acceptance Criteria

1. WHEN pengguna mengklik Delete_Button pada sebuah Task_Item, THE App SHALL menampilkan dialog konfirmasi yang menanyakan apakah pengguna yakin ingin menghapus Task tersebut.
2. WHEN pengguna mengkonfirmasi penghapusan pada dialog, THE App SHALL menghapus Task tersebut dari Task_List dan memperbarui tampilan serta Local_Storage tanpa memuat ulang halaman.
3. WHEN pengguna membatalkan pada dialog konfirmasi, THE App SHALL menutup dialog dan tidak melakukan perubahan apapun pada Task_List.
4. WHEN Task terakhir dalam Task_List dihapus, THE App SHALL menampilkan pesan "Tidak ada task. Tambahkan task baru!" di area daftar.

---

### Requirement 5: Memfilter Task Berdasarkan Status

**User Story:** Sebagai pengguna, saya ingin menyaring daftar task berdasarkan status, agar saya dapat fokus pada task yang relevan.

#### Acceptance Criteria

1. THE App SHALL menampilkan Filter_Control dengan tiga pilihan: "Semua", "Belum Selesai", dan "Selesai".
2. WHEN halaman pertama kali dimuat atau di-refresh, THE App SHALL menetapkan "Semua" sebagai pilihan aktif pada Filter_Control secara default.
3. WHEN pengguna memilih "Semua" pada Filter_Control, THE App SHALL menampilkan seluruh Task dalam Task_List, baik yang berstatus "selesai" maupun "belum selesai".
4. WHEN pengguna memilih "Belum Selesai" pada Filter_Control, THE App SHALL menampilkan hanya Task dengan status "belum selesai" dan menyembunyikan Task berstatus "selesai".
5. WHEN pengguna memilih "Selesai" pada Filter_Control, THE App SHALL menampilkan hanya Task dengan status "selesai" dan menyembunyikan Task berstatus "belum selesai".
6. WHEN Filter_Control diaktifkan, THE App SHALL memperbarui tampilan daftar Task dalam waktu kurang dari 300 milidetik tanpa memuat ulang halaman.
7. IF tidak ada Task yang cocok dengan filter aktif, THEN THE App SHALL menampilkan pesan kosong yang sesuai dengan filter yang dipilih di area daftar.

---

### Requirement 6: Persistensi Data dengan Local Storage

**User Story:** Sebagai pengguna, saya ingin data task saya tersimpan di browser, agar saya tidak kehilangan daftar tugas saat menutup atau me-refresh halaman.

#### Acceptance Criteria

1. WHEN pengguna menambahkan, mengubah status, atau menghapus Task, THE App SHALL menyimpan keadaan Task_List terbaru ke Local_Storage dalam waktu 500 milidetik setelah perubahan terjadi.
2. WHEN halaman pertama kali dimuat, THE App SHALL membaca Task_List dari Local_Storage dan menampilkannya dalam waktu 1 detik setelah halaman selesai dimuat.
3. IF Local_Storage tidak berisi data Task_List, THEN THE App SHALL menampilkan Task_List kosong tanpa menampilkan kesalahan.
4. IF Local_Storage berisi data Task_List yang rusak atau tidak dapat diurai, THEN THE App SHALL menampilkan Task_List kosong, menimpa data yang rusak dengan data kosong, dan tidak menampilkan kesalahan kepada pengguna.
5. THE App SHALL membatasi Task_List di Local_Storage hingga maksimal 500 Task; IF penambahan Task baru akan melampaui batas ini, THEN THE App SHALL menolak penambahan dan menampilkan pesan batas kepada pengguna.

---

### Requirement 7: Menghapus Semua Task yang Sudah Selesai

**User Story:** Sebagai pengguna, saya ingin menghapus semua task yang sudah selesai sekaligus, agar saya dapat membersihkan daftar dengan cepat.

#### Acceptance Criteria

1. IF terdapat setidaknya satu Task berstatus "selesai" dalam Task_List, THEN THE App SHALL menampilkan tombol "Hapus Selesai" yang aktif dan dapat diklik.
2. IF tidak ada Task berstatus "selesai" dalam Task_List, THEN THE App SHALL menyembunyikan tombol "Hapus Selesai".
3. WHEN pengguna mengklik tombol "Hapus Selesai", THE App SHALL menghapus semua Task berstatus "selesai" sehingga hanya Task berstatus selain "selesai" yang tersisa di Task_List.
4. WHEN tombol "Hapus Selesai" diklik, THE App SHALL memperbarui tampilan daftar Task dalam waktu kurang dari 300 milidetik tanpa memuat ulang halaman.
5. WHEN tombol "Hapus Selesai" diklik, THE App SHALL menyimpan perubahan ke Local_Storage dalam waktu kurang dari 500 milidetik setelah penghapusan.
6. IF operasi penghapusan gagal, THEN THE App SHALL mempertahankan data Task_List sebelumnya dan menampilkan pesan kesalahan kepada pengguna.
