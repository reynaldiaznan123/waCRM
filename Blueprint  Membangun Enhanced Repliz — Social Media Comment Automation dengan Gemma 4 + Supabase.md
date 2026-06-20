# Blueprint: Membangun Enhanced Repliz
## Social Media Comment Automation System dengan Gemma 4 + Supabase

> **Versi:** 1.0 | **Tanggal:** April 2026  
> **Tujuan:** Panduan lengkap membangun sistem manajemen komentar sosial media bertenaga AI yang lebih canggih dari Repliz.com, menggunakan Google Gemma 4 (via Google AI Studio) sebagai otak AI dan Supabase sebagai backend/database — **gratis & tanpa biaya berlangganan.**

***

## Daftar Isi

1. [Analisis Repliz & Celah yang Bisa Ditingkatkan](#1-analisis-repliz--celah-yang-bisa-ditingkatkan)
2. [Visi Produk: Enhanced Repliz](#2-visi-produk-enhanced-repliz)
3. [Mengapa Gemma 4 + Supabase?](#3-mengapa-gemma-4--supabase)
4. [Arsitektur Sistem](#4-arsitektur-sistem)
5. [Schema Database Supabase](#5-schema-database-supabase)
6. [Integrasi Google Gemma 4 via AI Studio API](#6-integrasi-google-gemma-4-via-ai-studio-api)
7. [Supabase Edge Functions sebagai Webhook Handler](#7-supabase-edge-functions-sebagai-webhook-handler)
8. [Fitur-Fitur Enhanced (Melebihi Repliz)](#8-fitur-fitur-enhanced-melebihi-repliz)
9. [Implementasi API Platform Sosial Media](#9-implementasi-api-platform-sosial-media)
10. [Tech Stack Lengkap](#10-tech-stack-lengkap)
11. [Panduan Setup Step-by-Step](#11-panduan-setup-step-by-step)
12. [Kode Implementasi Lengkap](#12-kode-implementasi-lengkap)
13. [Deployment & Infrastruktur](#13-deployment--infrastruktur)
14. [Perbandingan Fitur vs Repliz](#14-perbandingan-fitur-vs-repliz)
15. [Estimasi Biaya](#15-estimasi-biaya)

***

## 1. Analisis Repliz & Celah yang Bisa Ditingkatkan

### 1.1 Apa yang Repliz Lakukan dengan Baik

Repliz adalah produk buatan Indonesia yang fokus pada **comment management automation** lintas platform. Fitur intinya mencakup:[^1][^2]

- **Auto-Reply** berbasis keyword — balas komentar secara otomatis berdasarkan kata kunci yang dikonfigurasi
- **Auto-Delete/Spam Filter** — filter manual (keyword) dan AI otomatis
- **Auto-Like** — memberikan like pada komentar positif
- **Unified Inbox** — semua komentar dari 5+ platform dalam satu dashboard
- **Content Scheduling** — jadwalkan postingan untuk seminggu ke depan
- **Platform:** YouTube, Facebook, Instagram, TikTok, Threads, LinkedIn

### 1.2 Keterbatasan Repliz yang Bisa Dilampaui

Berdasarkan riset mendalam, berikut celah dan keterbatasan yang ada pada Repliz saat ini:

| Keterbatasan | Dampak | Solusi dalam Enhanced Version |
|---|---|---|
| **Keyword-based reply** (tidak kontekstual) | Reply terasa robotic, template | Gemma 4 menghasilkan reply kontekstual & human-like |
| **Tidak ada sentiment analysis** real-time | Tidak bisa prioritaskan komentar penting | AI sentiment scoring per komentar |
| **Tidak ada reply priority** | Komentar penting (lead, krisis) tenggelam | Reply Priority Engine berbasis AI intent detection |
| **Tidak ada brand voice control** | Setiap reply terasa berbeda-beda | System prompt "brand personality" yang konsisten |
| **Tidak ada A/B testing reply** | Tidak tahu reply mana yang efektif | Template A/B testing dengan analytics |
| **Tidak ada crisis detection** | Alert terlambat saat ada komentar negatif viral | Real-time crisis alert & escalation |
| **Tidak ada multilingual auto-detect** | Harus setup manual per bahasa | Gemma 4 140+ bahasa otomatis |
| **Tidak ada visual content understanding** | Tidak bisa proses komentar pada konten visual | Gemma 4 multimodal — analisis gambar/video |
| **Model subscription** | Terus bayar bulanan | Self-hosted = bebas biaya berlangganan |

***

## 2. Visi Produk: Enhanced Repliz

**Nama Produk:** **CommentAI** (atau nama sesuai pilihan)

**Tagline:** *"AI-powered comment management — smarter, faster, and truly understands your audience."*

### 2.1 Fitur Unggulan vs Repliz

```
REPLIZ                          ENHANCED REPLIZ (CommentAI)
──────────                      ───────────────────────────
✓ Keyword-based auto-reply  →  ✓ AI contextual reply (Gemma 4)
✓ Auto-delete spam          →  ✓ AI sentiment analysis + scoring  
✓ Auto-like                 →  ✓ Intent classification (lead/krisis/FAQ)
✓ Unified inbox             →  ✓ Unified inbox + priority queue
✓ Basic scheduling          →  ✓ Smart scheduling + best-time AI suggestion
✗ Tidak ada                 →  ✓ Brand voice profiling & consistency
✗ Tidak ada                 →  ✓ Crisis detection & real-time alert
✗ Tidak ada                 →  ✓ Reply A/B testing & analytics
✗ Tidak ada                 →  ✓ Comment-to-DM automation
✗ Tidak ada                 →  ✓ Multi-bahasa otomatis (140+ bahasa)
✗ Tidak ada                 →  ✓ Lead capture dari komentar
✗ Tidak ada                 →  ✓ Comment analytics dashboard
✗ Tidak ada                 →  ✓ Team collaboration (assign komentar)
✗ Tidak ada                 →  ✓ Multimodal (analisis konten image/video)
```

***

## 3. Mengapa Gemma 4 + Supabase?

### 3.1 Google Gemma 4 — AI Engine Gratis & Powerful

Google merilis **Gemma 4** pada 2 April 2026 dengan lisensi **Apache 2.0** (open source penuh, boleh komersial). Ini adalah game-changer karena sebelumnya Gemma menggunakan lisensi custom yang lebih restriktif.[^3]

**Spesifikasi Gemma 4:**

| Varian | Parameter | Context Window | Kegunaan Terbaik |
|---|---|---|---|
| **E2B** | 2B efektif | 128K | On-device, edge, ultra-mobile |
| **E4B** | 4B efektif | 128K | Mobile, balanced performance |
| **26B MoE** | 26B (aktif 3.8B) | 256K | High-throughput, complex reasoning |
| **31B Dense** | 31B | 256K | Maximum quality, fine-tuning |

**Kapabilitas kunci untuk Comment Automation:**[^4][^5]

- **Advanced reasoning** — multi-step planning, logic, instruction-following tinggi
- **Agentic workflows** — native function-calling, structured JSON output, system instructions
- **Multilingual** — 140+ bahasa (penting untuk Indonesia & global)
- **Multimodal** — native processing gambar, video, audio (E2B/E4B)
- **Context window 256K** — bisa analisis thread komentar panjang sekaligus
- **Native System Prompt** — support `system` role untuk brand voice control
- **Thinking mode** — built-in reasoning sebelum menjawab

**Akses via Google AI Studio API (Gratis!):**[^6][^7]

```
Model ID: gemma-4-31b-it
Free tier: ~1,500 requests/hari (berdasarkan observasi komunitas)
RPM: ~16 requests/menit (free tier)
Biaya paid tier: $0/bulan untuk personal use dalam free quota
```

Gemma 4 dapat diakses melalui **Gemini API** yang unified — satu endpoint yang sama, tidak perlu infrastruktur terpisah.[^8]

### 3.2 Supabase — Backend All-in-One Gratis

Supabase adalah Backend-as-a-Service open source yang menawarkan:[^9][^10]

- **PostgreSQL database** — full SQL, relational, ACID-compliant
- **Realtime** — subscribe ke perubahan database via WebSocket (live inbox)
- **Auth** — OAuth 2.0, JWT, social login built-in
- **Edge Functions** — Deno runtime untuk webhook handler (sempurna untuk Meta/TikTok webhooks)
- **Storage** — untuk menyimpan media content
- **Row Level Security (RLS)** — multi-tenant security di level database

**Supabase Edge Functions sangat ideal untuk webhook sosial media karena:**[^11][^12]

- Cold-start cepat, low-latency
- Run dekat database — direct DB access tanpa network hop
- Berjalan independen dari Next.js deployment (webhook tidak pernah missed)
- Webhook receivers adalah use case utama yang direkomendasikan Supabase

**Free tier Supabase:**
- 2 projects gratis
- 500MB database storage
- 1GB bandwidth per bulan
- 500K Edge Function invocations/bulan
- Cukup untuk MVP dan small-medium scale

***

## 4. Arsitektur Sistem

### 4.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     ENHANCED REPLIZ ARCHITECTURE                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    SOCIAL MEDIA PLATFORMS                   │   │
│  │  Instagram │ Facebook │ YouTube │ TikTok │ Threads │ X      │   │
│  └──────┬─────────┬──────────┬──────────┬──────┬──────────────┘   │
│         │         │          │          │      │                    │
│         └─────────┴──────────┴──────────┘      │                   │
│                         │ Webhooks / Polling    │                   │
│                         ▼                       │                   │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │               SUPABASE EDGE FUNCTIONS (Deno)                │  │
│  │  ┌─────────────────────────────────────────────────────┐   │  │
│  │  │          WEBHOOK HANDLER SERVICE                   │   │  │
│  │  │  • Verify webhook signatures                       │   │  │
│  │  │  • Parse platform-specific payloads                │   │  │
│  │  │  • Normalize comment data                          │   │  │
│  │  │  • Queue events to Supabase Realtime               │   │  │
│  │  └───────────────────┬─────────────────────────────────┘   │  │
│  └──────────────────────│────────────────────────────────────┘  │
│                         │                                         │
│  ┌──────────────────────▼────────────────────────────────────┐   │
│  │                  SUPABASE BACKEND                         │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐  │   │
│  │  │ PostgreSQL  │  │   Realtime   │  │     Storage     │  │   │
│  │  │  Database   │  │  WebSocket   │  │  (Media Files)  │  │   │
│  │  │  + RLS      │  │  Broadcast   │  │                 │  │   │
│  │  └──────┬──────┘  └──────┬───────┘  └─────────────────┘  │   │
│  │         │                │                                  │   │
│  │  ┌──────▼──────┐  ┌──────▼───────┐                         │   │
│  │  │   Supabase  │  │  Supabase    │                         │   │
│  │  │    Auth     │  │   Edge Fn.   │ ← AI Processing         │   │
│  │  │  (OAuth 2)  │  │  (Deno)      │                         │   │
│  │  └─────────────┘  └──────┬───────┘                         │   │
│  └─────────────────────────│────────────────────────────────┘   │
│                            │                                      │
│                            ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              GOOGLE GEMMA 4 AI ENGINE                       │  │
│  │         (via Google AI Studio / Gemini API)                 │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │  │
│  │  │  Sentiment   │  │  Intent      │  │   Contextual       │ │  │
│  │  │  Analysis    │  │  Detection   │  │   Reply Gen        │ │  │
│  │  │  (pos/neg/   │  │  (lead/FAQ/  │  │   (brand voice     │ │  │
│  │  │   neutral)   │  │   crisis)    │  │    consistent)     │ │  │
│  │  └──────────────┘  └──────────────┘  └────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌─────────────────────────▼────────────────────────────────────┐  │
│  │                   NEXT.JS FRONTEND                          │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │                  DASHBOARD UI                         │  │  │
│  │  │  Unified Inbox │ Analytics │ Rules │ Settings         │  │  │
│  │  │  Live Updates via Supabase Realtime WebSocket         │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.2 AI Processing Pipeline

Setiap komentar masuk melewati pipeline AI ini sebelum action diambil:

```
KOMENTAR MASUK
      │
      ▼
┌─────────────────────────────────┐
│   STEP 1: LANGUAGE DETECTION   │
│   Gemma 4 deteksi bahasa        │
│   (ID, EN, AR, dll. — 140+)    │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│   STEP 2: SENTIMENT ANALYSIS   │
│   Score: -1.0 (negatif)        │
│          0.0  (netral)         │
│         +1.0  (positif)        │
│   Emotions: joy/anger/surprise │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│   STEP 3: INTENT DETECTION     │
│   • purchase_intent             │
│   • support_request             │
│   • complaint / crisis          │
│   • collaboration_offer         │
│   • general_question (FAQ)      │
│   • spam / irrelevant           │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│   STEP 4: PRIORITY SCORING     │
│   HIGH: crisis, purchase intent │
│   MED:  support, FAQ            │
│   LOW:  general praise, spam    │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│   STEP 5: ACTION DECISION      │
│   • Auto-reply (AI-generated)  │
│   • Auto-like                  │
│   • Auto-delete                │
│   • Send DM (comment-to-DM)    │
│   • Escalate to human          │
│   • Alert (crisis mode)        │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│   STEP 6: REPLY GENERATION     │
│   Gemma 4 generate reply       │
│   dengan brand voice persona   │
│   System prompt: brand config  │
└──────────────┬──────────────────┘
               │
               ▼
         ACTION EXECUTED
    (via Social Media API)
```

***

## 5. Schema Database Supabase

### 5.1 Struktur Tabel Utama

```sql
-- =============================================================
-- USERS & AUTH (Supabase Auth handles users table automatically)
-- =============================================================

-- Extended user profile
CREATE TABLE public.profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username        VARCHAR(50) UNIQUE,
    full_name       VARCHAR(100),
    avatar_url      TEXT,
    timezone        VARCHAR(50) DEFAULT 'Asia/Jakarta',
    plan            VARCHAR(20) DEFAULT 'free', -- free | pro | business
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- SOCIAL ACCOUNTS (Connected Social Media Accounts)
-- =============================================================

CREATE TABLE public.social_accounts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    platform            VARCHAR(30) NOT NULL, 
    -- 'instagram' | 'facebook' | 'youtube' | 'tiktok' | 'threads' | 'x'
    platform_account_id VARCHAR(255) NOT NULL,
    account_name        VARCHAR(100),
    account_username    VARCHAR(100),
    account_avatar      TEXT,
    access_token        TEXT NOT NULL,         -- encrypted via pgcrypto
    refresh_token       TEXT,                  -- encrypted
    token_expires_at    TIMESTAMPTZ,
    page_id             VARCHAR(255),          -- untuk Facebook Pages
    webhook_subscribed  BOOLEAN DEFAULT FALSE,
    is_active           BOOLEAN DEFAULT TRUE,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, platform, platform_account_id)
);

-- =============================================================
-- BRAND CONFIGURATION (AI Persona & Voice Settings)
-- =============================================================

CREATE TABLE public.brand_configs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    social_account_id UUID REFERENCES public.social_accounts(id) ON DELETE CASCADE,
    brand_name      VARCHAR(100),
    brand_voice     TEXT,
    -- contoh: "Ramah, casual, gunakan bahasa Indonesia sehari-hari, hindari formal"
    persona         TEXT,
    -- contoh: "Kamu adalah CS dari brand fashion lokal bernama Mude. Selalu sopan dan helpful."
    language_pref   VARCHAR(10) DEFAULT 'auto', -- auto | id | en | dll
    blocked_topics  TEXT[],       -- topik yang tidak boleh direspons
    competitor_names TEXT[],      -- nama kompetitor (jangan sebut dalam reply)
    crisis_keywords TEXT[],       -- kata-kata yang trigger crisis alert
    cta_links       JSONB,        -- {"promo": "https://...", "order": "https://..."}
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(social_account_id)
);

-- =============================================================
-- AUTOMATION RULES (Rule Engine)
-- =============================================================

CREATE TABLE public.automation_rules (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    social_account_id   UUID REFERENCES public.social_accounts(id) ON DELETE CASCADE,
    rule_name           VARCHAR(100),
    trigger_type        VARCHAR(50) NOT NULL,
    -- 'keyword' | 'any_comment' | 'sentiment_negative' | 
    -- 'intent_purchase' | 'intent_question' | 'spam'
    trigger_keywords    TEXT[],             -- kata-kata pemicu
    trigger_sentiment   DECIMAL(3,2),       -- threshold sentiment (misal: -0.5)
    trigger_intent      VARCHAR(50),        -- intent type yang memicu
    action_type         VARCHAR(50) NOT NULL,
    -- 'ai_reply' | 'template_reply' | 'like' | 'delete' | 
    -- 'send_dm' | 'escalate' | 'alert' | 'label'
    action_reply_template TEXT,             -- template reply (jika bukan AI)
    action_dm_message   TEXT,              -- pesan DM jika action = send_dm
    action_label        VARCHAR(50),        -- label jika action = label
    use_ai_reply        BOOLEAN DEFAULT TRUE, -- gunakan Gemma 4 untuk generate reply
    is_active           BOOLEAN DEFAULT TRUE,
    priority            INT DEFAULT 0,      -- higher = diproses lebih dulu
    cooldown_minutes    INT DEFAULT 0,      -- cooldown antar reply ke user sama
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- COMMENTS LOG (Semua komentar masuk)
-- =============================================================

CREATE TABLE public.comments (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    social_account_id       UUID REFERENCES public.social_accounts(id),
    platform                VARCHAR(30),
    platform_comment_id     VARCHAR(255) UNIQUE, -- ID komentar di platform
    platform_post_id        VARCHAR(255),         -- ID post yang dikomentari
    post_url                TEXT,
    author_platform_id      VARCHAR(255),
    author_username         VARCHAR(100),
    author_display_name     VARCHAR(100),
    author_avatar           TEXT,
    comment_text            TEXT NOT NULL,
    parent_comment_id       VARCHAR(255),         -- untuk replies/threads
    
    -- AI Analysis Results
    language_detected       VARCHAR(10),
    sentiment_score         DECIMAL(4,3),         -- -1.000 to +1.000
    sentiment_label         VARCHAR(20),          -- positive | neutral | negative
    emotion_detected        VARCHAR(30),          -- joy | anger | surprise | dll
    intent_detected         VARCHAR(50),          -- purchase_intent | complaint | faq | dll
    priority_level          VARCHAR(10),          -- high | medium | low
    is_spam                 BOOLEAN DEFAULT FALSE,
    ai_analysis_json        JSONB,                -- full AI analysis result
    
    -- Action Taken
    action_taken            VARCHAR(50),          -- replied | liked | deleted | escalated | ignored
    reply_text              TEXT,                 -- teks reply yang dikirim
    reply_sent_at           TIMESTAMPTZ,
    rule_triggered_id       UUID REFERENCES public.automation_rules(id),
    reply_type              VARCHAR(20),          -- 'ai_generated' | 'template' | 'manual'
    
    -- Status
    status                  VARCHAR(20) DEFAULT 'pending',
    -- pending | processing | actioned | ignored | escalated
    assigned_to             UUID REFERENCES public.profiles(id), -- untuk team feature
    labels                  TEXT[],
    is_read                 BOOLEAN DEFAULT FALSE,
    
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    processed_at            TIMESTAMPTZ
);

-- =============================================================
-- SCHEDULED POSTS (Content Scheduling)
-- =============================================================

CREATE TABLE public.scheduled_posts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_accounts     UUID[],                  -- array social_account IDs
    content_text        TEXT,
    media_urls          TEXT[],                  -- URLs di Supabase Storage
    hashtags            TEXT[],
    scheduled_at        TIMESTAMPTZ,             -- null = immediate
    status              VARCHAR(20) DEFAULT 'pending',
    -- pending | published | failed | cancelled
    ai_generated        BOOLEAN DEFAULT FALSE,   -- apakah caption dibuat AI
    ai_prompt_used      TEXT,                    -- prompt yang digunakan AI
    platform_post_ids   JSONB,                   -- {"instagram": "xxx", "facebook": "yyy"}
    published_at        TIMESTAMPTZ,
    error_message       TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- ANALYTICS (Engagement Metrics)
-- =============================================================

CREATE TABLE public.analytics_daily (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    social_account_id   UUID REFERENCES public.social_accounts(id),
    metric_date         DATE NOT NULL,
    total_comments      INT DEFAULT 0,
    auto_replied        INT DEFAULT 0,
    auto_deleted        INT DEFAULT 0,
    auto_liked          INT DEFAULT 0,
    escalated           INT DEFAULT 0,
    avg_sentiment       DECIMAL(4,3),
    positive_comments   INT DEFAULT 0,
    negative_comments   INT DEFAULT 0,
    neutral_comments    INT DEFAULT 0,
    leads_captured      INT DEFAULT 0,         -- purchase_intent comments
    crisis_alerts       INT DEFAULT 0,
    response_rate       DECIMAL(5,2),          -- % komentar yang direspons
    avg_response_time   INT,                   -- dalam detik
    
    UNIQUE(social_account_id, metric_date)
);

-- =============================================================
-- CRISIS ALERTS
-- =============================================================

CREATE TABLE public.crisis_alerts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    social_account_id   UUID REFERENCES public.social_accounts(id),
    comment_id          UUID REFERENCES public.comments(id),
    alert_type          VARCHAR(50),  -- 'negative_spike' | 'crisis_keyword' | 'viral_complaint'
    severity            VARCHAR(20),  -- 'low' | 'medium' | 'high' | 'critical'
    description         TEXT,
    is_resolved         BOOLEAN DEFAULT FALSE,
    resolved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- TEAM (Multi-user / Collaboration)
-- =============================================================

CREATE TABLE public.team_members (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    member_user_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    role            VARCHAR(20) DEFAULT 'viewer', -- owner | admin | editor | viewer
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(owner_user_id, member_user_id)
);

-- =============================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_daily ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users only see their own data
CREATE POLICY "Users can only access their own profiles"
ON public.profiles FOR ALL
USING (auth.uid() = id);

CREATE POLICY "Users can only access their own social accounts"
ON public.social_accounts FOR ALL
USING (auth.uid() = user_id);

CREATE POLICY "Users can only access comments from their accounts"
ON public.comments FOR ALL
USING (
    social_account_id IN (
        SELECT id FROM public.social_accounts
        WHERE user_id = auth.uid()
    )
);

-- =============================================================
-- INDEXES for Performance
-- =============================================================

CREATE INDEX idx_comments_social_account ON public.comments(social_account_id);
CREATE INDEX idx_comments_status ON public.comments(status);
CREATE INDEX idx_comments_priority ON public.comments(priority_level);
CREATE INDEX idx_comments_created_at ON public.comments(created_at DESC);
CREATE INDEX idx_comments_platform_id ON public.comments(platform_comment_id);
CREATE INDEX idx_analytics_date ON public.analytics_daily(metric_date, social_account_id);
```

***

## 6. Integrasi Google Gemma 4 via AI Studio API

### 6.1 Setup API Key

```typescript
// lib/gemma.ts
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_API_KEY!);

// Gunakan model gemma-4-31b-it untuk kualitas terbaik
// atau gemma-4-27b-it untuk balance kecepatan/kualitas  
export const gemmaModel = genAI.getGenerativeModel({
  model: "gemma-4-31b-it",
  generationConfig: {
    temperature: 0.7,        // kreativitas reply
    topP: 0.9,
    maxOutputTokens: 512,    // reply tidak terlalu panjang
    responseMimeType: "application/json", // structured output
  },
});
```

Akses Gemma 4 melalui Gemini API yang unified — satu endpoint untuk semua model, termasuk Gemma 4. Free tier memberikan generous rate limits, dengan observasi komunitas mencatat ~1,500 requests per hari untuk free tier Gemma 4 31B.[^6][^8]

### 6.2 AI Analysis Service (Core Engine)

```typescript
// services/ai-analysis.service.ts
import { gemmaModel } from "@/lib/gemma";

// Type untuk hasil analisis AI
interface AICommentAnalysis {
  language: string;
  sentiment: {
    score: number;      // -1.0 to +1.0
    label: "positive" | "neutral" | "negative";
    emotion: string;    // joy | anger | surprise | sadness | fear | disgust
  };
  intent: {
    primary: string;    // purchase_intent | complaint | faq | praise | spam | collaboration
    confidence: number; // 0.0 to 1.0
  };
  priority: "high" | "medium" | "low";
  is_spam: boolean;
  suggested_action: "reply" | "like" | "delete" | "escalate" | "ignore";
  suggested_reply?: string;   // AI-generated reply
  reasoning: string;          // penjelasan singkat keputusan AI
}

interface BrandConfig {
  brand_name: string;
  brand_voice: string;
  persona: string;
  language_pref: string;
  blocked_topics?: string[];
  competitor_names?: string[];
  cta_links?: Record<string, string>;
}

export async function analyzeComment(
  commentText: string,
  postContext: string,
  brandConfig: BrandConfig,
  generateReply: boolean = true
): Promise<AICommentAnalysis> {
  
  const systemPrompt = `
Kamu adalah AI assistant untuk manajemen komentar sosial media yang profesional.
Kamu mewakili brand: ${brandConfig.brand_name}
Persona: ${brandConfig.persona}
Gaya komunikasi: ${brandConfig.brand_voice}
${brandConfig.blocked_topics?.length ? `JANGAN bahas topik: ${brandConfig.blocked_topics.join(', ')}` : ''}
${brandConfig.competitor_names?.length ? `JANGAN sebut kompetitor: ${brandConfig.competitor_names.join(', ')}` : ''}
Bahasa preferensi: ${brandConfig.language_pref === 'auto' ? 'Sesuaikan dengan bahasa komentar' : brandConfig.language_pref}
`.trim();

  const analysisPrompt = `
Analisis komentar berikut pada konten sosial media dan berikan output dalam format JSON.

KONTEKS POST: "${postContext}"
KOMENTAR: "${commentText}"

Berikan analisis lengkap dalam format JSON berikut:
{
  "language": "kode bahasa ISO (id/en/dll)",
  "sentiment": {
    "score": angka dari -1.0 (sangat negatif) hingga 1.0 (sangat positif),
    "label": "positive | neutral | negative",
    "emotion": "joy | anger | surprise | sadness | fear | disgust | neutral"
  },
  "intent": {
    "primary": "purchase_intent | complaint | faq | praise | spam | collaboration | support_request | crisis | general",
    "confidence": angka 0.0 hingga 1.0
  },
  "priority": "high | medium | low",
  "is_spam": true | false,
  "suggested_action": "reply | like | delete | escalate | ignore",
  ${generateReply ? `"suggested_reply": "teks reply yang akan dikirim ke komentar ini (dalam bahasa yang sama dengan komentar, sesuai brand voice)",` : ''}
  "reasoning": "penjelasan singkat keputusan dalam 1-2 kalimat"
}

PANDUAN PRIORITAS:
- HIGH: purchase intent, krisis/komplain viral, permintaan kolaborasi, komentar sensitif
- MEDIUM: pertanyaan umum (FAQ), support request, komentar butuh respons
- LOW: pujian umum, spam, komentar tidak relevan

PANDUAN REPLY (jika generate reply):
- Gunakan bahasa yang sama dengan komentar
- Pertahankan brand voice dan persona yang telah ditentukan
- Untuk purchase_intent: arahkan ke CTA yang relevan
- Untuk complaint: empati terlebih dahulu, tawarkan solusi
- Untuk FAQ: jawab langsung dan helpful
- Untuk spam: jangan reply (suggested_action = "delete")
- Panjang reply: 1-3 kalimat, tidak terlalu panjang
`.trim();

  try {
    const chat = gemmaModel.startChat({
      systemInstruction: systemPrompt,
    });
    
    const result = await chat.sendMessage(analysisPrompt);
    const responseText = result.response.text();
    
    // Parse JSON response
    const analysis = JSON.parse(responseText) as AICommentAnalysis;
    return analysis;
    
  } catch (error) {
    console.error("Gemma AI analysis error:", error);
    // Fallback: return default neutral analysis
    return {
      language: "unknown",
      sentiment: { score: 0, label: "neutral", emotion: "neutral" },
      intent: { primary: "general", confidence: 0.5 },
      priority: "low",
      is_spam: false,
      suggested_action: "ignore",
      reasoning: "AI analysis failed, manual review required"
    };
  }
}
```

### 6.3 Batch Processing dengan Rate Limiting

```typescript
// services/batch-processor.service.ts
import PQueue from "p-queue";

// Rate limiter: max 15 requests per menit (sedikit di bawah limit 16 RPM free tier)
const aiQueue = new PQueue({
  concurrency: 1,
  intervalCap: 15,
  interval: 60000, // 1 menit
});

export async function processCommentBatch(
  comments: Array<{ id: string; text: string; postContext: string }>,
  brandConfig: BrandConfig
): Promise<Map<string, AICommentAnalysis>> {
  
  const results = new Map<string, AICommentAnalysis>();
  
  const tasks = comments.map(comment => 
    aiQueue.add(async () => {
      const analysis = await analyzeComment(
        comment.text,
        comment.postContext,
        brandConfig,
        true
      );
      results.set(comment.id, analysis);
    })
  );
  
  await Promise.all(tasks);
  return results;
}
```

***

## 7. Supabase Edge Functions sebagai Webhook Handler

Supabase Edge Functions menggunakan Deno runtime, ideal untuk memproses webhook dari Meta, TikTok, dll. karena webhook processing adalah salah satu use case utama yang direkomendasikan Supabase.[^12][^11]

### 7.1 Meta (Instagram/Facebook) Webhook Handler

```typescript
// supabase/functions/webhook-meta/index.ts
import { createClient } from "jsr:@supabase/supabase-js@2";
import { serve } from "https://deno.land/std/http/server.ts";
import { crypto } from "https://deno.land/std/crypto/mod.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

// Verify Meta webhook signature
async function verifyMetaSignature(
  rawBody: string,
  signature: string
): Promise<boolean> {
  const appSecret = Deno.env.get("META_APP_SECRET")!;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(rawBody)
  );
  
  const expected = "sha256=" + Array.from(new Uint8Array(mac))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
    
  return expected === signature;
}

serve(async (req) => {
  const url = new URL(req.url);
  
  // GET: Webhook verification challenge
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    
    if (mode === "subscribe" && token === Deno.env.get("META_VERIFY_TOKEN")) {
      return new Response(challenge, { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }
  
  // POST: Webhook events
  if (req.method === "POST") {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256") ?? "";
    
    // Verify authenticity
    const isValid = await verifyMetaSignature(rawBody, signature);
    if (!isValid) {
      return new Response("Invalid signature", { status: 401 });
    }
    
    const payload = JSON.parse(rawBody);
    
    // Process each entry
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        
        if (change.field === "comments" || change.field === "feed") {
          const comment = change.value;
          
          if (comment.verb === "add") {
            // Find the social account in our database
            const { data: account } = await supabase
              .from("social_accounts")
              .select("id, user_id")
              .eq("page_id", entry.id)
              .single();
              
            if (account) {
              // Insert comment to database
              await supabase.from("comments").upsert({
                social_account_id: account.id,
                platform: payload.object, // "instagram" or "page"
                platform_comment_id: comment.comment_id,
                platform_post_id: comment.post_id,
                author_platform_id: comment.from?.id,
                author_username: comment.from?.name,
                comment_text: comment.message,
                status: "pending",
                created_at: new Date(comment.created_time * 1000).toISOString()
              }, { onConflict: "platform_comment_id" });
              
              // Trigger AI processing via background job
              await supabase.functions.invoke("process-comment-ai", {
                body: { comment_platform_id: comment.comment_id }
              });
            }
          }
        }
      }
    }
    
    return new Response("OK", { status: 200 });
  }
  
  return new Response("Method Not Allowed", { status: 405 });
});
```

### 7.2 AI Processing Edge Function

```typescript
// supabase/functions/process-comment-ai/index.ts
import { createClient } from "jsr:@supabase/supabase-js@2";
import { GoogleGenerativeAI } from "npm:@google/generative-ai";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const genAI = new GoogleGenerativeAI(Deno.env.get("GOOGLE_AI_STUDIO_KEY")!);

Deno.serve(async (req) => {
  const { comment_platform_id } = await req.json();
  
  // Fetch comment data
  const { data: comment } = await supabase
    .from("comments")
    .select(`
      *,
      social_accounts (
        id, platform, user_id,
        brand_configs (*)
      )
    `)
    .eq("platform_comment_id", comment_platform_id)
    .single();
    
  if (!comment) return new Response("Comment not found", { status: 404 });
  
  const brandConfig = comment.social_accounts?.brand_configs?.;
  
  // Initialize Gemma 4 model
  const model = genAI.getGenerativeModel({
    model: "gemma-4-31b-it",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.7,
      maxOutputTokens: 512,
    }
  });
  
  // Build system instruction from brand config
  const systemInstruction = brandConfig ? `
    Kamu adalah AI untuk manajemen komentar sosial media.
    Brand: ${brandConfig.brand_name}
    Persona: ${brandConfig.persona}
    Brand voice: ${brandConfig.brand_voice}
    Bahasa: ${brandConfig.language_pref === 'auto' ? 'Sesuaikan dengan bahasa komentar' : brandConfig.language_pref}
  `.trim() : "Kamu adalah AI assistant untuk manajemen komentar sosial media.";
  
  const analysisPrompt = `
Analisis komentar ini dan return JSON:
"${comment.comment_text}"

Format JSON yang diharapkan:
{
  "language": "id/en/dll",
  "sentiment": {"score": angka -1 hingga 1, "label": "positive/neutral/negative", "emotion": "joy/anger/dll"},
  "intent": {"primary": "purchase_intent/complaint/faq/praise/spam/general", "confidence": angka 0-1},
  "priority": "high/medium/low",
  "is_spam": true/false,
  "suggested_action": "reply/like/delete/escalate/ignore",
  "suggested_reply": "teks reply dalam bahasa yang sama",
  "reasoning": "penjelasan singkat"
}`;

  try {
    const chat = model.startChat({ systemInstruction });
    const result = await chat.sendMessage(analysisPrompt);
    const analysis = JSON.parse(result.response.text());
    
    // Update comment with AI analysis
    await supabase.from("comments").update({
      language_detected: analysis.language,
      sentiment_score: analysis.sentiment.score,
      sentiment_label: analysis.sentiment.label,
      emotion_detected: analysis.sentiment.emotion,
      intent_detected: analysis.intent.primary,
      priority_level: analysis.priority,
      is_spam: analysis.is_spam,
      ai_analysis_json: analysis,
      status: "processing",
      processed_at: new Date().toISOString()
    }).eq("id", comment.id);
    
    // Check automation rules & execute actions
    await executeAutomationRules(comment, analysis, brandConfig);
    
    return new Response(JSON.stringify({ success: true }), { status: 200 });
    
  } catch (error) {
    console.error("AI processing error:", error);
    await supabase.from("comments").update({ status: "pending" }).eq("id", comment.id);
    return new Response("AI processing failed", { status: 500 });
  }
});

async function executeAutomationRules(
  comment: any,
  analysis: any,
  brandConfig: any
) {
  // Fetch matching rules
  const { data: rules } = await supabase
    .from("automation_rules")
    .select("*")
    .eq("social_account_id", comment.social_account_id)
    .eq("is_active", true)
    .order("priority", { ascending: false });
    
  if (!rules) return;
  
  for (const rule of rules) {
    let triggered = false;
    
    // Check if rule matches
    switch (rule.trigger_type) {
      case "keyword":
        triggered = rule.trigger_keywords?.some(
          (kw: string) => comment.comment_text.toLowerCase().includes(kw.toLowerCase())
        );
        break;
      case "any_comment":
        triggered = true;
        break;
      case "sentiment_negative":
        triggered = analysis.sentiment.score <= (rule.trigger_sentiment || -0.3);
        break;
      case "intent_purchase":
        triggered = analysis.intent.primary === "purchase_intent";
        break;
      case "intent_question":
        triggered = analysis.intent.primary === "faq";
        break;
      case "spam":
        triggered = analysis.is_spam;
        break;
    }
    
    if (triggered) {
      await executeAction(rule, comment, analysis, brandConfig);
      break; // Hanya jalankan rule pertama yang cocok
    }
  }
}

async function executeAction(
  rule: any,
  comment: any,
  analysis: any,
  brandConfig: any
) {
  const platform = comment.social_accounts?.platform;
  
  switch (rule.action_type) {
    case "ai_reply":
      if (analysis.suggested_reply && !analysis.is_spam) {
        // Post reply via Social Media API
        await postReplyToSocialMedia(
          platform,
          comment.platform_comment_id,
          analysis.suggested_reply,
          comment.social_accounts
        );
        
        // Update comment record
        await supabase.from("comments").update({
          action_taken: "replied",
          reply_text: analysis.suggested_reply,
          reply_sent_at: new Date().toISOString(),
          reply_type: "ai_generated",
          rule_triggered_id: rule.id,
          status: "actioned"
        }).eq("id", comment.id);
      }
      break;
      
    case "like":
      await likeCommentOnSocialMedia(platform, comment.platform_comment_id, comment.social_accounts);
      await supabase.from("comments").update({
        action_taken: "liked", status: "actioned"
      }).eq("id", comment.id);
      break;
      
    case "delete":
      await deleteCommentOnSocialMedia(platform, comment.platform_comment_id, comment.social_accounts);
      await supabase.from("comments").update({
        action_taken: "deleted", status: "actioned"
      }).eq("id", comment.id);
      break;
      
    case "alert":
      // Create crisis alert
      await supabase.from("crisis_alerts").insert({
        social_account_id: comment.social_account_id,
        comment_id: comment.id,
        alert_type: analysis.intent.primary === "crisis" ? "crisis_keyword" : "negative_spike",
        severity: analysis.priority,
        description: `Komentar berpotensi krisis terdeteksi: "${comment.comment_text.substring(0, 100)}..."`
      });
      await supabase.from("comments").update({
        status: "escalated",
        action_taken: "escalated"
      }).eq("id", comment.id);
      break;
  }
  
  // Update daily analytics
  await updateDailyAnalytics(comment.social_account_id, analysis);
}
```

***

## 8. Fitur-Fitur Enhanced (Melebihi Repliz)

### 8.1 AI-Powered Contextual Reply (vs. Keyword-Based)

**Repliz:** Reply berdasarkan keyword matching sederhana. Komentar "Berapa harganya?" dan "Harga dong?" bisa mendapat template yang sama, atau malah tidak ter-trigger sama sekali.

**Enhanced Version:** Gemma 4 memahami *konteks*, *maksud*, dan *nada* komentar. Setiap reply digenerate secara unik dengan mempertimbangkan:
- Isi postingan yang dikomentari (konteks)
- Riwayat percakapan sebelumnya dengan user tersebut
- Brand voice yang dikonfigurasi
- Bahasa yang digunakan komentator[^5][^4]

### 8.2 Sentiment Analysis & Priority Queue

Setiap komentar mendapat skor sentiment (-1.0 hingga +1.0) dan label prioritas, sehingga:[^13][^14]

- Komentar negatif dari customer besar tidak tenggelam di inbox
- Purchase intent otomatis naik ke priority HIGH
- Crisis comments langsung trigger alert ke pemilik akun

### 8.3 Crisis Detection & Alert System

```typescript
// services/crisis-detection.service.ts
async function checkForCrisis(
  analysis: AICommentAnalysis,
  brandConfig: BrandConfig,
  recentComments: Comment[]
): Promise<CrisisStatus> {
  
  // Check 1: Crisis keyword di brand config
  const hasCrisisKeyword = brandConfig.crisis_keywords?.some(
    kw => analysis.reasoning.toLowerCase().includes(kw.toLowerCase())
  );
  
  // Check 2: Sudden spike in negative comments (>30% dalam 1 jam)
  const recentNegative = recentComments.filter(
    c => c.sentiment_label === "negative" && 
    new Date(c.created_at) > new Date(Date.now() - 3600000)
  );
  const negativeRate = recentNegative.length / Math.max(recentComments.length, 1);
  const isNegativeSpike = negativeRate > 0.30;
  
  // Check 3: High-priority complaint
  const isCritical = analysis.intent.primary === "complaint" && 
                     analysis.priority === "high";
  
  if (hasCrisisKeyword || isNegativeSpike || isCritical) {
    return {
      isCrisis: true,
      severity: isNegativeSpike ? "critical" : "high",
      reason: isNegativeSpike 
        ? `Lonjakan komentar negatif: ${Math.round(negativeRate * 100)}% dalam 1 jam`
        : `Crisis keyword detected atau high-priority complaint`
    };
  }
  
  return { isCrisis: false };
}
```

### 8.4 Comment-to-DM Automation

Ketika seseorang komentar kata kunci tertentu (contoh: "link", "info", "dm"), sistem otomatis kirim DM kepada mereka — ini fitur yang sangat populer untuk konversi leads.[^15][^16]

```typescript
// Contoh rule: "komentar 'harga' → kirim DM berisi price list"
const dmAutomationRule = {
  trigger_type: "keyword",
  trigger_keywords: ["harga", "price", "berapa", "link", "info"],
  action_type: "send_dm",
  action_dm_message: `Hai {{author_name}}! 👋 

Terima kasih sudah tertarik! Berikut info lengkap produk kami:
💰 Price list: {{cta_links.promo}}
📦 Cara order: {{cta_links.order}}

Ada pertanyaan lain? DM kami ya! 😊`
};
```

### 8.5 Brand Voice Consistency Engine

Sistem prompt yang kaya untuk Gemma 4 memastikan setiap reply terasa seperti dari satu orang/brand yang konsisten:[^4]

```typescript
// Contoh brand config untuk brand fashion lokal
const brandConfig = {
  brand_name: "MUDE Fashion",
  brand_voice: "Ramah, casual, pakai emoji secukupnya, bahasa Indonesia gaul tapi sopan, hindari kata-kata formal seperti 'dengan hormat'",
  persona: `Kamu adalah Ara, community manager dari MUDE Fashion. 
  Kamu semangat, friendly, dan selalu helpful. 
  Suka pakai sapaan 'Kak' untuk customer.
  Selalu tutup dengan pertanyaan yang mengajak engagement.`,
  language_pref: "auto",
  blocked_topics: ["kompetitor", "politik", "agama"],
  competitor_names: ["Erigo", "Brand X"],
  crisis_keywords: ["bohong", "tipu", "penipuan", "scam", "hancur"],
  cta_links: {
    promo: "https://mude.id/promo",
    order: "https://wa.me/628xxx",
    catalog: "https://mude.id/catalog"
  }
};
```

### 8.6 Multilingual Auto-Detection

Gemma 4 mendukung 140+ bahasa. Sistem akan otomatis mendeteksi bahasa komentar dan membalas dalam bahasa yang sama — tanpa konfigurasi manual:[^17]

- Komentar dalam Bahasa Indonesia → Reply dalam Bahasa Indonesia
- Komentar dalam English → Reply dalam English  
- Komentar dalam Bahasa Arab → Reply dalam Bahasa Arab
- Komentar dalam Bahasa Jawa → Reply dalam Bahasa Jawa

### 8.7 Analytics Dashboard (Enhanced)

Dashboard analytics yang lebih kaya dari sekadar "engagement rate":

```typescript
// Contoh data analytics yang tersedia
const analyticsData = {
  sentimentTrend: "Grafik sentiment score harian (7/30 hari)",
  intentBreakdown: {
    purchase_intent: "15%",
    faq: "35%",
    praise: "30%",
    complaint: "10%",
    spam: "10%"
  },
  responseMetrics: {
    autoReplyRate: "87%",
    avgResponseTime: "12 detik",
    humanEscalationRate: "3%"
  },
  leadsCapture: "Jumlah komentar purchase_intent yang direspons",
  crisisHistory: "Riwayat crisis alerts yang pernah terjadi",
  topKeywords: "Keyword paling sering muncul di komentar",
  audienceMoodByTime: "Mood audience per jam/hari"
};
```

### 8.8 Team Collaboration

Fitur yang belum ada di Repliz:[^2]

- **Assign** komentar ke anggota tim tertentu
- **Label** komentar (lead, VIP customer, press, dll.)
- **Internal notes** pada komentar
- **Role-based access** (owner, admin, editor, viewer) via Supabase RLS[^18]

***

## 9. Implementasi API Platform Sosial Media

### 9.1 Meta Graph API (Instagram + Facebook)

Meta Graph API memungkinkan subscription ke webhook untuk menerima notifikasi real-time setiap ada komentar baru.[^19][^20]

```typescript
// services/meta-api.service.ts
const META_GRAPH_URL = "https://graph.facebook.com/v21.0";

export async function postComment(
  pageId: string,
  commentId: string,
  message: string,
  accessToken: string
): Promise<void> {
  const response = await fetch(
    `${META_GRAPH_URL}/${commentId}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, access_token: accessToken })
    }
  );
  
  if (!response.ok) {
    throw new Error(`Meta API error: ${await response.text()}`);
  }
}

export async function likeComment(
  commentId: string,
  accessToken: string
): Promise<void> {
  await fetch(`${META_GRAPH_URL}/${commentId}/likes`, {
    method: "POST",
    body: JSON.stringify({ access_token: accessToken }),
    headers: { "Content-Type": "application/json" }
  });
}

export async function deleteComment(
  commentId: string,
  accessToken: string
): Promise<void> {
  await fetch(`${META_GRAPH_URL}/${commentId}?access_token=${accessToken}`, {
    method: "DELETE"
  });
}

export async function sendDirectMessage(
  recipientId: string,
  message: string,
  pageAccessToken: string
): Promise<void> {
  await fetch(`${META_GRAPH_URL}/me/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { id: recipientId },
      message: { text: message },
      access_token: pageAccessToken
    })
  });
}

// Webhook setup: Subscribe to comment events
export async function subscribeToWebhook(
  pageId: string,
  accessToken: string,
  webhookUrl: string
): Promise<void> {
  // Subscribe page ke webhook untuk events komentar
  await fetch(`${META_GRAPH_URL}/${pageId}/subscribed_apps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subscribed_fields: ["feed", "messages", "comments"],
      access_token: accessToken
    })
  });
}
```

### 9.2 TikTok API

TikTok menyediakan official API untuk reply komentar melalui TikTok for Business platform. Berbeda dengan Meta, TikTok tidak support webhook untuk komentar — perlu polling periodik.[^21][^22][^23]

```typescript
// services/tiktok-api.service.ts
const TIKTOK_API_URL = "https://open.tiktokapis.com/v2";

// Fetch komentar video terbaru (polling setiap N menit)
export async function getVideoComments(
  videoId: string,
  accessToken: string,
  cursor?: string
): Promise<TikTokCommentsResponse> {
  const params = new URLSearchParams({
    fields: "id,text,create_time,user_info,like_count,reply_count",
    video_id: videoId,
    ...(cursor && { cursor })
  });
  
  const response = await fetch(
    `${TIKTOK_API_URL}/video/comment/list/?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  
  return response.json();
}

// Reply komentar
export async function replyToComment(
  commentId: string,
  videoId: string,
  text: string,
  accessToken: string
): Promise<void> {
  await fetch(`${TIKTOK_API_URL}/comment/reply/post/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ comment_id: commentId, video_id: videoId, text })
  });
}

// Scheduled polling untuk TikTok (karena tidak ada webhook)
// Dijalankan via Supabase pg_cron atau external cron
export async function pollTikTokComments(
  socialAccount: SocialAccount
): Promise<void> {
  // Fetch videos terbaru dari akun
  const videos = await getRecentVideos(socialAccount.access_token);
  
  for (const video of videos.slice(0, 5)) { // Top 5 video terbaru
    const comments = await getVideoComments(video.id, socialAccount.access_token);
    
    for (const comment of comments.data?.comments || []) {
      // Check apakah komentar sudah ada di database
      const { data: existing } = await supabase
        .from("comments")
        .select("id")
        .eq("platform_comment_id", comment.id)
        .single();
        
      if (!existing) {
        // Komentar baru, insert dan trigger AI processing
        await supabase.from("comments").insert({
          social_account_id: socialAccount.id,
          platform: "tiktok",
          platform_comment_id: comment.id,
          platform_post_id: video.id,
          author_platform_id: comment.user_info?.open_id,
          author_username: comment.user_info?.display_name,
          comment_text: comment.text,
          status: "pending",
          created_at: new Date(comment.create_time * 1000).toISOString()
        });
        
        // Trigger AI processing
        await supabase.functions.invoke("process-comment-ai", {
          body: { comment_platform_id: comment.id }
        });
      }
    }
  }
}
```

### 9.3 YouTube Data API v3

```typescript
// services/youtube-api.service.ts
const YT_API_URL = "https://www.googleapis.com/youtube/v3";

export async function replyToComment(
  parentId: string,
  text: string,
  accessToken: string
): Promise<void> {
  await fetch(`${YT_API_URL}/comments?part=snippet`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      snippet: {
        parentId,
        textOriginal: text
      }
    })
  });
}

// YouTube menggunakan push notifications via PubSubHubbub
export async function subscribeYouTubeWebhook(
  channelId: string,
  callbackUrl: string
): Promise<void> {
  await fetch("https://pubsubhubbub.appspot.com/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      "hub.callback": callbackUrl,
      "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`,
      "hub.verify": "async",
      "hub.mode": "subscribe"
    })
  });
}
```

***

## 10. Tech Stack Lengkap

### 10.1 Stack Rekomendasi

| Layer | Teknologi | Justifikasi |
|---|---|---|
| **Frontend** | Next.js 15 + TypeScript | App Router, Server Actions, optimal untuk SSR + client components |
| **UI Components** | shadcn/ui + TailwindCSS | Beautiful, accessible, fast to develop |
| **State Management** | Zustand + React Query | Ringan, efisien untuk real-time data |
| **Backend-as-a-Service** | Supabase | PostgreSQL + Auth + Realtime + Edge Functions + Storage[^9] |
| **AI Engine** | Gemma 4 via Google AI Studio | Free, powerful, 140+ bahasa, function calling[^4] |
| **AI SDK** | @google/generative-ai | Official SDK untuk Gemini API |
| **Real-time** | Supabase Realtime | WebSocket-based, live inbox updates[^24] |
| **Job Queue** | Supabase pg_cron | Built-in cron untuk TikTok polling |
| **Rate Limiting** | p-queue (npm) | Queue AI requests dalam batas rate limit |
| **Auth** | Supabase Auth + OAuth 2.0 | Social login untuk connect akun sosial media |
| **Storage** | Supabase Storage | Media files, post attachments |
| **Deployment** | Vercel (frontend) + Supabase Cloud | Zero-config deployment |
| **Monitoring** | Supabase Dashboard + Sentry | Error tracking & performance |

### 10.2 Struktur Proyek

```
enhanced-repliz/
├── app/                          # Next.js App Router
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── callback/page.tsx    # OAuth callback
│   ├── (dashboard)/
│   │   ├── inbox/page.tsx       # Unified inbox (real-time)
│   │   ├── analytics/page.tsx   # Analytics dashboard
│   │   ├── rules/page.tsx       # Automation rules
│   │   ├── scheduling/page.tsx  # Content scheduler
│   │   └── settings/page.tsx    # Brand config, API keys
│   └── api/                     # Next.js API routes
│       └── social-connect/
│           └── route.ts         # OAuth flow untuk connect socmed
│
├── components/
│   ├── inbox/
│   │   ├── CommentCard.tsx      # Individual comment dengan AI badges
│   │   ├── UnifiedInbox.tsx     # Real-time inbox dengan Supabase
│   │   └── ReplyModal.tsx       # Modal untuk manual reply + AI suggestions
│   ├── analytics/
│   │   ├── SentimentChart.tsx   # Sentiment trend chart
│   │   ├── IntentBreakdown.tsx  # Intent distribution pie chart
│   │   └── ResponseMetrics.tsx
│   └── shared/
│       └── PlatformBadge.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts            # Browser client
│   │   └── server.ts            # Server client
│   └── gemma.ts                 # Gemma 4 client config
│
├── services/
│   ├── ai-analysis.service.ts   # Gemma 4 AI analysis
│   ├── meta-api.service.ts      # Instagram + Facebook API
│   ├── tiktok-api.service.ts    # TikTok API
│   ├── youtube-api.service.ts   # YouTube API
│   ├── crisis-detection.service.ts
│   └── batch-processor.service.ts
│
├── supabase/
│   ├── functions/
│   │   ├── webhook-meta/        # Meta webhook handler (Edge Function)
│   │   ├── webhook-youtube/     # YouTube webhook handler
│   │   ├── process-comment-ai/  # AI processing pipeline
│   │   └── poll-tiktok/        # TikTok polling job
│   └── migrations/
│       └── 001_initial_schema.sql
│
├── hooks/
│   ├── useRealTimeInbox.ts      # Supabase Realtime subscription
│   └── useCommentActions.ts
│
└── types/
    └── index.ts                  # TypeScript type definitions
