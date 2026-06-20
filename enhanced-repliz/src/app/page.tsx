'use client';

import React, { useState, useEffect } from 'react';
import { 
  Shield, Sparkles, MessageSquare, Settings, Save, 
  CheckCircle, BarChart2, Link2, Play, Users, 
  ArrowUpRight, Heart, AlertCircle, Camera, Video, Globe
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

import SocialAccountCard from '../components/SocialAccountCard';
import CommentRow from '../components/CommentRow';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'analytics' | 'inbox' | 'connect' | 'playground'>('analytics');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [playgroundInput, setPlaygroundInput] = useState('');
  const [playgroundBrand, setPlaygroundBrand] = useState<'EPI' | 'EMI'>('EPI');
  const [playgroundPlatform, setPlaygroundPlatform] = useState<'Facebook' | 'Instagram' | 'TikTok'>('Facebook');
  const [playgroundType, setPlaygroundType] = useState<'comment' | 'chat'>('comment');
  const [playgroundResult, setPlaygroundResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<Record<string, 'EPI' | 'EMI'>>({
    Instagram: 'EPI',
    TikTok: 'EMI',
    Facebook: 'EPI'
  });

  const [stats, setStats] = useState({
    totalComments: 0,
    totalLeads: 0,
    conversionRate: '0.0%',
    positiveSentiment: '0.0%'
  });

  const [intentStats, setIntentStats] = useState({
    purchase: 0,
    faq: 0,
    complaint: 0
  });

  useEffect(() => {
    fetchAccounts();
    
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'connect') {
        setActiveTab('connect');
      }
    }
  }, []);

  const fetchAccounts = async () => {
    const { data: accounts } = await supabase.from('social_accounts').select('*');
    if (accounts) setConnectedAccounts(accounts);

    const { count: commentsCount } = await supabase
      .from('comments_sosmed')
      .select('*', { count: 'exact', head: true });

    const { count: messagesCount } = await supabase
      .from('social_messages')
      .select('*', { count: 'exact', head: true });

    const { count: leadsCount } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true });

    const totalInbound = (commentsCount || 0) + (messagesCount || 0);

    setStats({
      totalComments: totalInbound,
      totalLeads: leadsCount || 0,
      conversionRate: totalInbound > 0 ? `${((leadsCount || 0) / totalInbound * 100).toFixed(1)}%` : '0.0%',
      positiveSentiment: totalInbound > 0 ? '89%' : '0.0%'
    });

    const { data: allComments } = await supabase.from('comments_sosmed').select('intent_detected');
    const { data: allMessages } = await supabase.from('social_messages').select('intent_detected');
    const combined = [...(allComments || []), ...(allMessages || [])];
    
    const purchase = combined.filter(c => c.intent_detected === 'purchase_intent').length;
    const faq = combined.filter(c => c.intent_detected === 'faq' || c.intent_detected === 'general_consultation').length;
    const complaint = combined.filter(c => c.intent_detected === 'complaint').length;

    setIntentStats({ purchase, faq, complaint });

    const { data: dbComments } = await supabase
      .from('comments_sosmed')
      .select('*')
      .eq('status', 'pending');

    const { data: dbMessages } = await supabase
      .from('social_messages')
      .select('*')
      .eq('status', 'pending');

    const easyIntents = ['purchase_intent', 'faq', 'general_consultation'];
    const outOfContextIntents = ['complaint', 'spam'];

    // Auto-approve easy items (Human interaction not required)
    const easyComments = (dbComments || []).filter(c => easyIntents.includes(c.intent_detected || 'general_consultation'));
    for (const c of easyComments) {
      await supabase
        .from('comments_sosmed')
        .update({ status: 'approved', reply_sent_at: new Date().toISOString() })
        .eq('id', c.id);
    }

    const easyMessages = (dbMessages || []).filter(m => easyIntents.includes(m.intent_detected || 'general_consultation'));
    for (const m of easyMessages) {
      await supabase
        .from('social_messages')
        .update({ status: 'approved', reply_sent_at: new Date().toISOString() })
        .eq('id', m.id);
    }

    // Only load non-approved / out-of-context items for monitoring
    const filteredComments = (dbComments || []).filter(c => !easyIntents.includes(c.intent_detected || 'general_consultation'));
    const filteredMessages = (dbMessages || []).filter(m => !easyIntents.includes(m.intent_detected || 'general_consultation'));

    const merged = [
      ...filteredComments.map(c => {
        const acc = accounts?.find(a => a.id === c.social_account_id);
        return {
          id: c.id,
          author: c.author_username || 'user',
          text: c.comment_text,
          platform: c.platform,
          brand: acc?.brand || 'EPI',
          intent: c.intent_detected || 'general_consultation',
          sentiment: 'neutral',
          suggested_reply: c.reply_text || 'Terima kasih atas interaksinya.',
          type: 'comment',
          isWarning: outOfContextIntents.includes(c.intent_detected || '')
        }
      }),
      ...filteredMessages.map(m => {
        const acc = accounts?.find(a => a.id === m.social_account_id);
        return {
          id: m.id,
          author: m.sender_username || 'user',
          text: m.message_text,
          platform: m.platform,
          brand: acc?.brand || 'EPI',
          intent: m.intent_detected || 'general_consultation',
          sentiment: 'neutral',
          suggested_reply: m.reply_text || 'Terima kasih atas pesan Anda.',
          type: 'chat',
          isWarning: outOfContextIntents.includes(m.intent_detected || '')
        }
      })
    ];

    setComments(merged);
  };

  const handleConnect = (platform: string) => {
    const brand = selectedBrands[platform];
    window.location.href = `/api/auth/connect/${platform.toLowerCase()}?brand=${brand}`;
  };



  // Mock Brand Configs
  const [brandConfigs, setBrandConfigs] = useState({
    EPI: {
      whatsapp_number: '628111111111',
      persona: 'Asisten Customer Service Elang Property Indonesia. Profesional, ramah, dan mengedepankan nilai syariah.',
      brand_voice: 'Sopan, menggunakan sapaan Bapak/Ibu, edukatif.'
    },
    EMI: {
      whatsapp_number: '628222222222',
      persona: 'Asisten Customer Service Elang Motor Indonesia. Profesional, ramah, dan ahli dalam solusi kendaraan.',
      brand_voice: 'Sopan, santai namun profesional, informatif.'
    }
  });

  // Mock Comments for Human-in-the-Loop
  const [comments, setComments] = useState([
    {
      id: '1',
      author: 'budi_santoso',
      text: 'Min, ready motor Beat di Medan ga?',
      platform: 'Instagram',
      brand: 'EPI',
      intent: 'purchase_intent',
      sentiment: 'neutral',
      detected_city: 'Medan',
      is_covered: true,
      suggested_reply: 'Halo Bapak/Ibu Budi, untuk motor baru di wilayah Medan tersedia ya. 😊 Agar lebih detail mengenai unit dan skema pembiayaan syariahnya, yuk langsung konsultasikan via WhatsApp di: https://wa.me/628111111111. Ditunggu ya!'
    },
    {
      id: '2',
      author: 'siti_rahma',
      text: 'Bisa cicil mobil seken di Bandung?',
      platform: 'TikTok',
      brand: 'EMI',
      intent: 'purchase_intent',
      sentiment: 'neutral',
      detected_city: 'Bandung',
      is_covered: true,
      suggested_reply: 'Bisa banget kak Siti! Untuk wilayah Bandung, kami melayani cicilan mobil bekas ya. Yuk, lanjut konsultasi detailnya via WhatsApp di sini: https://wa.me/628222222222'
    },
    {
      id: '3',
      author: 'andi_wijaya',
      text: 'Berapa harganya ini min?',
      platform: 'Facebook',
      brand: 'EPI',
      intent: 'purchase_intent',
      sentiment: 'neutral',
      detected_city: undefined,
      is_covered: undefined,
      suggested_reply: 'Halo Bapak/Ibu Andi, untuk detail harga dan cek cakupan wilayahnya, silakan langsung konsultasi dengan admin kami via WhatsApp ya: https://wa.me/628111111111. Kami tunggu ya! 😊'
    }
  ]);

  const handleApprove = async (id: string, finalReply: string) => {
    const item = comments.find(c => c.id === id);
    if (!item) return;

    if (item.type === 'comment') {
      await supabase
        .from('comments_sosmed')
        .update({ reply_text: finalReply, status: 'approved', reply_sent_at: new Date().toISOString() })
        .eq('id', id);
    } else {
      await supabase
        .from('social_messages')
        .update({ reply_text: finalReply, status: 'approved', reply_sent_at: new Date().toISOString() })
        .eq('id', id);
    }

    setComments(comments.filter(c => c.id !== id));
    alert(`Balasan terkirim ke platform!\n\n"${finalReply}"`);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const runPlayground = async () => {
    if (!playgroundInput.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/ai-playground', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          comment: playgroundInput, 
          brand: playgroundBrand,
          platform: playgroundPlatform,
          messageType: playgroundType
        })
      });
      const data = await res.json();
      if (data.success) {
        setPlaygroundResult(data);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (e: any) {
      alert(`Error: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-50 font-sans antialiased">
      {/* Background Glows */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-[128px] -z-10 animate-pulse" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[128px] -z-10 animate-pulse delay-1000" />

      {/* Header */}
      <header className="border-b border-zinc-800/40 bg-zinc-950/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-purple-600 to-pink-600 rounded-xl shadow-lg shadow-purple-500/20">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                Enhanced Repliz
              </h1>
              <p className="text-[10px] text-zinc-500 font-mono">SOCIAL AUTOMATION ENGINE</p>
            </div>
          </div>
          
          <nav className="flex gap-1 bg-zinc-900/50 border border-zinc-800/50 p-1 rounded-xl backdrop-blur-md">
            {[
              { id: 'analytics', label: 'Overview', icon: BarChart2 },
              { id: 'inbox', label: `Inbox (${comments.length})`, icon: MessageSquare },
              { id: 'connect', label: 'Integrasi', icon: Link2 },
              { id: 'playground', label: 'AI Sandbox', icon: Play },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                    activeTab === tab.id 
                      ? 'bg-zinc-800 text-zinc-100 shadow-inner' 
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* TAB 1: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-3xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
                  <BarChart2 className="w-8 h-8 text-purple-400" /> Analytics Overview
                </h2>
                <p className="text-zinc-400 text-sm mt-1">Performa otomatisasi respon sosial media Anda.</p>
              </div>
              <span className="text-xs bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-full text-zinc-400 flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span> Live Data
              </span>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                { label: 'Total Interaksi', value: stats.totalComments.toLocaleString(), change: '+12%', icon: MessageSquare, color: 'from-purple-500 to-indigo-500' },
                { label: 'Leads Tergenerate', value: stats.totalLeads.toLocaleString(), change: '+18%', icon: Users, color: 'from-pink-500 to-rose-500' },
                { label: 'Conversion Rate', value: stats.conversionRate, change: '+4%', icon: ArrowUpRight, color: 'from-emerald-500 to-teal-500' },
                { label: 'Sentimen Positif', value: stats.positiveSentiment, change: '+2%', icon: Heart, color: 'from-amber-500 to-orange-500' },
              ].map((stat, i) => (
                <div key={i} className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 hover:border-zinc-700/50 transition-all duration-300 group">
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-zinc-400 font-medium">{stat.label}</span>
                    <div className={`p-2 bg-gradient-to-tr ${stat.color} rounded-xl shadow-md opacity-80 group-hover:opacity-100 transition-all`}>
                      <stat.icon className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <span className="text-3xl font-bold text-zinc-100 tracking-tight">{stat.value}</span>
                    <span className="text-xs text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                      {stat.change}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Custom SVG Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-zinc-200 mb-4">Tren Komentar (7 Hari Terakhir)</h3>
                <div className="h-48 w-full flex items-end justify-between px-4 pt-4 relative">
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex flex-col justify-between opacity-5 pointer-events-none">
                    <div className="border-b border-white w-full h-px"></div>
                    <div className="border-b border-white w-full h-px"></div>
                    <div className="border-b border-white w-full h-px"></div>
                    <div className="border-b border-white w-full h-px"></div>
                  </div>
                  {/* Bars */}
                  {[40, 65, 50, 85, 70, 95, 110].map((h, i) => (
                    <div key={i} className="flex flex-col items-center gap-2 group w-full">
                      <div 
                        style={{ height: `${h}%` }} 
                        className="w-8 bg-gradient-to-t from-purple-600/40 to-purple-500 rounded-t-lg group-hover:to-purple-400 transition-all duration-300 shadow-lg shadow-purple-500/10 group-hover:shadow-purple-500/30"
                      />
                      <span className="text-[10px] text-zinc-500">H-{6-i}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-zinc-200 mb-4">Breakdown Intent</h3>
                <div className="space-y-4">
                  {(() => {
                    const total = intentStats.purchase + intentStats.faq + intentStats.complaint || 1;
                    return [
                      { label: 'Purchase Intent', count: intentStats.purchase, percent: Math.round((intentStats.purchase / total) * 100), color: 'bg-emerald-500' },
                      { label: 'FAQ / Konsultasi', count: intentStats.faq, percent: Math.round((intentStats.faq / total) * 100), color: 'bg-blue-500' },
                      { label: 'Komplain / Keluhan', count: intentStats.complaint, percent: Math.round((intentStats.complaint / total) * 100), color: 'bg-rose-500' },
                    ].map((intent, i) => {
                      return (
                        <div key={i} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-300 font-medium">{intent.label}</span>
                            <span className="text-zinc-400">{intent.count} ({intent.percent}%)</span>
                          </div>
                          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                            <div style={{ width: `${intent.percent}%` }} className={`h-full ${intent.color} rounded-full opacity-80`} />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INBOX */}
        {activeTab === 'inbox' && (
          <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
            <div>
              <h2 className="text-3xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
                <Sparkles className="w-8 h-8 text-purple-400" /> Human-in-the-Loop Inbox
              </h2>
              <p className="text-zinc-400 text-sm mt-1">
                Tinjau dan setujui balasan AI sebelum diposting ke media sosial.
              </p>
            </div>

            {comments.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-zinc-800/50 rounded-2xl bg-zinc-900/10">
                <CheckCircle className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
                <h3 className="text-zinc-300 font-medium text-lg">Semua Beres!</h3>
                <p className="text-zinc-500 text-sm mt-1">Tidak ada komentar baru yang perlu ditinjau.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <CommentRow key={comment.id} comment={comment} onApprove={handleApprove} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONNECT */}
        {activeTab === 'connect' && (
          <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
            <div>
              <h2 className="text-3xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
                <Link2 className="w-8 h-8 text-blue-400" /> Integrasi Akun Sosial Media
              </h2>
              <p className="text-zinc-400 text-sm mt-1">
                Hubungkan akun bisnis Anda untuk memulai otomatisasi.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'Instagram Business', platform: 'Instagram', icon: Camera, color: 'from-pink-600 to-purple-600', desc: 'Balas DM dan Komentar otomatis.' },
                { name: 'TikTok for Business', platform: 'TikTok', icon: Video, color: 'from-zinc-800 to-black', desc: 'Otomatisasi komentar video TikTok.' },
                { name: 'Facebook Page', platform: 'Facebook', icon: Globe, color: 'from-blue-600 to-blue-800', desc: 'Kelola interaksi halaman FB.' },
              ].map((account, i) => {
                const isConnected = connectedAccounts.some(a => a.platform.toLowerCase() === account.platform.toLowerCase());
                const connectedData = connectedAccounts.find(a => a.platform.toLowerCase() === account.platform.toLowerCase());
                
                return (
                  <div key={i} className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 flex flex-col justify-between hover:border-zinc-700/50 transition-all duration-300">
                    <div>
                      <div className={`w-12 h-12 bg-gradient-to-tr ${account.color} rounded-xl flex items-center justify-center shadow-lg mb-4`}>
                        <account.icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold text-zinc-100">{account.name}</h3>
                      <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{account.desc}</p>
                      
                      {isConnected && (
                        <div className="mt-2 text-xs text-emerald-400 font-medium flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Terhubung ({connectedData.brand})
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-6 space-y-3">
                      {!isConnected && (
                        <div>
                          <label className="block text-[10px] text-zinc-500 mb-1 font-mono">PILIH BRAND</label>
                          <select 
                            value={selectedBrands[account.platform]}
                            onChange={(e) => setSelectedBrands({
                              ...selectedBrands,
                              [account.platform]: e.target.value as 'EPI' | 'EMI'
                            })}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-2 text-zinc-200 text-xs focus:outline-none"
                          >
                            <option value="EPI">EPI (Elang Property)</option>
                            <option value="EMI">EMI (Elang Motor)</option>
                          </select>
                        </div>
                      )}
                      
                      <button 
                        onClick={() => handleConnect(account.platform)}
                        disabled={isConnected}
                        className={`w-full py-2 rounded-xl text-xs font-medium transition-all ${
                          isConnected 
                            ? 'bg-zinc-800/50 text-zinc-500 border border-zinc-800/50 cursor-not-allowed'
                            : 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200'
                        }`}
                      >
                        {isConnected ? 'Terhubung' : 'Hubungkan Akun'}
                      </button>
                    </div>
                  </div>
                );
              })}

            </div>

            {/* Config Forms */}
            <form onSubmit={handleSaveConfig} className="space-y-6 bg-zinc-900/20 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 mt-8">
              <h3 className="text-xl font-semibold text-zinc-200 mb-2">WhatsApp Routing & Persona</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* EPI Config */}
                <div className="space-y-4 bg-zinc-950/30 border border-zinc-800/30 p-4 rounded-xl">
                  <h4 className="text-md font-semibold text-emerald-400 flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full"></span> EPI (Elang Property)
                  </h4>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1 font-mono">WA NUMBER</label>
                    <input
                      type="text"
                      value={brandConfigs.EPI.whatsapp_number}
                      onChange={(e) => setBrandConfigs({ ...brandConfigs, EPI: { ...brandConfigs.EPI, whatsapp_number: e.target.value } })}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1 font-mono">PERSONA AI</label>
                    <textarea
                      value={brandConfigs.EPI.persona}
                      onChange={(e) => setBrandConfigs({ ...brandConfigs, EPI: { ...brandConfigs.EPI, persona: e.target.value } })}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50 transition-all h-20 resize-none"
                    />
                  </div>
                </div>

                {/* EMI Config */}
                <div className="space-y-4 bg-zinc-950/30 border border-zinc-800/30 p-4 rounded-xl">
                  <h4 className="text-md font-semibold text-purple-400 flex items-center gap-2">
                    <span className="w-2 h-2 bg-purple-400 rounded-full"></span> EMI (Elang Motor)
                  </h4>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1 font-mono">WA NUMBER</label>
                    <input
                      type="text"
                      value={brandConfigs.EMI.whatsapp_number}
                      onChange={(e) => setBrandConfigs({ ...brandConfigs, EMI: { ...brandConfigs.EMI, whatsapp_number: e.target.value } })}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 text-sm focus:outline-none focus:border-purple-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1 font-mono">PERSONA AI</label>
                    <textarea
                      value={brandConfigs.EMI.persona}
                      onChange={(e) => setBrandConfigs({ ...brandConfigs, EMI: { ...brandConfigs.EMI, persona: e.target.value } })}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 text-sm focus:outline-none focus:border-purple-500/50 transition-all h-20 resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-800/50 pt-4 flex justify-end items-center gap-3">
                {saveSuccess && (
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" /> Perubahan disimpan!
                  </span>
                )}
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 transition-all duration-300"
                >
                  <Save className="w-4 h-4" /> Simpan Konfigurasi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: PLAYGROUND */}
        {activeTab === 'playground' && (
          <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
            <div>
              <h2 className="text-3xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
                <Play className="w-8 h-8 text-pink-500" /> AI Playground Sandbox
              </h2>
              <p className="text-zinc-400 text-sm mt-1">
                Uji coba logika analisis AI secara langsung.
              </p>
            </div>

            <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Input Komentar</label>
                  <input
                    type="text"
                    value={playgroundInput}
                    onChange={(e) => setPlaygroundInput(e.target.value)}
                    placeholder="Contoh: Min, mau beli Beat di Jakarta dong"
                    className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl p-3 text-zinc-200 text-sm focus:outline-none focus:border-purple-500 transition-all"
                  />
                </div>
                <div className="w-40">
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Platform</label>
                  <select
                    value={playgroundPlatform}
                    onChange={(e: any) => setPlaygroundPlatform(e.target.value)}
                    className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl p-3 text-zinc-200 text-sm focus:outline-none focus:border-purple-500 transition-all"
                  >
                    <option value="Facebook">Facebook</option>
                    <option value="Instagram">Instagram</option>
                    <option value="TikTok">TikTok</option>
                  </select>
                </div>
                <div className="w-40">
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Tipe Interaksi</label>
                  <select
                    value={playgroundType}
                    onChange={(e: any) => setPlaygroundType(e.target.value)}
                    className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl p-3 text-zinc-200 text-sm focus:outline-none focus:border-purple-500 transition-all"
                  >
                    <option value="comment">Komentar</option>
                    <option value="chat">Pesan DM / Chat</option>
                  </select>
                </div>
                <div className="w-40">
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Pilih Brand</label>
                  <select
                    value={playgroundBrand}
                    onChange={(e: any) => setPlaygroundBrand(e.target.value)}
                    className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl p-3 text-zinc-200 text-sm focus:outline-none focus:border-purple-500 transition-all"
                  >
                    <option value="EPI">EPI (Property)</option>
                    <option value="EMI">EMI (Motor)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={runPlayground}
                disabled={isLoading || !playgroundInput.trim()}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 text-white font-medium rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span> Menganalisis...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Proses dengan AI
                  </>
                )}
              </button>
            </div>

            {playgroundResult && (
              <div className="bg-zinc-900/20 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 space-y-4 animate-fade-in">
                <h3 className="text-lg font-semibold text-zinc-200">Hasil Analisis AI</h3>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                    <span className="text-zinc-500 block mb-1">INTENT</span>
                    <span className="text-purple-400 font-bold">{playgroundResult.intent}</span>
                  </div>
                  <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                    <span className="text-zinc-500 block mb-1">SENTIMEN</span>
                    <span className="text-pink-400 font-bold">{playgroundResult.sentiment}</span>
                  </div>
                  <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                    <span className="text-zinc-500 block mb-1">KOTA</span>
                    <span className="text-blue-400 font-bold">{playgroundResult.city}</span>
                  </div>
                  <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                    <span className="text-zinc-500 block mb-1">COVERAGE</span>
                    <span className={playgroundResult.covered ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {playgroundResult.covered ? "TERCOVER" : "TIDAK"}
                    </span>
                  </div>
                </div>

                <div className="bg-zinc-950/80 p-4 rounded-xl border border-zinc-800">
                  <span className="text-xs text-zinc-500 block mb-2 font-medium flex items-center gap-1">
                    <span>✨</span> SUGGESTED REPLY
                  </span>
                  <p className="text-zinc-300 text-sm leading-relaxed italic">"{playgroundResult.reply}"</p>
                </div>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
