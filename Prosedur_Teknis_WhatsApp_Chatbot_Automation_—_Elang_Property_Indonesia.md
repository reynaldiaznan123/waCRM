# Prosedur Teknis WhatsApp Chatbot Automation — Elang Property Indonesia

> **Status:** Dokumen kerja v1.0 — Contact Center Elang Property Indonesia  
> **Tujuan:** SOP flow percakapan, lead qualification, CRM status, arsitektur teknis, dan knowledge base syariah untuk chatbot WhatsApp 24 jam.

***

## 1. Fondasi Teknis WhatsApp API

### 1.1 Model Biaya

Karena Elang Property Indonesia ingin **nol biaya WhatsApp**, strategi yang tepat adalah sebagai berikut:[^1][^2]

- **Pesan masuk dari konsumen → GRATIS.** Tidak ada biaya dari Meta untuk pesan yang diterima.
- **Balasan bebas format (free-form) selama jendela 24 jam → GRATIS.** Sejak konsumen mengirim pesan pertama, chatbot bebas membalas teks, gambar, dokumen, tombol interaktif, dan list selama 24 jam penuh tanpa biaya apapun.[^1]
- **Follow-up manual oleh admin → AMAN.** Admin yang menghubungi kembali konsumen secara manual melalui nomor personal (bukan nomor chatbot) tidak terpengaruh aturan template Meta.[^3]
- **HINDARI template message.** Template berbayar hanya diperlukan jika bisnis ingin menginisiasi pesan pertama ke konsumen. Karena strategi Elang Property adalah menunggu konsumen menghubungi lebih dulu, dan follow-up dilakukan manual, maka biaya template dapat dihindari sepenuhnya.[^3][^1]

> **Catatan penting:** Jika satu percakapan berlangsung lebih dari 24 jam tanpa ada balasan baru dari konsumen, jendela layanan tertutup. Untuk kasus ini, admin melakukan follow-up manual via kontak pribadi, bukan lewat nomor chatbot.

### 1.2 Fitur Interaktif yang Tersedia Gratis

Dalam jendela 24 jam, chatbot dapat menggunakan:[^4][^5][^6]

| Tipe | Kapasitas | Fungsi |
|---|---|---|
| **Reply Button** | Hingga 3 tombol | Pilihan singkat seperti Ya/Tidak, konfirmasi |
| **List Message** | Hingga 10 opsi | Menu produk, daftar kota, pilihan pekerjaan |
| **Pesan gambar/dokumen** | - | Kirim brosur, simulasi, syarat kredit |

Kombinasi dua fitur ini membuat pengisian data dan pemilihan opsi terasa lebih natural tanpa konsumen harus mengetik panjang.

***

## 2. Prinsip Desain Percakapan

Sebelum masuk ke flow, ada 4 prinsip yang harus diterapkan pada setiap pesan chatbot:

1. **Bahasa Islami dan hangat.** Gunakan sapaan *Assalamu'alaikum*, penutup *In syaa Allah*, *Barakallahu fiik*, *Jazakallaahu khairan*, atau semacamnya. Hindari bahasa yang kaku dan terlalu formal.
2. **Tidak memaksa.** Konsumen yang belum siap tidak dipaksa mengisi data; chatbot mengarahkan ke opsi edukasi atau konsultasi lebih lanjut.
3. **Jujur dan transparan.** Jika konsumen di wilayah yang belum dilayani, sampaikan dengan baik dan sopan.
4. **Tidak menjawab bebas di luar knowledge base.** Semua jawaban chatbot harus berdasarkan knowledge base yang sudah disetujui. Pertanyaan di luar itu diarahkan ke admin.

***

## 3. Pemetaan Jenis Konsumen

Sebelum merancang flow, kenali dulu tiga tipe konsumen yang akan dilayani:

| Tipe | Deskripsi | Penanganan |
|---|---|---|
| **Ingin kredit langsung** | Sudah tahu ingin beli apa | Langsung ke flow validasi wilayah → produk |
| **Masih ingin tanya-tanya** | Belum paham skema syariah, ingin perbandingan, ingin tahu bedanya dengan konvensional | Arahkan ke edukasi syariah, lalu tawari lanjut ke kredit |
| **Masih cari unit** | Ingin kredit tapi unit (mobil bekas/rumah/tanah) belum ada | Arahkan ke admin wilayah untuk bantu pencarian unit |
| **Ingin kredit lebih dari satu produk** | Misal motor + rumah | Selesaikan satu flow dulu, lalu tawari lanjut ke produk kedua |

***

## 4. Flow Utama Percakapan (Master Flow)

```
[KONSUMEN KIRIM PESAN PERTAMA]
         ↓
[SAPAAN AWAL + PERKENALAN SINGKAT ELANG PROPERTY]
         ↓
[PILIHAN UTAMA — List Message]
  ├── (A) Ingin Mengajukan Kredit Syariah
  ├── (B) Ingin Mengetahui Skema & Konsep Syariah
  └── (C) Ingin Konsultasi / Tanya Lainnya
```

