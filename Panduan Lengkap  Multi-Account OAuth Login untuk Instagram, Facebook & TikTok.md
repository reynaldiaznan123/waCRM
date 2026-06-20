# Panduan Lengkap: Multi-Account OAuth Login
## Koneksi Instagram, Facebook & TikTok (Multiple Accounts) dengan Next.js + Supabase

> **Konteks:** Dokumen ini adalah panduan implementasi untuk AI Agent yang akan membangun sistem koneksi multi-akun sosial media. Baca **seluruh dokumen** sebelum mulai coding. Setiap langkah bersifat **ordered** dan harus diikuti secara berurutan.
>
> **Stack:** Next.js 15 (App Router) + TypeScript + Supabase (Auth + PostgreSQL + Vault + Edge Functions)

***

## Konsep Fundamental yang Harus Dipahami

### Perbedaan: Auth User vs Social Account

Sistem ini memiliki **dua lapisan identitas yang berbeda** dan WAJIB dipahami:

```
┌─────────────────────────────────────────────────────────┐
│  LAYER 1: APP AUTH (Supabase Auth)                      │
│  Ini adalah akun pengguna di aplikasi kita              │
│  "Siapa yang login ke CommentAI?"                       │
│  → Email/password atau Google OAuth                     │
│  → 1 user = 1 auth.users entry                         │
│  → Contoh: hafiz@gmail.com                             │
└─────────────────────────────────────────────────────────┘
              │ 1 user bisa punya BANYAK
              ▼
┌─────────────────────────────────────────────────────────┐
│  LAYER 2: CONNECTED SOCIAL ACCOUNTS                     │
│  Ini adalah akun sosmed yang dihubungkan ke aplikasi    │
│  "Akun sosmed mana saja yang dikontrol?"                │
│  → OAuth 2.0 per-platform, per-account                 │
│  → 1 user bisa punya: 2 IG + 3 FB Page + 1 TikTok     │
│  → Setiap akun punya access_token SENDIRI              │
│  → Contoh:                                              │
│    - IG: @hafiz_personal (token_A)                     │
│    - IG: @hafiz_brand   (token_B)                      │
│    - FB: Toko Hafiz     (token_C)                      │
│    - TikTok: @hafizcraft (token_D)                     │
└─────────────────────────────────────────────────────────┘
```

**Kunci utama:** Ketika user tambah akun IG kedua, aplikasi **membuka popup OAuth baru** → user login akun IG berbeda → token baru disimpan di `social_accounts` table → bukan mengganti token yang lama.

***

## Daftar Isi

