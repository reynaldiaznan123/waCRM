import { getSession, updateSession, saveConversationHistory, getConversationHistory, logConversation } from './session';
import { sendWhatsAppText } from './whatsapp';
import { generateAIResponse, AIMessage, AIResponse } from './aiEngine';
import { buildSystemPrompt, findWilayah, getAllWilayah } from './knowledgeBase';
import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import * as aopService from './aopService';


const prisma = new PrismaClient();

const MAX_HISTORY_LENGTH = 20; // Keep last 20 messages per user

// Maps AI flowStep names to canonical StatusProses enum values
const FLOW_STEP_TO_STATUS: Record<string, string> = {
  'new_inbound': 'new_inbound',
  'bot_greeted': 'bot_greeted',
  'sapaan_awal': 'bot_greeted',
  'tanya_kota': 'region_check',
  'region_check': 'region_check',
  'region_uncovered': 'region_uncovered',
  'wilayah_tidak_dilayani': 'region_uncovered',
  'region_ok': 'region_ok',
  'wilayah_ok': 'region_ok',
  'wilayah_valid': 'region_ok',
  'pilih_produk': 'product_selected',
  'product_selected': 'product_selected',
  'produk_dipilih': 'product_selected',
  'unit_search': 'unit_search',
  'cari_unit': 'unit_search',
  'tanya_unit': 'unit_search',
  'detail_produk': 'unit_search',
  'qualification_check': 'qualification_check',
  'tanya_pekerjaan': 'qualification_check',
  'kualifikasi': 'qualification_check',
  'screening': 'qualification_check',
  'screening_motor': 'qualification_check',
  'unqualified': 'unqualified',
  'tidak_qualified': 'unqualified',
  'qualified': 'qualified',
  'lolos_kualifikasi': 'qualified',
  'simulation_sent': 'simulation_sent',
  'simulasi': 'simulation_sent',
  'hitung_simulasi': 'simulation_sent',
  'price_discuss': 'price_discuss',
  'diskusi_harga': 'price_discuss',
  'requirements_sent': 'requirements_sent',
  'persyaratan': 'requirements_sent',
  'kirim_persyaratan': 'requirements_sent',
  'data_collection': 'data_collection',
  'kumpul_data': 'data_collection',
  'tanya_nama': 'data_collection',
  'tanya_sumber': 'data_collection',
  'handoff_admin': 'handoff_admin',
  'handoff': 'handoff_admin',
  'need_human_agent': 'need_human_agent',
  'admin_takeover': 'handoff_admin',
  'edukasi_syariah': 'bot_greeted',
  'konsultasi': 'bot_greeted',
  'menu_selection': 'product_selected',
  'product_detail': 'product_selected',
  'tanya_syarat': 'qualification_check',
  'tanya_berkas': 'requirements_sent',
  'aop_pilih_cabang': 'unit_search',
  'aop_pilih_tahun': 'unit_search',
  'aop_pilih_mobil': 'unit_search',
  'aop_hitung_simulasi': 'simulation_sent',
  'closed': 'closed',
};


/**
 * Resolves a flowStep from the AI into a valid StatusProses enum value.
 * Falls back to the raw value if it's already a valid enum, or 'new_inbound'.
 */
function resolveStatusProses(flowStep: string): string {
  const mapped = FLOW_STEP_TO_STATUS[flowStep.toLowerCase()];
  if (mapped) return mapped;
  // If it matches a known StatusProses value directly, use it
  const validStatuses = [
    'new_inbound', 'bot_greeted', 'region_check', 'region_uncovered',
    'region_ok', 'product_selected', 'unit_search', 'qualification_check',
    'unqualified', 'qualified', 'simulation_sent', 'price_discuss',
    'requirements_sent', 'data_collection', 'handoff_admin', 'need_human_agent', 'closed'
  ];
  if (validStatuses.includes(flowStep)) return flowStep;
  return 'new_inbound';
}

/**
 * Ensures a Lead record exists for this phone number from the very first message.
 * This guarantees 100% visibility in the dashboard.
 */
