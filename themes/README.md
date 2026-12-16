# Membuat tema undangan

Ada dua cara membuat tema:

| | File | Contoh |
| --- | --- | --- |
| **Ganti tampilan** | `tema.css` | [`biru-samudra/`](biru-samudra/) |
| **Ganti tampilan dan susunan** | `tema.css` + `tema.html` | [`kabar-bahagia/`](kabar-bahagia/), [`taman-cahaya/`](taman-cahaya/) |

Gambar dan font ikut dalam folder yang sama. RSVP, musik, hitung mundur, dan galeri tetap berjalan sendiri di keduanya.

## Cara memasang

1. Masuk sebagai admin, buka **Tema** → **Tambah Tema**.
2. Isi kode, nama, paket, dan warna utama.
3. Di **Desain tema**, pilih **semua file di folder temanya sekaligus**.
4. Periksa pratinjaunya, lalu simpan.

Untuk menggantinya, buka **Edit** lalu pilih file yang baru.

## Aturan

- Sebut gambar dan font dengan nama filenya: `url('bunga.svg')`. Tidak boleh memakai tautan ke situs lain atau `@import`.
- Yang didukung: SVG, PNG, JPG, WebP, dan WOFF2. Semuanya digabung jadi satu, maksimal **1 MB**.
- Setiap penyebutan file disisipkan ulang. File yang dipakai berkali-kali sebaiknya disebut sekali lewat variabel: `:scope { --daun: url('daun.svg'); }`.
- File SVG dipakai sebagai gambar, jadi `<filter>` dan `<use>` di dalamnya boleh.
- `:scope` adalah halaman selebar layar, sedangkan `.inv-main` kolom undangan di tengahnya. `body` dan `:root` tidak berpengaruh.
- Pakai `var(--primary)` untuk warna utama, karena pasangan bisa menggantinya. Teks di atasnya pakai `var(--primary-foreground)`, yang diisi otomatis dengan hitam atau putih.
- Rancang untuk layar HP. Lebar undangan paling besar 448px.
- Pakai gambar dan font yang boleh dipakai.

## Menyusun sendiri dengan `tema.html`

Tulis isi halamannya saja, tanpa `<html>` atau `<body>`:

```html
<header class="sampul">
  <img src="bingkai.svg" alt="">
  <h1>{{pria}} &amp; {{wanita}}</h1>
  <p data-jika="tamu">Kepada Yth. {{tamu}}</p>
  <div data-fitur="buka"></div>
</header>

<section>
  <article data-ulang="acara">
    <h2>{{nama}}</h2>
    <p>{{hari}}, {{tanggal}}, pukul {{jam}}</p>
    <p>{{tempat}}</p>
  </article>
</section>

<div data-fitur="rsvp"></div>
```

- **Elemen pertama adalah sampul.** Elemen lain baru tampil setelah tombol Buka Undangan diklik.
- **`data-fitur="rsvp"` wajib ada.** Tanpa itu tema ditolak.
- Susunan, jumlah bagian, dan nama kelas bebas.
- Gaya ditulis di `tema.css`, bukan di `<style>`. Skrip dan formulir buatan sendiri dibuang otomatis.

### `data-fitur`: fitur undaang

`buka`, `mempelai`, `hitung-mundur`, `acara`, `galeri`, `cerita`, `amplop`, `rsvp`, `ucapan`

Fitur membawa judul sendiri. Kalau sudah membuat judul, sembunyikan judul bawaannya:

```css
[data-fitur] :is(.inv-head, .inv-countdown .inv-eyebrow) { display: none; }
[data-fitur] .inv-section { padding: 0; background: none; }
```

Judul kecil hitung mundur tidak berada di `.inv-head`, jadi perlu disebut sendiri.

Beri kelas sendiri pada bagian buatanmu. Aturan untuk tag polos seperti `section` atau `h2` juga mengenai isi fitur.

### `{{nama}}`: data pasangan

| Data | Nama |
| --- | --- |
| Mempelai | `pria`, `pria_lengkap`, `pria_ortu`, `pria_inisial`, `pria_foto`, dan yang sama untuk `wanita` |
| Acara pertama | `tanggal`, `hari`, `tgl`, `bulan`, `tahun`, `jam`, `nama_tempat` |
| Foto galeri | `foto1` sampai `foto12`. Kalau fotonya kurang, diulang dari awal |
| Tamu | `tamu` |

### `data-ulang`: daftar

| Daftar | Nama di dalamnya |
| --- | --- |
| `acara` | `nama`, `tempat`, `alamat`, `peta`, `tanggal`, `hari`, `tgl`, `bulan`, `tahun`, `jam` |
| `cerita` | `judul`, `isi`, `tanggal` |
| `galeri` | `foto`, `keterangan` |
| `amplop` | `bank`, `nomor`, `pemilik` |

Semua data pasangan tetap bisa dipakai di dalam daftar. Kalau namanya sama, seperti `{{jam}}`, yang dipakai milik isi daftar itu.

### `data-jika`: tampil kalau ada isinya

Isi dengan nama daftar, nama data, atau `ucapan`. Contohnya `<section data-jika="cerita">` hilang kalau pasangan belum menulis cerita. Di dalam `data-ulang`, yang diperiksa isi daftar itu: `<a href="{{peta}}" data-jika="peta">` hanya tampil di acara yang punya peta.

## Nama bagian

Berlaku untuk tema yang hanya memakai `tema.css`, dan untuk isi fitur di `tema.html`.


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

## Variabel CSS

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

Kirim gambar referensi, isi file ini, serta `tema.html` dan `tema.css` dari `kabar-bahagia/`, lalu minta: _"Buat tema.html dan tema.css baru dengan gaya dan susunan gambar ini. Ikuti semua aturan di README."_

## Lisensi

Semua font (Great Vibes, Italiana, Quicksand, UnifrakturCook, Playfair Display, Lora, Cormorant Infant, Mulish) memakai SIL Open Font License. Ornamennya dibuat untuk proyek ini. Ilustrasi `taman-cahaya/` dilukis oleh [`ilustrasi/taman_cahaya.py`](ilustrasi/taman_cahaya.py) dengan [claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) (MIT).
