# 🏗️ Elang Property WhatsApp CRM - Architecture Guide

> **DOKUMEN INI BERSIFAT WAJIB BACA (MANDATORY)** untuk setiap Agen AI (Antigravity atau lainnya) yang membuka *"New Conversation"* / *"Agent Session"* di direktori ini.
> Kegagalan memahami arsitektur ini akan merusak aliran produksi dan mengakibatkan hilangnya fungsionalitas bisnis.

---

## 1. Topologi Sistem (Hybrid Router + LLM)
Aplikasi ini DILARANG menjadi aplikasi monolitik murni LLM. Kami menggunakan arsitektur hibrida untuk menjaga **latency tetap rendah** (<0.5 detik untuk balasan biasa) dan **akurasi tinggi** dalam hal negosiasi.

**Pintu Masuk (`api/webhook/route.ts`)**
- Menerima POST dari perangkat GoWa (WhatsApp Beta).
- **CRITICAL SECURITY:** Mengabaikan pesan grup (`chat_id` mengandung `@g.us` atau `-`).

**Flow Controller (`flowController.ts`)**
Adalah tulang punggung alur logika yang menentukan *State Machine*.
- **State 1 (Greeting & Fast-Route):** Jika bisa diselesaikan tanpa LLM (mis. validasi angka, regex sapaan), lakukan *Bypass*.
- **State N (LLM Invocation):** Mengirim paket konteks ke `aiEngine.ts` jika butuh simulasi harga atau kualifikasi (*Lead Qualification*).

## 2. Knowledge Base & RAG (Retrieval-Augmented Generation)
- **Anti-Halusinasi:** AI tidak boleh mengarang ketersediaan produk. Pasokan data disuntikkan secara dinamis per wilayah.
- **Dynamic Context Chunking:** DILARANG memasukkan total isi aturan produk ke dalam satu System Prompt. Sistem HANYA menyisipkan aturan spesifik. (Contoh: Hanya blok "Mobil Bekas" jika *session.product* adalah mobil_bekas).
- **Sumber Pengetahuan Inti:** Pengetahuan produk perlahan dipindahkan ke dalam tabel `ProductSOP` di Database Prisma agar dapat diedit melalui Dashboard Admin Web. Jika Anda tidak menemukan *hardcoded string* untuk suatu produk, periksa metode Database Fetching di `knowledgeBase.ts`.

## 3. Persistent Context & Admin Handoff
- Sesi tidak berakhir sampai diputuskan (`StatusProses`).
- Fungsi `notifyAdminHandoff(session, wilayahInfo)` secara krusial harus selalu dipicu begitu AI selesai mengekstraksi data calon konsumen (Lead Qualified) dan meneruskannya ke **Admin Regional** berdasar kota domisili.

## 4. Standard Operational Procedure (Bagi Agen AI Yang Membaca Ini)
Jika di masa depan Pemilik meminta Anda merubah logika asisten:
- BACA `schema.prisma` dan waspadai efek berantai manipulasi model.
- Pastikan perubahan Anda tetap selaras dengan sistem `Dynamic Chunking`. JANGAN KEMBALIKAN KE POLA Prompt Monolitik.
- Jangan gunakan API LLM untuk menyelesaikan tugas non-NLP biasa. Gunakan Regex/Bypass semaksimal mungkin untuk menekan kelambatan server.
