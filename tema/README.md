# Paket Tema Undangan

Kumpulan paket tema undangan undaang. Setiap folder tema berdiri sendiri dan berisi:

- satu `tema.css`;
- satu `tema.html`;
- aset pendukung berupa `.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`, atau `.woff2` (maksimal 4 font).

Paket ini adalah aset desain mandiri dan **belum diintegrasikan** ke renderer frontend.

## Daftar tema

| Kode | Nama | Saran paket | `--primary` | Status |
| --- | --- | --- | --- | --- |
| `kertas-biru` | Kertas Biru | Premium | `#3B6EA5` | Tersedia |

Empat tema berikutnya akan ditambahkan pada commit terpisah.

## Detail Kertas Biru

- Folder: `tema/kertas-biru/`
- Font (SIL Open Font License 1.1, sumber Fontsource via jsDelivr):
  - Cormorant Garamond 600
  - EB Garamond 400
  - Great Vibes 400
  - Jost 500
- Ornamen (`ombak.svg`, `bunga-sudut.svg`, `bunga-rangkai.svg`, `kertas.svg`): karya sendiri, tanpa lisensi pihak ketiga.
- Total ukuran folder: ±127 KB.

## Cara menambah tema baru

1. Buat folder `tema/<kode-tema>/` berisi paket tema yang lolos aturan validator.
2. Tambahkan barisnya di tabel **Daftar tema**.
3. Commit folder tema dan pembaruan README secara terpisah dengan format Conventional Commits, misalnya `feat(tema): tambah paket tema <nama>`.