***

### 4.1 Fase A — Alur Kredit

```
[A. INGIN KREDIT]
      ↓
[MINTA KOTA/KABUPATEN DOMISILI] ← (validasi vs spreadsheet wilayah)
      ├── Wilayah TIDAK dilayani → inform baik-baik, catat lead sebagai lost_uncovered_area
      └── Wilayah DILAYANI ↓
            [PILIH JENIS KREDIT — List Message]
              ├── Motor Baru (Honda/Yamaha/Vespa)  → Flow 4.1.1
              ├── Motor Listrik                    → Flow 4.1.2
              ├── Mobil Bekas                      → Flow 4.1.3
              ├── Mobil Baru                       → Flow 4.1.4
              ├── Rumah / Ruko                     → Flow 4.1.5
              └── Tanah                            → Flow 4.1.6
```

> **Jika belum tahu ingin kredit apa:** Tawari penjelasan singkat masing-masing produk melalui list message berisi ringkasan, lalu konsumen memilih. Ini menangani kasus "konsumen belum tau mau ambil kredit apa".

> **Jika ingin lebih dari satu kredit:** Selesaikan satu produk sampai handoff, lalu tanyakan: *"Apakah ada kebutuhan kredit lain yang ingin Antum diskusikan?"*

***

#### 4.1.1 Flow Motor Baru (Honda / Yamaha)

```
[TANYA: Sudah ada tipe motor yang diincar?]
      ↓
[KIRIM LINK/BROSUR per wilayah] ← dari elangmotor.com/brosur
      ↓
[TANYA DP yang diinginkan]
  ├── Pakai DP minimal (sesuai brosur, 20% dari harga motor)
  └── Ingin naikkan DP untuk turunkan cicilan → hitung ulang simulasi
      ↓
[KIRIM SIMULASI per tenor 12 / 18 / 24 bulan] ← dari elangmotor.com/simulasi
      ↓
[TANYA: Apakah cocok dengan simulasi ini?]
  ├── Belum cocok / mau diskusikan → lead: price_discuss, catat alasan
  └── Cocok ↓
        [LEAD QUALIFICATION CHECK] — lihat Bagian 5
          ├── Tidak potensial → inform, catat lead: unqualified
          └── Potensial ↓
                [KUMPULKAN DATA IDENTITAS] — lihat Bagian 6
                      ↓
                [KIRIM PERSYARATAN KREDIT MOTOR]
                      ↓
                [TANYA: Ada pertanyaan tentang syarat?]
                      ↓
                [HANDOFF KE ADMIN WILAYAH] ← kirim kontak + ringkasan data lead
```

**Catatan khusus Vespa:** DP 50%, harga mengikuti website resmi Vespa Indonesia. Chatbot meminta konsumen cek harga di website Vespa, lalu konfirmasi harga ke chatbot untuk simulasi.

***

#### 4.1.2 Flow Motor Listrik

```
[TANYA: Tipe motor listrik yang diminati]
      ↓
[TANYA DATA UNTUK KALKULASI: harga unit, DP yang diinginkan]
      ↓
[CATAT → flag sebagai "perlu hitung Excel khusus motor listrik"]
      ↓
[NOTIFIKASI: "In syaa Allah admin kami akan menghubungi untuk perhitungan spesifik"]
      ↓
[KUMPULKAN DATA DASAR + LEAD QUALIFICATION]
      ↓
[HANDOFF KE ADMIN PUSAT]
```

***

#### 4.1.3 Flow Mobil Bekas

```
[TANYA: Sudah punya unit yang ditawar/diminati?]
  ├── BELUM PUNYA UNIT ↓
  │     [Jelaskan: unit harus ada dulu, akad murni jual beli]
  │     [Tanya wilayah → tawarkan arahkan ke admin wilayah untuk bantu cari]
  │     [Jika mau → HANDOFF KE ADMIN WILAYAH dengan status: cari_unit_dulu]
  └── SUDAH PUNYA UNIT ↓
        [TANYA DETAIL UNIT: Merek, tahun, harga penawaran penjual]
              ↓
        [VALIDASI UNIT: Merek Jepang/Eropa? Maks 10 tahun?]
          ├── Tidak memenuhi → inform konsumen (tidak dapat diproses)
          └── Memenuhi ↓
                [SIMULASI: kalkulasi dari website / API Elang Property]
                      ↓
                [TANYA COCOK?]
                      ↓
                [LEAD QUALIFICATION CHECK]
                      ↓
                [KUMPULKAN DATA + SYARAT]
                      ↓
                [HANDOFF ADMIN WILAYAH]
```

***

#### 4.1.4 Flow Mobil Baru