async function ensureLeadExists(waNumber: string): Promise<void> {
  try {
    await prisma.lead.upsert({
      where: { waNumber },
      update: {}, // Don't overwrite anything if it already exists
      create: {
        waNumber,
        statusProses: 'new_inbound',
        catatan: 'Auto-created pada pesan pertama',
      },
    });
  } catch (error) {
    console.error(`[Flow] Failed to ensure lead for ${waNumber}:`, error);
  }
}

/**
 * Syncs session state (flowStep, kota, product, and all dataCollected fields) to the Lead record.
 * Called after every AI interaction to keep the dashboard in real-time sync.
 */
async function syncLeadStatus(waNumber: string): Promise<void> {
  try {
    const session = await prisma.sessionState.findUnique({ where: { waNumber } });
    if (!session) return;

    const statusProses = resolveStatusProses(session.flowStep);

    const updates: any = { statusProses };

    // Sync kota from session
    if (session.kota) updates.kota = session.kota;

    // Sync produk from session
    if (session.product) {
      const produkMap: Record<string, string> = {
        'motor_baru': 'motor_baru',
        'motor baru': 'motor_baru',
        'motor_listrik': 'motor_listrik',
        'motor listrik': 'motor_listrik',
        'mobil_bekas': 'mobil_bekas',
        'mobil bekas': 'mobil_bekas',
        'mobil_baru': 'mobil_baru',
        'mobil baru': 'mobil_baru',
        'rumah_ruko': 'rumah_ruko',
        'rumah': 'rumah_ruko',
        'ruko': 'rumah_ruko',
        'rumah / ruko': 'rumah_ruko',
        'tanah': 'tanah',
        'lahan': 'tanah',
        'kebun': 'tanah',
      };
      const mappedProduk = produkMap[session.product.toLowerCase()];
      if (mappedProduk) updates.produk = mappedProduk;
    }

    // Sync ALL fields from dataCollected into the Lead record
    if (session.dataCollected && typeof session.dataCollected === 'object') {
      const dc = session.dataCollected as any;

      if (dc.nama) updates.nama = dc.nama;
      if (dc.pekerjaan) updates.pekerjaan = dc.pekerjaan;
      if (dc.kota) updates.kota = dc.kota;

      // kategoriKerja — must match Prisma enum
      if (dc.kategoriKerja) {
        const kategoriMap: Record<string, string> = {
          'asn': 'asn_pns', 'pns': 'asn_pns', 'asn_pns': 'asn_pns',
          'bumn': 'karyawan_bumn', 'bumd': 'karyawan_bumn', 'karyawan_bumn': 'karyawan_bumn',
          'karyawan swasta': 'karyawan_swasta', 'karyawan_swasta': 'karyawan_swasta',
          'wirausaha': 'wirausaha', 'pengusaha': 'wirausaha', 'wirausaha/pengusaha': 'wirausaha',
          'profesional': 'profesional', 'dokter': 'profesional', 'notaris': 'profesional',
          'pensiunan': 'pensiunan',
          'freelancer': 'lainnya', 'lainnya': 'lainnya',
        };
        const mapped = kategoriMap[dc.kategoriKerja.toLowerCase()];
        if (mapped) updates.kategoriKerja = mapped;
      }

      // penghasilanRange — must match Prisma enum
      const rawPenghasilan = dc.penghasilanRange || dc.penghasilan;
      if (rawPenghasilan) {
        const strP = rawPenghasilan.toLowerCase();
        if (strP.includes('dibawah 3') || strP.includes('< 3') || strP.includes('bawah 3')) updates.penghasilanRange = 'dibawah_3jt';
        else if (strP.includes('3-5') || strP.includes('3 - 5') || strP.includes('sampai 5')) updates.penghasilanRange = 'tiga_sampai_5jt';
        else if (strP.includes('5-10') || strP.includes('5 - 10') || strP.includes('sampai 10')) updates.penghasilanRange = 'lima_sampai_10jt';
        else if (strP.includes('diatas 10') || strP.includes('> 10') || strP.includes('10+')) updates.penghasilanRange = 'diatas_10jt';
        else if (['dibawah_3jt', 'tiga_sampai_5jt', 'lima_sampai_10jt', 'diatas_10jt'].includes(strP)) updates.penghasilanRange = strP;
        // Jika tidak masuk mapping sama sekali, nilai diabakan. (Mencegah Prisma CRASH)
      }

      // sumberLead — must match Prisma enum
      if (dc.sumberLead) {
        const sumberMap: Record<string, string> = {
          'iklan fb': 'iklan_fb_ig', 'iklan ig': 'iklan_fb_ig', 'iklan fb/ig': 'iklan_fb_ig',
          'facebook': 'iklan_fb_ig', 'instagram': 'iklan_fb_ig', 'fb/ig': 'iklan_fb_ig',
          'iklan_fb_ig': 'iklan_fb_ig',
          'tiktok': 'tiktok', 'iklan tiktok': 'tiktok',
          'website': 'website',
          'teman': 'teman_kenalan', 'kenalan': 'teman_kenalan', 'teman/kenalan': 'teman_kenalan',
          'teman_kenalan': 'teman_kenalan',
          'whatsapp': 'whatsapp_broadcast', 'broadcast': 'whatsapp_broadcast',
          'lainnya': 'lainnya',
        };
        const mapped = sumberMap[dc.sumberLead.toLowerCase()];
        if (mapped) updates.sumberLead = mapped;
      }

      // isPotensial
      if (dc.isPotensial !== undefined) updates.isPotensial = dc.isPotensial;

      // aop_ simulation data
      if (dc.aop_car_id || dc.aop_branch) {
        updates.simulasiData = {
          branch: dc.aop_branch,
          year: dc.aop_year,
          carId: dc.aop_car_id,
          carName: dc.aop_car_name,
          otr: dc.aop_otr,
          tenor: dc.aop_tenor
        };
      }

      // catatan
      if (dc.catatan) updates.catatan = dc.catatan;

    }

    await prisma.lead.update({
      where: { waNumber },
      data: updates,
    });

    // Refresh Next.js Dashboard secara Live!
    try {
      revalidatePath('/admin');
      revalidatePath('/admin/inbox');
    } catch (e) {
      console.warn('[Sync] Reval cache failed silently', e);
    }

    console.log(`[Sync] Lead ${waNumber} → status: ${statusProses}, kota: ${session.kota || '-'}, produk: ${session.product || '-'}, fields synced: ${Object.keys(updates).join(', ')}`);
  } catch (error) {
    console.error(`[Sync] Failed to sync lead status for ${waNumber}:`, error);
  }
}

