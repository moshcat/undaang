# Document Data Model — Model Data Fisik undaang (MongoDB)

Diagram ini menunjukkan cara data disimpan di MongoDB: collection apa saja yang ada, subdocument mana yang di-embed, dan field mana yang menjadi reference ke collection lain. Sumber kebenarannya adalah `src/models/`.

## Notasi

- `<<collection>>`: collection MongoDB (dokumen tingkat atas).
- `<<embedded>>`: subdocument yang disimpan di dalam dokumen induknya.
- `*--` (komposisi): relasi **embed**. Subdocument ikut terhapus bersama induknya.
- `-->` (asosiasi): relasi **reference** lewat field `ObjectId`.

```mermaid
classDiagram
    direction LR

    class users {
        <<collection>>
        ObjectId _id
        String name
        String email «unique»
        String password «select: false»
        String role = user
        Date createdAt
        Date updatedAt
    }

    class themes {
        <<collection>>
        ObjectId _id
        String code «unique»
        String name
        String tier
        String preview_url
        Object defaults
        String css «select: false»
        Date css_updated_at
        String html «select: false»
        Date html_updated_at
        Boolean is_active = true
        Date createdAt
        Date updatedAt
    }

    class invitations {
        <<collection>>
        ObjectId _id
        ObjectId owner_id «index»
        ObjectId theme_id
        String slug «unique»
        String status = draft
        String plan = free
        Date plan_expires_at
        Object couple
        Array~Event~ events
        Array~GalleryPhoto~ gallery
        Array~Story~ stories
        Array~GiftAccount~ gift_accounts
        String gift_qris_url
        Settings settings
        Number view_count = 0
        Date createdAt
        Date updatedAt
    }

    class Person {
        <<embedded>>
        String name
        String nickname
        String parents
        String photo_url
    }

    class Event {
        <<embedded>>
        ObjectId _id
        String type
        Date start_at
        Date end_at
        String venue
        String address
        String maps_url
    }

    class GalleryPhoto {
        <<embedded>>
        String url
        String caption
        Number order
    }

    class Story {
        <<embedded>>
        Date date
        String title
        String body
    }

    class GiftAccount {
        <<embedded>>
        String bank
        String account_no
        String account_name
    }

    class Settings {
        <<embedded>>
        String primary_color
        String music_url
        Boolean show_wishes = true
    }

    class guests {
        <<collection>>
        ObjectId _id
        ObjectId invitation_id
        String code
        String name
        String phone
        String group
        Number pax_quota = 2
        Date opened_at
        Date createdAt
        Date updatedAt
    }

    class rsvps {
        <<collection>>
        ObjectId _id
        ObjectId invitation_id
        ObjectId guest_id
        String name
        String attendance
        Number pax = 1
        String message
        Boolean is_hidden = false
        Date createdAt
    }

    class orders {
        <<collection>>
        ObjectId _id
        String invoice_number «unique»
        ObjectId user_id «index»
        ObjectId invitation_id
        String plan
        Number amount
        String status = pending
        String payment_url
        String payment_method
        Date paid_at
        Date status_checked_at
        Array~PaymentNotification~ notifications
        Date createdAt
        Date updatedAt
    }

    class PaymentNotification {
        <<embedded>>
        Date received_at
        String status
        String source = webhook
        Mixed raw
    }

    invitations *-- "2" Person : couple.groom / couple.bride
    invitations *-- "0..*" Event : events
    invitations *-- "0..*" GalleryPhoto : gallery
    invitations *-- "0..*" Story : stories
    invitations *-- "0..*" GiftAccount : gift_accounts
    invitations *-- "1" Settings : settings
    orders *-- "0..*" PaymentNotification : notifications

    invitations "0..*" --> "1" users : owner_id
    invitations "0..*" --> "1" themes : theme_id
    guests "0..*" --> "1" invitations : invitation_id
    rsvps "0..*" --> "1" invitations : invitation_id
    rsvps "0..*" --> "0..1" guests : guest_id
    orders "0..*" --> "1" users : user_id
    orders "0..*" --> "1" invitations : invitation_id
```

## Keputusan embed vs reference

