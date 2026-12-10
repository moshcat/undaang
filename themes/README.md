# Membuat tema undangan

Satu tema adalah **satu file CSS** ditambah gambar dan font yang dipakainya. RSVP, musik, hitung mundur, dan galeri tetap berjalan sendiri; CSS hanya mengubah tampilannya. Contoh lengkapnya ada di [`biru-samudra/`](biru-samudra/).

## Cara memasang

1. Masuk sebagai admin, buka **Tema** → **Tambah Tema**.
2. Isi kode, nama, paket, dan warna utama.
3. Di **Desain tema**, pilih file CSS **bersama semua gambar dan fontnya sekaligus**.
4. Periksa pratinjaunya, lalu simpan.

Untuk menggantinya, buka **Edit** lalu pilih file yang baru.

## Aturan

- Sebut gambar dan font dengan nama filenya: `url('bunga.svg')`. Tidak boleh memakai tautan ke situs lain atau `@import`.
- Yang didukung: SVG, PNG, JPG, WebP, dan WOFF2. Semuanya digabung jadi satu, maksimal **1 MB**.
- Pakai `:scope` untuk halaman undangan. `body` dan `:root` tidak berpengaruh.
- Pakai `var(--primary)` untuk warna utama, karena pasangan bisa menggantinya.
- Rancang untuk layar HP. Lebar undangan paling besar 448px.
- Pakai gambar dan font yang boleh dipakai.

## Nama bagian

| Kelas | Bagian |
| --- | --- |
| `.inv-main` | Seluruh isi undangan |
| `.inv-section` | Setiap bagian di bawah ini |
| `.inv-cover` | Sampul. Isinya `.inv-names` (`.inv-groom`, `.inv-and`, `.inv-bride`), `.inv-date`, `.inv-guest`, `.inv-open` |
| `.inv-couple` | Mempelai. Fotonya `.inv-photo` |
| `.inv-countdown` | Hitung mundur |
| `.inv-events` | Acara |
| `.inv-gallery` | Galeri. Susunan fotonya `.inv-grid` |
| `.inv-stories` | Cerita. Daftarnya `.inv-list` |
| `.inv-gifts` | Amplop digital |
| `.inv-rsvp` | Formulir RSVP |
| `.inv-wishes` | Buku ucapan |
| `.inv-footer` | Penutup |

Di dalam bagian: `.inv-head` (kepala), `.inv-eyebrow` (tulisan kecil), `.inv-title` (judul), dan `.inv-card` (kartu).

## Data pasangan

| Variabel | Isi |
| --- | --- |
| `--primary` | Warna utama |
| `--photo-1` sampai `--photo-4` | Foto galeri, atau foto mempelai kalau galeri kosong |
| `--monogram` | Inisial, misalnya `"R&S"` |
| `--initial-groom`, `--initial-bride` | Inisial masing-masing |

Semuanya bisa kosong, jadi selalu beri pengganti:

```css
.inv-cover::before {
  content: var(--monogram, '');
  background-image: var(--photo-1, linear-gradient(var(--primary), white));
}
```

Warna dasar juga variabel: `--background`, `--foreground`, `--card`, `--muted`, `--border`, dan `--input`.

## Meminta AI membuatkan tema

Kirim gambar referensi, isi file ini, dan `biru-samudra/tema.css`, lalu minta: _"Buat tema.css baru dengan gaya gambar ini. Ikuti aturan dan nama kelas di README."_

## Lisensi

Font di `biru-samudra/` (Great Vibes, Italiana, Quicksand) memakai SIL Open Font License. Bunga dan tepi sobeknya dibuat untuk proyek ini.