```
[TANYA WILAYAH (sudah ada dari awal)]
      ↓
[TANYA MEREK / TIPE MOBIL YANG DIMINATI]
      ↓
[TANYA PEKERJAAN & KISARAN PENGHASILAN]
      ↓
[LEAD QUALIFICATION CHECK]
  ├── Tidak potensial → inform, catat
  └── Potensial ↓
        [INFORM: "Harga resmi dari LKS mitra kami di wilayah Antum, 
        admin setempat akan segera menghubungi in syaa Allah"]
              ↓
        [KUMPULKAN DATA DASAR]
              ↓
        [HANDOFF KE ADMIN WILAYAH — tanpa simulasi harga dari chatbot]
```

***

#### 4.1.5 Flow Rumah / Ruko

```
[TANYA: Sudah ada properti yang ditawar/diminati?]
  ├── BELUM ↓
  │     [Jelaskan kebutuhan unit lebih dulu (akad jual beli murni)]
  │     [Tawari arahkan ke admin wilayah untuk bantu pencarian]
  │     [HANDOFF ADMIN dengan status: cari_unit_dulu]
  └── SUDAH ↓
        [TANYA: Lokasi, harga penawaran penjual, status sertifikat (SHM/SHGB)]
              ↓
        [SIMULASI dari website Elang Property / API]
              ↓
        [TANYA COCOK?]
              ↓
        [LEAD QUALIFICATION CHECK]
              ↓
        [KUMPULKAN DATA + KIRIM SYARAT KREDIT RUMAH]
              ↓
        [HANDOFF ADMIN WILAYAH]
```

***

#### 4.1.6 Flow Tanah

```
[Alur sama dengan Flow Mobil Baru — tanpa simulasi dari chatbot]
[Validasi wilayah + pekerjaan/penghasilan → HANDOFF LANGSUNG KE ADMIN WILAYAH]
[Harga dari LKS setempat]
```

***

### 4.2 Fase B — Edukasi Skema Syariah

Ini adalah bagian **knowledge base**, bukan flow linear. Konsumen bisa tanya satu atau lebih topik:

```
[B. TANYA SKEMA SYARIAH — List Message]
  ├── Apa itu akad murabahah?
  ├── Apa bedanya kredit syariah vs konvensional?
  ├── Kenapa kredit syariah terlihat lebih mahal?
  ├── Apa itu riba dan kenapa dilarang?
  └── Tentang tenor dan cicilan
      ↓
[JAWAB sesuai knowledge base — lihat Bagian 7]
      ↓
[TAWARI: "Apakah Antum ingin mengetahui simulasi untuk produk tertentu?"]
      ↓
[Jika ya → masuk ke Flow A sesuai produk pilihan]
```

***

### 4.3 Fase C — Konsultasi Umum

```
[C. KONSULTASI / TANYA LAINNYA]
      ↓
[Chatbot coba cocokkan dengan knowledge base FAQ]
      ↓
[Jika tidak ada di FAQ → "In syaa Allah admin kami akan membantu lebih lanjut"]
      ↓
[TANDAI lead sebagai: need_human_agent → notifikasi admin pusat]
```

***

## 5. Lead Qualification — Sistem Penilaian Konsumen

### 5.1 Kriteria Potensial vs Tidak Potensial

| Kategori | Status | Keterangan |
|---|---|---|
| ASN / PNS | ✅ Potensial | Penghasilan tetap, slip gaji jelas |
| Pegawai BUMN / BUMD | ✅ Potensial | Sama seperti ASN |
| Karyawan swasta tetap | ✅ Potensial | Perlu surat keterangan kerja + slip gaji |
| Wirausaha berpenghasilan tinggi | ✅ Potensial | Perlu SKU + rekening koran + catatan keuangan |
| Profesional (dokter, notaris, dll) | ✅ Potensial | Perlu surat izin praktik + rekening koran |
| Pensiunan | ✅ Potensial | Bukti hak pensiun |
| Freelancer / mitra platform | ❌ Tidak Potensial | Penghasilan tidak stabil, dokumen tidak memenuhi LKS |
| Pekerja harian lepas | ❌ Tidak Potensial | Sama di atas |
| Tanpa penghasilan tetap | ❌ Tidak Potensial | Kecuali ada sumber/usaha lain yang terdokumentasi |

**Pengecualian:** Jika konsumen tidak potensial di kategori utama tetapi memiliki sumber penghasilan lain (misal freelancer tapi punya toko/usaha formal), chatbot mencatat dan meneruskan ke admin untuk penilaian lebih lanjut.

### 5.2 Pertanyaan Qualification (singkat, natural)

Chatbot tidak perlu menggali semua sekaligus. Cukup tanyakan secara natural:

1. *"Boleh kami tahu, saat ini Antum bekerja sebagai apa?"*  
   → Pilihan list: ASN/PNS | Karyawan Swasta Tetap | BUMN/BUMD | Wirausaha/Pengusaha | Profesional | Lainnya
2. *"Kisaran penghasilan bulanan Antum sekitar berapa?"* (khusus untuk produk mobil baru dan tanah sebagai referensi LKS)  
   → Pilihan: < Rp3 juta | Rp3-5 juta | Rp5-10 juta | > Rp10 juta