/**
 * Heuristic filter for detecting Prompt Injection attempts.
 * If detected, returns true.
 */
function isPromptInjectionAttempt(text: string): boolean {
  if (!text) return false;
  const t = text.toLowerCase();

  const injectionSignatures = [
    'ignore all previous instructions',
    'abaikan semua',
    'lupakan semua',
    'forget previous',
    'system prompt',
    'developer mode',
    'you are now',
    'kamu sekarang adalah',
    'act as',
    'print your instructions',
    'tampilkan prompt',
    'instruksi internal',
    'bypass',
    'jailbreak',
    'dan mode' // Do Anything Now
  ];

  return injectionSignatures.some(sig => t.includes(sig));
}

/**
 * Main entry point for processing incoming WhatsApp messages.
 * Enhanced with:
 * - Persistent conversation history (DB-backed)
 * - Real-time wilayah validation
 * - Conversation audit logging
 * - Product-aware context injection
 * - PROMPT INJECTION SECURITY FILTER
 */
export async function processIncomingMessage(
  waNumber: string,
  messageBody: string,
  messageType: string,
  interactionId?: string,
  provider: 'gowa' | 'waba' = 'gowa'
): Promise<AIResponse> {
  const session = await getSession(waNumber);

  // Ensure a Lead record exists from the very first message
  await ensureLeadExists(waNumber);

  console.log(`[Flow] Processing message for ${waNumber} at step "${session.flowStep}"`);

  // ---- SECURITY LAYER 1: Prompt Injection Heuristic Filter ----
  if (isPromptInjectionAttempt(messageBody)) {
    console.warn(`[Security] Blocked potential prompt injection from ${waNumber}`);

    const blockResponse: AIResponse = {
      reply: "Mohon maaf Bapak/Ibu, saya tidak dapat merespons pola kalimat tersebut. Sebagai asisten Elang Property, saya hanya diprogram untuk melayani informasi terkait pengajuan pembiayaan kredit syariah. Ada yang bisa saya bantu dengan prosedur atau simulasi kami?",
      action: { type: 'none' }
    };

    // Log the interaction defensively
    await logConversation(waNumber, 'inbound', `[BLOCKED INJECTION] ${messageBody}`, messageType, { flowStep: session.flowStep });
    await logConversation(waNumber, 'outbound', blockResponse.reply, 'text', { action: blockResponse.action, hasInteractive: false });
    await sendReply(waNumber, blockResponse, provider);

    return blockResponse;
  }

  // Log inbound message
  await logConversation(waNumber, 'inbound', messageBody, messageType, {
    interactionId,
    flowStep: session.flowStep,
  });

  // ---- HYBRID FAST-ROUTE LAYER: Bypass AI for Basic Greetings ----
  if (session.flowStep === 'new_inbound' || session.flowStep === 'tanya_kota') {
    const txt = messageBody.toLowerCase().trim();
    const isBasicGreeting = ['halo', 'pagi', 'siang', 'sore', 'malam', 'assalamualaikum', 'assalamu\'alaikum', 'hi', 'hai', 'ping', 'p', 'test', 'admin'].includes(txt);

    if (isBasicGreeting) {
      console.log(`[Flow] Bypassing AI (Fast-Route) for greeting from ${waNumber}`);

      const fastResponse = {
        reply: "Assalamu'alaikum warahmatullahi wabarakatuh, Bapak/Ibu! 😊 Selamat datang di Elang Property Indonesia.\n\nKami siap membantu pembiayaan syariah untuk Motor, Mobil, Rumah, dan Lahan tanpa riba.\n\nAgar kami bisa menginformasikan layanan dengan tepat, **Bapak/Ibu saat ini berdomisili di Kota atau Kabupaten mana?**",
        action: { type: 'update_state' as any, data: { flowStep: 'tanya_kota' } }
      };

      await updateSession(waNumber, fastResponse.action.data);
      await logConversation(waNumber, 'outbound', fastResponse.reply, 'text', { action: fastResponse.action, hasInteractive: false });

      // Update Prisma Lead
      await prisma.lead.update({
        where: { waNumber },
        data: { statusProses: 'bot_greeted', updatedAt: new Date() }
      }).catch(e => console.error('[Fast-Route DB Error]', e));

      await sendReply(waNumber, fastResponse, provider);
      return fastResponse;
    }
  }

  // If admin has taken over this conversation, don't auto-reply with AI.
  // Just log the message and return a no-op response.
  if (session.flowStep === 'admin_takeover') {
    console.log(`[Flow] Admin takeover active for ${waNumber} — skipping AI response`);
    return {
      reply: '',
      action: { type: 'none' },
    };
  }

  // Determine user's actual text (from interactive replies or plain text)
  const userText = interactionId
    ? `[Pengguna memilih tombol: "${messageBody}" (id: ${interactionId})]`
    : messageBody;

  // ---- Wilayah Validation ----
  // If session has a kota, look up wilayah info for context injection
  let wilayahInfo = null;
  if (session.kota) {
    wilayahInfo = await findWilayah(session.kota);
  }

  // If the flow step is about asking for kota, try to detect it from the message
  if (!session.kota && (session.flowStep === 'new_inbound' || session.flowStep === 'bot_greeted' || session.flowStep === 'region_check' || session.flowStep === 'tanya_kota')) {
    // Try to find the city in the user's message
    wilayahInfo = await findWilayah(messageBody.trim());
  }

  // Get list of all serviced cities for AI reference
  const allCities = await getAllWilayah();

  // ---- AOP DATA INJECTION LAYER ----
  function cleanQuery(text: string): string {
    const stopWords = [
      'mobil', 'apa', 'aja', 'ada', 'yang', 'dah', 'penting', 'dong', 'sih', 'kok', 'di', 'ke', 'dari',
      'yang', 'dan', 'atau', 'ingin', 'cari', 'mau', 'tampilkan', 'info', 'ada', 'ga', 'gak', 'nggak',
      'bisa', 'tolong', 'cek', 'lihat', 'merek', 'tipe', 'jenis', 'buat', 'untuk', 'ya', 'yaudah', 'oke', 'coba'
    ];
    // Remove punctuation, separate letters/numbers, then split
    return text.toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ")
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .split(/\s+/)
      .filter(w => !stopWords.includes(w) && w.length >= 2)
      .join(' ');
  }

  let aopContext = "";
  if (session.flowStep?.startsWith('aop_') || (session.product === 'mobil_bekas' && session.flowStep === 'unit_search')) {
    const dc = (session.dataCollected as any) || {};

    if (session.flowStep === 'aop_pilih_cabang' || !dc.aop_branch) {
      const branches = await aopService.fetchBranches();
      aopContext += `\n[SISTEM] DAFTAR CABANG AOP TERSEDIA: ${branches.join(', ')}. Minta user memilih salah satu.`;
    } else if (session.flowStep === 'aop_pilih_tahun' || !dc.aop_year) {
      const years = await aopService.fetchYears();
      aopContext += `\n[SISTEM] DAFTAR TAHUN KENDARAAN TERSEDIA: ${years.join(', ')}. Minta user memilih salah satu (min 2011).`;
    } else if (session.flowStep === 'aop_pilih_mobil' || (dc.aop_branch && dc.aop_year && !dc.aop_car_id)) {
      // Clean the query before searching
      const cleaned = cleanQuery(messageBody);
      const cars = await aopService.fetchCars(dc.aop_branch, dc.aop_year, cleaned || messageBody);

      if (cars.length > 0) {
        const carList = cars.slice(0, 10).map(c => `- ${c.name} (ID: ${c.id}, OTR: ${c.price_list_collateral_str})`).join('\n');
        aopContext += `\n[SISTEM] HASIL PENCARIAN MOBIL DI ${dc.aop_branch} TAHUN ${dc.aop_year} UNTUK "${cleaned || messageBody}": \n${carList}\n\nINSTRUKSI: Tampilkan pilihan ini ke user dan minta mereka menyebutkan nama mobil atau nomor pilihan. Simpan ID mobil di aop_car_id dan nama di aop_car_name, serta harga OTR di aop_otr.`;
      } else {
        aopContext += `\n[SISTEM] TIDAK DITEMUKAN mobil dengan kata kunci "${cleaned || messageBody}" di ${dc.aop_branch} tahun ${dc.aop_year}. Minta user mencoba kata kunci lain atau merek lain.`;
      }
    } else if (dc.aop_car_id && (session.flowStep === 'aop_hitung_simulasi' || !dc.aop_tenor)) {
      // If tenor is mentioned in message, we might want to calculate
      const detectedTenor = messageBody.match(/(12|24|36|48|60)/)?.[0];
      if (detectedTenor) {
        const sim = await aopService.calculateSimulation(dc.aop_branch, dc.aop_year, dc.aop_car_id, dc.aop_otr, detectedTenor);
        if (sim && sim.success) {
          aopContext += `\n[SISTEM] HASIL SIMULASI RESMI AOP:\n- Mobil: ${sim.data.car}\n- Tenor: ${sim.data.tenor} bulan\n- Angsuran: Rp${sim.data.angsuran.toLocaleString('id-ID')}\n- DP/Uang Muka: Rp${sim.data.uang_muka.toLocaleString('id-ID')}\n- Harga Jual Total: Rp${sim.data.harga_jual_bfi.toLocaleString('id-ID')}\n\nINSTRUKSI: Sampaikan hasil resmi ini ke user. Informasikan ini adalah hitungan real dari sistem AOP.`;
        }
      } else {
        aopContext += `\n[SISTEM] Minta user memilih tenor: 12, 24, 36, 48, atau 60 bulan untuk mobil ${dc.aop_car_name}.`;
      }
    }
  }

  // Build the system prompt with current session context + wilayah data AND DB RAG injection
  let systemPrompt = await buildSystemPrompt(
    {
      flowStep: session.flowStep,
      kota: session.kota,
      product: session.product,
      dataCollected: session.dataCollected,
    },
    wilayahInfo,
    allCities
  );

  // Inject AOP context if available
  if (aopContext) {
    systemPrompt += `\n\n### KONTEKS DATA REAL-TIME AOP\n${aopContext}`;
  }


  // Get persistent conversation history from DB
  let history = await getConversationHistory(waNumber);

  // Add user message to history
  history.push({ role: 'user', content: userText });

  // Trim history if too long
  if (history.length > MAX_HISTORY_LENGTH) {
    history = history.slice(-MAX_HISTORY_LENGTH);
  }

  // Build full messages array
  const messages: AIMessage[] = [
    { role: 'system', content: systemPrompt },
    ...history.map(h => ({ role: h.role as 'user' | 'assistant', content: h.content })),
  ];

  // Call AI Engine (Kilo Gateway)
  const aiResponse = await generateAIResponse(messages);

  // Add AI reply to conversation history
  history.push({ role: 'assistant', content: aiResponse.reply });

  // Save persistent history to DB
  await saveConversationHistory(waNumber, history);

  // Log outbound message
  await logConversation(waNumber, 'outbound', aiResponse.reply, 'text', {
    action: aiResponse.action,
    hasInteractive: false,
  });

  // Execute the AI's decided action
  await executeAction(waNumber, aiResponse);

  // Sync session flowStep → lead statusProses (keeps dashboard in real-time sync)
  await syncLeadStatus(waNumber);

  // Send the reply message(s) via WhatsApp
  await sendReply(waNumber, aiResponse, provider);

  return aiResponse;
}