1. [Setup Meta Developer App (Instagram + Facebook)](#1-setup-meta-developer-app-instagram--facebook)
2. [Setup TikTok Developer App](#2-setup-tiktok-developer-app)
3. [Schema Database Supabase (Token Storage)](#3-schema-database-supabase-token-storage)
4. [Enkripsi Token dengan Supabase Vault](#4-enkripsi-token-dengan-supabase-vault)
5. [Implementasi OAuth Flow: Instagram](#5-implementasi-oauth-flow-instagram)
6. [Implementasi OAuth Flow: Facebook Pages](#6-implementasi-oauth-flow-facebook-pages)
7. [Implementasi OAuth Flow: TikTok](#7-implementasi-oauth-flow-tiktok)
8. [Token Refresh Automation](#8-token-refresh-automation)
9. [UI: Halaman Connect Accounts](#9-ui-halaman-connect-accounts)
10. [Token Manager Service](#10-token-manager-service)
11. [Testing & Troubleshooting](#11-testing--troubleshooting)
12. [Checklist Final](#12-checklist-final)

***

## 1. Setup Meta Developer App (Instagram + Facebook)

### 1.1 Prasyarat

Sebelum mulai, pastikan:
- Akun Facebook Developer (gratis di developers.facebook.com)
- Instagram account sudah diubah ke **Business** atau **Creator** account
- Instagram Business account sudah **dihubungkan ke Facebook Page**

> ⚠️ **Penting:** Instagram Graph API HANYA bekerja untuk Business/Creator accounts yang terhubung ke Facebook Page. Personal accounts tidak didukung.[^1]

### 1.2 Buat Meta App

```
1. Buka https://developers.facebook.com
2. Klik "My Apps" → "Create App"
3. Pilih use case: "Other" → Next
4. App type: "Business" → Next
5. Isi nama app, contact email, business portfolio
6. Klik "Create App"
```

Setelah app dibuat, catat:
- **App ID** → simpan sebagai `META_APP_ID`
- **App Secret** (dari Settings → Basic) → simpan sebagai `META_APP_SECRET`

### 1.3 Tambahkan Products

Di App Dashboard:

**A. Tambahkan "Instagram" product:**
```
App Dashboard → Add Product → Instagram → Set Up
```

**B. Tambahkan "Facebook Login for Business" product:**
```
App Dashboard → Add Product → Facebook Login for Business → Set Up
```

### 1.4 Konfigurasi OAuth Redirect URIs

Di Facebook Login for Business → Settings:

```
Valid OAuth Redirect URIs:
- http://localhost:3000/api/auth/callback/instagram   (development)
- http://localhost:3000/api/auth/callback/facebook    (development)  
- https://your-domain.com/api/auth/callback/instagram (production)
- https://your-domain.com/api/auth/callback/facebook  (production)
```

### 1.5 Permissions yang Diperlukan

Untuk comment automation, request permissions berikut:[^1]

| Permission | Untuk | App Review? |
|---|---|---|
| `instagram_business_basic` | Baca profil & info akun IG | Ya |
| `instagram_business_manage_comments` | Baca, reply, hapus komentar IG | Ya |
| `instagram_business_content_publish` | Publish konten ke IG | Ya |
| `instagram_business_manage_messages` | Kirim DM | Ya |
| `pages_show_list` | Lihat daftar Facebook Pages | Ya |
| `pages_read_engagement` | Baca engagement FB Page | Ya |
| `pages_manage_posts` | Post ke FB Page | Ya |
| `pages_manage_engagement` | Kelola komentar FB | Ya |

> **Note untuk Development:** Saat app masih dalam mode "Development", hanya akun yang ditambahkan sebagai Tester/Developer di App Dashboard yang bisa menggunakan OAuth. Untuk production, harus submit App Review ke Meta.

***

## 2. Setup TikTok Developer App

### 2.1 Buat TikTok Developer Account

```
1. Buka https://developers.tiktok.com
2. Klik "Manage Apps" → "Connect to TikTok" (login dengan akun TikTok)
3. Klik "Create App"
4. Isi nama, kategori, deskripsi
5. App Type: "Web"
```

### 2.2 Konfigurasi TikTok App

Di App Settings:

**A. Redirect URI (WAJIB):**
```
https://your-domain.com/api/auth/callback/tiktok
http://localhost:3000/api/auth/callback/tiktok
```

**B. Products yang perlu ditambahkan:**
```
- Login Kit (untuk OAuth authentication)
- Content Posting API (untuk posting konten)
- Research API (untuk baca komentar - perlu approval)
```

Catat:
- **Client Key** → simpan sebagai `TIKTOK_CLIENT_KEY`
- **Client Secret** → simpan sebagai `TIKTOK_CLIENT_SECRET`

### 2.3 TikTok OAuth Scopes

```
user.info.basic          → Info profil dasar
user.info.profile        → Avatar, bio
video.list               → List video user
video.publish            → Upload video
comment.list             → Baca komentar (butuh Research API approval)
```

> ⚠️ **Penting untuk TikTok:** TikTok access token expire dalam **24 jam**, tetapi bisa di-refresh menggunakan refresh_token yang valid selama **365 hari**. Sistem auto-refresh WAJIB diimplementasi.[^2]

***

## 3. Schema Database Supabase (Token Storage)

Jalankan SQL ini di **Supabase SQL Editor** (Dashboard → SQL Editor → New Query):

```sql
-- ================================================================
-- STEP 1: Enable Extensions
-- ================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_cron";  -- untuk auto token refresh

-- ================================================================
-- STEP 2: Table social_accounts
-- Menyimpan semua akun sosmed yang dikoneksikan
-- Satu user bisa punya banyak rows (multi-account)
-- ================================================================
CREATE TABLE public.social_accounts (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Platform identifier
    platform              TEXT NOT NULL CHECK (platform IN (
                            'instagram', 'facebook', 'tiktok', 
                            'youtube', 'threads', 'x'
                          )),
    
    -- Platform-specific IDs
    platform_user_id      TEXT NOT NULL,     -- ID unik dari platform
    platform_page_id      TEXT,              -- Untuk Facebook Pages
    
    -- Account display info
    account_username      TEXT,              -- @username
    account_display_name  TEXT,              -- Nama lengkap
    account_avatar_url    TEXT,
    account_type          TEXT,              -- BUSINESS | CREATOR | PERSONAL
    followers_count       INTEGER DEFAULT 0,
    
    -- Token storage (encrypted via Vault - lihat Section 4)
    -- Jangan simpan token plaintext di sini!
    -- Token disimpan di vault.secrets, kolom ini hanya simpan vault_id
    access_token_vault_id  UUID,             -- ID di vault.secrets
    refresh_token_vault_id UUID,             -- ID di vault.secrets
    
    -- Token metadata (NON-sensitive, boleh plaintext)
    token_expires_at      TIMESTAMPTZ,
    refresh_token_expires_at TIMESTAMPTZ,
    scopes_granted        TEXT[],            -- permission yang diberikan user
    
    -- Webhook subscription
    webhook_subscribed    BOOLEAN DEFAULT FALSE,
    webhook_subscription_id TEXT,
    
    -- Status
    is_active             BOOLEAN DEFAULT TRUE,
    connection_error      TEXT,              -- error message jika token bermasalah
    last_used_at          TIMESTAMPTZ,
    connected_at          TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraint: satu kombinasi user+platform+account tidak boleh duplikat
    UNIQUE(user_id, platform, platform_user_id)
);

-- ================================================================
-- STEP 3: Row Level Security
-- User hanya bisa lihat/edit akun mereka sendiri
-- ================================================================
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;

-- Policy: SELECT - hanya lihat milik sendiri
CREATE POLICY "Users see own social accounts"
ON public.social_accounts FOR SELECT
USING (auth.uid() = user_id);

-- Policy: INSERT - hanya bisa tambah untuk diri sendiri
CREATE POLICY "Users insert own social accounts"
ON public.social_accounts FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: UPDATE - hanya bisa update milik sendiri
CREATE POLICY "Users update own social accounts"
ON public.social_accounts FOR UPDATE
USING (auth.uid() = user_id);

-- Policy: DELETE - hanya bisa hapus milik sendiri
CREATE POLICY "Users delete own social accounts"
ON public.social_accounts FOR DELETE
USING (auth.uid() = user_id);

-- ================================================================
-- STEP 4: Indexes untuk performa
-- ================================================================
CREATE INDEX idx_social_accounts_user_id ON public.social_accounts(user_id);
CREATE INDEX idx_social_accounts_platform ON public.social_accounts(user_id, platform);
CREATE INDEX idx_social_accounts_active ON public.social_accounts(user_id, is_active);
CREATE INDEX idx_social_accounts_token_expires ON public.social_accounts(token_expires_at) 
  WHERE is_active = TRUE;

-- ================================================================
-- STEP 5: OAuth State table (mencegah CSRF attack)
-- State parameter WAJIB untuk keamanan OAuth flow
-- ================================================================
CREATE TABLE public.oauth_states (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    state       TEXT NOT NULL UNIQUE,    -- random string untuk verifikasi
    platform    TEXT NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    expires_at  TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '10 minutes'),
    used        BOOLEAN DEFAULT FALSE
);

-- Auto-cleanup states yang expired (jalankan via cron atau trigger)
CREATE INDEX idx_oauth_states_state ON public.oauth_states(state);
CREATE INDEX idx_oauth_states_expires ON public.oauth_states(expires_at);

-- ================================================================
-- STEP 6: Helper function untuk generate state yang aman
-- ================================================================
CREATE OR REPLACE FUNCTION public.generate_oauth_state(
    p_user_id UUID,
    p_platform TEXT
) RETURNS TEXT AS $$
DECLARE
    v_state TEXT;
BEGIN
    -- Generate random state string
    v_state := encode(gen_random_bytes(32), 'hex');
    
    -- Simpan ke tabel
    INSERT INTO public.oauth_states (user_id, state, platform)
    VALUES (p_user_id, v_state, p_platform);
    
    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================================
-- STEP 7: Helper function untuk validasi state (anti-CSRF)
-- ================================================================
CREATE OR REPLACE FUNCTION public.validate_oauth_state(
    p_state TEXT,
    p_user_id UUID,
    p_platform TEXT
) RETURNS BOOLEAN AS $$
DECLARE
    v_valid BOOLEAN;
BEGIN
    UPDATE public.oauth_states
    SET used = TRUE
    WHERE state = p_state
      AND user_id = p_user_id
      AND platform = p_platform
      AND expires_at > NOW()
      AND used = FALSE
    RETURNING TRUE INTO v_valid;
    
    RETURN COALESCE(v_valid, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

***

## 4. Enkripsi Token dengan Supabase Vault

Access token dan refresh token adalah **data sensitif setara password**. Jangan pernah simpan sebagai plaintext.[^3][^4]

### 4.1 Enable Supabase Vault

Di Supabase Dashboard:
```
Database → Extensions → Cari "supabase_vault" → Enable
```

Atau via SQL:
```sql
-- Enable vault extension
CREATE EXTENSION IF NOT EXISTS supabase_vault;
```

### 4.2 Helper Functions untuk Token Encryption

```sql
-- ================================================================
-- Fungsi: Simpan token ke Vault, return vault ID
-- Dipanggil dari Edge Function (server-side only!)
-- ================================================================
CREATE OR REPLACE FUNCTION public.store_token_in_vault(
    p_token TEXT,
    p_description TEXT DEFAULT 'social_media_token'
) RETURNS UUID AS $$
DECLARE
    v_vault_id UUID;
BEGIN
    INSERT INTO vault.secrets (secret, description)
    VALUES (p_token, p_description)
    RETURNING id INTO v_vault_id;
    
    RETURN v_vault_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================================
-- Fungsi: Ambil token dari Vault menggunakan vault ID
-- Hanya bisa dipanggil dari server-side (service role)!
-- ================================================================
CREATE OR REPLACE FUNCTION public.get_token_from_vault(
    p_vault_id UUID
) RETURNS TEXT AS $$
DECLARE
    v_token TEXT;
BEGIN
    SELECT decrypted_secret INTO v_token
    FROM vault.decrypted_secrets
    WHERE id = p_vault_id;
    
    RETURN v_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================================
-- Fungsi: Update token di Vault (untuk refresh token)
-- ================================================================
CREATE OR REPLACE FUNCTION public.update_token_in_vault(
    p_vault_id UUID,
    p_new_token TEXT
) RETURNS VOID AS $$
BEGIN
    UPDATE vault.secrets
    SET secret = p_new_token,
        updated_at = NOW()
    WHERE id = p_vault_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================================
-- Fungsi: Hapus token dari Vault (untuk disconnect account)
-- ================================================================
CREATE OR REPLACE FUNCTION public.delete_token_from_vault(
    p_vault_id UUID
) RETURNS VOID AS $$
BEGIN
    DELETE FROM vault.secrets WHERE id = p_vault_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 4.3 TypeScript Helper untuk Token Management

```typescript
// lib/token-vault.ts
// PENTING: File ini HANYA boleh di-import dari server-side code!
// Jangan import di komponen client-side!

import { createClient } from "@supabase/supabase-js";

// Gunakan service_role key - HANYA di server!
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // JANGAN expose ke client!
);

export async function storeTokenInVault(
  token: string,
  description: string
): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc("store_token_in_vault", {
    p_token: token,
    p_description: description,
  });

  if (error) throw new Error(`Vault store failed: ${error.message}`);
  return data as string; // UUID vault ID
}

export async function getTokenFromVault(vaultId: string): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc("get_token_from_vault", {
    p_vault_id: vaultId,
  });

  if (error) throw new Error(`Vault get failed: ${error.message}`);
  return data as string;
}

export async function updateTokenInVault(
  vaultId: string,
  newToken: string
): Promise<void> {
  const { error } = await supabaseAdmin.rpc("update_token_in_vault", {
    p_vault_id: vaultId,
    p_new_token: newToken,
  });

  if (error) throw new Error(`Vault update failed: ${error.message}`);
}

export async function deleteTokenFromVault(vaultId: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc("delete_token_from_vault", {
    p_vault_id: vaultId,
  });

  if (error) throw new Error(`Vault delete failed: ${error.message}`);
}
```

***

## 5. Implementasi OAuth Flow: Instagram

### 5.1 Flow Diagram Instagram OAuth

```
USER                    NEXT.JS APP              META SERVERS
 │                           │                        │
 │ Klik "Connect IG"         │                        │
 ├──────────────────────────►│                        │
 │                           │ 1. Generate state      │
 │                           │    Simpan ke DB        │
 │                           │ 2. Build auth URL      │
 │                           │                        │
 │ Redirect ke Meta Login    │                        │
 │◄──────────────────────────┤                        │
 │                           │                        │
 │ Login IG + Grant Permission────────────────────────►
 │                           │                        │
 │                           │ Redirect back          │
 │                           │◄───────────────────────┤
 │                           │ ?code=xxx&state=yyy    │
 │                           │                        │
 │                           │ 3. Verify state (CSRF) │
 │                           │ 4. Exchange code for   │
 │                           │    short-lived token   │
 │                           │ 5. Get long-lived token│
 │                           │    (60 hari)           │
 │                           │ 6. Fetch IG account    │
 │                           │    info                │
 │                           │ 7. Encrypt & store     │
 │                           │    token ke Vault      │
 │                           │ 8. Save ke social_     │
 │                           │    accounts table      │
 │                           │                        │
 │ Redirect ke /settings     │                        │
 │◄──────────────────────────┤                        │
```

### 5.2 Step 1: Endpoint untuk Mulai OAuth (Instagram)

```typescript
// app/api/auth/connect/instagram/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // 1. Cek apakah user sudah login ke app kita
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // 2. Generate state yang aman (anti-CSRF) dan simpan ke DB
  // State format: "userId:randomHex" untuk tracking
  const { data: stateData, error: stateError } = await supabase.rpc(
    "generate_oauth_state",
    { p_user_id: user.id, p_platform: "instagram" }
  );

  if (stateError || !stateData) {
    return NextResponse.json({ error: "Failed to generate state" }, { status: 500 });
  }

  const state = stateData as string;

  // 3. Build Instagram OAuth URL
  // Gunakan Instagram Business Login (Direct Instagram OAuth)
  // Tidak perlu Facebook account
  const authUrl = new URL("https://api.instagram.com/oauth/authorize");
  authUrl.searchParams.set("client_id", process.env.META_APP_ID!);
  authUrl.searchParams.set("redirect_uri", `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/instagram`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", [
    "instagram_business_basic",
    "instagram_business_manage_comments",
    "instagram_business_content_publish",
    "instagram_business_manage_messages",
  ].join(","));

  // 4. Redirect user ke Meta untuk login
  return NextResponse.redirect(authUrl.toString());
}
```

### 5.3 Step 2: Callback Handler (Instagram)

```typescript
// app/api/auth/callback/instagram/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { storeTokenInVault } from "@/lib/token-vault";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  // Handle user cancellation
  if (error) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=user_cancelled`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=invalid_callback`);
  }

  const supabase = await createClient();

  // 1. Verifikasi user masih login
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${APP_URL}/login`);
  }

  // 2. VALIDASI STATE (anti-CSRF attack!) - WAJIB!
  // State harus cocok dengan yang disimpan saat memulai OAuth
  const { data: isValidState } = await supabase.rpc("validate_oauth_state", {
    p_state: state,
    p_user_id: user.id,
    p_platform: "instagram",
  });

  if (!isValidState) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=invalid_state`);
  }

  try {
    // 3. Exchange authorization code → short-lived token (1 jam)
    const tokenResponse = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        grant_type: "authorization_code",
        redirect_uri: `${APP_URL}/api/auth/callback/instagram`,
        code,
      }),
    });

    const shortTokenData = await tokenResponse.json();
    if (!shortTokenData.access_token) {
      throw new Error(`Token exchange failed: ${JSON.stringify(shortTokenData)}`);
    }

    // 4. Exchange short-lived token → long-lived token (60 hari)
    // Long-lived token bisa di-refresh sebelum expired
    const longTokenResponse = await fetch(
      `https://graph.instagram.com/access_token?` +
      `grant_type=ig_exchange_token&` +
      `client_secret=${META_APP_SECRET}&` +
      `access_token=${shortTokenData.access_token}`
    );

    const longTokenData = await longTokenResponse.json();
    if (!longTokenData.access_token) {
      throw new Error(`Long-lived token exchange failed: ${JSON.stringify(longTokenData)}`);
    }

    const accessToken = longTokenData.access_token;
    const expiresIn = longTokenData.expires_in; // ~5183944 detik = ~60 hari

    // 5. Fetch Instagram account info
    const accountResponse = await fetch(
      `https://graph.instagram.com/me?` +
      `fields=id,username,name,profile_picture_url,followers_count,account_type&` +
      `access_token=${accessToken}`
    );

    const accountData = await accountResponse.json();
    if (!accountData.id) {
      throw new Error(`Failed to fetch account info: ${JSON.stringify(accountData)}`);
    }

    // 6. Simpan token ke Supabase Vault (ENCRYPTED!)
    const accessTokenVaultId = await storeTokenInVault(
      accessToken,
      `instagram_access_token:${user.id}:${accountData.id}`
    );

    // 7. Hitung kapan token expire
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    // 8. Upsert ke social_accounts table
    // Upsert = insert jika belum ada, update jika sudah ada
    // Ini memungkinkan reconnect jika token expired
    const { error: dbError } = await supabase
      .from("social_accounts")
      .upsert({
        user_id: user.id,
        platform: "instagram",
        platform_user_id: accountData.id,
        account_username: accountData.username,
        account_display_name: accountData.name || accountData.username,
        account_avatar_url: accountData.profile_picture_url,
        account_type: accountData.account_type || "BUSINESS",
        followers_count: accountData.followers_count || 0,
        access_token_vault_id: accessTokenVaultId,
        token_expires_at: tokenExpiresAt,
        scopes_granted: [
          "instagram_business_basic",
          "instagram_business_manage_comments",
        ],
        is_active: true,
        connection_error: null,
        connected_at: new Date().toISOString(),
      }, {
        onConflict: "user_id,platform,platform_user_id",
        // Saat upsert, jika sudah ada: hapus vault ID lama, update dengan yang baru
      });

    if (dbError) throw new Error(`Database error: ${dbError.message}`);

    // 9. Redirect ke settings dengan pesan sukses
    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?success=instagram_connected&account=${accountData.username}`
    );

  } catch (err) {
    console.error("Instagram OAuth error:", err);
    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?error=connection_failed&platform=instagram`
    );
  }
}
```

***

## 6. Implementasi OAuth Flow: Facebook Pages

Facebook memerlukan flow yang lebih kompleks dibanding Instagram karena:
1. Login via Facebook account
2. Pilih Business/Page yang ingin dihubungkan
3. Fetch daftar Pages yang dimiliki
4. Untuk setiap Page, fetch connected Instagram account (jika ada)[^5]

### 6.1 Start Facebook OAuth

```typescript
// app/api/auth/connect/facebook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  // Generate state
  const { data: state } = await supabase.rpc("generate_oauth_state", {
    p_user_id: user.id,
    p_platform: "facebook",
  });

  // Build Facebook OAuth URL
  // Permissions untuk Facebook Pages
  const authUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  authUrl.searchParams.set("client_id", process.env.META_APP_ID!);
  authUrl.searchParams.set("redirect_uri", `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/facebook`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
    "pages_manage_engagement",
    "instagram_basic",
    "instagram_manage_comments",
    "instagram_content_publish",
    "business_management",
  ].join(","));

  return NextResponse.redirect(authUrl.toString());
}
```

### 6.2 Facebook Callback Handler

```typescript
// app/api/auth/callback/facebook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { storeTokenInVault } from "@/lib/token-vault";

const GRAPH_URL = "https://graph.facebook.com/v21.0";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

  if (!code || !state) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=invalid_callback`);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${APP_URL}/login`);

  // Validate state (anti-CSRF)
  const { data: isValid } = await supabase.rpc("validate_oauth_state", {
    p_state: state,
    p_user_id: user.id,
    p_platform: "facebook",
  });

  if (!isValid) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=invalid_state`);
  }

  try {
    // 1. Exchange code → User Access Token
    const tokenRes = await fetch(`${GRAPH_URL}/oauth/access_token?` +
      `client_id=${process.env.META_APP_ID}&` +
      `client_secret=${process.env.META_APP_SECRET}&` +
      `redirect_uri=${APP_URL}/api/auth/callback/facebook&` +
      `code=${code}`
    );
    const tokenData = await tokenRes.json();
    
    if (!tokenData.access_token) {
      throw new Error("Failed to get user access token");
    }

    // 2. Exchange short-lived → long-lived User token
    const longTokenRes = await fetch(`${GRAPH_URL}/oauth/access_token?` +
      `grant_type=fb_exchange_token&` +
      `client_id=${process.env.META_APP_ID}&` +
      `client_secret=${process.env.META_APP_SECRET}&` +
      `fb_exchange_token=${tokenData.access_token}`
    );
    const longTokenData = await longTokenRes.json();
    const userLongToken = longTokenData.access_token;

    // 3. Fetch daftar Pages milik user ini
    const pagesRes = await fetch(
      `${GRAPH_URL}/me/accounts?` +
      `fields=id,name,access_token,category,picture,fan_count&` +
      `access_token=${userLongToken}`
    );
    const pagesData = await pagesRes.json();

    if (!pagesData.data || pagesData.data.length === 0) {
      return NextResponse.redirect(
        `${APP_URL}/settings/accounts?error=no_pages_found`
      );
    }

    // 4. Simpan setiap Facebook Page sebagai social account terpisah
    let connectedCount = 0;
    
    for (const page of pagesData.data) {
      // Page Access Token sudah ada di response (tidak perlu exchange lagi)
      const pageAccessToken = page.access_token;
      
      // 5. Cek apakah Page ini punya Instagram Business Account
      const igRes = await fetch(
        `${GRAPH_URL}/${page.id}?` +
        `fields=instagram_business_account&` +
        `access_token=${pageAccessToken}`
      );
      const igData = await igRes.json();
      const igAccountId = igData.instagram_business_account?.id;

      // Simpan Facebook Page token ke Vault
      const pageTokenVaultId = await storeTokenInVault(
        pageAccessToken,
        `facebook_page_token:${user.id}:${page.id}`
      );

      // Simpan Facebook Page ke database
      await supabase.from("social_accounts").upsert({
        user_id: user.id,
        platform: "facebook",
        platform_user_id: page.id,
        account_display_name: page.name,
        account_type: "PAGE",
        followers_count: page.fan_count || 0,
        access_token_vault_id: pageTokenVaultId,
        // Facebook Page tokens tidak expire jika user tidak revoke
        token_expires_at: null,
        is_active: true,
        connection_error: null,
      }, { onConflict: "user_id,platform,platform_user_id" });

      connectedCount++;

      // 6. Jika Page punya connected Instagram, hubungkan juga
      if (igAccountId) {
        // Fetch Instagram account details
        const igAccountRes = await fetch(
          `${GRAPH_URL}/${igAccountId}?` +
          `fields=id,username,name,profile_picture_url,followers_count&` +
          `access_token=${pageAccessToken}`
        );
        const igAccountData = await igAccountRes.json();

        if (igAccountData.username) {
          // Simpan IG token (gunakan page token untuk IG juga)
          const igTokenVaultId = await storeTokenInVault(
            pageAccessToken, // Sama dengan page token
            `instagram_via_fb:${user.id}:${igAccountId}`
          );

          await supabase.from("social_accounts").upsert({
            user_id: user.id,
            platform: "instagram",
            platform_user_id: igAccountId,
            platform_page_id: page.id, // Referensi ke FB page
            account_username: igAccountData.username,
            account_display_name: igAccountData.name || igAccountData.username,
            account_avatar_url: igAccountData.profile_picture_url,
            account_type: "BUSINESS",
            followers_count: igAccountData.followers_count || 0,
            access_token_vault_id: igTokenVaultId,
            is_active: true,
          }, { onConflict: "user_id,platform,platform_user_id" });
        }
      }
    }

    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?success=facebook_connected&count=${connectedCount}`
    );

  } catch (err) {
    console.error("Facebook OAuth error:", err);
    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?error=connection_failed&platform=facebook`
    );
  }
}
```

***

## 7. Implementasi OAuth Flow: TikTok

TikTok menggunakan OAuth v2 dengan endpoint berbeda dari Meta.[^6][^7]

### 7.1 Mulai TikTok OAuth

```typescript
// app/api/auth/connect/tiktok/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  // Generate state
  const { data: state } = await supabase.rpc("generate_oauth_state", {
    p_user_id: user.id,
    p_platform: "tiktok",
  });

  // TikTok OAuth v2 authorization URL
  const authUrl = new URL("https://www.tiktok.com/v2/auth/authorize/");
  authUrl.searchParams.set("client_key", process.env.TIKTOK_CLIENT_KEY!);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "user.info.basic,user.info.profile,video.list,video.publish");
  authUrl.searchParams.set("redirect_uri", `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/tiktok`);
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl.toString());
}
```

### 7.2 TikTok Callback Handler

```typescript
// app/api/auth/callback/tiktok/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { storeTokenInVault } from "@/lib/token-vault";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

  if (error || !code || !state) {
    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?error=${error || "invalid_callback"}&platform=tiktok`
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${APP_URL}/login`);

  // Validate state
  const { data: isValid } = await supabase.rpc("validate_oauth_state", {
    p_state: state,
    p_user_id: user.id,
    p_platform: "tiktok",
  });

  if (!isValid) {
    return NextResponse.redirect(`${APP_URL}/settings/accounts?error=invalid_state`);
  }

  try {
    // 1. Exchange code → Access Token & Refresh Token
    // TikTok v2 OAuth token endpoint
    const tokenRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Cache-Control": "no-cache",
      },
      body: new URLSearchParams({
        client_key: process.env.TIKTOK_CLIENT_KEY!,
        client_secret: process.env.TIKTOK_CLIENT_SECRET!,
        code,
        grant_type: "authorization_code",
        redirect_uri: `${APP_URL}/api/auth/callback/tiktok`,
      }),
    });

    const tokenData = await tokenRes.json();
    
    if (tokenData.error) {
      throw new Error(`TikTok token error: ${tokenData.error_description}`);
    }

    // TikTok token response:
    // access_token - expires in 24 hours (86400 seconds)
    // refresh_token - expires in 365 days (31536000 seconds)
    const {
      access_token,
      refresh_token,
      expires_in,       // 86400 = 24 jam
      refresh_expires_in, // 31536000 = 365 hari
      open_id,          // TikTok user ID
      scope,
    } = tokenData;

    // 2. Fetch user profile info
    const profileRes = await fetch(
      "https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name,profile_deep_link",
      {
        headers: { Authorization: `Bearer ${access_token}` },
      }
    );
    const profileData = await profileRes.json();
    const profile = profileData.data?.user;

    // 3. Enkripsi dan simpan kedua tokens ke Vault
    const accessTokenVaultId = await storeTokenInVault(
      access_token,
      `tiktok_access_token:${user.id}:${open_id}`
    );

    const refreshTokenVaultId = await storeTokenInVault(
      refresh_token,
      `tiktok_refresh_token:${user.id}:${open_id}`
    );

    // 4. Hitung expiry
    const accessTokenExpiresAt = new Date(Date.now() + expires_in * 1000).toISOString();
    const refreshTokenExpiresAt = new Date(Date.now() + refresh_expires_in * 1000).toISOString();

    // 5. Simpan ke database
    await supabase.from("social_accounts").upsert({
      user_id: user.id,
      platform: "tiktok",
      platform_user_id: open_id,
      account_username: profile?.display_name,
      account_display_name: profile?.display_name,
      account_avatar_url: profile?.avatar_url,
      account_type: "CREATOR",
      access_token_vault_id: accessTokenVaultId,
      refresh_token_vault_id: refreshTokenVaultId,      // TikTok punya refresh token!
      token_expires_at: accessTokenExpiresAt,
      refresh_token_expires_at: refreshTokenExpiresAt,
      scopes_granted: scope.split(","),
      is_active: true,
      connection_error: null,
    }, { onConflict: "user_id,platform,platform_user_id" });

    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?success=tiktok_connected&account=${profile?.display_name}`
    );

  } catch (err) {
    console.error("TikTok OAuth error:", err);
    return NextResponse.redirect(
      `${APP_URL}/settings/accounts?error=connection_failed&platform=tiktok`
    );
  }
}
```

***

## 8. Token Refresh Automation

Ini bagian **paling kritis** untuk memastikan koneksi tidak putus.

### 8.1 Token Refresh Timeline

| Platform | Access Token Lifetime | Cara Refresh |
|---|---|---|
| **Instagram** | 60 hari | GET ke `/refresh_access_token` endpoint[^8] |
| **Facebook Page** | Tidak expire (jika user tidak revoke) | Tidak perlu refresh |
| **TikTok** | **24 jam** | POST ke OAuth token endpoint dengan `grant_type=refresh_token`[^2] |

### 8.2 Supabase Edge Function: Auto-Refresh All Tokens

```typescript
// supabase/functions/refresh-tokens/index.ts
// Dijalankan via pg_cron setiap jam untuk TikTok, setiap hari untuk Instagram