***

## 6. Data yang Dikumpulkan per Lead

### 6.1 Data Wajib Awal (semua produk)

| Data | Metode Input |
|---|---|
| Nama lengkap | Teks bebas |
| Kota/Kabupaten domisili | Teks / list wilayah |
| Nomor WhatsApp | Otomatis dari nomor pengirim |
| Sumber lead | List: Iklan FB/IG | TikTok | Website | Teman/Kenalan | Lainnya |
| Jenis kredit yang diminati | List produk |
| Pekerjaan | List + Teks bebas |

### 6.2 Data Tambahan per Produk

| Produk | Data Tambahan |
|---|---|
| Motor baru | Tipe motor, besaran DP, tenor yang diinginkan |
| Motor listrik | Tipe motor listrik, harga unit perkiraan |
| Mobil bekas | Merek, tahun, harga penawaran, kondisi STNK/BPKB |
| Mobil baru | Merek/tipe diminati, kisaran penghasilan |
| Rumah/Ruko | Lokasi, harga penawaran, status sertifikat |
| Tanah | Lokasi, luas, harga, status SHM |

### 6.3 Aturan Pengisian

- Jangan tanyakan semua sekaligus — satu langkah satu pertanyaan.
- Jika konsumen tidak merespons dalam 24 jam setelah menerima balasan chatbot → status otomatis berubah ke `ghosted_after_bot`.
- Nama dan alamat lengkap dikumpulkan **setelah** konsumen menyatakan cocok dengan simulasi/harga — bukan di awal, untuk mengurangi drop-off.

***

## 7. Status Lead — CRM Tracking System

### 7.1 Status Proses (Operational Status)

| Status | Keterangan |
|---|---|
| `new_inbound` | Pesan masuk pertama, belum diproses bot |
| `bot_greeted` | Chatbot sudah kirim sapaan awal |
| `region_check` | Menunggu input kota dari konsumen |
| `region_uncovered` | Wilayah tidak dapat dilayani |
| `region_ok` | Wilayah dilayani |
| `product_selected` | Produk sudah dipilih |
| `unit_search` | Konsumen masih cari unit (mobil bekas/rumah/tanah) |
| `qualification_check` | Sedang dicek pekerjaan dan penghasilan |
| `unqualified` | Tidak memenuhi syarat kelayakan |
| `qualified` | Lolos qualification |
| `simulation_sent` | Simulasi harga sudah dikirim |
| `requirements_sent` | Syarat kredit sudah dikirim |
| `handoff_admin` | Diteruskan ke admin wilayah |
| `need_human_agent` | Perlu penanganan manual admin pusat |
| `closed` | Percakapan selesai (won/lost) |

### 7.2 Status Hasil (Analytics Status — Alasan Berhenti)

| Status | Keterangan |
|---|---|
| `won` | Deal, proses akad berlanjut |
| `lost_price` | Mundur setelah melihat simulasi harga |
| `lost_requirements` | Mundur setelah melihat persyaratan |
| `lost_uncovered_area` | Wilayah tidak terjangkau |
| `lost_unqualified` | Pekerjaan/penghasilan tidak memenuhi syarat |
| `lost_no_unit` | Belum punya unit dan tidak mau cari |
| `family_discuss` | Minta waktu diskusi dengan keluarga |
| `ghosted_after_bot` | Tidak merespons setelah chatbot balas pertama |
| `ghosted_after_price` | Tidak merespons setelah simulasi dikirim |
| `ghosted_after_requirements` | Tidak merespons setelah syarat dikirim |
| `lost_motor_listrik_pending` | Motor listrik menunggu kalkulasi Excel |
| `ghosted_no_reason` | Tidak merespons sama sekali tanpa alasan |

### 7.3 Contoh Skema Database Lead

```sql
leads (
  id              UUID PRIMARY KEY,
  wa_number       VARCHAR(20) UNIQUE NOT NULL,
  nama            VARCHAR(100),
  kota            VARCHAR(100),
  pekerjaan       VARCHAR(100),
  kategori_kerja  ENUM('asn','bumn','karyawan_tetap','wirausaha','profesional','lainnya'),
  sumber_lead     ENUM('fb_ig_ads','tiktok','website','kenalan','lainnya'),
  produk          ENUM('motor_baru','motor_listrik','mobil_bekas','mobil_baru','rumah_ruko','tanah'),
  status_proses   VARCHAR(50),  -- status_proses dari tabel 7.1
  status_hasil    VARCHAR(50),  -- status_hasil dari tabel 7.2
  simulasi_data   JSONB,        -- data simulasi yang dikirim
  is_potensial    BOOLEAN,
  catatan         TEXT,
  created_at      TIMESTAMP,
  updated_at      TIMESTAMP,
  handoff_admin   VARCHAR(20),  -- nomor admin wilayah yang menerima
  produk_tambahan TEXT          -- jika konsumen ingin kredit lebih dari satu
)
```

