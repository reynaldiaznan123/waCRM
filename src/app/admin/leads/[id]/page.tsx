import { PrismaClient } from '@prisma/client';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

function getStatusColor(status: string | null) {
  switch (status) {
    case 'handoff_admin': return 'bg-emerald-100 text-emerald-800';
    case 'qualified':
    case 'simulation_sent':
    case 'requirements_sent': return 'bg-sky-100 text-sky-800';
    case 'new_inbound':
    case 'bot_greeted': return 'bg-violet-100 text-violet-700';
    case 'region_uncovered':
    case 'unqualified': return 'bg-red-100 text-red-700';
    case 'closed': return 'bg-gray-100 text-gray-600';
    default: return 'bg-amber-100 text-amber-800';
  }
}

function getProdukLabel(produk: string | null) {
  const labels: Record<string, string> = {
    motor_baru: '🏍 Motor Baru',
    motor_listrik: '⚡ Motor Listrik',
    mobil_bekas: '🚗 Mobil Bekas',
    mobil_baru: '🚙 Mobil Baru',
    rumah_ruko: '🏠 Rumah/Ruko',
    tanah: '🌿 Tanah',
  };
  return labels[produk || ''] || produk || '-';
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return notFound();

  // Get conversation logs for this lead
  const conversations = await prisma.conversationLog.findMany({
    where: { waNumber: lead.waNumber },
    orderBy: { createdAt: 'asc' },
  });

  // Get session state
  const session = await prisma.sessionState.findUnique({
    where: { waNumber: lead.waNumber },
  });

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-gray-400 hover:text-white transition-colors">
              ← Kembali
            </Link>
            <div className="h-5 w-px bg-gray-700"></div>
            <h1 className="text-lg font-bold">Detail Lead</h1>
          </div>
          <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${getStatusColor(lead.statusProses)}`}>
            {lead.statusProses?.replace(/_/g, ' ') || 'new'}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Column: Lead Info */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Contact Card */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Kontak</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-xs text-gray-500">Nama</span>
                  <p className="font-semibold text-lg text-white">{lead.nama || <span className="text-gray-600 italic">Belum diisi</span>}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">WhatsApp</span>
                  <p className="font-mono text-emerald-400">{lead.waNumber}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Kota</span>
                  <p className="text-gray-200">{lead.kota || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Sumber Lead</span>
                  <p className="text-gray-200">
                    {lead.sumberLead ? lead.sumberLead.replace(/_/g, ' ').toUpperCase() : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Product & Qualification Card */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Produk & Kualifikasi</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-xs text-gray-500">Produk</span>
                  <p className="text-gray-200 font-medium">{getProdukLabel(lead.produk)}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Pekerjaan</span>
                  <p className="text-gray-200">{lead.pekerjaan || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Kategori Kerja</span>
                  <p className="text-gray-200">{lead.kategoriKerja?.replace(/_/g, ' ') || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Penghasilan</span>
                  <p className="text-gray-200">{lead.penghasilanRange?.replace(/_/g, ' ') || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Potensial</span>
                  <p className={`font-semibold ${lead.isPotensial === true ? 'text-emerald-400' : lead.isPotensial === false ? 'text-red-400' : 'text-gray-500'}`}>
                    {lead.isPotensial === true ? '✅ Ya' : lead.isPotensial === false ? '❌ Tidak' : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Status & Meta */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Status & Info</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-xs text-gray-500">Status Proses</span>
                  <p className="text-gray-200">{lead.statusProses?.replace(/_/g, ' ') || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Status Hasil</span>
                  <p className="text-gray-200">{lead.statusHasil?.replace(/_/g, ' ') || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Handoff Admin</span>
                  <p className="text-gray-200">{lead.handoffAdmin || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Catatan</span>
                  <p className="text-gray-300 text-sm">{lead.catatan || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Dibuat</span>
                  <p className="text-gray-400 text-xs">{new Date(lead.createdAt).toLocaleString('id-ID')}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Update Terakhir</span>
                  <p className="text-gray-400 text-xs">{new Date(lead.updatedAt).toLocaleString('id-ID')}</p>
                </div>
              </div>
            </div>

            {/* Detail Unit (if available) */}
            {lead.detailUnit && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Detail Unit</h2>
                <pre className="text-xs text-gray-300 bg-gray-800/50 p-3 rounded-xl overflow-x-auto">
                  {JSON.stringify(lead.detailUnit, null, 2)}
                </pre>
              </div>
            )}

            {/* Simulasi Data (if available) */}
            {lead.simulasiData && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data Simulasi</h2>
                <pre className="text-xs text-gray-300 bg-gray-800/50 p-3 rounded-xl overflow-x-auto">
                  {JSON.stringify(lead.simulasiData, null, 2)}
                </pre>
              </div>
            )}

            {/* Screening Data (if available - motor) */}
            {lead.screeningData && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Screening Motor</h2>
                <pre className="text-xs text-gray-300 bg-gray-800/50 p-3 rounded-xl overflow-x-auto">
                  {JSON.stringify(lead.screeningData, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Right Column: Conversation Log */}
          <div className="lg:col-span-2">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-200">💬 Riwayat Percakapan</h2>
                <span className="text-xs text-gray-500">{conversations.length} pesan</span>
              </div>
              
              <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
                {conversations.length === 0 && (
                  <div className="text-center py-12 text-gray-600">
                    <p className="text-2xl mb-2">💬</p>
                    <p>Belum ada riwayat percakapan tercatat.</p>
                    <p className="text-xs mt-1">Percakapan akan muncul setelah chatbot aktif.</p>
                  </div>
                )}
                {conversations.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.direction === 'inbound' ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                        msg.direction === 'inbound'
                          ? 'bg-gray-800 text-gray-200 rounded-bl-md'
                          : 'bg-emerald-900/30 text-emerald-100 border border-emerald-800/30 rounded-br-md'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs opacity-50">
                          {new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-xs opacity-30">
                          {msg.direction === 'inbound' ? '📥 Konsumen' : '🤖 Bot'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Session State */}
            {session && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mt-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">📊 Session State</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-gray-500">Flow Step</span>
                    <p className="text-sm text-amber-400 font-mono">{session.flowStep}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Produk</span>
                    <p className="text-sm text-gray-200">{session.product || '-'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Kota</span>
                    <p className="text-sm text-gray-200">{session.kota || '-'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Pesan Terakhir</span>
                    <p className="text-xs text-gray-400">{new Date(session.lastMessageAt).toLocaleString('id-ID')}</p>
                  </div>
                </div>
                {session.dataCollected && Object.keys(session.dataCollected as any).length > 0 && (
                  <div className="mt-4">
                    <span className="text-xs text-gray-500">Data Terkumpul</span>
                    <pre className="text-xs text-gray-300 bg-gray-800/50 p-3 rounded-xl mt-1 overflow-x-auto">
                      {JSON.stringify(session.dataCollected, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