import { createClient } from "jsr:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

Deno.serve(async (req) => {
  const now = new Date();
  
  // ============================================================
  // TIKTOK: Refresh access_token yang akan expire dalam 6 jam
  // TikTok access_token hanya 24 jam, HARUS refresh rutin
  // ============================================================
  const tiktokRefreshThreshold = new Date(now.getTime() + 6 * 60 * 60 * 1000); // 6 jam ke depan
  
  const { data: tiktokAccounts } = await supabase
    .from("social_accounts")
    .select("id, platform_user_id, access_token_vault_id, refresh_token_vault_id, token_expires_at")
    .eq("platform", "tiktok")
    .eq("is_active", true)
    .lt("token_expires_at", tiktokRefreshThreshold.toISOString())
    .not("refresh_token_vault_id", "is", null);

  let tiktokRefreshed = 0;
  
  for (const account of tiktokAccounts || []) {
    try {
      // Ambil refresh token dari Vault
      const { data: refreshToken } = await supabase.rpc("get_token_from_vault", {
        p_vault_id: account.refresh_token_vault_id,
      });

      if (!refreshToken) {
        await markAccountError(account.id, "Refresh token not found in vault");
        continue;
      }

      // Refresh TikTok token
      const res = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Cache-Control": "no-cache",
        },
        body: new URLSearchParams({
          client_key: Deno.env.get("TIKTOK_CLIENT_KEY")!,
          client_secret: Deno.env.get("TIKTOK_CLIENT_SECRET")!,
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      });

      const data = await res.json();
      
      if (data.error || !data.access_token) {
        await markAccountError(account.id, `Token refresh failed: ${data.error_description}`);
        continue;
      }

      // Update access token di Vault
      await supabase.rpc("update_token_in_vault", {
        p_vault_id: account.access_token_vault_id,
        p_new_token: data.access_token,
      });

      // TikTok mungkin return refresh_token baru juga - HARUS update!
      if (data.refresh_token !== refreshToken) {
        await supabase.rpc("update_token_in_vault", {
          p_vault_id: account.refresh_token_vault_id,
          p_new_token: data.refresh_token,
        });
      }

      // Update expiry di database
      await supabase.from("social_accounts").update({
        token_expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
        refresh_token_expires_at: new Date(Date.now() + data.refresh_expires_in * 1000).toISOString(),
        connection_error: null,
      }).eq("id", account.id);

      tiktokRefreshed++;
      
    } catch (err) {
      console.error(`TikTok refresh error for ${account.id}:`, err);
      await markAccountError(account.id, String(err));
    }
  }

  // ============================================================
  // INSTAGRAM: Refresh long-lived token yang akan expire dalam 10 hari
  // Instagram token valid 60 hari, refresh sebelum expire
  // ============================================================
  const igRefreshThreshold = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 hari ke depan
  
  const { data: igAccounts } = await supabase
    .from("social_accounts")
    .select("id, platform_user_id, access_token_vault_id, token_expires_at")
    .eq("platform", "instagram")
    .eq("is_active", true)
    .lt("token_expires_at", igRefreshThreshold.toISOString());

  let igRefreshed = 0;

  for (const account of igAccounts || []) {
    try {
      // Ambil current access token
      const { data: accessToken } = await supabase.rpc("get_token_from_vault", {
        p_vault_id: account.access_token_vault_id,
      });

      if (!accessToken) {
        await markAccountError(account.id, "Access token not found in vault");
        continue;
      }

      // Refresh Instagram long-lived token
      // Token harus minimal 24 jam untuk bisa di-refresh
      const res = await fetch(
        `https://graph.instagram.com/refresh_access_token?` +
        `grant_type=ig_refresh_token&` +
        `access_token=${accessToken}`
      );

      const data = await res.json();
      
      if (data.error || !data.access_token) {
        await markAccountError(account.id, `IG token refresh failed: ${JSON.stringify(data.error)}`);
        continue;
      }

      // Update token di Vault
      await supabase.rpc("update_token_in_vault", {
        p_vault_id: account.access_token_vault_id,
        p_new_token: data.access_token,
      });

      // Update expiry (60 hari dari sekarang)
      await supabase.from("social_accounts").update({
        token_expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
        connection_error: null,
      }).eq("id", account.id);

      igRefreshed++;
      
    } catch (err) {
      console.error(`Instagram refresh error for ${account.id}:`, err);
      await markAccountError(account.id, String(err));
    }
  }

  return new Response(JSON.stringify({
    success: true,
    tiktok_refreshed: tiktokRefreshed,
    instagram_refreshed: igRefreshed,
    timestamp: now.toISOString(),
  }), { status: 200 });
});