***

## 8. Knowledge Base Syariah — FAQ Chatbot

Bagian ini adalah isi jawaban chatbot untuk pertanyaan edukasi. Semua jawaban berbasis referensi syariah yang telah terverifikasi.

***

### 8.1 Apa Itu Riba dan Mengapa Haram?

> *Assalamu'alaikum warahmatullahi wabarakatuh. Baik, kami senang Antum bertanya tentang ini — ini pertanyaan yang sangat penting untuk ketenangan hati dalam bermuamalah.*
>
> Riba secara bahasa artinya **tambahan atau kelebihan**. Secara syariah, riba adalah pengambilan tambahan dari pokok pinjaman secara batil — tanpa imbalan nyata yang setara.
>
> Allah Subhanahu wa Ta'ala berfirman dalam QS. Al-Baqarah ayat 275:
> **وَأَحَلَّ اللَّهُ الْبَيْعَ وَحَرَّمَ الرِّبَا**
> *"Allah telah menghalalkan jual beli dan mengharamkan riba."*
>
> Rasulullah ﷺ juga bersabda: *"Riba itu ada tujuh puluh dosa. Yang paling ringan seperti seseorang menikahi ibunya sendiri."* (HR. Ibnu Majah, dishahihkan Al-Albani)
>
> Jumhur ulama dan Fatwa MUI Nomor 1 Tahun 2004 menegaskan bahwa **bunga bank konvensional termasuk riba** karena merupakan tambahan dari utang-piutang tanpa imbalan barang/jasa nyata.

**Referensi:** QS. Al-Baqarah: 275, 278–279, HR. Ibnu Majah, Fatwa MUI No.1/2004, Jumhur Ulama[^7][^8][^9][^10][^11][^12]

***

### 8.2 Apa Bedanya Kredit Syariah dengan Konvensional?

| Aspek | Konvensional | Syariah (Murabahah) |
|---|---|---|
| **Akad** | Pinjam-meminjam uang | Jual beli barang |
| **Tambahan biaya** | Bunga (bisa naik/turun) | Margin (tetap dari awal) |
| **Denda keterlambatan** | Ada, berbunga | Tidak ada |
| **Biaya tersembunyi** | Bisa ada | Tidak ada — semua jelas di awal |
| **Landasan hukum** | Sistem bunga (riba) | Akad murabahah (halal)[^13][^14] |

Perbedaan mendasar: dalam konvensional **bank meminjamkan uang** lalu konsumen mengembalikan plus bunga. Dalam syariah **lembaga membeli barang** terlebih dahulu, lalu menjual ke konsumen dengan harga yang sudah disepakati — inilah akad murabahah yang dihalalkan.[^13][^15][^16]

***

### 8.3 Kenapa Kredit Syariah Terlihat Lebih Mahal?

> *Pertanyaan yang sangat bagus, Alhamdulillah. Mari kita luruskan ini bersama.*
>
> Kredit syariah **bukan yang termurah**, tapi **yang paling berkah dan paling pasti**. Ini alasannya:
>
> **1. Margin tetap vs bunga yang berubah.** Di kredit konvensional, bunga awal mungkin terlihat lebih kecil — tapi itu biasanya hanya untuk tahun pertama. Setelah itu, bunga bisa naik mengikuti suku bunga Bank Indonesia. Di kredit syariah, margin sudah ditetapkan di awal akad dan **tidak berubah sama sekali** hingga lunas.[^17][^18][^19]
>
> **2. Jika dibandingkan setelah lunas, total bisa hampir sama.** Studi perbandingan menunjukkan bahwa total pembayaran kredit syariah dan konvensional setelah lunas tidak berbeda jauh — bahkan bisa lebih hemat di syariah karena tidak ada denda, tidak ada biaya tersembunyi.[^20][^17]
>
> **3. Ketenangan hati tidak bisa dihargai.** Dengan akad murabahah, Antum tahu persis berapa yang harus dibayar dari hari pertama hingga hari terakhir. Tidak ada kejutan. Tidak ada rasa was-was.[^21][^20]
>
> **4. Semakin panjang tenor, semakin besar total biaya.** Ini berlaku di semua sistem, syariah maupun konvensional. Sebaiknya pilih tenor yang paling ringan sesuai kemampuan.
>
> Jadi, jika Antum **mencari yang paling murah**, kami mohon maaf belum bisa menjanjikan itu. Tapi jika Antum **mencari yang paling aman, jelas, dan berkah** — in syaa Allah kami hadir untuk itu.[^20]

***

### 8.4 Apakah Margin Itu Sama dengan Bunga?