```

***

## 11. Panduan Setup Step-by-Step

### Step 1: Inisialisasi Proyek

```bash
# Buat Next.js project
npx create-next-app@latest enhanced-repliz \
  --typescript --tailwind --app --src-dir=false

cd enhanced-repliz

# Install dependencies
npm install @supabase/supabase-js @supabase/ssr
npm install @google/generative-ai
npm install p-queue          # Rate limiting untuk AI requests
npm install date-fns         # Date utilities
npm install zustand          # State management
npm install @tanstack/react-query  # Server state

# UI Components
npx shadcn@latest init
npx shadcn@latest add button card badge textarea select tabs dialog
```

### Step 2: Setup Supabase Project

```bash
# Install Supabase CLI
npm install supabase --save-dev

# Login dan init
npx supabase login
npx supabase init
npx supabase link --project-ref YOUR_PROJECT_REF

# Push database schema
npx supabase db push

# Generate TypeScript types dari schema
npx supabase gen types typescript --local > types/database.types.ts
```

### Step 3: Konfigurasi Environment Variables

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # Hanya di server!

# Google AI Studio
GOOGLE_AI_STUDIO_API_KEY=your_gemma_api_key

# Meta (Instagram + Facebook)
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret
META_VERIFY_TOKEN=random_string_untuk_webhook_verify

# TikTok
TIKTOK_CLIENT_KEY=your_client_key
TIKTOK_CLIENT_SECRET=your_client_secret

# YouTube
YOUTUBE_CLIENT_ID=your_client_id
YOUTUBE_CLIENT_SECRET=your_client_secret

# App URL (untuk OAuth callbacks)
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### Step 4: Deploy Supabase Edge Functions

```bash
# Deploy semua edge functions
npx supabase functions deploy webhook-meta
npx supabase functions deploy webhook-youtube
npx supabase functions deploy process-comment-ai
npx supabase functions deploy poll-tiktok

