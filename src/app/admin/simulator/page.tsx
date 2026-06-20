'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  interactive?: any;
}

export default function ChatSimulator() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [waNumber, setWaNumber] = useState('6281234567890'); // Default test number
  const [sessionData, setSessionData] = useState<any>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (text: string, interactionId?: string) => {
    if (!text && !interactionId) return;

    const newUserMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          waNumber,
          message: text,
          type: interactionId ? 'interactive' : 'text',
          interactionId
        }),
      });

      const data = await res.json();
      
      if (data.success) {
        const botMsg: Message = {
          role: 'assistant',
          content: data.aiResponse.reply,
          timestamp: new Date(),
          interactive: data.aiResponse.interactive
        };
        setMessages(prev => [...prev, botMsg]);
        setSessionData(data.session);
      } else {
        console.error('Simulation failed:', data.error);
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 font-sans overflow-hidden">
      {/* Left Panel: Session State Inspector */}
      <div className="w-80 border-r border-gray-800 bg-gray-900 flex flex-col">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            AI Brain Inspector
          </h2>
          <p className="text-xs text-gray-500 mt-1">Live tracking of database state</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <label className="text-[10px] uppercase tracking-wider text-gray-600 font-bold block mb-2">Test Number</label>
            <input 
              type="text" 
              value={waNumber} 
              onChange={(e) => setWaNumber(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </section>

          {sessionData && (
            <>
              <section>
                <label className="text-[10px] uppercase tracking-wider text-gray-600 font-bold block mb-2">Flow Step</label>
                <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg text-sm font-mono">
                  {sessionData.flowStep}
                </div>
              </section>

              <section>
                <label className="text-[10px] uppercase tracking-wider text-gray-600 font-bold block mb-2">City / Location</label>
                <div className="text-gray-300 text-sm px-3">{sessionData.kota || '-'}</div>
              </section>

              <section>
                <label className="text-[10px] uppercase tracking-wider text-gray-600 font-bold block mb-2">Selected Product</label>
                <div className="text-gray-300 text-sm px-3 uppercase text-xs">{sessionData.product?.replace(/_/g, ' ') || '-'}</div>
              </section>

              <section>
                <label className="text-[10px] uppercase tracking-wider text-gray-600 font-bold block mb-2">Data Collected (JSON)</label>
                <pre className="bg-gray-800/50 p-3 rounded-lg text-[11px] overflow-x-auto text-gray-400 font-mono">
                  {JSON.stringify(sessionData.dataCollected, null, 2)}
                </pre>
              </section>
            </>
          )}

          {!sessionData && (
            <div className="h-40 flex flex-col items-center justify-center text-gray-600 italic text-center p-4">
              <svg className="w-8 h-8 mb-2 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <p className="text-xs">Send a message to start tracking session</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Chat Interface */}
      <div className="flex-1 flex flex-col relative bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat opacity-95">
        <div className="absolute inset-0 bg-gray-950/80 pointer-events-none"></div>

        {/* Chat Header */}
        <header className="relative z-10 px-6 py-4 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white shadow-lg">
              EP
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-100">Elang Property Assistant (AI)</h1>
              <p className="text-[11px] text-emerald-500 font-medium">Online • Minimax m2.5 FREE</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-gray-800/50 p-1 rounded-xl border border-gray-800">
            <a href="/admin" className="px-4 py-1.5 rounded-lg text-xs font-bold text-gray-400 hover:text-white hover:bg-gray-800 transition-all">
              Leads Table
            </a>
            <a href="/admin/simulator" className="px-4 py-1.5 rounded-lg text-xs font-bold bg-gray-700 text-white shadow-sm transition-all">
              Chat Simulator
            </a>
          </nav>
        </header>

        {/* Chat Messages */}
        <div 
          ref={scrollRef}
          className="relative z-10 flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth"
        >
          {messages.length === 0 && (
            <div className="h-full flex flex-col justify-center items-center text-center opacity-50">
              <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4">
                📱
              </div>
              <p className="text-sm font-semibold max-w-xs mb-2">Simulasi Chat Kosong</p>
              <p className="text-xs max-w-xs">Sebagai konsumen, ketik 'Halo' atau pesan salam untuk memulai percakapan WhatsApp baru.</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-md ${
                msg.role === 'user' 
                  ? 'bg-emerald-700 text-white rounded-tr-none' 
                  : 'bg-gray-800 text-gray-200 rounded-tl-none border border-gray-700'
              }`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                
                {/* Interactive Elements (Buttons) */}
                {msg.interactive && msg.interactive.type === 'buttons' && (
                  <div className="mt-3 space-y-2">
                    {msg.interactive.buttons.map((btn: any) => (
                      <button
                        key={btn.id}
                        onClick={() => sendMessage(btn.title, btn.id)}
                        className="w-full py-2 bg-gray-700 hover:bg-gray-600 text-emerald-400 text-xs font-bold rounded-lg transition-colors border border-gray-600"
                      >
                        {btn.title}
                      </button>
                    ))}
                  </div>
                )}

                {/* Interactive Elements (List) */}
                {msg.interactive && msg.interactive.type === 'list' && (
                  <div className="mt-3">
                    <div className="text-[10px] text-gray-500 mb-2 font-bold uppercase tracking-widest">{msg.interactive.buttonText}</div>
                    <div className="space-y-1">
                      {msg.interactive.sections[0].rows.map((row: any) => (
                        <button
                          key={row.id}
                          onClick={() => sendMessage(row.title, row.id)}
                          className="w-full text-left px-3 py-2 bg-gray-700/50 hover:bg-emerald-900/40 rounded-lg group transition-all border border-gray-700"
                        >
                          <div className="text-xs font-bold text-gray-200 group-hover:text-emerald-300">{row.title}</div>
                          {row.description && <div className="text-[10px] text-gray-500 group-hover:text-gray-400">{row.description}</div>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-[10px] opacity-40 mt-1 text-right">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-800 rounded-2xl px-4 py-3 rounded-tl-none border border-gray-700 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="relative z-10 p-6 bg-gray-900 border-t border-gray-800">
          <div className="max-w-3xl mx-auto flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage(input)}
              placeholder="Tulis pesan sebagai konsumen untuk memulai chat..."
              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              disabled={loading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 px-6 rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-900/20"
            >
              Kirim
            </button>
          </div>
          <p className="text-center text-[10px] text-gray-600 mt-4 uppercase tracking-[0.2em]">
            Mode Simulasi — Data akan masuk ke database dummy/test
          </p>
        </div>
      </div>
    </div>
  );
}