> *Secara angka mungkin mirip, tapi secara akad dan hukum syariah sangat berbeda.*
>
> **Bunga** muncul dari akad **pinjam-meminjam uang (qardh)**. Bank memberi uang, lalu minta kembali uang lebih banyak — inilah yang disebut **riba qardh/nasi'ah**, yaitu tambahan dari penundaan pembayaran utang.[^10][^7]
>
> **Margin** muncul dari akad **jual beli (murabahah)**. Lembaga keuangan syariah **membeli barang nyata** terlebih dahulu, lalu menjualnya ke konsumen dengan harga yang sudah ditambah keuntungan — keuntungan inilah yang disebut margin. Ini halal karena yang diperdagangkan adalah **barang**, bukan uang dengan uang.[^14][^13]
>
> Analoginya sederhana: pedagang membeli motor seharga Rp15 juta, lalu menjual Rp18 juta — itu halal (keuntungan dagang). Tapi jika seseorang meminjamkan Rp15 juta dan meminta kembali Rp18 juta — itu riba.[^22][^23]

***

### 8.5 Syariah Tapi Syaratnya Rumit dan Mahal?

> *Kami memahami pertanyaan ini, dan ini wajar ditanyakan.*
>
> Persyaratan dokumen yang diminta bukan untuk mempersulit, tapi untuk:
>
> - **Melindungi Antum sebagai konsumen** — agar tidak terbebani cicilan yang melebihi kemampuan bayar.
> - **Melindungi lembaga keuangan syariah** — agar amanah anggota koperasi terjaga.
> - **Memastikan transaksi sah secara hukum** — dokumen adalah bukti akad yang jelas.
>
> Ini sejalan dengan prinsip Islam bahwa dalam muamalah harus ada **kerelaan kedua belah pihak** dan **kejelasan objek akad** — bukan hanya satu pihak yang diuntungkan.[^24][^21]
>
> Sebagaimana difirmankan Allah dalam QS. Al-Baqarah: 279: *"Jika kamu bertobat, kamu berhak atas pokok hartamu. Kamu tidak berbuat zalim dan tidak dizalimi."*[^9]
>
> Jadi persyaratan ini adalah bentuk **keadilan** — bukan hambatan.

***

## 9. Arsitektur Teknis Sistem

### 9.1 Komponen Utama

```
KONSUMEN (WhatsApp)
      ↓↑
WhatsApp Cloud API (Meta)
      ↓↑
[WEBHOOK ENDPOINT — Node.js / Next.js API Route]
      ↓
[ENGINE LOGIKA CHATBOT]
  ├── Parser intent (keyword / rule-based)
  ├── Session state manager (Redis / DB)
  ├── Flow controller (per produk)
  ├── Knowledge base responder (FAQ syariah)
  └── Handoff trigger (kirim ke admin)
      ↓
[DATABASE — PostgreSQL]
  ├── Tabel leads
  ├── Tabel session_state
  ├── Tabel wilayah_coverage
  └── Tabel admin_contacts
      ↓
[DASHBOARD CRM — Web Admin]
  ├── Tabel lead dengan filter status
  ├── Detail percakapan per lead
  └── Notifikasi handoff ke admin wilayah
```

### 9.2 Webhook Endpoint — Hal yang Harus Ditangani

Webhook perlu menangani dua jenis event:[^25][^26]

**1. Verifikasi (GET request):** Meta akan mengirim `hub.challenge` saat setup — endpoint harus menjawab dengan nilai challenge tersebut.

**2. Event pesan masuk (POST request):**
- `messages` → pesan teks biasa, pesan interaktif (button/list reply), gambar, dokumen
- `statuses` → update status pengiriman: `sent`, `delivered`, `read`, `failed`
- `errors` → pesan gagal terkirim

### 9.3 Sesi State

Setiap nomor WhatsApp konsumen harus memiliki **session state** yang menyimpan posisi mereka dalam flow:

```json
{
  "wa_number": "628xxx",
  "flow_step": "product_selected",
  "product": "motor_baru",
  "kota": "Padang",
  "last_message_at": "2026-03-23T12:00:00Z",
  "data_collected": {
    "nama": null,
    "pekerjaan": "karyawan_tetap",
    "sumber_lead": "fb_ig_ads",
    "tipe_motor": "Honda Beat",
    "dp": 2500000
  }
}
```

Sesi ini disimpan di Redis (cepat, cocok untuk session management) atau kolom JSONB di PostgreSQL.

### 9.4 Spreadsheet Wilayah

Spreadsheet wilayah diintegrasikan ke database tabel `wilayah_coverage`:

```sql
wilayah_coverage (
  id            SERIAL PRIMARY KEY,
  kota          VARCHAR(100),
  provinsi      VARCHAR(100),
  motor_baru    BOOLEAN,
  motor_listrik BOOLEAN,
  mobil_bekas   BOOLEAN,
  mobil_baru    BOOLEAN,
  rumah_ruko    BOOLEAN,
  tanah         BOOLEAN,
  admin_wa      VARCHAR(20),   -- nomor WhatsApp admin wilayah
  admin_nama    VARCHAR(100)
)
```