# Set environment variables untuk Edge Functions
npx supabase secrets set \
  GOOGLE_AI_STUDIO_KEY=your_key \
  META_APP_SECRET=your_secret \
  META_VERIFY_TOKEN=your_token \
  SUPABASE_SERVICE_ROLE_KEY=your_key
```

### Step 5: Setup Webhooks di Platform

**Meta (Instagram + Facebook):**
1. Buka [developers.facebook.com](https://developers.facebook.com)
2. Buat App → Add Product "Webhooks"
3. Callback URL: `https://[project-ref].supabase.co/functions/v1/webhook-meta`
4. Verify Token: nilai dari `META_VERIFY_TOKEN`
5. Subscribe fields: `feed`, `messages`, `comments`[^19]

**YouTube:**
1. Subscribe via PubSubHubbub untuk setiap channel yang dihubungkan
2. Callback URL: `https://[project-ref].supabase.co/functions/v1/webhook-youtube`

**TikTok:**
1. TikTok tidak support real-time webhook untuk komentar — gunakan polling
2. Setup pg_cron di Supabase untuk jalankan `poll-tiktok` setiap 5 menit

### Step 6: Setup Real-time Inbox di Frontend

```typescript
// hooks/useRealTimeInbox.ts
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

export function useRealTimeInbox(socialAccountIds: string[]) {
  const [comments, setComments] = useState<Comment[]>([]);
  const supabase = createClient();
  
  useEffect(() => {
    // Subscribe ke Supabase Realtime untuk komentar baru/updated
    const channel = supabase
      .channel("inbox-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",  // INSERT, UPDATE, DELETE
          schema: "public",
          table: "comments",
          filter: `social_account_id=in.(${socialAccountIds.join(",")})`
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setComments(prev => [payload.new as Comment, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setComments(prev => prev.map(
              c => c.id === payload.new.id ? payload.new as Comment : c
            ));
          }
        }
      )
      .subscribe();
      
    return () => { supabase.removeChannel(channel); };
  }, [socialAccountIds]);
  
  return comments;
}
```

