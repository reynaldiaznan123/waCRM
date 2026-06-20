'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface Conversation {
  waNumber: string;
  nama: string | null;
  kota: string | null;
  produk: string | null;
  statusProses: string | null;
  flowStep: string;
  lastMessage: string;
  lastMessageAt: string;
  lastDirection: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  direction: 'inbound' | 'outbound';
  message: string;
  messageType: string;
  createdAt: string;
  metadata: any;
}

interface LeadInfo {
  nama: string | null;
  kota: string | null;
  produk: string | null;
  pekerjaan: string | null;
  statusProses: string | null;
  statusHasil: string | null;
  isPotensial: boolean | null;
  catatan: string | null;
  sumberLead: string | null;
}

interface SessionInfo {
  flowStep: string;
  product: string | null;
  kota: string | null;
  lastMessageAt: string;
}

function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'baru';
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}j`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}h`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function getStatusBadge(status: string | null) {
  const map: Record<string, { bg: string; text: string }> = {
    'new_inbound': { bg: 'bg-violet-500/20', text: 'text-violet-400' },
    'bot_greeted': { bg: 'bg-violet-500/20', text: 'text-violet-400' },
    'region_check': { bg: 'bg-amber-500/20', text: 'text-amber-400' },
    'region_uncovered': { bg: 'bg-red-500/20', text: 'text-red-400' },
    'region_ok': { bg: 'bg-green-500/20', text: 'text-green-400' },
    'product_selected': { bg: 'bg-sky-500/20', text: 'text-sky-400' },
    'qualification_check': { bg: 'bg-blue-500/20', text: 'text-blue-400' },
    'qualified': { bg: 'bg-emerald-500/20', text: 'text-emerald-400' },
    'simulation_sent': { bg: 'bg-indigo-500/20', text: 'text-indigo-400' },
    'requirements_sent': { bg: 'bg-purple-500/20', text: 'text-purple-400' },
    'handoff_admin': { bg: 'bg-emerald-500/20', text: 'text-emerald-400' },
    'need_human_agent': { bg: 'bg-orange-500/20', text: 'text-orange-400' },
  };
  const s = map[status || ''] || { bg: 'bg-gray-500/20', text: 'text-gray-400' };
  return `${s.bg} ${s.text}`;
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
  return labels[produk || ''] || '-';
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedWa, setSelectedWa] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lead, setLead] = useState<LeadInfo | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfo, setShowInfo] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch conversations list
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/conversations');
      const data = await res.json();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    } finally {
      setLoadingConvos(false);
    }
  }, []);

  // Fetch messages for selected contact
  const fetchMessages = useCallback(async (waNumber: string) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/admin/conversations/${encodeURIComponent(waNumber)}`);
      const data = await res.json();
      setMessages(data.messages || []);
      setLead(data.lead);
      setSession(data.session);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // Initial load + polling
  useEffect(() => {
    let isActive = true;
    
    const loop = async () => {
      if (!isActive) return;
      await fetchConversations();
      if (!isActive) return;
      setTimeout(loop, 12000); // every 12s — friendlier over ngrok tunnel
    };

    loop();
    return () => { isActive = false; };
  }, [fetchConversations]);

  // Poll messages when a contact is selected
  useEffect(() => {
    if (!selectedWa) return;
    
    let isActive = true;
    
    const loop = async () => {
      if (!isActive) return;
      await fetchMessages(selectedWa);
      if (!isActive) return;
      setTimeout(loop, 5000); // every 5s — reduced from 3s for ngrok compatibility
    };

    loop();
    return () => { isActive = false; };
  }, [selectedWa, fetchMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when selecting a conversation
  useEffect(() => {
    if (selectedWa && inputRef.current) {
      inputRef.current.focus();
    }
  }, [selectedWa]);

  // Send message as admin
  const sendMessage = async () => {
    if (!input.trim() || !selectedWa || sending) return;

    const messageText = input.trim();
    setInput('');
    setSending(true);

    // Optimistic update
    const optimisticMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      direction: 'outbound',
      message: messageText,
      messageType: 'text',
      createdAt: new Date().toISOString(),
      metadata: { sentBy: 'admin' },
    };
    setMessages(prev => [...prev, optimisticMsg]);

    try {
      await fetch('/api/admin/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ waNumber: selectedWa, message: messageText }),
      });
      // Refresh messages to get the real message ID
      await fetchMessages(selectedWa);
    } catch (err) {
      console.error('Failed to send:', err);
    } finally {
      setSending(false);
    }
  };

  // Filter conversations by search
  const filtered = conversations.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.waNumber.includes(q) ||
      (c.nama && c.nama.toLowerCase().includes(q)) ||
      (c.kota && c.kota.toLowerCase().includes(q))
    );
  });

  const selectedConvo = conversations.find(c => c.waNumber === selectedWa);

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 overflow-hidden font-sans">
      {/* Background Ambient */}
      <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-900/10 blur-[120px]"></div>
      </div>

      {/* Sidebar: Conversation List */}
      <div className="w-[400px] border-r border-white/5 bg-white/[0.01] backdrop-blur-xl flex flex-col relative z-10 shadow-2xl">
        {/* Sidebar Header */}
        <div className="p-5 border-b border-white/5 relative bg-white/[0.01]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-emerald-400 to-teal-600 p-[1px] shadow-lg shadow-emerald-500/20">
                <div className="w-full h-full bg-black/40 backdrop-blur-md rounded-[11px] flex items-center justify-center font-black text-white text-sm">
                  EP
                </div>
              </div>
              <h1 className="text-base font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">Pesan Masuk</h1>
            </div>
            <nav className="flex items-center gap-1 bg-gray-800/50 p-0.5 rounded-lg border border-gray-800">
              <a href="/admin" className="px-2.5 py-1 rounded text-[10px] font-bold text-gray-400 hover:text-white hover:bg-gray-800 transition-all">
                Dashboard
              </a>
              <a href="/admin/inbox" className="px-2.5 py-1 rounded text-[10px] font-bold bg-gray-700 text-white">
                Inbox
              </a>
              <a href="/admin/simulator" className="px-2.5 py-1 rounded text-[10px] font-bold text-gray-400 hover:text-white hover:bg-gray-800 transition-all">
                Simulator
              </a>
            </nav>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="Cari kontak, nomor, atau kota..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 pl-9 text-sm focus:outline-none focus:border-emerald-600 transition-colors"
            />
            <svg className="w-4 h-4 text-gray-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto">
          {loadingConvos && (
            <div className="p-8 text-center text-gray-600">
              <div className="w-6 h-6 border-2 border-gray-700 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs">Memuat percakapan...</p>
            </div>
          )}
          {!loadingConvos && filtered.length === 0 && (
            <div className="p-8 text-center text-gray-600">
              <p className="text-2xl mb-2">💬</p>
              <p className="text-xs">{searchQuery ? 'Tidak ditemukan' : 'Belum ada percakapan'}</p>
            </div>
          )}
          {filtered.map((convo) => (
            <button
              key={convo.waNumber}
              onClick={() => setSelectedWa(convo.waNumber)}
              className={`w-full text-left px-5 py-4 border-b border-white/5 transition-all group ${
                selectedWa === convo.waNumber 
                ? 'bg-white/[0.06] border-l-2 border-l-emerald-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' 
                : 'hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-11 h-11 rounded-t-xl rounded-bl-xl rounded-br-sm border flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5 transition-colors ${selectedWa === convo.waNumber ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-white/10 bg-white/5 text-zinc-400 group-hover:border-zinc-500/30'}`}>
                  {convo.nama ? convo.nama.charAt(0).toUpperCase() : '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-bold truncate transition-colors ${selectedWa === convo.waNumber ? 'text-white' : 'text-zinc-300'}`}>
                      {convo.nama || convo.waNumber}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 flex-shrink-0">
                      {getRelativeTime(convo.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-gray-500 truncate">
                      {convo.lastDirection === 'outbound' && <span className="text-gray-600">🤖 </span>}
                      {convo.lastMessage || 'Belum ada pesan'}
                    </p>
                    {convo.unreadCount > 0 && (
                      <span className="bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0 min-w-[18px] text-center">
                        {convo.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${getStatusBadge(convo.statusProses)}`}>
                      {convo.flowStep?.replace(/_/g, ' ')}
                    </span>
                    {convo.kota && (
                      <span className="text-[10px] text-gray-600">📍 {convo.kota}</span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      {selectedWa ? (
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <header className="px-6 py-4 bg-white/[0.01] backdrop-blur-md border-b border-white/5 flex items-center justify-between z-10 relative">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 flex items-center justify-center font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-[14px]">
                {selectedConvo?.nama ? selectedConvo.nama.charAt(0).toUpperCase() : '?'}
              </div>
              <div>
                <h2 className="text-md font-bold text-white tracking-tight">
                  {selectedConvo?.nama || selectedWa}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] font-mono text-zinc-500 bg-black/40 px-2 py-0.5 rounded-md">{selectedWa}</span>
                  {selectedConvo?.kota && (
                    <span className="text-[11px] text-zinc-500 font-medium tracking-wide">• 📍 {selectedConvo.kota}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-[10px] px-3 py-1.5 uppercase tracking-widest border rounded-lg font-bold shadow-sm ${getStatusBadge(selectedConvo?.statusProses || null)}`}>
                {selectedConvo?.flowStep?.replace(/_/g, ' ')}
              </span>
              <button
                onClick={() => setShowInfo(!showInfo)}
                className={`p-2.5 rounded-xl transition-all border ${showInfo ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/20' : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10 active:scale-95'}`}
                title="Info Kontak"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            </div>
          </header>

          <div className="flex-1 flex overflow-hidden relative">
            {/* Messages Panel */}
            <div className="flex-1 flex flex-col relative z-0">
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-4"
                style={{ 
                  background: 'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,1) 100%)',
                }}
              >
                {loadingMessages && messages.length === 0 && (
                  <div className="h-full flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-gray-700 border-t-emerald-500 rounded-full animate-spin" />
                  </div>
                )}
                {messages.map((msg) => {
                  const isAdmin = msg.metadata && (msg.metadata as any).sentBy === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.direction === 'inbound' ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[75%] px-5 py-3.5 shadow-md text-sm leading-relaxed ${
                          msg.direction === 'inbound'
                            ? 'bg-white/5 backdrop-blur-md text-zinc-200 rounded-2xl rounded-tl-sm border border-white/10'
                            : isAdmin
                            ? 'bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-2xl rounded-tr-sm border border-blue-500/50 shadow-blue-500/10'
                            : 'bg-gradient-to-br from-emerald-700 to-teal-900 text-white rounded-2xl rounded-tr-sm border border-emerald-500/30'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                        <div className="flex items-center gap-2 mt-2 justify-end">
                          <span className="text-[9px] font-bold tracking-widest opacity-40">
                            {new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {msg.direction === 'outbound' && (
                            <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-md bg-black/20 opacity-80">
                              {isAdmin ? '👤 Admin' : '🤖 AI Gem'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Input Bar */}
              <div className="p-5 bg-[#09090b]/80 backdrop-blur-xl border-t border-white/5 relative z-10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
                <div className="flex gap-3 items-center max-w-4xl mx-auto">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder="Tulis balasan langsung ke WhatsApp..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-[14px] px-5 py-4 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:bg-white/10 transition-all shadow-inner placeholder:text-zinc-600"
                    disabled={sending}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={sending || !input.trim()}
                    className="bg-emerald-600 hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/20 disabled:opacity-40 disabled:hover:bg-emerald-600 disabled:shadow-none px-6 py-4 rounded-[14px] font-bold text-sm transition-all flex items-center justify-center gap-2 text-white min-w-[120px] active:scale-95"
                  >
                    {sending ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Kirim
                        <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-zinc-500 mt-3 text-center tracking-wide font-medium">
                  💡 Balas manual: <span className="text-amber-500">Auto-reply AI akan otomatis berhenti</span> untuk kontak ini (Mode Handoff Admin).
                </p>
              </div>
            </div>

            {/* Contact Info Sidebar */}
            {showInfo && lead && (
              <div className="w-[320px] border-l border-white/5 bg-white/[0.01] backdrop-blur-xl overflow-y-auto shadow-[-20px_0_40px_rgba(0,0,0,0.3)] z-20">
                <div className="p-6 space-y-6">
                  <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    Info Kontak
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Nama</span>
                      <p className="text-sm text-gray-200">{lead.nama || <span className="text-gray-600 italic">Belum diisi</span>}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">WhatsApp</span>
                      <p className="text-sm font-mono text-emerald-400">{selectedWa}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Kota</span>
                      <p className="text-sm text-gray-200">{lead.kota || '-'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Produk</span>
                      <p className="text-sm text-gray-200">{getProdukLabel(lead.produk)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Pekerjaan</span>
                      <p className="text-sm text-gray-200">{lead.pekerjaan || '-'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Status</span>
                      <p className={`text-xs px-2 py-1 rounded-md inline-block font-semibold ${getStatusBadge(lead.statusProses)}`}>
                        {lead.statusProses?.replace(/_/g, ' ') || '-'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Potensial</span>
                      <p className="text-sm">{lead.isPotensial === true ? '✅ Ya' : lead.isPotensial === false ? '❌ Tidak' : '-'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Sumber</span>
                      <p className="text-sm text-gray-200">{lead.sumberLead?.replace(/_/g, ' ') || '-'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-600 uppercase">Catatan</span>
                      <p className="text-xs text-gray-400">{lead.catatan || '-'}</p>
                    </div>
                  </div>

                  {session && (
                    <>
                      <div className="border-t border-gray-800 pt-3">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Session AI</h3>
                        <div className="space-y-2">
                          <div>
                            <span className="text-[10px] text-gray-600 uppercase">Flow Step</span>
                            <p className="text-xs font-mono text-amber-400">{session.flowStep}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-600 uppercase">Produk Session</span>
                            <p className="text-xs text-gray-300">{session.product || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-600 uppercase">Kota Session</span>
                            <p className="text-xs text-gray-300">{session.kota || '-'}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="flex-1 flex items-center justify-center bg-gray-950">
          <div className="text-center max-w-sm">
            <div className="w-20 h-20 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">💬</span>
            </div>
            <h2 className="text-xl font-bold text-gray-200 mb-2">Elang CRM Inbox</h2>
            <p className="text-sm text-gray-500 mb-6">
              Pilih percakapan di sebelah kiri untuk melihat riwayat chat dan membalas langsung sebagai Admin.
            </p>
            <div className="flex items-center justify-center gap-4 text-[10px] text-gray-600">
              <span className="flex items-center gap-1">🤖 <span>Bot Auto-Reply</span></span>
              <span className="flex items-center gap-1 text-blue-500">👤 <span>Admin Reply</span></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
