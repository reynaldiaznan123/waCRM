import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

/**
 * Seed wilayah_coverage from Data-cabang-1.json
 * 
 * The JSON maps every kota/kabupaten in Indonesia, with boolean
 * flags for which products are available at each branch.
 * 
 * We ONLY insert branches that have at least one product enabled the
 * chatbot can only help with active branches.
 * 
 * Branches without any product are still registered but flagged —
 * this way the chatbot can recognize the kota name and tell the user
 * "Wilayah sudah terdaftar, tapi belum ada produk aktif".
 */

// Mapping from JSON provinsi name to clean name
function cleanProvinsi(raw: string): string {
  return raw
    .replace(/^PROVINSI\s+/i, '')
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

// Title-case a kota name
function titleCase(raw: string): string {
  return raw
    .split(/[\s/]+/)
    .map(w => {
      if (w.length <= 2) return w.toUpperCase(); // DI, KAB, etc.
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

async function seed() {
  const jsonPath = path.join(process.cwd(), 'Data-cabang-1.json');
  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const data = JSON.parse(raw);

  console.log(`🌱 Seeding wilayah from ${data.perusahaan}...`);
  console.log(`   Title: ${data.judul}\n`);

  // First, clear existing data
  await prisma.coverageArea.deleteMany();
  console.log('   🗑️  Cleared existing wilayah data.\n');

  let totalInserted = 0;
  let totalActive = 0;
  let totalSkipped = 0;

  for (const prov of data.provinsi) {
    const provinsi = cleanProvinsi(prov.nama_provinsi);
    
    if (!prov.cabang || prov.cabang.length === 0) {
      console.log(`   ⏭️  ${provinsi}: Tidak ada cabang`);
      continue;
    }

    for (const cab of prov.cabang) {
      const kota = titleCase(cab.cabang);
      const motorBaru = cab.motor === true;
      const mobilBaru = cab.mobil_baru === true;
      const mobilBekas = cab.mobil_bekas === true;
      const rumahRuko = cab.rumah_ruko === true;
      const tanah = cab.tanah === true;
      
      // Check if any product is available
      const hasAnyProduct = motorBaru || mobilBaru || mobilBekas || rumahRuko || tanah;

      if (!hasAnyProduct) {
        totalSkipped++;
        continue; // Skip branches with zero active products
      }

      try {
        await prisma.coverageArea.upsert({
          where: { kota },
          update: {
            provinsi,
            motorBaru,
            motorListrik: false, // No data in JSON for this
            mobilBekas,
            mobilBaru,
            rumahRuko,
            tanah,
            adminWa: cab.kontak || null,
            adminNama: null,
          },
          create: {
            kota,
            provinsi,
            motorBaru,
            motorListrik: false,
            mobilBekas,
            mobilBaru,
            rumahRuko,
            tanah,
            adminWa: cab.kontak || null,
            adminNama: null,
          },
        });
        totalInserted++;
        if (hasAnyProduct) totalActive++;
        
        const products = [
          motorBaru ? '🏍' : '',
          mobilBekas ? '🚗' : '',
          mobilBaru ? '🚙' : '',
          rumahRuko ? '🏠' : '',
          tanah ? '🌿' : '',
        ].filter(Boolean).join(' ');
        
        console.log(`   ✅ ${kota} (${provinsi}) — ${products}`);
      } catch (err: any) {
        // Handle duplicate kota names (some kabupaten share names)
        if (err.code === 'P2002') {
          console.log(`   ⚠️  ${kota} (${provinsi}): sudah ada, skip`);
        } else {
          console.error(`   ❌ ${kota}: ${err.message}`);
        }
      }
    }
  }

  console.log(`\n🎉 Seeding selesai!`);
  console.log(`   Inserted: ${totalInserted} wilayah aktif`);
  console.log(`   Skipped: ${totalSkipped} wilayah tanpa produk aktif`);
}

seed()
  .catch(e => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
