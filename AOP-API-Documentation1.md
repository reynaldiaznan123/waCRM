# AOP API — Simulasi Pembiayaan Kendaraan

> **Versi Dokumen:** 1.1 | **Terakhir Diverifikasi:** 2026-04-27
> **Base URL Production:** `https://sdm.solusiummat.co.id`
> **Backend:** Laravel (PHP 8.x) | **Rate Limit:** 60 req/menit
> **Sumber:** [Postman Documenter](https://documenter.getpostman.com/view/50995658/2sBXqFLMcU)

---

## Gambaran Umum

API ini digunakan untuk **simulasi pembiayaan kendaraan (multi-finance/murabahah)** pada sistem AOP (Account Officer Portal) Solusi Ummat. Fitur utamanya:

- Login autentikasi
- Melihat daftar cabang, tahun, dan mobil tersedia
- Menghitung simulasi kredit/pembiayaan dengan output DP, angsuran, rate, dan harga jual

---

## Alur Penggunaan (Workflow)

```
1. Login → dapat token
         ↓
2. Get Branches → pilih cabang
         ↓
3. Get Years → pilih tahun kendaraan
         ↓
4. Get Cars (branch + year) → pilih mobil, dapat harga OTR
         ↓
5. Calculate (branch + year + car + harga_otr + tenor) → hasil simulasi
```

**Semua endpoint GET (branch, year, car) bisa diakses tanpa login.**
Endpoint calculate juga bisa diakses tanpa login (tidak memerlukan Bearer token).

---

## Authentication

### Login

Autentikasi user dan mendapatkan token API.

```
POST https://sdm.solusiummat.co.id/api/auth/login
```

**Headers:**
```
Accept: application/json
```

**Body** (`application/x-www-form-urlencoded` / `form-data`):

| Key | Tipe | Required | Deskripsi |
|-----|------|----------|-----------|
| `email` | text | ✅ | Email atau nomor HP user |
| `password` | text | ✅ | Password user |

**Contoh Request (curl):**
```bash
curl -X POST https://sdm.solusiummat.co.id/api/auth/login \
  -H "Accept: application/json" \
  -d "email=user@example.com" \
  -d "password=secret123"
```

**Response Sukses (200 OK):**
```json
{
    "token": "4|oehiR8udlyQV9ftLYd3OOmdaQfWsqI9GFsOksqBJ8c72e59e",
    "user": {
        "id": 1,
        "name": "Reno Paslah",
        "email": "082171612145"
    },
    "report_targets": {
        "current_month": {
            "period": "2026-04-01",
            "epi": null,
            "emot": null,
            "point": null
        },
        "previous_month": {
            "period": "2026-03-01",
            "epi": null,
            "emot": null,
            "point": null
        }
    }
}
```

**Response Error (401 Unauthorized):**
```json
{
    "message": "Kredensial tidak valid."
}
```

**Catatan:** Token kemungkinan digunakan sebagai `Authorization: Bearer <token>` untuk endpoint lain yang memerlukan autentikasi.

---

## Simulasi EPI

### 2. Get Branches

Mendapatkan daftar semua cabang yang tersedia.

```
GET https://sdm.solusiummat.co.id/api/simulation-epi/branch
```

**Headers:**
```
Accept: application/json
```

**Contoh Request (curl):**
```bash
curl -H "Accept: application/json" \
  "https://sdm.solusiummat.co.id/api/simulation-epi/branch"
```

**Response (200 OK):**
```json
{
    "success": true,
    "branches": [
        { "branch": "Ambon -- x" },
        { "branch": "Bandung" },
        { "branch": "Bangka Belitung -- x" },
        { "branch": "Banjarmasin -- x" },
        { "branch": "Batam FTZ" },
        { "branch": "Batam Non FTZ" },
        { "branch": "Cirebon -- x" },
        { "branch": "Denpasar -- x" },
        { "branch": "Jabodetabek" },
        { "branch": "Jambi -- x" },
        { "branch": "Jawa Tengah" },
        { "branch": "Jawa Timur" },
        { "branch": "Kalimantan Bagian Timur" },
        { "branch": "Karawang" },
        { "branch": "Lampung" },
        { "branch": "Makassar" },
        { "branch": "Manado -- x" },
        { "branch": "Mataram" },
        { "branch": "Medan" },
        { "branch": "Padang" },
        { "branch": "PALEMBANG" },
        { "branch": "Palu -- x" },
        { "branch": "Pekanbaru" },
        { "branch": "Pontianak" },
        { "branch": "Sampit -- x" },
        { "branch": "Tanjung Pinang -- x" }
    ]
}
```

> **Catatan:** Cabang dengan akhiran `-- x` kemungkinan menandakan cabang non-aktif atau tertutup. Total 26 cabang.

---

### 3. Get Years

Mendapatkan daftar tahun kendaraan yang tersedia untuk simulasi.

```
GET https://sdm.solusiummat.co.id/api/simulation-epi/year
```

**Contoh Request (curl):**
```bash
curl "https://sdm.solusiummat.co.id/api/simulation-epi/year"
```

**Response (200 OK):**
```json
{
    "success": true,
    "years": [
        "2025", "2024", "2023", "2022", "2021",
        "2020", "2019", "2018", "2017", "2016",
        "2015", "2014", "2013", "2012", "2011",
        "2010", "2009", "2008", "2007", "2006",
        "2005"
    ]
}
```

> Tersedia dari tahun 2005 hingga 2025 (21 tahun).

---

### 4. Get Cars

Mendapatkan daftar kendaraan berdasarkan cabang dan tahun. Setiap mobil memiliki ID, nama, tipe, kategori, dan harga OTR.

```
GET https://sdm.solusiummat.co.id/api/simulation-epi/car?branch={branch}&year={year}
```

**Query Parameters:**

| Parameter | Tipe | Required | Contoh | Deskripsi |
|-----------|------|----------|--------|-----------|
| `branch` | string | ✅ | `Bandung` | Nama cabang (dari endpoint Get Branches) |
| `year` | string | ✅ | `2024` | Tahun kendaraan (dari endpoint Get Years) |

**Headers:**
```
Accept: application/json
```

**Contoh Request (curl):**
```bash
curl -H "Accept: application/json" \
  "https://sdm.solusiummat.co.id/api/simulation-epi/car?branch=Bandung&year=2024"
```

**Response (200 OK):**
```json
{
    "success": true,
    "cars": [
        {
            "id": 986676,
            "name": "BMW 218I GRANCOUPE15AT",
            "type": "S",
            "cat": "B",
            "year": "2024",
            "price_list_collateral": 653000000,
            "price_list_collateral_str": "653.000.000"
        }
    ]
}
```

**Response Headers (dari Postman Documenter):**

```
HTTP/1.1 200 OK
Host: localhost:8000
Connection: close
X-Powered-By: PHP/8.5.5
Cache-Control: no-cache, private
Content-Type: application/json
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 54
Vary: Origin
```

**Field Deskripsi:**

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | integer | ID mobil (digunakan untuk parameter `car` di Calculate) |
| `name` | string | Nama lengkap kendaraan (merek + model) |
| `type` | string | Tipe kendaraan. Nilai: `S` = Sedan/Sport, `M` = MPV/Minivan, `J` = Jeep/Large SUV, `PU` = Pickup, `DC` = Double Cabin, `PO BOX` / `PU BOX` = Pickup Box, serta varian lain sesuai database |
| `cat` | string | Kategori kendaraan (A/B/C/D — klasifikasi internal, contoh data: `A`, `B`) |
| `year` | string | Tahun kendaraan |
| `price_list_collateral` | integer | Harga OTR dalam angka (digunakan untuk parameter `harga_otr` di Calculate) |
| `price_list_collateral_str` | string | Harga OTR dalam format ribuan (display only) |

> **Catatan:** Response berisi ratusan hingga ribuan data mobil. Merek tersedia: BMW, Chery, Citroen, Daihatsu, DFSK, Honda, Hyundai, Isuzu, KIA, Land Rover, Lexus, Mazda, Mercedes-Benz, MG, Mitsubishi, Nissan, Peugeot, Renault, Subaru, Suzuki, Toyota, Wuling, dll.

---

### 5. Calculate Simulasi EPI

Menghitung simulasi pembiayaan kendaraan. Input cabang, tahun, ID mobil, harga OTR, dan tenor — output berupa DP, angsuran per bulan, rate, harga jual, dan detail lainnya.

> ⚠️ **Penting:** Endpoint yang benar adalah `/api/simulation-epi/calculate`, **bukan** `/api/simulation-epi/car` seperti yang tertulis di dokumentasi Postman asli.

```
POST https://sdm.solusiummat.co.id/api/simulation-epi/calculate
```

**Headers:**
```
Accept: application/json
```

**Body** (`application/x-www-form-urlencoded` / `form-data`):

| Key | Tipe | Required | Contoh | Deskripsi |
|-----|------|----------|--------|-----------|
| `branch` | string | ✅ | `Bandung` | Nama cabang |
| `year` | string | ✅ | `2024` | Tahun kendaraan |
| `car` | string | ✅ | `986676` | ID mobil (dari endpoint Get Cars) |
| `harga_otr` | string | ✅ | `653000000` | Harga OTR kendaraan (dari `price_list_collateral`) |
| `tenor` | string | ✅ | `60` | Tenor dalam bulan (12/24/36/48/60) |

**Contoh Request (curl):**
```bash
curl -X POST https://sdm.solusiummat.co.id/api/simulation-epi/calculate \
  -H "Accept: application/json" \
  -d "branch=Bandung" \
  -d "year=2024" \
  -d "car=986676" \
  -d "harga_otr=653000000" \
  -d "tenor=60"
```

**Response — Versi Dokumentasi Postman (simplified):**

Berdasarkan dokumentasi Postman (anchor `#6e6e0f39-6326-414a-b321-aec87ab5d166`), response yang diharapkan adalah:

```json
{
    "success": true,
    "data": {
        "car": "BMW 218I GRANCOUPE15AT",
        "year": 2024,
        "tenors": [
            {
                "tenor": 36,
                "harga_beli_cash": "653.000.000",
                "harga_jual_credit": "878.341.600",
                "angsuran_bulan": "20.770.600"
            },
            {
                "tenor": 48,
                "harga_beli_cash": "653.000.000",
                "harga_jual_credit": "962.022.400",
                "angsuran_bulan": "17.321.300"
            },
            {
                "tenor": 60,
                "harga_beli_cash": "653.000.000",
                "harga_jual_credit": "1.050.592.000",
                "angsuran_bulan": "15.333.200"
            }
        ],
        "dp_uang_muka": "130.600.000",
        "fidusia_notaris": "1.025.000",
        "total_biaya_awal": "131.625.000"
    }
}
```

> ⚠️ **Catatan:** Response Postman doc berbeda dengan response server asli. Doc menggunakan parameter `Batam FTZ` & `2015`, sementara server asli menggunakan parameter berbeda sehingga nilai bisa berbeda (contoh: `dp_uang_muka` doc = 130.600.000 vs server `uang_muka` = 195.900.000).

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `car` | string | Nama kendaraan |
| `year` | integer | Tahun kendaraan |
| `tenors[]` | array | Array berisi 3 opsi tenor (36, 48, 60 bulan) — tidak hanya 1 tenor seperti di server |
| `tenors[].tenor` | integer | Tenor dalam bulan (36/48/60) |
| `tenors[].harga_beli_cash` | string | Harga beli tunai / OTR |
| `tenors[].harga_jual_credit` | string | Harga jual kredit = harga beli + margin (murabahah) |
| `tenors[].angsuran_bulan` | string | Angsuran per bulan untuk tenor tersebut |
| `dp_uang_muka` | string | Uang muka / Down Payment (20% di doc, 30% di server asli) |
| `fidusia_notaris` | string | Biaya fidusia dan notaris |
| `total_biaya_awal` | string | Total biaya awal yang harus dibayar (dp_uang_muka + fidusia_notaris) |

---

**Response — Versi Server Asli (detailed):**

Berdasarkan uji coba langsung ke server production, response yang dikembalikan lebih detail:

```json
{
  "success": true,
  "data": {
    "branch": "Bandung",
    "year": "2024",
    "car": "986676",
    "harga_otr": "653000000",
    "tenor": "60",
    "price_list_collateral": "653000000.00",
    "standard_max_ltv": 0,
    "type_kendaraan": "S",
    "kategori_kendaraan": "B",
    "tahun_kendaraan": "2024",
    "standard_rate_efek_ntf": 0.2525,
    "harga_jual_bfi": 1004916000,
    "harga_jual_bfi_1_tahun": 717902400,
    "harga_jual_bfi_2_tahun": 782784000,
    "harga_jual_bfi_3_tahun": 852352800,
    "harga_jual_bfi_4_tahun": 926460000,
    "harga_jual_bfi_5_tahun": 1004916000,
    "total_harga_beli_paket": 0,
    "tdp_yang_harus_dibayarkan": 195900000,
    "ntf_murni": 457100000,
    "dp": null,
    "real_dp": 0.3,
    "uang_muka": 195900000,
    "angsuran": 13483600,
    "angsuran_1_tahun": 43500200,
    "angsuran_2_tahun": 24453500,
    "angsuran_3_tahun": 18234800,
    "angsuran_4_tahun": 15220000,
    "angsuran_5_tahun": 13483600,
    "kewajiban_ijarah_murabahah": 809016000,
    "wilayah": "Wilayah 3",
    "fiducia": 0,
    "real_rate_by_ntf": 0.25254161918211737,
    "real_ltv": 0.7,
    "rate_by_ntf": 0.2525,
    "harga_jual_bfi_standar": 1004916000,
    "selisih": 0,
    "bonus_standard": 0,
    "bonus_upping": 0,
    "bonus_upping_final": 0,
    "nominal_bonus": 0,
    "formula": [0.2525, "60", 457100000],
    "biaya_proses": 0,
    "tdp_request": null,
    "dp_amount": null,
    "usia_kendaraan": 2,
    "type_kendaraan_var": "S"
  }
}
```

**Field Deskripsi Response Detail:**

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `branch` | string | Nama cabang yang dipilih |
| `year` | string | Tahun kendaraan |
| `car` | string | ID mobil |
| `harga_otr` | string | Harga OTR input |
| `tenor` | string | Tenor bulan yang dipilih |
| `price_list_collateral` | string | Harga OTR kendaraan |
| `type_kendaraan` | string | Tipe kendaraan (S = Sedan, dll) |
| `kategori_kendaraan` | string | Kategori (A/B/C/D — klasifikasi internal) |
| `tahun_kendaraan` | string | Tahun kendaraan |
| `standard_rate_efek_ntf` | float | Rate efektif tahunan (0.2525 = 25.25%) |
| `harga_jual_bfi` | integer | Harga jual total BFI (pembiayaan + margin) sesuai tenor |
| `harga_jual_bfi_{n}_tahun` | integer | Harga jual BFI jika tenor n tahun (1-5) |
| `tdp_yang_harus_dibayarkan` | integer | Total Down Payment (DP) yang harus dibayar |
| `ntf_murni` | integer | Nilai Toko Fakta (NTF) murni = harga OTR - DP |
| `real_dp` | float | Persentase DP aktual (0.3 = 30%) |
| `uang_muka` | integer | Jumlah uang muka (= DP) |
| `angsuran` | integer | Angsuran bulanan untuk tenor yang dipilih |
| `angsuran_{n}_tahun` | integer | Angsuran bulanan jika tenor n tahun (1-5) |
| `kewajiban_ijarah_murabahah` | integer | Total kewajiban pembiayaan syariah (murabahah) |
| `wilayah` | string | Wilayah penentuan rate (Wilayah 1/2/3) |
| `real_ltv` | float | Loan-to-Value ratio aktual (0.7 = 70%) |
| `rate_by_ntf` | float | Rate berdasarkan NTF |
| `fiducia` | integer | Biaya fidusia (jaminan) |
| `bonus_standard` | integer | Bonus standard |
| `bonus_upping` | integer | Bonus upping (kenaikan) |
| `nominal_bonus` | integer | Total nominal bonus |
| `formula` | array | [rate, tenor_bulan, ntf_murni] |
| `biaya_proses` | integer | Biaya administrasi/proses |
| `usia_kendaraan` | integer | Usia kendaraan dalam tahun |
| `type_kendaraan_var` | string | Variabel tipe kendaraan |

---

## Ringkasan Endpoint

| # | Method | URL | Auth | Deskripsi |
|---|--------|-----|------|-----------|
| 1 | `POST` | `/api/auth/login` | - | Login, dapat token |
| 2 | `GET` | `/api/simulation-epi/branch` | - | Daftar cabang |
| 3 | `GET` | `/api/simulation-epi/year` | - | Daftar tahun |
| 4 | `GET` | `/api/simulation-epi/car?branch=&year=` | - | Daftar mobil + harga OTR |
| 5 | `POST` | `/api/simulation-epi/calculate` | - | Hitung simulasi pembiayaan |

**Semua URL di atas relative terhadap base URL:** `https://sdm.solusiummat.co.id`

---

## Catatan Teknis

- **Content-Type:** Semua endpoint menerima `application/json` (header `Accept`)
- **Body format:** POST endpoints menggunakan `form-data` / `x-www-form-urlencoded`
- **Rate limiting:** 60 request per menit per IP (header `X-RateLimit-Limit`)
- **CORS:** Response mengandung header `Vary: Origin` — mendukung CORS
- **Error format:** `{"message": "deskripsi error"}` dengan HTTP status code yang sesuai
- **Cabang `-- x`:** Cabang dengan akhiran `-- x` kemungkinan non-aktif
- **Pembiayaan syariah:** Menggunakan skema murabahah (ijarah), bukan konvensional
- **Tenor tersedia:** 12, 24, 36, 48, 60 bulan
- **Response headers:** `X-Powered-By: PHP/8.x`, `Cache-Control: no-cache, private`

---

*Dokumen ini telah diverifikasi langsung ke server production pada 27 April 2026. Semua endpoint berfungsi dengan baik.*
