'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Home, Users, Sword, Target, Crown, MessageCircle, Coins, Flame, Trophy, Volume2, VolumeX } from 'lucide-react';

interface MobileNavProps {
  currentView: string;
  onViewChange: (view: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

const navItems = [
  { id: 'base', icon: Home, label: 'Base' },
  { id: 'players', icon: Users, label: 'Players' },
  { id: 'battle', icon: Sword, label: 'Battle' },
  { id: 'missions', icon: Target, label: 'Missions' },
  { id: 'clan', icon: Crown, label: 'Clan' },
  { id: 'chat', icon: MessageCircle, label: 'Chat' },
  { id: 'trade', icon: Coins, label: 'Trade' },
  { id: 'events', icon: Flame, label: 'Events' },
  { id: 'leaderboard', icon: Trophy, label: 'Rank' },
];

export default function MobileNav({ currentView, onViewChange, isMuted, onToggleMute }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 w-14 h-14 bg-purple-600 hover:bg-purple-500 rounded-full flex items-center justify-center shadow-lg shadow-purple-500/30"
      >
        <Menu className="w-6 h-6 text-white" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/60 z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="lg:hidden fixed right-0 top-0 bottom-0 w-72 bg-gray-900 z-50 border-l border-purple-500/30 flex flex-col"
            >
              <div className="p-4 flex items-center justify-between border-b border-gray-800">
                <h2 className="text-xl font-bold text-white">Menu</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="flex-1 p-4 overflow-y-auto">
                <div className="space-y-1">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        onViewChange(item.id);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                        currentView === item.id
                          ? 'bg-purple-600 text-white'
                          : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              </nav>

              <div className="p-4 border-t border-gray-800">
                <button
                  onClick={onToggleMute}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-xl text-gray-400 hover:text-white"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="hidden lg:flex items-center gap-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              currentView === item.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <item.icon className="w-4 h-4" />
            <span className="text-sm">{item.label}</span>
          </button>
        ))}
        <button
          onClick={onToggleMute}
          className="ml-4 p-2 text-gray-400 hover:text-white"
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>
    </>
  );
}
