import { PrismaClient } from '@prisma/client';
import Link from 'next/link';
import { Suspense } from 'react';

const prisma = new PrismaClient();

function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function getStatusColor(status: string | null) {
  switch (status) {
    case 'handoff_admin': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'qualified':
    case 'simulation_sent':
    case 'requirements_sent': return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    case 'new_inbound':
    case 'bot_greeted': return 'bg-violet-500/10 text-violet-400 border-violet-500/20';
    case 'region_check':
    case 'region_ok':
    case 'product_selected': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    case 'region_uncovered':
    case 'unqualified': return 'bg-red-500/10 text-red-400 border-red-500/20';
    case 'closed': return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    case 'data_collection':
    case 'qualification_check': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    case 'need_human_agent': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
    default: return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  }
}

function getProdukLabel(produk: string | null) {
  if (!produk) return '-';
  const labels: Record<string, string> = {
    motor_baru: '🏍 Motor Baru',
    motor_listrik: '⚡ Motor Listrik',
    mobil_bekas: '🚗 Mobil Bekas',
    mobil_baru: '🚙 Mobil Baru',
    rumah_ruko: '🏠 Rumah/Ruko',
    tanah: '🌿 Tanah',
  };
  return labels[produk] || produk.replace(/_/g, ' ');
}