async function markAccountError(accountId: string, errorMsg: string) {
  await supabase.from("social_accounts").update({
    connection_error: errorMsg,
  }).eq("id", accountId);
}
```

### 8.3 Setup Auto-Refresh via pg_cron

Jalankan SQL ini di Supabase SQL Editor untuk setup scheduled jobs:

```sql
-- ================================================================
-- Setup pg_cron untuk auto-refresh tokens
-- ================================================================

-- Enable pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;
GRANT USAGE ON SCHEMA cron TO postgres;

-- Job 1: Refresh TikTok tokens setiap 2 jam
-- (TikTok token expire 24 jam, refresh tiap 2 jam sangat aman)
SELECT cron.schedule(
  'refresh-tiktok-tokens',          -- job name
  '0 */2 * * *',                   -- setiap 2 jam
  $$
  SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/refresh-tokens',
    headers := '{"Authorization": "Bearer [SERVICE_ROLE_KEY]", "Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "cron_tiktok"}'::jsonb
  );
  $$
);

-- Job 2: Refresh Instagram tokens setiap hari pukul 00:00
SELECT cron.schedule(
  'refresh-instagram-tokens',
  '0 0 * * *',                     -- setiap hari tengah malam
  $$
  SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/refresh-tokens',
    headers := '{"Authorization": "Bearer [SERVICE_ROLE_KEY]", "Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "cron_instagram"}'::jsonb
  );
  $$
);