***

## 12. Kode Implementasi Lengkap

### 12.1 Unified Inbox Component (Real-time)

```tsx
// components/inbox/UnifiedInbox.tsx
"use client";

import { useRealTimeInbox } from "@/hooks/useRealTimeInbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SENTIMENT_COLORS = {
  positive: "bg-green-100 text-green-800",
  neutral: "bg-gray-100 text-gray-800",
  negative: "bg-red-100 text-red-800"
};

const PRIORITY_COLORS = {
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-gray-400"
};

const INTENT_LABELS: Record<string, string> = {
  purchase_intent: "🛒 Purchase Intent",
  complaint: "😤 Complaint",
  faq: "❓ FAQ",
  praise: "🙌 Praise",
  spam: "🚫 Spam",
  general: "💬 General"
};

export default function UnifiedInbox({ socialAccountIds }: { socialAccountIds: string[] }) {
  const comments = useRealTimeInbox(socialAccountIds);
  
  return (
    <div className="space-y-3">
      {comments.map(comment => (
        <div key={comment.id} className="bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <img src={comment.author_avatar} className="w-8 h-8 rounded-full" />
              <div>
                <span className="font-medium text-sm">{comment.author_display_name}</span>
                <span className="text-xs text-gray-500 ml-2">@{comment.author_username}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Platform badge */}
              <Badge variant="outline">{comment.platform}</Badge>
              
              {/* Priority indicator */}
              <div className={`w-2 h-2 rounded-full ${PRIORITY_COLORS[comment.priority_level]}`} />
              
              {/* Status */}
              <Badge variant={comment.status === "actioned" ? "default" : "secondary"}>
                {comment.status}
              </Badge>
            </div>
          </div>
          
          {/* Comment text */}
          <p className="text-gray-800 mb-3">{comment.comment_text}</p>
          
          {/* AI Analysis badges */}
          <div className="flex flex-wrap gap-2 mb-3">
            {comment.sentiment_label && (
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${SENTIMENT_COLORS[comment.sentiment_label]}`}>
                {comment.sentiment_label === "positive" ? "😊" : comment.sentiment_label === "negative" ? "😟" : "😐"} {comment.sentiment_label}
                {comment.sentiment_score !== null && ` (${comment.sentiment_score.toFixed(2)})`}
              </span>
            )}
            
            {comment.intent_detected && (
              <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800 font-medium">
                {INTENT_LABELS[comment.intent_detected] || comment.intent_detected}
              </span>
            )}
            
            {comment.language_detected && (
              <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                🌐 {comment.language_detected.toUpperCase()}
              </span>
            )}
          </div>
          
          {/* AI Reply (if actioned) */}
          {comment.reply_text && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
              <p className="text-xs text-blue-500 font-medium mb-1">
                {comment.reply_type === "ai_generated" ? "🤖 AI Reply" : "✍️ Manual Reply"}
              </p>
              <p className="text-sm text-blue-900">{comment.reply_text}</p>
            </div>
          )}
          
          {/* Action buttons (for pending comments) */}
          {comment.status === "pending" && (
            <div className="flex gap-2">
              <Button size="sm" variant="default">🤖 AI Reply</Button>
              <Button size="sm" variant="outline">✍️ Manual Reply</Button>
              <Button size="sm" variant="ghost">👍 Like</Button>
              <Button size="sm" variant="ghost" className="text-red-500">🗑️ Delete</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
```

### 12.2 AI Caption Generator (Bonus Feature)

```typescript
// services/caption-generator.service.ts
export async function generateCaption(
  prompt: string,
  brandConfig: BrandConfig,
  postType: "product" | "promo" | "story" | "educational",
  platforms: string[]
): Promise<{ caption: string; hashtags: string[] }> {
  
  const model = genAI.getGenerativeModel({
    model: "gemma-4-31b-it",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.8, // Lebih kreatif untuk content
      maxOutputTokens: 1024,
    }
  });
  
  const systemInstruction = `
Kamu adalah copywriter handal untuk ${brandConfig.brand_name}.
Brand voice: ${brandConfig.brand_voice}
Persona: ${brandConfig.persona}
  `;
  
  const captionPrompt = `
Buat caption ${postType} untuk sosial media (${platforms.join(', ')}).

Brief: "${prompt}"

Return JSON dengan format:
{
  "caption": "teks caption yang menarik dan sesuai brand voice",
  "hashtags": ["array", "hashtag", "relevan", "maksimal", "20"],
  "cta": "call-to-action yang sesuai",
  "best_time_to_post": "jam terbaik posting untuk engagement optimal"
}

Panduan:
- Caption harus engaging dan authentic, bukan copy-paste template
- Gunakan emoji yang relevan dan sesuai brand tone
- Sesuaikan panjang caption per platform (Instagram: 2200 char, TikTok: 150 char, LinkedIn: lebih panjang)
- Hashtag campuran: niche (spesifik) dan populer
  `;
  
  const chat = model.startChat({ systemInstruction });
  const result = await chat.sendMessage(captionPrompt);
  return JSON.parse(result.response.text());
}
```

***

## 13. Deployment & Infrastruktur

### 13.1 Deployment Architecture

```
USER → Vercel (Next.js)
              │
              ├── Supabase Cloud (PostgreSQL + Auth + Realtime + Edge Functions)
              │         │
              │         ├── webhook-meta (Meta webhooks)
              │         ├── webhook-youtube (YouTube webhooks)
              │         ├── process-comment-ai (Gemma 4 API calls)
              │         └── poll-tiktok (cron job)
              │
              └── Google AI Studio API (Gemma 4)
```

### 13.2 Biaya Operasional (Free Tier)

```
Vercel (free tier):
  - Bandwidth: 100GB/bulan
  - Serverless: 100GB-hrs
  - Custom domain: ✓
  Biaya: $0/bulan

Supabase (free tier):
  - 2 projects
  - 500MB database
  - 1GB bandwidth
  - 500K Edge Function invocations/bulan
  Biaya: $0/bulan

Google AI Studio (Gemma 4 free tier):
  - ~1,500 requests/hari
  - Gemma 4 31B model
  Biaya: $0/bulan (dalam quota)

TOTAL: $0/bulan untuk MVP scale
```

***

## 14. Perbandingan Fitur vs Repliz

| Fitur | Repliz | Enhanced Repliz (CommentAI) |
|---|---|---|
| **Auto-Reply** | ✅ Keyword-based template | ✅ AI contextual (Gemma 4) |
| **Spam Filter** | ✅ Keyword + AI basic | ✅ AI sentiment + intent analysis |
| **Auto-Like** | ✅ | ✅ Smart like (hanya positive) |
| **Unified Inbox** | ✅ | ✅ + priority queue + labels |
| **Content Scheduling** | ✅ Basic | ✅ + AI caption generator |
| **Sentiment Analysis** | ❌ | ✅ Score -1.0 to +1.0 per komentar |
| **Intent Detection** | ❌ | ✅ purchase/complaint/faq/praise/spam |
| **Priority Queue** | ❌ | ✅ High/Medium/Low priority |
| **Brand Voice AI** | ❌ | ✅ System prompt persona config |
| **Crisis Detection** | ❌ | ✅ Real-time alert + escalation |
| **Comment-to-DM** | ❌ | ✅ Keyword → auto DM |
| **Multilingual** | ❌ Manual setup | ✅ 140+ bahasa auto-detect |
| **Team Collaboration** | ❌ | ✅ Assign + roles + RLS |
| **Analytics Detail** | ⚠️ Basic | ✅ Sentiment trend, intent breakdown |
| **Lead Capture** | ❌ | ✅ Deteksi & log purchase intent |
| **A/B Testing Reply** | ❌ | 🔄 Roadmap |
| **Multimodal AI** | ❌ | ✅ Gemma 4 image/video understanding |
| **Self-hosted Option** | ❌ | ✅ Open source, bisa self-host |
| **Biaya** | Berbayar (subscription) | ✅ Gratis (self-build) |

***

## 15. Estimasi Biaya

### 15.1 Development Cost

| Item | Estimasi Waktu |
|---|---|
| Setup project + Supabase schema | 1-2 hari |
| Supabase Edge Functions (webhooks + AI) | 3-5 hari |
| Meta API integration + OAuth | 2-3 hari |
| YouTube API integration | 1-2 hari |
| TikTok API integration (polling) | 1-2 hari |
| Frontend: Unified Inbox + Real-time | 3-5 hari |
| Frontend: Analytics Dashboard | 2-3 hari |
| Frontend: Rules Engine UI | 2-3 hari |
| Brand Config + AI settings UI | 1-2 hari |
| Testing & debugging | 3-5 hari |
| **Total** | **~3-5 minggu** (developer solo) |

### 15.2 Operational Cost (bulanan)

| Service | Free Tier | Jika Scale |
|---|---|---|
| **Vercel** | $0 | $20/bulan (Pro) |
| **Supabase** | $0 | $25/bulan (Pro) |
| **Google AI Studio** | $0 (dalam quota) | $0-$10 (paid tier) |
| **Total MVP** | **$0/bulan** | ~$45-55/bulan |

Dibandingkan dengan berlangganan tools SaaS seperti:
- Repliz: berbayar (subscription aktif)
- Hootsuite: $99-$249/bulan
- Sprout Social: $249+/bulan

Self-build dengan stack ini bisa menghemat puluhan hingga ratusan dolar per bulan setelah proyek selesai dibangun.

***

## Roadmap Pengembangan

### Phase 1 — MVP (4-6 minggu)
- [ ] Supabase schema & RLS setup
- [ ] OAuth connect Instagram + Facebook (Meta Graph API)
- [ ] Meta webhook handler (Edge Function)
- [ ] Gemma 4 AI analysis pipeline
- [ ] Basic unified inbox (real-time)
- [ ] Auto-reply, auto-like, auto-delete
- [ ] Brand voice configuration

### Phase 2 — Enhanced Features (6-8 minggu)
- [ ] YouTube integration
- [ ] TikTok integration (polling)
- [ ] Sentiment analytics dashboard
- [ ] Crisis detection & alerts
- [ ] Comment-to-DM automation
- [ ] Content scheduler with AI caption

### Phase 3 — Advanced (8-12 minggu)
- [ ] Team collaboration (multi-user)
- [ ] A/B testing for replies
- [ ] Threads & LinkedIn integration
- [ ] Mobile app (React Native + Supabase)
- [ ] AI content repurposing (video → short clips)
- [ ] Advanced analytics (audience insights)

***

*Dokumen ini disusun berdasarkan riset mendalam dari: Google DeepMind Gemma 4 documentation, Google AI Studio, Supabase documentation, Meta Graph API documentation, TikTok API documentation, berbagai sumber teknis dan komunitas developer.*[^25][^24][^20][^22][^5][^12][^21][^18][^4][^19]

*Terakhir diperbarui: April 2026*

---

## References

1. [Repliz – Smart Comment Management for All Platforms | Ahmad Rosid](https://www.linkedin.com/posts/ahmadrosid_repliz-smart-comment-management-for-all-activity-7350328195658752000-t8y8) - Waktu pertama kali mulai konsisten bikin konten sambil tetap kerja, saya shock: Dalam 1 hari bisa da...

2. [Repliz - Features & Pricing (April 2026) - SaaSworthy](https://www.saasworthy.com/product/repliz) - Repliz features three primary capabilities: auto-reply to comments, auto-deletion of unwanted commen...

3. [Panduan Lengkap tentang Model AI Sumber Terbuka Google (2026)](https://www.cometapi.com/id/google-releases-gemma-4-open-source-model/) - Gemma 4 adalah keluarga model terbuka terbaru dari Google DeepMind, diluncurkan pada 31 Maret 2026 d...

4. [Gemma 4: Our most capable open models to date - Google Blog](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/) - Gemma 4: our most intelligent open models to date, purpose-built for advanced reasoning and agentic ...

5. [Gemma 4 model overview | Google AI for Developers](https://ai.google.dev/gemma/docs/core) - Gemma 4 models are available in 4 parameter sizes: E2B, E4B, 31B and 26B A4B. The models can be used...

6. [1500 FREE Gemma 4 31B requests per day in Gemini API - Reddit](https://www.reddit.com/r/Bard/comments/1sb1gmg/1500_free_gemma_4_31b_requests_per_day_in_gemini/) - RPM: Hit a 429 at request #17, so free-tier RPM is roughly ~16 RPM (for reference on my other accoun...

7. [Gemini API Key Free Limits 2026: What's Actually Free and Why ...](https://blog.laozhang.ai/en/posts/gemini-api-free-tier) - Gemini API keys are still free to create in 2026, but the usable free limit no longer lives on the k...

8. [How to use Gemma 4 with the Gemini API and Google AI Studio](https://www.linkedin.com/posts/harshkumar-vekariya_how-to-use-gemma-4-with-the-gemini-api-and-activity-7447323022606344192-8kle) - Google just made Gemma 4 easier to use via the Gemini API. Developers can now run Gemma 4 through th...

9. [Supabase vs Firebase 2026: Backend Comparison Guide](https://www.digitalapplied.com/blog/supabase-vs-firebase-2026-backend-comparison-guide) - Compare Supabase and Firebase for your next project. Authentication, real-time data, pricing, Postgr...

10. [Supabase vs Firebase in 2026: Which Backend Should You Choose?](https://dev.to/philip_mcclarence_2ef9475/supabase-vs-firebase-in-2026-which-backend-should-you-choose-4bfe) - The Backend-as-a-Service decision in 2026 comes down to two real contenders. One locks you into a pr...

11. [Supabase Edge Functions: When and How to Use Them in Production](https://pablodiazt.com/tech-stack/edge-functions-supabase) - Use Supabase Edge Functions when the operation is triggered by a webhook, runs on a schedule, needs ...

12. [Edge Functions | Supabase Docs](https://supabase.com/docs/guides/functions) - They can be used for listening to webhooks or integrating your Supabase project with third-parties l...

13. [Social Media Sentiment Analysis: Simple Guide + Best Tools](https://getthematic.com/insights/social-media-sentiment-analysis) - Social media sentiment analysis uses AI to determine whether posts, comments, and conversations expr...

14. [The Best Social Media Automation Tools for 2026 | Sprinklr](https://www.sprinklr.com/blog/social-media-automation-tools/) - It automatically performs sentiment analysis, categorizing mentions as positive, negative, or neutra...

15. [Comment to DM Automation API: Build Instagram Auto-DMs in Code](https://zernio.com/comment-to-dm) - Comment-to-DM automation works on Instagram and Facebook via Meta's Graph API. Both platforms use th...

16. [Every time you comment “link” on reels like this, a lot more happens ...](https://www.instagram.com/reel/DUyHujCk5Xu/) - The system checks what the user commented and maps it to the promised response (link, resource, mess...

17. [Gemma 4 - LM Studio](https://lmstudio.ai/models/gemma-4) - Gemma is a family of open models built by Google DeepMind. Gemma 4 models are multimodal, handling t...

18. [Enforcing Row Level Security in Supabase: A Deep Dive into ...](https://dev.to/blackie360/-enforcing-row-level-security-in-supabase-a-deep-dive-into-lockins-multi-tenant-architecture-4hd2) - RLS in Supabase provides a powerful tool for implementing multi-tenant security, but it requires car...

19. [Getting Started - Webhooks from Meta](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/) - This document explains how to set up a Webhook that will notify you whenever your app's Users publis...

20. [Webhooks from Meta - Meta for Developers](https://developers.facebook.com/docs/graph-api/webhooks/) - Webhooks allows you to receive real-time HTTP notifications of changes to specific objects in the Me...

21. [TikTok API for Absolute Beginners: A Practical Guide to Automation](https://zenn.dev/taku_sid/articles/20250430_tiktok_api?locale=en) - To use the TikTok API, you must first create a developer account and register an application. Steps ...

22. [TikTok Video Comments API Documentation](https://developers.tiktok.com/doc/research-api-specs-query-video-comments?enter_method=left_navigation) - This document provides comprehensive details about the TikTok Video Comments API, including request ...

23. [TikTok API: How to Scrape & Retrieve Comments Easily - Phyllo](https://www.getphyllo.com/post/how-to-use-tiktok-api-to-get-comments) - This guide covers the three working approaches to TikTok comment scraping in 2025: TikTok's official...

24. [Realtime - Postgres changes | Supabase Features](https://supabase.com/features/realtime-postgres-changes) - Supabase's Realtime Postgres Changes feature allows you to listen to database changes in real-time u...

25. [How to Use Gemma 4 for Free on Google AI Studio (2026) | Blog](https://gemma4-ai.com/blog/google-ai-studio-guide) - One of the most powerful features of Google AI Studio is free API access. You can get an API key to ...

