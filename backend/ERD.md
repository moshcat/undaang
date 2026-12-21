# ERD — Model Data Konseptual undaang

Diagram ini menggambarkan entitas bisnis dan relasinya tanpa melihat cara penyimpanan di MongoDB. Entitas seperti `EVENT`, `GALLERY_PHOTO`, dan `PAYMENT_NOTIFICATION` tetap muncul sebagai entitas tersendiri. Di model fisik, entitas-entitas ini disimpan sebagai subdocument (lihat `DOCUMENT_DATA_MODEL.md`).

```mermaid
erDiagram
    USER ||--o{ INVITATION : "memiliki"
    USER ||--o{ ORDER : "membuat"
    THEME ||--o{ INVITATION : "dipakai oleh"
    INVITATION ||--|{ PERSON : "mempelai (pria & wanita)"
    INVITATION ||--o{ EVENT : "memiliki acara"
    INVITATION ||--o{ GALLERY_PHOTO : "memiliki galeri"
    INVITATION ||--o{ STORY : "memiliki cerita"
    INVITATION ||--o{ GIFT_ACCOUNT : "memiliki rekening hadiah"
    INVITATION ||--o{ GUEST : "mengundang"
    INVITATION ||--o{ RSVP : "menerima"
    INVITATION ||--o{ ORDER : "di-upgrade lewat"
    GUEST |o--o{ RSVP : "mengirim"
    ORDER ||--o{ PAYMENT_NOTIFICATION : "mencatat"

    USER {
        ObjectId id PK
        string name
        string email UK
        string password "hash"
        enum role "admin | user"
        datetime createdAt
        datetime updatedAt
    }

    THEME {
        ObjectId id PK
        string code UK
        string name
        enum tier "free | basic | premium"
        string preview_url
        string default_primary_color
        string default_font
        text css
        datetime css_updated_at
        text html
        datetime html_updated_at
        boolean is_active
    }

    INVITATION {
        ObjectId id PK
        ObjectId owner_id FK
        ObjectId theme_id FK
        string slug UK
        enum status "draft | published | suspended"
        enum plan "free | basic | premium"
        datetime plan_expires_at
        string primary_color
        string music_url
        string gift_qris_url
        boolean show_wishes
        int view_count
        datetime createdAt
        datetime updatedAt
    }

    PERSON {
        enum side "groom | bride"
        string name
        string nickname
        string parents
        string photo_url
    }

    EVENT {
        ObjectId id PK
        enum type "akad | pemberkatan | resepsi"
        datetime start_at
        datetime end_at
        string venue
        string address
        string maps_url
    }

    GALLERY_PHOTO {
        string url
        string caption
        int order
    }

    STORY {
        date date
        string title
        string body
    }

    GIFT_ACCOUNT {
        string bank
        string account_no
        string account_name
    }

    GUEST {
        ObjectId id PK
        ObjectId invitation_id FK
        string code "unik per undangan"
        string name
        string phone
        string group
        int pax_quota
        datetime opened_at
    }

    RSVP {
        ObjectId id PK
        ObjectId invitation_id FK
        ObjectId guest_id FK "opsional"
        string name
        enum attendance "hadir | tidak_hadir | ragu"
        int pax
        string message
        boolean is_hidden
        datetime createdAt
    }

    ORDER {
        ObjectId id PK
        string invoice_number UK
        ObjectId user_id FK
        ObjectId invitation_id FK
        enum plan "basic | premium"
        int amount
        enum status "pending | paid | expired | failed"
        string payment_url
        string payment_method
        datetime paid_at
        datetime status_checked_at
    }

    PAYMENT_NOTIFICATION {
        datetime received_at
        string status
        enum source "webhook | status_check"
        json raw
    }
```

## Kardinalitas

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| User – Invitation | 1 : N | Satu user bisa memiliki banyak undangan |
| User – Order | 1 : N | Satu user bisa melakukan banyak pembelian |
| Theme – Invitation | 1 : N | Satu tema dipakai banyak undangan; tiap undangan wajib punya satu tema |
| Invitation – Person | 1 : 2 | Tepat dua mempelai (pria dan wanita) |
| Invitation – Event | 1 : N | Akad, pemberkatan, resepsi; boleh kosong saat draft |
| Invitation – Gallery Photo / Story / Gift Account | 1 : N | Konten pelengkap, boleh kosong |
| Invitation – Guest | 1 : N | Kode tamu unik dalam satu undangan |
| Invitation – RSVP | 1 : N | Termasuk RSVP dari pengunjung tanpa link personal |
| Guest – RSVP | 0..1 : N | RSVP boleh tidak terhubung ke tamu tertentu |
| Invitation – Order | 1 : N | Upgrade atau perpanjangan paket |
| Order – Payment Notification | 1 : N | Log webhook dan pengecekan status DOKU |