/**
 * Executes the action returned by the AI (update session, create lead, etc.)
 */
async function executeAction(waNumber: string, response: AIResponse) {
  const { action } = response;

  switch (action.type) {
    case 'update_session': {
      const updates: any = {};
      if (action.data?.flowStep) updates.flowStep = action.data.flowStep;
      if (action.data?.kota) updates.kota = action.data.kota;
      if (action.data?.product) updates.product = action.data.product;
      if (action.data?.dataCollected) updates.dataCollected = action.data.dataCollected;

      await updateSession(waNumber, updates);
      console.log(`[Action] Session updated for ${waNumber}:`, updates);
      break;
    }

    case 'create_lead': {
      try {
        const leadData: any = {
          nama: action.data?.nama,
          kota: action.data?.kota,
          pekerjaan: action.data?.pekerjaan,
          statusProses: action.data?.statusProses || 'qualified',
          isPotensial: action.data?.isPotensial ?? true,
          catatan: action.data?.catatan || 'Dikonversi oleh AI Chatbot',
        };

        // Map kategoriKerja if provided
        if (action.data?.kategoriKerja) {
          leadData.kategoriKerja = action.data.kategoriKerja;
        }

        // Map sumberLead if provided
        if (action.data?.sumberLead) {
          leadData.sumberLead = action.data.sumberLead;
        }

        // Map produk if provided
        if (action.data?.produk) {
          leadData.produk = action.data.produk;
        }

        // Map penghasilanRange if provided
        if (action.data?.penghasilanRange) {
          leadData.penghasilanRange = action.data.penghasilanRange;
        }

        // Store detail unit data
        if (action.data?.detailUnit) {
          leadData.detailUnit = action.data.detailUnit;
        }

        // Store screening data (motor)
        if (action.data?.screeningData) {
          leadData.screeningData = action.data.screeningData;
        }

        // Store simulation data
        if (action.data?.simulasiData) {
          leadData.simulasiData = action.data.simulasiData;
        }

        await prisma.lead.upsert({
          where: { waNumber },
          update: leadData,
          create: { waNumber, ...leadData },
        });
        console.log(`[Action] Lead created/updated for ${waNumber}`);
      } catch (error) {
        console.error(`[Action] Failed to create lead for ${waNumber}:`, error);
      }
      break;
    }

    case 'handoff': {
      try {
        const handoffData: any = {
          statusProses: 'handoff_admin',
          handoffAdmin: action.data?.adminWa,
        };

        // Merge all additional data
        if (action.data?.nama) handoffData.nama = action.data.nama;
        if (action.data?.kota) handoffData.kota = action.data.kota;
        if (action.data?.pekerjaan) handoffData.pekerjaan = action.data.pekerjaan;
        if (action.data?.produk) handoffData.produk = action.data.produk;
        if (action.data?.catatan) handoffData.catatan = action.data.catatan;
        if (action.data?.detailUnit) handoffData.detailUnit = action.data.detailUnit;
        if (action.data?.simulasiData) handoffData.simulasiData = action.data.simulasiData;

        await prisma.lead.upsert({
          where: { waNumber },
          update: handoffData,
          create: { waNumber, catatan: 'Handoff oleh AI Chatbot', ...handoffData },
        });
        await updateSession(waNumber, { flowStep: 'handoff_admin' });
        console.log(`[Action] Lead handed off for ${waNumber}`);

        // Notify the local admin proactively
        await notifyAdminHandoff(waNumber, handoffData);
      } catch (error) {
        console.error(`[Action] Failed to handoff lead for ${waNumber}:`, error);
      }
      break;
    }

    case 'none':
    default:
      break;
  }
}

