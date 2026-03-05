'use client';

import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { database, ref, set, get } from '@/lib/firebase';
import { Crown, Users, Plus, Search, Shield, Swords, LogOut } from 'lucide-react';
import type { Clan, ClanMember, Base, Building } from '@/types';
import Image from 'next/image';

const generateClanBase = (timestamp: number): Base => {
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7'];
  const buildings: Building[] = Array.from({ length: 5 }, (_, i) => ({
    id: `clan-repo-${i}`,
    name: `Clan Repo ${i + 1}`,
    type: 'repo' as const,
    level: 1,
    maxLevel: 10,
    health: 200,
    maxHealth: 200,
    damage: 20,
    position: [
      Math.cos((i / 5) * Math.PI * 2) * 4,
      0,
      Math.sin((i / 5) * Math.PI * 2) * 4,
    ] as [number, number, number],
    color: colors[i % colors.length],
    upgradeCost: 100,
  }));
  
  buildings.push({
    id: 'clan-fortress',
    name: 'Clan Fortress',
    type: 'follower',
    level: 1,
    maxLevel: 10,
    health: 1000,
    maxHealth: 1000,
    damage: 100,
    position: [0, 0, 0] as [number, number, number],
    color: '#e74c3c',
    upgradeCost: 500,
  });
  
  return {
    id: `clan-base-${timestamp}`,
    ownerId: '',
    ownerUsername: '',
    ownerAvatar: '',
    buildings,
    totalHealth: 2000,
    resources: 500,
    level: 1,
    isClanBase: true,
  };
};

