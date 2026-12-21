# Laporan pengujian undaang

Tanggal uji: 10 Desember 2026 (W13). Branch `feat/srs-completion`.

## Ringkasan

| Pengujian | Hasil | Data yang dipakai |
| --- | --- | --- |
| Unit dan integrasi backend (`bun test`) | 118 lulus, 0 gagal | MongoDB in-memory |
| E2E (Playwright), 31 skenario di 2 ukuran layar | 62 lulus, 0 gagal | MongoDB in-memory, R2 dan DOKU tiruan |
| Beban (k6), 100 pengguna serentak | Lolos target p95 < 500 ms | Server lokal, MongoDB in-memory |
| Typecheck, lint, dan build | Bersih | |
| DOKU sandbox, R2, dan pratinjau tautan di WhatsApp | **Belum diuji** | Diisi saat review manual |
| Waktu muat halaman publik di 4G (< 3 detik) | **Belum diukur** | |

## Cara menjalankan ulang

```sh
cd backend && bun test && bun run typecheck && bun run lint
cd frontend && bun run lint && bun run build
cd e2e && bun install && bunx playwright install chromium && bunx playwright test
```

Suite E2E menyalakan server sendiri dan menimpa semua variabel `.env`, jadi tidak menyentuh MongoDB Atlas. `bunx playwright show-report` membuka laporan HTML.

## E2E per kebutuhan

Setiap skenario dijalankan pada 1280×800 dan 390×844. Error JavaScript atau peringatan Vue membuat tes gagal.

| Kebutuhan | Yang diuji | Berkas |
| --- | --- | --- |
| FR-001 | Daftar, masuk, keluar, password salah, halaman terlindungi, role admin | `01-akun` |
| FR-002, FR-004 | Buat, isi, terbitkan, tarik, hapus, galeri dengan kompresi foto | `02-undangan` |
| FR-003 | Pratinjau tema terkunci, warna, tema Basic, musik saat undangan dibuka | `03-tema` |
| FR-005 | Tambah/ubah/hapus tamu, tautan personal, WhatsApp, impor CSV, status RSVP | `04-tamu` |
| FR-006, FR-009 | RSVP, ucapan, sembunyikan, urutkan, filter, ekspor, kuota orang | `05-rsvp` |
| FR-007 | Rekening, QRIS, terkunci di paket Gratis | `06-amplop` |
| FR-008 | Upgrade, webhook bertanda tangan, notifikasi hilang, batal bayar, riwayat | `07-pembayaran` |
| FR-010 | Statistik, transaksi, tema, tangguhkan dan pulihkan | `08-admin` |
| NFR | Open Graph, undangan tidak ada/berakhir, tanpa scroll horizontal | `09-publik` |

## Uji beban

Skrip `backend/tests/load/public.js`, naik sampai 100 pengguna, total 4.239 request. Dijalankan pada `main` (`f1ffba9`), sebelum perubahan di branch ini.

| Ukuran | Hasil | Target |
| --- | --- | --- |
| p95 halaman undangan | 6,71 ms | < 500 ms |
| p95 kirim RSVP | 4,91 ms | < 500 ms |
| Request gagal | 0% | < 1% |

Angka ini tanpa jeda jaringan ke Atlas. Dengan Atlas hasilnya akan lebih lambat.

## Bug yang ditemukan dan diperbaiki

| Bug | Commit |
| --- | --- |
| Tamu yang memilih "Tidak Hadir" tidak bisa mengirim RSVP, tanpa pesan error | `9f016a9` |
| Transaksi hilang dari daftar admin setelah undangannya dihapus | `138fd54` |
| Tanda hubung tidak bisa diketik di alamat undangan, dan error saat dialog ditutup | `db2a8ed` |
| Form dan teks aksen sulit dibaca di tema Royal Navy | `c4b699d` |
| Tombol WhatsApp salah untuk nomor berawalan 0 | `0d4585b` |
| Musik tidak berputar saat undangan dibuka | `ab64a05` |
| `bun run export:api` gagal karena versi `ajv` | `90bca2e` |

## Review manual

| Uji | Hasil | Catatan |
| --- | --- | --- |
| Unggah foto dan musik ke R2 | Belum | |
| Bayar di DOKU sandbox, notifikasi lewat cloudflared | Belum | |
| Bayar di DOKU sandbox, notifikasi dimatikan | Belum | |
| Pratinjau tautan di WhatsApp | Belum | |
| Buka undangan dari ponsel asli | Belum | |