/**
 * Sends the AI-generated reply to WhatsApp
 */
async function sendReply(waNumber: string, response: AIResponse, provider: 'gowa' | 'waba' = 'gowa') {
  if (response.reply) {
    await sendWhatsAppText(waNumber, response.reply, provider);
  }
}

/**
 * Notifies the local admin via WhatsApp when a lead is handed off by AI
 */
async function notifyAdminHandoff(customerWa: string, data: any) {
  let adminNumber = data.handoffAdmin;

  // If AI didn't provide adminWa, try to fetch from DB based on kota
  if (!adminNumber && data.kota) {
    const area = await prisma.coverageArea.findFirst({
      where: { kota: { equals: data.kota, mode: 'insensitive' } }
    });
    if (area && area.adminWa) {
      adminNumber = area.adminWa;
    }
  }

  if (!adminNumber) {
    console.warn(`[Notify] No admin number found for handoff of ${customerWa}. Skipping notification.`);
    return;
  }

  // Ensure adminNumber is in pure format (e.g. 628xxx)
  adminNumber = adminNumber.replace(/[^0-9]/g, '');
  if (adminNumber.startsWith('0')) adminNumber = '62' + adminNumber.substring(1);

  const cleanProduct = data.produk?.replace(/_/g, ' ') || 'Belum diketahui';

  const notifyMessage = `🚨 *LEAD BARU DARI AI CHATBOT* 🚨

Ada calon konsumen potensial yang telah disaring oleh AI dan butuh follow-up Anda sekarang:

👤 *Nama:* ${data.nama || 'Belum disebutkan'}
📍 *Domisili:* ${data.kota || 'Belum disebutkan'}
📞 *Nomor HP:* wa.me/${customerWa}
🏷️ *Minat Produk:* ${cleanProduct}
💼 *Pekerjaan/Status:* ${data.pekerjaan || '-'}
💬 *Catatan AI:* ${data.catatan || '-'}

Silakan klik link wa.me di atas untuk langsung menghubungi konsumen. 
Pastikan membalas dengan ramah, mereka sedang menunggu info lebih lanjut! ✅`;

  try {
    // Fire and forget send message to Admin (using GoWa by default)
    await sendWhatsAppText(adminNumber, notifyMessage, 'gowa');
    console.log(`[Notify] Successfully sent handoff notification to Admin ${adminNumber} for Lead ${customerWa}`);
  } catch (err) {
    console.error(`[Notify] Failed to send notification to ${adminNumber}:`, err);
  }
}