export default function ClanManagement() {
  const { user, clan, setClan, myBase, addResources } = useGameStore();
  const [view, setView] = useState<'main' | 'create' | 'join'>('main');
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [availableClans, setAvailableClans] = useState<Clan[]>([]);
  
  const handleCreateClan = async () => {
    if (!user || !clanName || !clanTag || !database) return;
    setLoading(true);
    
    const now = Date.now();
    const clanId = `clan-${now}`;
    const newClan: Clan = {
      id: clanId,
      name: clanName,
      tag: clanTag.toUpperCase(),
      leaderId: user.uid,
      members: [{
        uid: user.uid,
        username: user.username,
        avatarUrl: user.avatarUrl,
        role: 'leader',
        joinedAt: now,
        contribution: 0,
      }],
      base: generateClanBase(now),
      totalWins: 0,
      createdAt: now,
    };
    
    try {
      await set(ref(database, `clans/${clanId}`), newClan);
      setClan(newClan);
      addResources(-200);
    } catch (error) {
      console.error('Error creating clan:', error);
    }
    
    setLoading(false);
    setView('main');
  };
  
  const handleLeaveClan = async () => {
    if (!clan || !user || !database) return;
    
    const updatedMembers = clan.members.filter((m) => m.uid !== user.uid);
    
    if (updatedMembers.length === 0) {
      await set(ref(database, `clans/${clan.id}`), null);
    } else {
      const newLeader = updatedMembers[0];
      const updated = {
        ...clan,
        members: updatedMembers.map((m) => ({
          ...m,
          role: m.uid === newLeader.uid ? 'leader' as const : m.role,
        })),
      };
      await set(ref(database, `clans/${clan.id}`), updated);
      setClan(updated);
    }
  };
  
  const loadAvailableClans = async () => {
    if (!database) return;
    setLoading(true);
    try {
      const snapshot = await get(ref(database, 'clans'));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const clans: Clan[] = Object.values(data);
        setAvailableClans(clans);
      } else {
        const now = Date.now();
        setAvailableClans([
          {
            id: 'clan-1',
            name: 'Open Source Warriors',
            tag: 'OSSW',
            leaderId: 'user1',
            members: [
              { uid: 'user1', username: 'DevLeader', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=DevLeader', role: 'leader', joinedAt: now, contribution: 1000 },
              { uid: 'user2', username: 'CodeMaster', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=CodeMaster', role: 'elder', joinedAt: now, contribution: 800 },
            ],
            base: generateClanBase(now),
            totalWins: 50,
            createdAt: now - 86400000 * 30,
          },
          {
            id: 'clan-2',
            name: 'GitHub Legends',
            tag: 'GHL',
            leaderId: 'user3',
            members: [
              { uid: 'user3', username: 'StarLord', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=StarLord', role: 'leader', joinedAt: now, contribution: 1500 },
            ],
            base: generateClanBase(now),
            totalWins: 75,
            createdAt: now - 86400000 * 60,
          },
        ]);
      }
    } catch (error: any) {
      if (error.code === 'PERMISSION_DENIED' || error.message?.includes('Permission denied')) {
        console.warn('Database permission denied for "clans" node. Using fallback clans.');
      } else {
        console.error('Error loading clans:', error);
      }
      const now = Date.now();
      setAvailableClans([
        {
          id: 'clan-1',
          name: 'Open Source Warriors',
          tag: 'OSSW',
          leaderId: 'user1',
          members: [
            { uid: 'user1', username: 'DevLeader', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=DevLeader', role: 'leader', joinedAt: now, contribution: 1000 },
            { uid: 'user2', username: 'CodeMaster', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=CodeMaster', role: 'elder', joinedAt: now, contribution: 800 },
          ],
          base: generateClanBase(now),
          totalWins: 50,
          createdAt: now - 86400000 * 30,
        },
        {
          id: 'clan-2',
          name: 'GitHub Legends',
          tag: 'GHL',
          leaderId: 'user3',
          members: [
            { uid: 'user3', username: 'StarLord', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=StarLord', role: 'leader', joinedAt: now, contribution: 1500 },
          ],
          base: generateClanBase(now),
          totalWins: 75,
          createdAt: now - 86400000 * 60,
        },
      ]);
    }
    setLoading(false);
  };
  
  const handleJoinClan = async (clanId: string) => {
    if (!user || !database) return;
    
    const targetClan = availableClans.find((c) => c.id === clanId);
    if (!targetClan) return;
    
    try {
      const timestamp = +new Date();
      const newMember: ClanMember = {
        uid: user.uid,
        username: user.username,
        avatarUrl: user.avatarUrl,
        role: 'member',
        joinedAt: timestamp,
        contribution: 0,
      };
      
      const updatedClan = {
        ...targetClan,
        members: [...targetClan.members, newMember],
      };
      
      await set(ref(database, `clans/${clanId}`), updatedClan);
      setClan(updatedClan);
      addResources(-50);
    } catch (error) {
      console.error('Error joining clan:', error);
    }
  };
  
  if (clan) {
    return (
      <div className="h-full flex flex-col bg-gray-900 p-4">
        <div className="bg-gradient-to-r from-purple-900 to-gray-900 rounded-2xl p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                [{clan.tag}] {clan.name}
              </h2>
              <div className="text-gray-400 mt-1">{clan.members.length}/10 members</div>
            </div>
            <button
              onClick={handleLeaveClan}
              className="flex items-center gap-2 px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg"
            >
              <LogOut className="w-4 h-4" />
              Leave
            </button>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-black/30 rounded-lg px-4 py-2">
              <div className="text-2xl font-bold text-yellow-400">{clan.totalWins}</div>
              <div className="text-xs text-gray-400">Total Wins</div>
            </div>
            <div className="bg-black/30 rounded-lg px-4 py-2">
              <div className="text-2xl font-bold text-purple-400">{clan.members.length}</div>
              <div className="text-xs text-gray-400">Members</div>
            </div>
          </div>
        </div>
        
        <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
          <Users className="w-5 h-5" />
          Members
        </h3>
        
        <div className="space-y-2 mb-4">
          {clan.members.map((member) => (
            <div key={member.uid} className="bg-gray-800 rounded-lg p-3 flex items-center gap-3">
              <div className="relative w-10 h-10 flex-shrink-0">
                <Image
                  src={member.avatarUrl}
                  alt={member.username}
                  fill
                  className="rounded-full"
                  unoptimized
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{member.username}</span>
                  {member.role === 'leader' && <Crown className="w-4 h-4 text-yellow-400" />}
                  {member.role === 'elder' && <Shield className="w-4 h-4 text-purple-400" />}
                </div>
                <div className="text-xs text-gray-400">{member.contribution} contribution</div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-auto pt-4 border-t border-gray-800">
          <div className="grid grid-cols-2 gap-3">
            <button className="flex items-center justify-center gap-2 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-white font-medium">
              <Swords className="w-5 h-5" />
              Clan Battle
            </button>
            <button className="flex items-center justify-center gap-2 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-white font-medium">
              <Shield className="w-5 h-5" />
              Clan Base
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col bg-gray-900 p-4">
      {view === 'main' && (
        <>
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">Clan System</h2>
            <p className="text-gray-400">Join forces with other developers!</p>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => setView('create')}
              disabled={!myBase || myBase.resources < 200}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                myBase && myBase.resources >= 200
                  ? 'bg-purple-600 hover:bg-purple-500 text-white'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              <Plus className="w-5 h-5" />
              Create Clan (200 💎)
            </button>
            
            <button
              onClick={() => {
                setView('join');
                loadAvailableClans();
              }}
              className="w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white"
            >
              <Search className="w-5 h-5" />
              Browse Clans (50 💎)
            </button>
          </div>
        </>
      )}
      
      {view === 'create' && (
        <>
          <button onClick={() => setView('main')} className="text-gray-400 hover:text-white mb-4">
            ← Back
          </button>
          
          <h2 className="text-xl font-bold text-white mb-4">Create Your Clan</h2>
          
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-sm">Clan Name</label>
              <input
                type="text"
                value={clanName}
                onChange={(e) => setClanName(e.target.value)}
                placeholder="Enter clan name"
                className="w-full mt-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            
            <div>
              <label className="text-gray-400 text-sm">Clan Tag (3-4 chars)</label>
              <input
                type="text"
                value={clanTag}
                onChange={(e) => setClanTag(e.target.value.slice(0, 4))}
                placeholder="TAG"
                maxLength={4}
                className="w-full mt-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500 uppercase"
              />
            </div>
            
            <button
              onClick={handleCreateClan}
              disabled={!clanName || !clanTag || loading}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-white font-bold disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Clan'}
            </button>
          </div>
        </>
      )}
      
      {view === 'join' && (
        <>
          <button onClick={() => setView('main')} className="text-gray-400 hover:text-white mb-4">
            ← Back
          </button>
          
          <h2 className="text-xl font-bold text-white mb-4">Available Clans</h2>
          
          <div className="mb-4">
            <input
              type="text"
              placeholder="Search clans..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-2">
            {availableClans
              .filter((c) => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((clan) => (
                <div key={clan.id} className="bg-gray-800 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">[{clan.tag}] {clan.name}</div>
                    <div className="text-sm text-gray-400">{clan.members.length} members • {clan.totalWins} wins</div>
                  </div>
                  <button
                    onClick={() => handleJoinClan(clan.id)}
                    className="px-3 py-1 bg-green-600 hover:bg-green-500 rounded-lg text-white text-sm font-medium"
                  >
                    Join
                  </button>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  );
}