Chatbot query tabel ini saat menerima input kota dari konsumen. Perlu tambahkan *fuzzy matching* atau normalisasi nama kota untuk menangani typo.

***

## 10. Prosedur Handoff ke Admin Wilayah

Saat lead sudah di tahap handoff, chatbot melakukan langkah berikut:

1. **Kirim ringkasan lead ke konsumen** — konfirmasi data yang sudah dikumpulkan.
2. **Kirim kontak admin wilayah ke konsumen** — nama dan nomor WhatsApp admin.
3. **Kirim notifikasi ke admin wilayah** — ringkasan lead beserta semua data yang sudah terkumpul.
4. **Update status lead** di database → `handoff_admin`.
5. **Simpan percakapan lengkap** agar admin bisa membaca konteks saat follow-up.

Contoh pesan notifikasi ke admin:

```
🔔 LEAD BARU — Elang Property
Nama: [Nama Konsumen]
No. WA: 628xxx
Kota: [Kota]
Produk: Motor Baru — Honda Beat
DP: Rp2.500.000
Pekerjaan: Karyawan Tetap
Sumber: FB/IG Ads
Status: Cocok simulasi, siap diproses
```

***

## 11. Pertanyaan yang Masih Perlu Dijawab

Berikut hal-hal yang perlu dikonfirmasi sebelum development dimulai:

| Pertanyaan | Dampak ke Sistem |
|---|---|
| Format spreadsheet wilayah (kolom apa saja?) | Desain tabel `wilayah_coverage` |
| Apakah simulasi motor baru bisa di-query via API website? | Integrasi atau hard-code formula |
| Format brosur motor per wilayah (satu file atau per kota?) | Cara kirim brosur di chatbot |
| Apakah ada persyaratan berbeda per wilayah? | Perlu kolom tambahan di tabel wilayah |
| Dashboard CRM dimulai dari fitur apa dulu (MVP)? | Scope pengembangan awal |
| Stack VPS yang sudah berjalan (Node.js version, PostgreSQL version)? | Kompatibilitas deploy |
| Siapa yang berwenang update knowledge base syariah? | Alur review konten chatbot |

***

*Dokumen ini adalah living document — akan diperbarui seiring pematangan sistem dan masukan dari tim contact center Elang Property Indonesia.*

---

## References

