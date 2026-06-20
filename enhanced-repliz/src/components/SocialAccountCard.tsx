import React from 'react';
import { Camera, Video, CheckCircle, XCircle } from 'lucide-react';

interface SocialAccountProps {
  platform: 'Instagram' | 'TikTok' | 'Facebook';
  accountName: string;
  brand: 'EPI' | 'EMI';
  isActive: boolean;
}

export default function SocialAccountCard({ platform, accountName, brand, isActive }: SocialAccountProps) {
  const getIcon = () => {
    switch (platform) {
      case 'Instagram': return <Camera className="w-6 h-6 text-pink-500" />;
      case 'TikTok': return <Video className="w-6 h-6 text-cyan-400" />;
      default: return <CheckCircle className="w-6 h-6 text-blue-500" />;
    }
  };

  return (
    <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-xl p-4 flex items-center justify-between hover:border-zinc-700 transition-all duration-300">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-zinc-800/50 rounded-lg">
          {getIcon()}
        </div>
        <div>
          <h4 className="text-zinc-200 font-medium">{accountName}</h4>
          <p className="text-zinc-400 text-sm flex items-center gap-2">
            <span>{platform}</span>
            <span className="w-1 h-1 bg-zinc-600 rounded-full"></span>
            <span className={`px-2 py-0.5 rounded text-xs ${brand === 'EPI' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-purple-500/10 text-purple-400'}`}>
              {brand}
            </span>
          </p>
        </div>
      </div>
      <div>
        {isActive ? (
          <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/5 px-2.5 py-1 rounded-full border border-emerald-500/20">
            <CheckCircle className="w-3 h-3" /> Aktif
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-zinc-500 bg-zinc-500/5 px-2.5 py-1 rounded-full border border-zinc-500/20">
            <XCircle className="w-3 h-3" /> Nonaktif
          </span>
        )}
      </div>
    </div>
  );
}