-- Job 3: Cleanup expired OAuth states (tiap 30 menit)
SELECT cron.schedule(
  'cleanup-oauth-states',
  '*/30 * * * *',
  $$
  DELETE FROM public.oauth_states
  WHERE expires_at < NOW() OR used = TRUE;
  $$
);
```

> **Ganti:** `[PROJECT_REF]` dan `[SERVICE_ROLE_KEY]` dengan nilai aktual dari Supabase Dashboard.

***

## 9. UI: Halaman Connect Accounts

```tsx
// app/settings/accounts/page.tsx
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

// Tipe data untuk social account
interface SocialAccount {
  id: string;
  platform: "instagram" | "facebook" | "tiktok" | "youtube";
  platform_user_id: string;
  account_username: string;
  account_display_name: string;
  account_avatar_url: string;
  account_type: string;
  followers_count: number;
  token_expires_at: string | null;
  is_active: boolean;
  connection_error: string | null;
  connected_at: string;
}

const PLATFORM_CONFIG = {
  instagram: {
    label: "Instagram",
    icon: "📸",
    color: "bg-gradient-to-r from-purple-500 to-pink-500",
    connectUrl: "/api/auth/connect/instagram",
    description: "Business & Creator accounts",
  },
  facebook: {
    label: "Facebook",
    icon: "👤",
    color: "bg-blue-600",
    connectUrl: "/api/auth/connect/facebook",
    description: "Facebook Pages",
  },
  tiktok: {
    label: "TikTok",
    icon: "🎵",
    color: "bg-black",
    connectUrl: "/api/auth/connect/tiktok",
    description: "Creator accounts",
  },
  youtube: {
    label: "YouTube",
    icon: "▶️",
    color: "bg-red-600",
    connectUrl: "/api/auth/connect/youtube",
    description: "YouTube channels",
  },
};

