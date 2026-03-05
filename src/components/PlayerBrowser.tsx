'use client';

import { useState, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { database, ref, get } from '@/lib/firebase';
import { Users, Search, Sword, RefreshCw, Crown } from 'lucide-react';
import type { Base } from '@/types';
import Image from 'next/image';

export default function PlayerBrowser() {
  const { user, myBase, playerBases, setPlayerBases, setCurrentBattle, setBattleMode, setCurrentView } = useGameStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedBase, setSelectedBase] = useState<Base | null>(null);
  
  const generateAIBases = (count: number): Base[] => {
    const names = ['TensorFlow', 'React', 'Vue', 'Angular', 'Django', 'Flask', 'Rails', 'Spring', 'Laravel', 'Express'];
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#a29bfe', '#fd79a8'];
    
    return Array.from({ length: count }, (_, i) => {
      const username = names[i % names.length] || `Player${i}`;
      const level = Math.floor(Math.random() * 10) + 1;
      const repos = Math.floor(Math.random() * 20) + 5;
      const contributions = Math.floor(Math.random() * 500) + 100;
      const stars = Math.floor(Math.random() * 100) + 10;
      
      const buildings = Array.from({ length: Math.min(repos, 8) }, (_, j) => ({
        id: `enemy-repo-${j}`,
        name: `Repo ${j + 1}`,
        type: 'repo' as const,
        level: Math.floor(Math.random() * level) + 1,
        maxLevel: 10,
        health: 100 + contributions / 10,
        maxHealth: 100 + contributions / 10,
        damage: 10 + stars,
        position: [
          Math.cos((j / Math.min(repos, 8)) * Math.PI * 2) * (3 + (j % 3) * 1.5),
          0,
          Math.sin((j / Math.min(repos, 8)) * Math.PI * 2) * (3 + (j % 3) * 1.5),
        ] as [number, number, number],
        color: colors[j % colors.length],
        upgradeCost: 50 * Math.pow(1.5, j),
      }));
      
      return {
        id: `ai-${Date.now()}-${i}`,
        ownerId: `ai-${i}`,
        ownerUsername: username,
        ownerAvatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`,
        buildings,
        totalHealth: buildings.reduce((sum, b) => sum + b.health, 0),
        resources: stars * 10 + repos * 5,
        level,
      };
    });
  };

  const loadPlayerBases = async () => {
    if (!database) return;
    setLoading(true);
    try {
      const basesRef = ref(database, 'bases');
      const snapshot = await get(basesRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const bases = Object.values(data) as Base[];
        const filtered = bases.filter((b) => b.ownerId !== user?.uid);
        
        if (filtered.length === 0) {
          setPlayerBases(generateAIBases(5));
        } else {
          setPlayerBases([...bases, ...generateAIBases(3)]);
        }
      } else {
        setPlayerBases(generateAIBases(8));
      }
    } catch (error: any) {
      if (error.code === 'PERMISSION_DENIED' || error.message?.includes('Permission denied')) {
        console.warn('Database permission denied for "bases" node. Using AI-generated bases as fallback.');
      } else {
        console.error('Error loading bases:', error);
      }
      setPlayerBases(generateAIBases(8));
    }
    setLoading(false);
  };
  
  useEffect(() => {
    loadPlayerBases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const filteredBases = playerBases.filter((base) =>
    base.ownerUsername.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleAttack = (base: Base) => {
    setSelectedBase(base);
  };
  
  const confirmAttack = () => {
    if (!selectedBase || !myBase) return;
    
    setCurrentBattle({
      id: `battle-${Date.now()}`,
      attackerId: user!.uid,
      defenderId: selectedBase.ownerId,
      attackerUsername: user!.username,
      defenderUsername: selectedBase.ownerUsername,
      attackerAvatar: user!.avatarUrl,
      defenderAvatar: selectedBase.ownerAvatar,
      status: 'active',
      attackerScore: 0,
      defenderScore: 0,
      winner: null,
      units: [],
      startedAt: Date.now(),
    });
    setBattleMode('attacking');
    setCurrentView('battle');
  };
  
  return (
    <div className="h-full flex flex-col bg-gray-900">
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            Browse Players
          </h2>
          <button
            onClick={loadPlayerBases}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Search players..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid gap-3">
          {filteredBases.map((base) => (
            <div
              key={base.id}
              className="bg-gray-800 border border-gray-700 hover:border-purple-500 rounded-xl p-4 flex items-center gap-4 cursor-pointer transition-all"
              onClick={() => handleAttack(base)}
            >
              <div className="relative w-14 h-14 flex-shrink-0">
                <Image
                  src={base.ownerAvatar}
                  alt={base.ownerUsername}
                  fill
                  className="rounded-xl"
                  unoptimized
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{base.ownerUsername}</span>
                  <span className="flex items-center gap-1 text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                    <Crown className="w-3 h-3" />
                    Lv.{base.level}
                  </span>
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  {base.buildings.length} buildings • {Math.round(base.totalHealth)} HP
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-yellow-400 text-sm">💎 {base.resources}</span>
                  <span className="text-green-400 text-sm">🛡️ {base.buildings.length}</span>
                </div>
              </div>
              <button className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-white font-medium flex items-center gap-2">
                <Sword className="w-4 h-4" />
                Attack
              </button>
            </div>
          ))}
        </div>
        
        {filteredBases.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No players found matching &quot;{searchQuery}&quot;
          </div>
        )}
      </div>
      
      {selectedBase && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setSelectedBase(null)}>
          <div className="bg-gray-900 border border-purple-500/30 rounded-2xl p-6 w-96" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-4 mb-6">
              <div className="relative w-16 h-16 flex-shrink-0">
                <Image
                  src={selectedBase.ownerAvatar}
                  alt={selectedBase.ownerUsername}
                  fill
                  className="rounded-xl"
                  unoptimized
                />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">{selectedBase.ownerUsername}</h3>
                <div className="flex items-center gap-2 text-gray-400">
                  <Crown className="w-4 h-4 text-yellow-400" />
                  Level {selectedBase.level}
                </div>
              </div>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-gray-400">
                <span>Buildings:</span>
                <span className="text-white">{selectedBase.buildings.length}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Total Health:</span>
                <span className="text-red-400">{Math.round(selectedBase.totalHealth)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Resources:</span>
                <span className="text-yellow-400">{selectedBase.resources} 💎</span>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setSelectedBase(null)}
                className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmAttack}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 rounded-xl text-white font-bold flex items-center justify-center gap-2"
              >
                <Sword className="w-5 h-5" />
                Attack!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
