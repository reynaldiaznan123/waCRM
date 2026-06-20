'use client';

import React, { useState } from 'react';
import { Send, Edit2, Check, AlertCircle, MapPin } from 'lucide-react';

interface CommentRowProps {
  comment: {
    id: string;
    author: string;
    text: string;
    platform: string;
    brand: string;
    intent: string;
    sentiment: string;
    detected_city?: string;
    is_covered?: boolean;
    suggested_reply: string;
    isWarning?: boolean;
  };
  onApprove: (id: string, finalReply: string) => void;
}

export default function CommentRow({ comment, onApprove }: CommentRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [replyText, setReplyText] = useState(comment.suggested_reply);

  const getIntentColor = (intent: string) => {
    switch (intent) {
      case 'purchase_intent': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'faq': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'complaint': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const getSentimentEmoji = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '😊';
      case 'negative': return '😞';
      default: return '😐';
    }
  };

  return (
    <div className={`bg-zinc-900/30 backdrop-blur-sm border rounded-xl p-5 hover:border-zinc-700/50 transition-all duration-300 ${comment.isWarning ? 'border-rose-500/30 bg-rose-950/5' : 'border-zinc-800/50'}`}>
      {comment.isWarning && (
        <div className="mb-4 flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-lg text-xs font-semibold">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>🚨 PERINGATAN: Pesan ini di luar konteks umum. Silakan cek secara mendalam!</span>
        </div>
      )}
      <div className="flex justify-between items-start gap-4 mb-3">
        <div>
          <span className="text-zinc-200 font-medium">@{comment.author}</span>
          <span className="text-zinc-500 text-xs ml-2">via {comment.platform}</span>
          <span className={`ml-2 px-2 py-0.5 rounded text-xs font-mono ${comment.brand === 'EPI' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-purple-500/10 text-purple-400'}`}>
            {comment.brand}
          </span>
        </div>
        <div className="flex gap-2">
          <span className={`px-2.5 py-1 rounded-full text-xs border ${getIntentColor(comment.intent)}`}>
            {comment.intent.replace('_', ' ')}
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs bg-zinc-800 border border-zinc-700 text-zinc-300">
            {getSentimentEmoji(comment.sentiment)} {comment.sentiment}
          </span>
        </div>
      </div>

      <p className="text-zinc-300 bg-zinc-800/30 p-3 rounded-lg border border-zinc-800/30 mb-4 italic text-sm">
        "{comment.text}"
      </p>

      {comment.detected_city && (
        <div className="flex items-center gap-2 mb-4 text-xs">
          <MapPin className="w-4 h-4 text-zinc-500" />
          <span className="text-zinc-400">Kota: <strong className="text-zinc-200">{comment.detected_city}</strong></span>
          {comment.is_covered ? (
            <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
              <Check className="w-3 h-3" /> Tercover
            </span>
          ) : (
            <span className="text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Belum Tercover
            </span>
          )}
        </div>
      )}

      <div className="bg-zinc-950/50 border border-zinc-800 rounded-lg p-3">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs text-purple-400 font-medium flex items-center gap-1">
            <span>✨</span> AI Suggested Reply
          </span>
          <button 
            onClick={() => setIsEditing(!isEditing)} 
            className="text-zinc-400 hover:text-zinc-200 text-xs flex items-center gap-1 bg-zinc-800/50 hover:bg-zinc-800 px-2 py-1 rounded transition-all"
          >
            <Edit2 className="w-3 h-3" /> {isEditing ? 'Batal' : 'Edit'}
          </button>
        </div>

        {isEditing ? (
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-md p-2 text-zinc-200 text-sm focus:outline-none focus:border-purple-500 transition-all h-24 resize-none"
          />
        ) : (
          <p className="text-zinc-300 text-sm leading-relaxed">{replyText}</p>
        )}

        <div className="mt-3 flex justify-end">
          <button
            onClick={() => {
              onApprove(comment.id, replyText);
              setIsEditing(false);
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-medium px-4 py-2 rounded-md shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 transition-all duration-300"
          >
            <Send className="w-3 h-3" /> Approve & Send
          </button>
        </div>
      </div>
    </div>
  );
}