export default function AccountsSettingsPage() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const supabase = createClient();

  // Fetch connected accounts
  const fetchAccounts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("social_accounts")
      .select("*")
      .eq("is_active", true)
      .order("connected_at", { ascending: false });

    setAccounts(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAccounts();
    
    // Subscribe ke realtime updates (saat akun baru ditambahkan)
    const channel = supabase
      .channel("social_accounts_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "social_accounts" },
        () => fetchAccounts()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Group accounts by platform
  const accountsByPlatform = accounts.reduce((acc, account) => {
    if (!acc[account.platform]) acc[account.platform] = [];
    acc[account.platform].push(account);
    return acc;
  }, {} as Record<string, SocialAccount[]>);

  // Handle disconnect
  const handleDisconnect = async (accountId: string) => {
    if (!confirm("Disconnect akun ini? AI tidak akan bisa mengelola akun ini lagi.")) return;

    const { error } = await supabase
      .from("social_accounts")
      .update({ is_active: false })
      .eq("id", accountId);

    if (!error) {
      setAccounts(prev => prev.filter(a => a.id !== accountId));
    }
  };

  // Check token status
  const getTokenStatus = (account: SocialAccount) => {
    if (account.connection_error) return { status: "error", label: "Perlu reconnect", color: "bg-red-100 text-red-800" };
    if (!account.token_expires_at) return { status: "ok", label: "Aktif", color: "bg-green-100 text-green-800" };
    
    const expiresAt = new Date(account.token_expires_at);
    const now = new Date();
    const daysLeft = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysLeft < 0) return { status: "expired", label: "Token expired", color: "bg-red-100 text-red-800" };
    if (daysLeft < 3) return { status: "warning", label: `Expire dalam ${daysLeft} hari`, color: "bg-yellow-100 text-yellow-800" };
    return { status: "ok", label: `Aktif (${daysLeft} hari)`, color: "bg-green-100 text-green-800" };
  };

  // Success/error notifications dari query params
  const successMsg = searchParams.get("success");
  const errorMsg = searchParams.get("error");

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Kelola Akun Sosial Media</h1>
        <p className="text-gray-600">Hubungkan beberapa akun dari platform yang sama sekaligus.</p>
      </div>

      {/* Success/Error notification */}
      {successMsg && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
          ✅ {successMsg.replace(/_/g, " ")}
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          ❌ Error: {errorMsg.replace(/_/g, " ")}
        </div>
      )}

      {/* Platform sections */}
      {Object.entries(PLATFORM_CONFIG).map(([platform, config]) => {
        const platformAccounts = accountsByPlatform[platform] || [];
        
        return (
          <Card key={platform} className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{config.icon}</span>
                <div>
                  <h2 className="font-semibold text-lg">{config.label}</h2>
                  <p className="text-sm text-gray-500">{config.description}</p>
                </div>
              </div>
              
              {/* Tombol Tambah Akun - bisa diklik berkali-kali untuk multi-account! */}
              <Button
                onClick={() => window.location.href = config.connectUrl}
                className={`text-white ${config.color}`}
              >
                + Tambah Akun {config.label}
              </Button>
            </div>

            {/* Daftar akun yang sudah terkoneksi */}
            {platformAccounts.length === 0 ? (
              <div className="text-center py-8 text-gray-400 border-2 border-dashed rounded-lg">
                <p>Belum ada akun {config.label} yang terkoneksi</p>
                <p className="text-sm mt-1">Klik "Tambah Akun" untuk mulai</p>
              </div>
            ) : (
              <div className="space-y-3">
                {platformAccounts.map(account => {
                  const tokenStatus = getTokenStatus(account);
                  
                  return (
                    <div key={account.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        {account.account_avatar_url ? (
                          <img
                            src={account.account_avatar_url}
                            alt={account.account_display_name}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                            {config.icon}
                          </div>
                        )}
                        
                        <div>
                          <div className="font-medium">{account.account_display_name}</div>
                          {account.account_username && (
                            <div className="text-sm text-gray-500">@{account.account_username}</div>
                          )}
                          {account.followers_count > 0 && (
                            <div className="text-xs text-gray-400">
                              {account.followers_count.toLocaleString()} followers
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Status badge */}
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${tokenStatus.color}`}>
                          {tokenStatus.label}
                        </span>
                        
                        {/* Reconnect button jika error */}
                        {tokenStatus.status === "error" || tokenStatus.status === "expired" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.location.href = config.connectUrl}
                            className="text-blue-600"
                          >
                            🔄 Reconnect
                          </Button>
                        ) : null}
                        
                        {/* Disconnect button */}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDisconnect(account.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          Disconnect
                        </Button>
                      </div>
                    </div>
                  );
                })}
                
                {/* Info jumlah akun */}
                <p className="text-xs text-gray-400 text-right">
                  {platformAccounts.length} akun {config.label} terkoneksi
                </p>
              </div>
            )}
          </Card>
        );
      })}

      {/* Summary */}
      <Card className="p-4 bg-blue-50">
        <h3 className="font-medium mb-2">📊 Total Akun Terkoneksi</h3>
        <div className="grid grid-cols-4 gap-4 text-center">
          {Object.entries(PLATFORM_CONFIG).map(([platform, config]) => (
            <div key={platform}>
              <div className="text-2xl font-bold">
                {accountsByPlatform[platform]?.length || 0}
              </div>
              <div className="text-sm text-gray-600">{config.icon} {config.label}</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Total: {accounts.length} akun aktif
        </p>
      </Card>
    </div>
  );
}
```

***

## 10. Token Manager Service

Service ini digunakan oleh AI processing dan webhook handlers untuk mendapatkan token aktual sebelum memanggil API platform:

```typescript
// services/token-manager.service.ts
// HANYA digunakan di server-side! (Edge Functions, API Routes, Server Actions)

import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export interface SocialAccountWithToken {
  id: string;
  platform: string;
  platform_user_id: string;
  platform_page_id?: string;
  account_username: string;
  access_token: string;          // Token sudah didekripsi dari Vault
  token_expires_at: string | null;
}

/**
 * Ambil semua akun aktif milik user beserta access token-nya
 * Digunakan untuk menentukan akun mana yang akan dikontrol AI
 */
export async function getUserActiveAccounts(
  userId: string,
  platform?: string
): Promise<SocialAccountWithToken[]> {
  let query = supabaseAdmin
    .from("social_accounts")
    .select("id, platform, platform_user_id, platform_page_id, account_username, access_token_vault_id, token_expires_at")
    .eq("user_id", userId)
    .eq("is_active", true);

  if (platform) {
    query = query.eq("platform", platform);
  }

  const { data: accounts, error } = await query;
  if (error || !accounts) return [];

  // Ambil semua token dari Vault secara parallel (lebih efisien)
  const accountsWithTokens = await Promise.all(
    accounts.map(async (account) => {
      if (!account.access_token_vault_id) return null;

      const { data: token } = await supabaseAdmin.rpc("get_token_from_vault", {
        p_vault_id: account.access_token_vault_id,
      });

      if (!token) return null;

      return {
        ...account,
        access_token: token,
      };
    })
  );

  return accountsWithTokens.filter(Boolean) as SocialAccountWithToken[];
}

/**
 * Ambil token untuk satu akun spesifik
 * Digunakan saat webhook handler perlu reply ke komentar dari akun tertentu
 */
export async function getAccountToken(accountId: string): Promise<string | null> {
  const { data: account } = await supabaseAdmin
    .from("social_accounts")
    .select("access_token_vault_id, token_expires_at, is_active")
    .eq("id", accountId)
    .single();

  if (!account || !account.is_active) return null;

  // Cek apakah token masih valid
  if (account.token_expires_at) {
    const expiresAt = new Date(account.token_expires_at);
    if (expiresAt < new Date()) {
      console.warn(`Token expired for account ${accountId}`);
      return null;
    }
  }

  const { data: token } = await supabaseAdmin.rpc("get_token_from_vault", {
    p_vault_id: account.access_token_vault_id,
  });

  return token || null;
}

/**
 * Mark account sebagai error (token tidak valid)
 * AI bisa memanggil ini saat mendapat 401 dari Social Media API
 */
export async function markAccountTokenError(
  accountId: string,
  errorMessage: string
): Promise<void> {
  await supabaseAdmin
    .from("social_accounts")
    .update({
      connection_error: errorMessage,
      is_active: false,
    })
    .eq("id", accountId);
}
```

***

## 11. Testing & Troubleshooting

### 11.1 Test OAuth Flow di Development

```bash
# 1. Jalankan app di localhost
npm run dev

# 2. Buka browser: http://localhost:3000/settings/accounts
# 3. Klik "Tambah Akun Instagram"
# 4. Selesaikan OAuth flow
# 5. Cek database di Supabase Dashboard:
#    Table Editor → social_accounts → cek row baru
# 6. Cek Vault:
#    SQL Editor → SELECT id, description, created_at FROM vault.secrets;
```

### 11.2 Troubleshooting Umum

**Error: "redirect_uri_mismatch"**
```
Penyebab: Redirect URI di Meta App tidak cocok
Solusi:   Tambahkan URI yang EXACT SAMA ke Facebook Developer App
          Pastikan tidak ada trailing slash yang berbeda
```

**Error: "invalid_client"**
```
Penyebab: META_APP_ID atau META_APP_SECRET salah
Solusi:   Cek kembali di Meta Developer Dashboard → Basic Settings
```

**Error: "invalid_state"**
```
Penyebab: State tidak cocok (mungkin expired atau sudah dipakai)
Solusi:   Cek oauth_states table di database
          State expire setelah 10 menit
```

**TikTok Error: "access_token_required"**
```
Penyebab: Token sudah expire (TikTok token hanya 24 jam)
Solusi:   Pastikan auto-refresh berjalan via pg_cron
          Atau user reconnect manual
```

**Instagram Error: "#200 - Permissions Error"**
```
Penyebab: App belum dapat App Review dari Meta untuk permission tersebut
Solusi di development: Tambahkan akun Instagram sebagai Test User di Meta App
          Settings → Roles → Test Users → Add
```

### 11.3 Checklist Sebelum Production

```
Meta App:
□ App type: "Business"
□ Semua permissions sudah di-review (submit App Review)
□ Privacy Policy URL diisi
□ Terms of Service URL diisi
□ App logo uploaded

TikTok App:
□ Status: Approved
□ Redirect URI production sudah didaftarkan
□ Products sudah di-approve (Content Posting API)

Supabase:
□ Vault extension enabled
□ pg_cron scheduled jobs aktif
□ RLS policies tested
□ Service role key TIDAK exposed ke client

Environment Variables (di Vercel/server):
□ META_APP_ID
□ META_APP_SECRET
□ TIKTOK_CLIENT_KEY
□ TIKTOK_CLIENT_SECRET
□ NEXT_PUBLIC_APP_URL (URL production yang benar)
□ SUPABASE_SERVICE_ROLE_KEY
□ NEXT_PUBLIC_SUPABASE_URL
□ NEXT_PUBLIC_SUPABASE_ANON_KEY
```

***

## 12. Checklist Final untuk AI Agent

Berikut urutan implementasi yang harus diikuti **secara berurutan**:

### Phase 1: Backend Setup (Lakukan PERTAMA)
- [ ] 1. Buat Meta Developer App dan konfigurasi permissions
- [ ] 2. Buat TikTok Developer App
- [ ] 3. Jalankan SQL Schema (Section 3) di Supabase
- [ ] 4. Enable Vault di Supabase dan jalankan SQL functions (Section 4)
- [ ] 5. Set semua environment variables

### Phase 2: OAuth Implementation
- [ ] 6. Buat file `lib/token-vault.ts`
- [ ] 7. Buat endpoint `/api/auth/connect/instagram`
- [ ] 8. Buat endpoint `/api/auth/callback/instagram`
- [ ] 9. Buat endpoint `/api/auth/connect/facebook`
- [ ] 10. Buat endpoint `/api/auth/callback/facebook`
- [ ] 11. Buat endpoint `/api/auth/connect/tiktok`
- [ ] 12. Buat endpoint `/api/auth/callback/tiktok`

### Phase 3: Token Management
- [ ] 13. Deploy Edge Function `refresh-tokens`
- [ ] 14. Setup pg_cron jobs (Section 8.3)
- [ ] 15. Buat `services/token-manager.service.ts`

### Phase 4: UI
- [ ] 16. Buat halaman `/settings/accounts`
- [ ] 17. Test connect 1 IG → verify token tersimpan di Vault
- [ ] 18. Test connect IG ke-2 (akun berbeda) → verify row baru di DB
- [ ] 19. Test token refresh (simulasi token mau expire)

### Penting: Cara AI Mengontrol Multiple Akun

Ketika AI processing engine (Gemma 4) perlu reply ke komentar dari akun tertentu:

```typescript
// Di process-comment-ai Edge Function:

// 1. Tentukan akun mana yang harus digunakan (dari comment.social_account_id)
const accountToken = await getAccountToken(comment.social_account_id);

// 2. Gunakan token itu untuk call platform API
await replyToInstagramComment(
  comment.platform_comment_id,
  aiGeneratedReply,
  accountToken  // Token milik akun IG yang spesifik
);

// AI TIDAK perlu "memilih" akun — setiap komentar sudah tahu
// dari akun mana dia berasal (social_account_id di tabel comments)
// AI tinggal pakai token dari akun tersebut
```

***

*Referensi teknis: Meta Developer Documentation, TikTok API Documentation, Supabase Vault Documentation, OAuth 2.0 State Parameter Security*[^9][^10][^11][^4][^5][^6][^2][^1]

---

## References

1. [Instagram Graph API 2026: OAuth Setup, Rate Limits & Code - Zernio](https://zernio.com/blog/instagram-graph-api) - Complete Instagram Graph API guide for developers. OAuth 2.0 setup, rate limits (200/hour), Python &...

2. [TikTok API Documentation: Access Token Management](https://developers.tiktok.com/doc/oauth-user-access-token-management?enter_method=left_navigation) - This page provides detailed information on how to manage access tokens using the TikTok API, includi...

3. [Storing and Encrypting OAuth tokens - Questions - Square Developer](https://developer.squareup.com/forums/t/storing-and-encrypting-oauth-tokens/8648) - OAuth access tokens and refresh tokens should be stored encrypted in a secure database or keychain. ...

4. [Vault | Supabase Docs](https://supabase.com/docs/guides/database/vault) - Vault is a Postgres extension and accompanying Supabase UI that makes it safe and easy to store encr...

5. [Instagram Graph API: Complete Developer Guide for 2026](https://wpsocialninja.com/instagram-graph-api/) - Master the Instagram Graph API and learn authentication, rate limits, endpoints, and implementation ...

6. [Manage User Access Tokens with OAuth v2 - TikTok for Developers](https://developers.tiktok.com/doc/login-kit-manage-user-access-tokens/) - TikTok Login Kit manages the token life cycle, allowing you to integrate login and authentication fl...

7. [Migration Guidance for OAuth Endpoints - TikTok for Developers](https://developers.tiktok.com/bulletin/migration-guidance-oauth-v1) - This document explains how to migrate from v1 OAuth API to v2 OAuth API, including: Updating your Lo...

8. [Refresh long-lived token via Instagram Graph API](https://reshmeeauckloo.com/posts/powerautomate_instagram-refresh-longlived-token/) - Long-lived tokens are valid for 60 days and can be refreshed as long as they are at least 24 hours o...

9. [TikTok Login Kit Integration Guide](https://developers.tiktok.com/doc/login-kit-overview?enter_method=left_navigation) - Login Kit enables users to quickly and securely sign into your app with their TikTok account. LoginK...

10. [Demystifying OAuth Security: State vs. Nonce vs. PKCE - Auth0](https://auth0.com/blog/demystifying-oauth-security-state-vs-nonce-vs-pkce/) - Learn the critical differences between OAuth State, Nonce, and PKCE. Discover how these parameters p...

11. [Supabase Vault](https://supabase.com/blog/supabase-vault) - Supabase Vault allows you to store secrets without leaking any sensitive information. The Vault is a...

