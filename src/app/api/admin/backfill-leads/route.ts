import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

const PRODUK_MAP: Record<string, string> = {
  'motor_baru': 'motor_baru', 'motor baru': 'motor_baru',
  'motor_listrik': 'motor_listrik', 'motor listrik': 'motor_listrik',
  'mobil_bekas': 'mobil_bekas', 'mobil bekas': 'mobil_bekas',
  'mobil_baru': 'mobil_baru', 'mobil baru': 'mobil_baru',
  'rumah_ruko': 'rumah_ruko', 'rumah': 'rumah_ruko', 'ruko': 'rumah_ruko', 'rumah / ruko': 'rumah_ruko',
  'tanah': 'tanah', 'lahan': 'tanah', 'kebun': 'tanah',
};

const KATEGORI_MAP: Record<string, string> = {
  'asn': 'asn_pns', 'pns': 'asn_pns', 'asn_pns': 'asn_pns',
  'bumn': 'karyawan_bumn', 'bumd': 'karyawan_bumn', 'karyawan_bumn': 'karyawan_bumn',
  'karyawan swasta': 'karyawan_swasta', 'karyawan_swasta': 'karyawan_swasta',
  'wirausaha': 'wirausaha', 'pengusaha': 'wirausaha', 'wirausaha/pengusaha': 'wirausaha',
  'profesional': 'profesional', 'dokter': 'profesional', 'notaris': 'profesional',
  'pensiunan': 'pensiunan',
  'freelancer': 'lainnya', 'lainnya': 'lainnya',
};

const SUMBER_MAP: Record<string, string> = {
  'iklan fb': 'iklan_fb_ig', 'iklan ig': 'iklan_fb_ig', 'iklan fb/ig': 'iklan_fb_ig',
  'facebook': 'iklan_fb_ig', 'instagram': 'iklan_fb_ig', 'fb/ig': 'iklan_fb_ig', 'iklan_fb_ig': 'iklan_fb_ig',
  'tiktok': 'tiktok', 'iklan tiktok': 'tiktok',
  'website': 'website',
  'teman': 'teman_kenalan', 'kenalan': 'teman_kenalan', 'teman/kenalan': 'teman_kenalan', 'teman_kenalan': 'teman_kenalan',
  'whatsapp': 'whatsapp_broadcast', 'broadcast': 'whatsapp_broadcast',
  'lainnya': 'lainnya',
};

const FLOW_STEP_TO_STATUS: Record<string, string> = {
  'new_inbound': 'new_inbound', 'bot_greeted': 'bot_greeted', 'sapaan_awal': 'bot_greeted',
  'tanya_kota': 'region_check', 'region_check': 'region_check',
  'region_uncovered': 'region_uncovered', 'wilayah_tidak_dilayani': 'region_uncovered',
  'region_ok': 'region_ok', 'wilayah_ok': 'region_ok', 'wilayah_valid': 'region_ok',
  'pilih_produk': 'product_selected', 'product_selected': 'product_selected', 'produk_dipilih': 'product_selected',
  'unit_search': 'unit_search', 'cari_unit': 'unit_search',
  'qualification_check': 'qualification_check', 'tanya_pekerjaan': 'qualification_check', 'kualifikasi': 'qualification_check',
  'unqualified': 'unqualified', 'qualified': 'qualified', 'lolos_kualifikasi': 'qualified',
  'simulation_sent': 'simulation_sent', 'simulasi': 'simulation_sent',
  'price_discuss': 'price_discuss',
  'requirements_sent': 'requirements_sent', 'persyaratan': 'requirements_sent',
  'data_collection': 'data_collection', 'tanya_nama': 'data_collection', 'tanya_sumber': 'data_collection',
  'handoff_admin': 'handoff_admin', 'handoff': 'handoff_admin', 'admin_takeover': 'handoff_admin',
  'need_human_agent': 'need_human_agent',
  'closed': 'closed',
};

/**
 * GET /api/admin/backfill-leads
 * One-time sync: updates all Lead records with data from their SessionState.
 * Safe to run multiple times (idempotent).
 */
export async function GET() {
  try {
    const sessions = await prisma.sessionState.findMany();

    let updated = 0;
    let skipped = 0;
    const results: any[] = [];

    for (const session of sessions) {
      const updates: any = {};

      // Resolve statusProses from flowStep
      const statusProses = FLOW_STEP_TO_STATUS[session.flowStep?.toLowerCase()] || 'new_inbound';
      updates.statusProses = statusProses;

      // Sync kota
      if (session.kota) updates.kota = session.kota;

      // Sync produk
      if (session.product) {
        const mapped = PRODUK_MAP[session.product.toLowerCase()];
        if (mapped) updates.produk = mapped;
      }

      // Sync all fields from dataCollected
      if (session.dataCollected && typeof session.dataCollected === 'object') {
        const dc = session.dataCollected as any;

        if (dc.nama)       updates.nama = dc.nama;
        if (dc.pekerjaan)  updates.pekerjaan = dc.pekerjaan;
        if (dc.kota)       updates.kota = dc.kota;

        if (dc.kategoriKerja) {
          const mapped = KATEGORI_MAP[dc.kategoriKerja.toLowerCase()];
          if (mapped) updates.kategoriKerja = mapped;
        }

        if (dc.penghasilanRange) updates.penghasilanRange = dc.penghasilanRange;
        else if (dc.penghasilan) updates.penghasilanRange = dc.penghasilan;

        if (dc.sumberLead) {
          const mapped = SUMBER_MAP[dc.sumberLead.toLowerCase()];
          if (mapped) updates.sumberLead = mapped;
        }

        if (dc.isPotensial !== undefined) updates.isPotensial = dc.isPotensial;
        if (dc.catatan) updates.catatan = dc.catatan;
      }

      if (Object.keys(updates).length === 0) {
        skipped++;
        continue;
      }

      try {
        await prisma.lead.upsert({
          where: { waNumber: session.waNumber },
          update: updates,
          create: {
            waNumber: session.waNumber,
            ...updates,
            statusProses: updates.statusProses || 'new_inbound',
          }
        });
        updated++;
        results.push({ waNumber: session.waNumber, action: 'upserted', fields: Object.keys(updates) });
      } catch (e: any) {
        results.push({ waNumber: session.waNumber, error: e.message });
        skipped++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Backfill selesai. ${updated} lead diperbarui, ${skipped} dilewati.`,
      updated,
      skipped,
      details: results,
    });
  } catch (error: any) {
    console.error('[Backfill]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