| Data | Pilihan | Alasan |
|---|---|---|
| `couple`, `events`, `gallery`, `stories`, `gift_accounts`, `settings` | Embed di `invitations` | Selalu dibaca bersama undangan, jumlahnya kecil dan terbatas, tidak di-query terpisah. Halaman undangan publik cukup membaca satu dokumen |
| `notifications` | Embed di `orders` | Log yang hanya bermakna dalam konteks satu order dan tidak pernah di-query sendiri |
| `guests` | Collection terpisah | Bisa ratusan per undangan, punya CRUD sendiri, pencarian, filter, pagination, dan import CSV |
| `rsvps` | Collection terpisah | Terus bertambah dari pengunjung publik, dimoderasi (`is_hidden`), diurutkan dari yang terbaru |
| `orders` | Collection terpisah | Riwayat transaksi yang dibaca per user dan oleh admin, terlepas dari isi undangan |
| `users`, `themes` | Collection terpisah | Entitas mandiri yang dipakai bersama oleh banyak undangan |

Data yang tumbuh tanpa batas (tamu, RSVP, order) sengaja tidak di-embed agar dokumen `invitations` tidak mendekati batas 16 MB per dokumen MongoDB.

## Index dan constraint

| Collection | Index | Jenis | Fungsi |
|---|---|---|---|
| `users` | `email` | unique | Satu akun per email |
| `themes` | `code` | unique | Kode tema tidak boleh kembar |
| `invitations` | `slug` | unique | URL publik `/u/{slug}` |
| `invitations` | `owner_id` | biasa | Daftar undangan milik user |
| `guests` | `(invitation_id, code)` | compound unique | Kode link personal unik dalam satu undangan; juga dipakai untuk query tamu per undangan |
| `rsvps` | `(invitation_id, createdAt: -1)` | compound | Daftar ucapan terbaru per undangan |
| `orders` | `invoice_number` | unique | Pencocokan webhook DOKU |
| `orders` | `user_id` | biasa | Riwayat order milik user |

## Nilai enum

| Field | Nilai |
|---|---|
| `users.role` | `admin`, `user` |
| `themes.tier`, `invitations.plan` | `free`, `basic`, `premium` |
| `invitations.status` | `draft`, `published`, `suspended` |
| `Event.type` | `akad`, `pemberkatan`, `resepsi` |
| `rsvps.attendance` | `hadir`, `tidak_hadir`, `ragu` |
| `orders.plan` | `basic`, `premium` |
| `orders.status` | `pending`, `paid`, `expired`, `failed` |
| `PaymentNotification.source` | `webhook`, `status_check` |

## Integritas data

MongoDB tidak punya foreign key maupun cascade delete. Integritasnya dijaga di level aplikasi:

- **Hapus undangan** (`services/invitation.ts`): `guests`, `rsvps`, lalu dokumen `invitations` dihapus dalam satu transaction.
- **Aktivasi pembayaran** (`services/payment.ts`): update `orders.status = paid` dan upgrade `invitations.plan` dalam satu transaction. Filter `status != paid` membuat webhook yang terkirim berulang tidak memproses dua kali.
- **Kepemilikan**: query ke `guests` dan `rsvps` selalu menyertakan `invitation_id` milik user yang sedang login.

Transaction mensyaratkan MongoDB berjalan sebagai replica set.

## Contoh dokumen `invitations`

```json
{
  "_id": { "$oid": "6650a1f2c3b4d5e6f7a8b9c0" },
  "owner_id": { "$oid": "6650a1f2c3b4d5e6f7a8b901" },
  "theme_id": { "$oid": "6650a1f2c3b4d5e6f7a8b902" },
  "slug": "budi-ani",
  "status": "published",
  "plan": "premium",
  "plan_expires_at": { "$date": "2027-05-01T00:00:00Z" },
  "couple": {
    "groom": { "name": "Budi Santoso", "nickname": "Budi", "parents": "Putra Bpk. Santoso & Ibu Wati", "photo_url": null },
    "bride": { "name": "Ani Lestari", "nickname": "Ani", "parents": "Putri Bpk. Hadi & Ibu Sri", "photo_url": null }
  },
  "events": [
    {
      "_id": { "$oid": "6650a1f2c3b4d5e6f7a8b903" },
      "type": "akad",
      "start_at": { "$date": "2027-02-14T02:00:00Z" },
      "end_at": null,
      "venue": "Masjid Agung",
      "address": "Jl. Merdeka No. 1",
      "maps_url": null
    }
  ],
  "gallery": [{ "url": "https://media.example/1.jpg", "caption": "", "order": 0 }],
  "stories": [],
  "gift_accounts": [{ "bank": "BCA", "account_no": "1234567890", "account_name": "Budi Santoso" }],
  "gift_qris_url": null,
  "settings": { "primary_color": "#8B5E3C", "music_url": null, "show_wishes": true },
  "view_count": 120,
  "createdAt": { "$date": "2026-10-01T08:00:00Z" },
  "updatedAt": { "$date": "2026-10-20T08:00:00Z" }
}
```