// Komponen Server terpisah untuk GoWa yang fetch data dari eksternal
async function ConnectedDevices() {
  const url = process.env.GOWA_URL;
  const username = process.env.GOWA_USERNAME;
  const password = process.env.GOWA_PASSWORD;

  if (!url || !username || !password) return null;
  const authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
  
  try {
    const [statusRes, devicesRes] = await Promise.all([
      fetch(`${url}/app/status`, { headers: { 'Authorization': authHeader }, cache: 'no-store' }).then(r => r.json()),
      fetch(`${url}/devices`, { headers: { 'Authorization': authHeader }, cache: 'no-store' }).then(r => r.json())
    ]);

    const goWaStatus = statusRes?.results || null;
    const goWaDevices = devicesRes?.results || [];
    const isWaConnected = goWaStatus?.is_logged_in && goWaStatus?.is_connected;

    return (
      <>
        {/* Lampu Status Navbar */}
        <div className="absolute right-6 top-5 flex items-center gap-2" title={isWaConnected ? "Perangkat WhatsApp Tersambung" : "Mohon login via GoWa Admin Panel"}>
          <span className="relative flex h-3 w-3">
            {isWaConnected ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 shadow-lg shadow-red-500/50"></span>
            )}
          </span>
          <span className={`text-sm font-medium ${isWaConnected ? 'text-emerald-400' : 'text-red-400'}`}>
            {isWaConnected ? 'WhatsApp: Terhubung' : 'WhatsApp: Terputus'}
          </span>
        </div>

        {/* Panel Daftar Device */}
        {isWaConnected && goWaDevices.length > 0 && (
          <div className="bg-emerald-950/20 backdrop-blur-md border border-emerald-900/40 rounded-2xl p-5 mb-8 shadow-inner">
            <h2 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2 tracking-wide uppercase">
              <span>📱</span> Perangkat Terhubung
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {goWaDevices.map((device: any) => (
                <div key={device.id} className="bg-gray-900/60 backdrop-blur-sm border border-emerald-900/30 rounded-xl p-4 flex place-items-center justify-between transition-all hover:bg-gray-800/80">
                  <div>
                    <div className="text-xs text-emerald-500/70 font-medium">Nomor Taut:</div>
                    <div className="font-mono text-sm text-gray-200 mt-1">
                      {device.jid ? device.jid.replace('@s.whatsapp.net', '') : 'Belum Login'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-500 mb-1">Status</div>
                    <div className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md ${device.state === 'logged_in' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {device.state === 'logged_in' ? 'CONNECTED' : device.state}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    );
  } catch (err) {
    return <div className="absolute right-6 top-5 text-sm text-red-400">Offline (GoWa)</div>;
  }
}

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  // Optimasi Database Kueri (Agregasi)
  const [
    totalLeads,
    activeSessions,
    wilayah,
    funnelAgg,
    productAgg,
    recentLeads
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.sessionState.count(),
    prisma.coverageArea.findMany({ orderBy: { kota: 'asc' } }),
    prisma.lead.groupBy({ by: ['statusProses'], _count: { id: true } }),
    prisma.lead.groupBy({ by: ['produk'], _count: { id: true } }),
    prisma.lead.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 50, // Hindari crash RAM dengan melilit hanya ke 50 data terbaru
      include: { SessionState: true } // Assuming relation exists, fallback to map if not
    }).catch(async () => {
      // Fallback in case of missing relation Prisma schema, manual merge is faster for 50 records anyway
      const leads = await prisma.lead.findMany({ orderBy: { updatedAt: 'desc' }, take: 50 });
      const sessions = await prisma.sessionState.findMany({ where: { waNumber: { in: leads.map(l => l.waNumber) } } });
      return leads.map(l => ({ ...l, SessionState: sessions.find(s => s.waNumber === l.waNumber) }));
    })
  ]);

  // Ekstrak Agregasi
  const sc = funnelAgg.reduce((acc, curr) => {
    acc[curr.statusProses || 'new_inbound'] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  const funnel = {
    baru: (sc['new_inbound'] || 0) + (sc['bot_greeted'] || 0),
    cek_wilayah: sc['region_check'] || 0,
    wilayah_ok: sc['region_ok'] || 0,
    luar_wilayah: sc['region_uncovered'] || 0,
    pilih_produk: sc['product_selected'] || 0,
    kualifikasi: (sc['qualification_check'] || 0) + (sc['qualified'] || 0) + (sc['unqualified'] || 0),
    simulasi: (sc['simulation_sent'] || 0) + (sc['price_discuss'] || 0),
    persyaratan: sc['requirements_sent'] || 0,
    data_collection: sc['data_collection'] || 0,
    handoff: sc['handoff_admin'] || 0,
    need_human: sc['need_human_agent'] || 0,
  };

  const hotLeads = (sc['qualified'] || 0) + (sc['simulation_sent'] || 0) + (sc['requirements_sent'] || 0) + (sc['handoff_admin'] || 0);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 selection:bg-emerald-500/30 font-sans">
      {/* Visual Ambient Background */}
      <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-900/20 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/10 blur-[120px]"></div>
      </div>

      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between relative">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 p-[1px] shadow-lg shadow-emerald-500/20 group">
              <div className="w-full h-full bg-black/50 rounded-[15px] flex items-center justify-center backdrop-blur-md group-hover:bg-black/30 transition-colors">
                <span className="font-black text-white text-xl tracking-tighter">EP</span>
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Elang Property CRM
              </h1>
              <p className="text-xs text-emerald-500/80 font-medium">AI Web Dashboard v3.0</p>
            </div>
          </div>
          
          {/* Nav pills */}
          <nav className="flex items-center gap-1 bg-white/[0.03] p-1.5 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl absolute left-1/2 -translate-x-1/2">
            <Link href="/admin" className="px-5 py-2 rounded-xl text-xs font-semibold bg-white/10 text-white shadow-sm ring-1 ring-white/10 transition-all">
              Dashboard
            </Link>
            <Link href="/admin/inbox" className="px-5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
              Inbox Chat
            </Link>
            <Link href="/admin/simulator" className="px-5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
              Gemma Simulator
            </Link>
          </nav>

          <Suspense fallback={<div className="text-xs text-zinc-500 animate-pulse">Memeriksa Gateway...</div>}>
            <ConnectedDevices />
          </Suspense>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-6 py-10 space-y-8">
        
        {/* Row 1: KPI Cards */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-5 hover:bg-white/[0.04] hover:scale-[1.02] hover:border-emerald-500/20 transition-all duration-300">
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wider">Total Lead</p>
            <p className="text-3xl font-black text-white">{totalLeads}</p>
          </div>
          <div className="bg-gradient-to-br from-emerald-950/40 to-black/40 border border-emerald-900/30 rounded-3xl p-5 hover:scale-[1.02] shadow-lg shadow-emerald-500/5 transition-all duration-300">
            <p className="text-xs font-medium text-emerald-500/70 mb-2 uppercase tracking-wider">Lead Potensial</p>
            <p className="text-3xl font-black text-emerald-400">{hotLeads}</p>
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-5 hover:bg-white/[0.04] hover:scale-[1.02] hover:border-violet-500/20 transition-all duration-300">
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wider">Lead Baru</p>
            <p className="text-3xl font-black text-violet-400">{funnel.baru}</p>
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-5 hover:bg-white/[0.04] hover:scale-[1.02] hover:border-teal-500/20 transition-all duration-300">
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wider">Handoff Admin</p>
            <p className="text-3xl font-black text-teal-400">{funnel.handoff}</p>
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-5 hover:bg-white/[0.04] hover:scale-[1.02] hover:border-red-500/20 transition-all duration-300">
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wider">Di Luar Wilayah</p>
            <p className="text-3xl font-black text-red-400">{funnel.luar_wilayah}</p>
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-5 hover:bg-white/[0.04] hover:scale-[1.02] hover:border-blue-500/20 transition-all duration-300">
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wider">Sesi AI Aktif</p>
            <p className="text-3xl font-black text-blue-400">{activeSessions}</p>
          </div>
        </section>

        {/* Row 2: Charts and Tables */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Funnel Pipeline */}
          <div className="lg:col-span-2 bg-white/[0.02] backdrop-blur-xl border border-white/5 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[80px] group-hover:bg-emerald-500/10 transition-colors"></div>
            <h2 className="text-xs font-extrabold text-zinc-400 uppercase tracking-widest mb-8">📊 Conversion Pipeline</h2>
            
            <div className="flex items-end gap-2 overflow-x-auto pb-4 pt-10 min-h-[180px]">
              {[
                { label: 'Baru', count: funnel.baru, color: 'from-violet-600/80 to-violet-900/50', border: 'border-violet-500/50' },
                { label: 'Cek Area', count: funnel.cek_wilayah, color: 'from-amber-500/80 to-amber-900/50', border: 'border-amber-500/50' },
                { label: 'Area OK', count: funnel.wilayah_ok, color: 'from-green-500/80 to-green-900/50', border: 'border-green-500/50' },
                { label: 'Pilih Produk', count: funnel.pilih_produk, color: 'from-sky-500/80 to-sky-900/50', border: 'border-sky-500/50' },
                { label: 'Kualifikasi', count: funnel.kualifikasi, color: 'from-blue-500/80 to-blue-900/50', border: 'border-blue-500/50' },
                { label: 'Simulasi', count: funnel.simulasi, color: 'from-indigo-500/80 to-indigo-900/50', border: 'border-indigo-500/50' },
                { label: 'Handoff', count: funnel.handoff, color: 'from-emerald-500/80 to-teal-900/50', border: 'border-emerald-500/50' },
              ].map((stage) => {
                const maxCount = Math.max(...Object.values(funnel), 1);
                const heightPct = Math.max((stage.count / maxCount) * 100, 5);
                return (
                  <div key={stage.label} className="flex flex-col items-center gap-3 min-w-[70px] flex-1 group/bar relative">
                    {/* Tooltip or Value */}
                    <span className="text-xs font-bold text-white opacity-0 group-hover/bar:opacity-100 group-hover/bar:-translate-y-2 transition-all absolute -top-8 bg-white/10 px-2 py-1 rounded-lg backdrop-blur-md">
                      {stage.count}
                    </span>
                    <span className="text-sm font-black text-zinc-300">{stage.count}</span>
                    
                    {/* The Bar */}
                    <div className="w-full rounded-2xl relative bg-white/5 border border-white/5 p-1 flex items-end overflow-hidden" style={{ height: `120px` }}>
                      <div className={`w-full rounded-xl bg-gradient-to-t ${stage.color} border-t ${stage.border} transition-all duration-1000 ease-out shadow-lg`} style={{ height: `${heightPct}%` }} />
                    </div>
                    
                    <span className="text-[10px] text-zinc-500 font-semibold text-center leading-tight uppercase max-w-[60px] tracking-wider">{stage.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Product Breakdown Vertical */}
          <div className="bg-white/[0.02] backdrop-blur-xl border border-white/5 rounded-[2rem] p-6 shadow-2xl">
            <h2 className="text-xs font-extrabold text-zinc-400 uppercase tracking-widest mb-6">🎯 Minat Produk</h2>
            <div className="space-y-3">
              {productAgg.map((prod) => {
                const count = prod._count.id;
                const pct = Math.round((count / Math.max(totalLeads, 1)) * 100);
                return (
                  <div key={prod.produk || 'Unknown'} className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col gap-2 relative overflow-hidden group">
                    <div className="absolute left-0 top-0 bottom-0 bg-white/5 w-0 transition-all duration-700 ease-out group-hover:bg-white/10" style={{ width: `${pct}%` }}></div>
                    <div className="flex items-center justify-between z-10 relative">
                      <span className="text-sm font-semibold text-zinc-200">{getProdukLabel(prod.produk)}</span>
                      <span className="text-xs font-black bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg">{count}</span>
                    </div>
                  </div>
                );
              })}
              {productAgg.length === 0 && <div className="text-xs text-zinc-500 italic p-4 text-center">Belum ada data produk</div>}
            </div>
          </div>
        </section>

        {/* Tabel Recent Leads */}
        <section className="bg-white/[0.02] backdrop-blur-xl border border-white/5 rounded-[2rem] overflow-hidden shadow-2xl">
          <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
            <h2 className="text-sm font-extrabold text-zinc-300 uppercase tracking-widest">📝 Aktivitas Inbound Terkini</h2>
            <span className="text-[10px] uppercase font-bold text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full ring-1 ring-emerald-500/20">50 Terbaru</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-black/40">
                <tr>
                  <th className="px-6 py-4 rounded-tl-lg">Nomor / Kontak</th>
                  <th className="px-4 py-4">Wilayah</th>
                  <th className="px-4 py-4">Status Pipeline</th>
                  <th className="px-4 py-4">Sesi Sistem</th>
                  <th className="px-4 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentLeads.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 text-2xl">📭</div>
                      <p className="text-zinc-500 font-medium">Belum ada aktivitas kontak.</p>
                    </td>
                  </tr>
                )}
                {recentLeads.map((lead: any) => {
                  const s = lead.SessionState;
                  const lastActive = s ? new Date(s.lastMessageAt) : new Date(lead.updatedAt);
                  const flowStep = s?.flowStep || lead.statusProses || 'new_inbound';
                  return (
                    <tr key={lead.id} className="hover:bg-white/[0.03] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-bold text-zinc-200 group-hover:text-emerald-400 transition-colors">
                          {lead.nama || <span className="text-zinc-600 italic">No Name</span>}
                        </div>
                        <div className="text-xs text-zinc-500 font-mono mt-0.5">{lead.waNumber}</div>
                        <div className="text-[10px] text-zinc-600 mt-1">{getRelativeTime(lastActive)}</div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-medium text-zinc-300">{lead.kota || '-'}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{getProdukLabel(lead.produk)}</div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`text-[10px] font-bold uppercase tracking-wider border px-2.5 py-1 rounded-lg ${getStatusColor(lead.statusProses)}`}>
                          {lead.statusProses?.replace(/_/g, ' ') || 'NEW'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-[10px] font-mono font-medium text-amber-500/70 bg-amber-500/10 px-2 py-1.5 rounded-lg border border-amber-500/10">
                          {flowStep}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Link 
                          href={`/admin/leads/${lead.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/5 active:scale-95"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

      </main>
    </div>
  );
}