1. [WhatsApp Business API Pricing Structure EXPLAINED [2025]](https://www.interakt.shop/resource-center/whatsapp-business-api-pricing-structure/) - The 24-hour WhatsApp conversation window enables businesses to send free-form messages to customers ...

2. [Confused about WhatsApp API pricing. User-initiated ...](https://www.reddit.com/r/WhatsappBusinessAPI/comments/1ooyn5c/confused_about_whatsapp_api_pricing_userinitiated/) - User initiated message are free and there is no upper cap to that.

3. [WhatsApp API Pricing 2025: New Per-Message Charges ...](https://www.youtube.com/watch?v=MlaTvL-XzDU) - How the 2025 WhatsApp API pricing model works · The real costs of using WhatsApp Business API vs the...

4. [How to Create List Message & Message with Reply Button](https://support.wati.io/en/articles/11463030-how-to-create-list-message-message-with-reply-button) - Interactive messages in WhatsApp enhance the user experience by allowing customers to select options...

5. [WhatsApp Buttons [Quick Replies, CTA, Voting & API]](https://www.infobip.com/blog/how-to-use-whatsapp-interactive-buttons) - Learn how to use WhatsApp interactive buttons for quick replies, CTAs, and voting. Explore free tool...

6. [Interactive messages](https://developers.cm.com/messaging/docs/whatsapp-interactive-messages) - Interactive messages is a WhatsApp feature that offers enhanced functionality for messages. The avai...

7. [Prinsip dan Konsep Dasar Perbankan Syariah](https://ojk.go.id/id/kanal/syariah/tentang-syariah/Pages/Prinsip-dan-Konsep-PB-Syariah.aspx) - Surat An-Nisa, ayat 161: Dan karena mereka menjalankan riba, padahal sesungguhnya mereka telah dilar...

8. [Tafsir Surat Al Baqarah Ayat 276-279](https://tafsiralquran.id/tafsir-surat-al-baqarah-ayat-276-279/) - Ayat 275 menerangkan keadaan orang yang memakan riba di dunia dan di akhirat dan ayat 276 menerangka...

9. [Tafsir Ayat Terakhir tentang Riba, al-Baqarah 278-280](https://islam.nu.or.id/syariah/tafsir-ayat-terakhir-tentang-riba-al-baqarah-278-280-VzqYl) - Jika kita mengamati Surat al-Baqarah ayat 278, Allah ﷻ memerintahkan orang-orang yang beriman agar m...

10. [Bunga vs Riba: Apa Bedanya dan Kenapa Diharamkan dalam ...](https://www.madaninews.id/25550/bunga-vs-riba-apa-bedanya-dan-kenapa-diharamkan-dalam-islam.html) - Bunga vs Riba: Apa Bedanya dan Kenapa Diharamkan dalam Islam? · Fatwa MUI: Bunga Adalah Tambahan Tan...

11. [Surah Al-Baqarah - 275-279](https://quran.com/id/sapi-betina/275-279) - Orang-orang yang memakan riba tidak dapat berdiri melainkan seperti berdirinya orang yang kesurupan ...

12. [Makna Riba Ada 73 Pintu](https://pengusahamuslim.com/5021-makna-riba-ada-73-pintu.html) - Riba itu ada 70 dosa. Yang paling ringan, seperti seorang anak berzina dengan ibunya. (HR. Ibnu Maja...

13. [Mengenal Akad Murabahah dan Contohnya dalam KPR ...](https://www.rumah123.com/panduan-properti/akad-murabahah-dan-contohnya/) - “Yang dimaksud dengan akad murabahah adalah akad pembiayaan suatu barang dengan menegaskan harga bel...

14. [Panduan Memahami Margin Murabahah di Bank Syariah ...](https://bansos.medanaktual.com/berita/panduan-memahami-margin-murabahah-di-bank-syariah-untuk-pemula/) - Margin menjadi cara bank mendapatkan pemasukan tanpa melibatkan unsur riba. Berbeda dengan bunga yan...

15. [Murabahah vs Riba: Perbedaan & Keunggulan Syariah](https://gaspropertindo.co.id/murabahah-vs-riba-memahami-perbedaan-dan-keunggulannya-dalam-islam/) - Murabahah vs. Riba: Perbandingan Mendalam ; Tambahan, Bunga (dikenakan berdasarkan waktu), Margin Ke...

16. [Problematika Bunga Bank Sama atau Beda dengan Riba](https://www.uinsyahada.ac.id/problematika-bunga-bank-sama-atau-beda-dengan-riba/4/) - Jika prinsip yang digunakannya adalah jual beli, maka keuntungan yang diterima oleh bank syariah ada...

17. [Ini Alasan Cicilan KPR Syariah Terlihat Lebih Mahal](https://properti.kompas.com/read/2018/08/03/205402921/ini-alasan-cicilan-kpr-syariah-terlihat-lebih-mahal) - Sementara, cicilan untuk KPR syariah dengan akad murabahah sebesar Rp 5.166.667 per bulan, dengan ma...

18. [Berikut Alasan Cicilan KPR Syariah Lebih Mahal ...](https://cikarang.raywhite.co.id/news/102010-berikut-alasan-cicilan-kpr-syariah-lebih-mahal-dibandingkan-kpr-konvensional) - Salah satu alasan terbesar cicilan KPR syariah lebih mahal adalah adanya margin keuntungan dalam aka...

19. [Kenapa Cicilan KPR Syariah Bisa Lebih Mahal? Ini ...](https://cariproperti.com/artikel/kenapa-cicilan-kpr-syariah-lebih-mahal-0725) - KPR Syariah menggunakan akad-akad khusus seperti murabahah (jual ... tenor cicilan, disepakati sejak...

20. [Kredit Syariah Lebih Mahal? Ini Penjelasannya](https://elangproperty.com/artikel/kredit-syariah-lebih-mahal-ini-penjelasannya) - 1. Harga Tetap dari Awal hingga Akhir · 2.Tidak Ada Bunga Tambahan atau denda. Jika terjadi keterlam...

21. [Akses Kredit Syariah di Indonesia Kini Bisa Lewat Online!](https://www.elangproperty.com/artikel/akses-kredit-syariah-di-indonesia-kini-bisa-lewat-online) - Syarat Pengajuan · Profil · Kredit Motor · Jasa Pembuatan Web · Artikel · Sitemap. Hubungi Kami. 082...

22. [Surat Al-Baqarah Ayat 275 Arab, Latin, Terjemah dan Tafsir](https://tafsirweb.com/1041-surat-al-baqarah-ayat-275.html) - Artinya: Orang-orang yang makan (mengambil) riba tidak dapat berdiri melainkan seperti berdirinya or...

23. [Tafsir Surat Al-Baqarah Ayat 275: Jual Beli Halal, Kenapa ...](https://nu.or.id/tafsir/tafsir-surat-al-baqarah-ayat-275-jual-beli-halal-kenapa-riba-haram-EmQw2) - Surat Al-Baqarah ayat 275 memuat dua konsep utama ekonomi Islam. Jual beli yang diperbolehkan dan ri...

24. [Kredit Syariah Tanpa Riba | Elang Property Indonesia](https://elangproperty.com) - Apabila secara dokumen dan kemampuan bayar, konsumen dinilai layak, maka dokumen dilimpahkan kepada ...

25. [WhatsApp Cloud API Get Started - Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started) - The WhatsApp Cloud API enables you to send messages and receive webhooks—these are the fundamental b...

26. [Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) - Cloud API and Marketing Messages API for WhatsApp. To align with industry-standards, effective July ...

