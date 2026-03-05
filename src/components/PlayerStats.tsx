'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { Trophy, Star, Sword, Shield, Crown, Flame, TrendingUp, Lock, Check } from 'lucide-react';
import type { Achievement } from '@/types';
import Image from 'next/image';

interface PlayerStatsProps {
  username: string;
  avatarUrl: string;
  level: number;
  xp: number;
  achievements: Achievement[];
  stats: {
    battles: number;
    wins: number;
    resourcesCollected: number;
    buildingsDestroyed: number;
    totalDamage: number;
  };
}

const levelThresholds = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500];

export default function PlayerStats({ username, avatarUrl, level, xp, achievements, stats }: PlayerStatsProps) {
  const [activeTab, setActiveTab] = useState<'stats' | 'achievements'>('stats');
  const currentLevelXp = levelThresholds[Math.min(level, levelThresholds.length - 1)];
  const nextLevelXp = levelThresholds[Math.min(level + 1, levelThresholds.length - 1)];
  const progress = ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;

  const winRate = stats.battles > 0 ? Math.round((stats.wins / stats.battles) * 100) : 0;

  const statCards = [
    { icon: Sword, label: 'Battles', value: stats.battles, color: 'text-red-400', bg: 'bg-red-500/20' },
    { icon: Trophy, label: 'Wins', value: stats.wins, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
    { icon: TrendingUp, label: 'Win Rate', value: `${winRate}%`, color: 'text-green-400', bg: 'bg-green-500/20' },
    { icon: Star, label: 'Resources', value: stats.resourcesCollected, color: 'text-purple-400', bg: 'bg-purple-500/20' },
    { icon: Shield, label: 'Destroyed', value: stats.buildingsDestroyed, color: 'text-orange-400', bg: 'bg-orange-500/20' },
    { icon: Flame, label: 'Total DMG', value: stats.totalDamage, color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
  ];

  return (
    <div className="bg-gray-900/80 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
      <div className="flex items-center gap-4 mb-6">
        <div className="relative w-16 h-16 flex-shrink-0">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-full h-full"
          >
            <Image
              src={avatarUrl}
              alt={username}
              fill
              className="rounded-full border-2 border-purple-500"
              unoptimized
            />
          </motion.div>
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white">{username}</h3>
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Crown className="w-4 h-4 text-yellow-400" />
            Level {level}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">Progress to Level {level + 1}</span>
          <span className="text-purple-400">{xp}/{nextLevelXp} XP</span>
        </div>
        <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        {(['stats', 'achievements'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg font-medium transition-all ${
              activeTab === tab
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'stats' ? '📊 Stats' : '🏆 Achievements'}
          </button>
        ))}
      </div>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-2 gap-3">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`${stat.bg} rounded-xl p-3`}
            >
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                <span className="text-xs text-gray-400">{stat.label}</span>
              </div>
              <div className={`text-xl font-bold ${stat.color}`}>{stat.value.toLocaleString()}</div>
            </motion.div>
          ))}
        </div>
      )}

      {activeTab === 'achievements' && (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {achievements.map((achievement, index) => (
            <motion.div
              key={achievement.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                achievement.unlocked
                  ? 'bg-yellow-500/20 border border-yellow-500/30'
                  : 'bg-gray-800/50 border border-gray-700'
              }`}
            >
              <div className="text-2xl">{achievement.icon}</div>
              <div className="flex-1">
                <div className={`font-medium ${achievement.unlocked ? 'text-yellow-300' : 'text-gray-500'}`}>
                  {achievement.name}
                </div>
                <div className="text-xs text-gray-500">{achievement.description}</div>
              </div>
              {achievement.unlocked ? (
                <Check className="w-5 h-5 text-green-400" />
              ) : (
                <Lock className="w-4 h-4 text-gray-600" />
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
