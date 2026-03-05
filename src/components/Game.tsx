'use client';

import { useState, useEffect, useCallback } from 'react';
import { signInWithPopup, signOut, githubProvider, auth, database, ref, set, get, onValue, serverTimestamp, onAuthStateChanged } from '@/lib/firebase';
import { useGameStore } from '@/store/gameStore';
import { Github, Sword, Crown, Users, Star, Trophy, Target, Loader2, Home, MessageCircle, Coins, Flame } from 'lucide-react';
import GameCanvas from './GameCanvas';
import PlayerBrowser from './PlayerBrowser';
import ClanManagement from './ClanManagement';
import ChatPanel from './ChatPanel';
import TradePanel from './TradePanel';
import GitHubMissions from './GitHubMissions';
import EventsPanel from './EventsPanel';
import BuildingUpgradeModal from './BuildingUpgradeModal';
import UnitSelectionPanel from './UnitSelectionPanel';
import type { GitHubUser, Achievement, LeaderboardEntry, Mission, Base, Building } from '@/types';
import Image from 'next/image';

interface GitHubRepoResponse {
  stargazers_count: number;
}

interface GitHubEventResponse {
  type: string;
}

interface FirebaseUserWithReloadInfo {
  uid: string;
  reloadUserInfo: {
    screenName: string;
  };
  email: string | null;
}

const generateAIBase = (level: number): Base => {
  const names = ['TensorFlow', 'React', 'Vue', 'Angular', 'Django', 'Flask', 'Rails', 'Spring'];
  const username = names[Math.floor(Math.random() * names.length)];
  const repos = Math.floor(Math.random() * 20) + 5 + level * 2;
  const contributions = Math.floor(Math.random() * 500) + 100 + level * 50;
  const stars = Math.floor(Math.random() * 100) + 10 + level * 10;
  const followers = Math.floor(Math.random() * 50) + 5 + level * 5;
  
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#a29bfe', '#fd79a8'];
  const buildings: Building[] = [];
  
  for (let i = 0; i < Math.min(repos, 12); i++) {
    const angle = (i / Math.min(repos, 12)) * Math.PI * 2;
    const radius = 3 + (i % 3) * 1.5;
    const buildingLevel = Math.floor(Math.random() * level) + 1;
    buildings.push({
      id: `enemy-repo-${i}`,
      name: `Repo ${i + 1}`,
      type: 'repo',
      level: buildingLevel,
      maxLevel: 10,
      health: 100 + contributions / 10,
      maxHealth: 100 + contributions / 10,
      damage: 10 + stars,
      position: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius],
      color: colors[i % colors.length],
      upgradeCost: Math.floor(50 * Math.pow(1.5, buildingLevel)),
    });
  }
  
  buildings.push({
    id: 'enemy-fortress',
    name: 'Fortress',
    type: 'follower',
    level: Math.floor(followers / 100) + 1,
    maxLevel: 10,
    health: 500 + followers * 10,
    maxHealth: 500 + followers * 10,
    damage: 50 + followers,
    position: [0, 0, 0],
    color: '#e74c3c',
    upgradeCost: Math.floor(100 * Math.pow(1.5, Math.floor(followers / 100) + 1)),
  });
  
  return {
    id: `ai-${Date.now()}`,
    ownerId: `ai-${level}`,
    ownerUsername: username,
    ownerAvatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`,
    buildings,
    totalHealth: buildings.reduce((sum, b) => sum + b.health, 0),
    resources: stars * 10 + repos * 5,
    level,
  };
};

const defaultAchievements: Achievement[] = [
  { id: 'first_battle', name: 'First Blood', description: 'Win your first battle', icon: '⚔️', requirement: 1, type: 'wins', reward: 100, unlocked: false },
  { id: 'contributor', name: 'Contributor', description: 'Make 100 contributions', icon: '📊', requirement: 100, type: 'contributions', reward: 200, unlocked: false },
  { id: 'repo_master', name: 'Repo Master', description: 'Have 10 repositories', icon: '📚', requirement: 10, type: 'repos', reward: 150, unlocked: false },
  { id: 'star_gazer', name: 'Star Gazer', description: 'Earn 50 stars', icon: '⭐', requirement: 50, type: 'stars', reward: 300, unlocked: false },
  { id: 'popular', name: 'Popular', description: 'Get 25 followers', icon: '👥', requirement: 25, type: 'followers', reward: 250, unlocked: false },
  { id: 'warrior', name: 'Warrior', description: 'Win 10 battles', icon: '🗡️', requirement: 10, type: 'wins', reward: 500, unlocked: false },
  { id: 'legend', name: 'Legend', description: 'Win 50 battles', icon: '👑', requirement: 50, type: 'wins', reward: 1000, unlocked: false },
  { id: 'destroyer', name: 'Destroyer', description: 'Destroy 100 buildings', icon: '💥', requirement: 100, type: 'wins', reward: 750, unlocked: false },
  { id: 'rich', name: 'Rich', description: 'Collect 5000 resources', icon: '💎', requirement: 5000, type: 'wins', reward: 500, unlocked: false },
  { id: 'social', name: 'Social Butterfly', description: 'Join a clan', icon: '🤝', requirement: 1, type: 'wins', reward: 200, unlocked: false },
];

const defaultMissions: Mission[] = [
  { id: 'm1', title: 'First Attack', description: 'Win your first battle', difficulty: 'easy', reward: 50, requirement: 1, completed: false, type: 'battle' },
  { id: 'm2', title: 'Base Defense', description: 'Defend your base 3 times', difficulty: 'medium', reward: 100, requirement: 3, completed: false, type: 'battle' },
  { id: 'm3', title: 'Resource Collector', description: 'Collect 500 resources', difficulty: 'easy', reward: 75, requirement: 500, completed: false, type: 'collect' },
  { id: 'm4', title: 'Repo Destroyer', description: 'Destroy 50 buildings', difficulty: 'hard', reward: 200, requirement: 50, completed: false, type: 'battle' },
  { id: 'm5', title: 'Clan Member', description: 'Join a clan', difficulty: 'easy', reward: 100, requirement: 1, completed: false, type: 'battle' },
  { id: 'm6', title: 'Trader', description: 'Complete 5 trades', difficulty: 'medium', reward: 150, requirement: 5, completed: false, type: 'collect' },
];

export default function Game() {
  const { user, myBase, achievements, leaderboard, setUser, setCurrentBattle, setBattleMode, setAchievements, setLeaderboard, setMissions, addResources, isLoading, setIsLoading } = useGameStore();
  const [view, setView] = useState<'base' | 'battle' | 'leaderboard' | 'missions' | 'shop' | 'players' | 'clan' | 'chat' | 'trade' | 'events'>('base');
  const [enemyBase, setEnemyBase] = useState<Base | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [attackingUnits, setAttackingUnits] = useState<number>(0);
  const [battleScore, setBattleScore] = useState(0);
  const [gameMessage, setGameMessage] = useState('');

  const fetchGitHubData = useCallback(async (firebaseUser: FirebaseUserWithReloadInfo) => {
    try {
      const response = await fetch(`https://api.github.com/users/${firebaseUser.reloadUserInfo.screenName}`);
      if (!response.ok) throw new Error('Failed to fetch GitHub data');
      
      const data = await response.json();
      
      const reposResponse = await fetch(`https://api.github.com/users/${data.login}/repos?per_page=100`);
      const repos = await reposResponse.json();
      const totalStars = repos.reduce((sum: number, repo: GitHubRepoResponse) => sum + repo.stargazers_count, 0);
      
      const contributionsResponse = await fetch(`https://api.github.com/users/${data.login}/events?per_page=100`);
      const events = await contributionsResponse.json();
      const contributions = events.filter((e: GitHubEventResponse) => e.type === 'PushEvent').length * 10;
      
      return { ...data, contributions, total_stars: totalStars };
    } catch (error) {
      console.error('GitHub API error:', error);
      return null;
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    if (!database) return;
    const leaderboardRef = ref(database, 'leaderboard');
    onValue(leaderboardRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const entries = Object.values(data) as LeaderboardEntry[];
        const sorted = entries.sort((a, b) => b.score - a.score).slice(0, 10);
        setLeaderboard(sorted);
      } else {
        setLeaderboard([
          { username: 'TensorFlow', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=TensorFlow', score: 15000, wins: 45, battles: 60 },
          { username: 'React', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=React', score: 12500, wins: 38, battles: 52 },
          { username: 'Vue', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Vue', score: 10000, wins: 30, battles: 45 },
          { username: 'Django', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Django', score: 8000, wins: 25, battles: 38 },
          { username: 'Flutter', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Flutter', score: 7500, wins: 22, battles: 35 },
        ]);
      }
    }, (error) => {
      console.error('Leaderboard read error:', error);
      setLeaderboard([
        { username: 'TensorFlow', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=TensorFlow', score: 15000, wins: 45, battles: 60 },
        { username: 'React', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=React', score: 12500, wins: 38, battles: 52 },
        { username: 'Vue', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Vue', score: 10000, wins: 30, battles: 45 },
        { username: 'Django', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Django', score: 8000, wins: 25, battles: 38 },
        { username: 'Flutter', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Flutter', score: 7500, wins: 22, battles: 35 },
      ]);
    });
  }, [setLeaderboard]);

  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !user) {
        setIsLoading(true);
        try {
          const userRef = ref(database!, `users/${firebaseUser.uid}`);
          const userSnapshot = await get(userRef);
          
          let gameUser: GitHubUser | null = null;
          
          if (userSnapshot.exists()) {
            gameUser = userSnapshot.val() as GitHubUser;
          } else {
            // Fallback to fetching from GitHub if user data not in DB
            // This might happen if they logged in but DB write failed
            const githubData = await fetchGitHubData(firebaseUser as unknown as FirebaseUserWithReloadInfo);
            if (githubData) {
              gameUser = {
                uid: firebaseUser.uid,
                username: githubData.login,
                avatarUrl: githubData.avatar_url,
                email: githubData.email || firebaseUser.email || '',
                contributions: githubData.contributions,
                repos: githubData.public_repos,
                stars: githubData.total_stars || 0,
                followers: githubData.followers,
                joinedAt: githubData.created_at,
              };
            }
          }

          if (gameUser) {
            setUser(gameUser);
            setAchievements(defaultAchievements);
            setMissions(defaultMissions);
            loadLeaderboard();
          }
        } catch (error) {
          console.error('Auth persistence error:', error);
          
          // Try to fallback to GitHub if we can't read from DB (e.g. permission denied)
          try {
            const githubData = await fetchGitHubData(firebaseUser as unknown as FirebaseUserWithReloadInfo);
            if (githubData) {
              const gameUser: GitHubUser = {
                uid: firebaseUser.uid,
                username: githubData.login,
                avatarUrl: githubData.avatar_url,
                email: githubData.email || firebaseUser.email || '',
                contributions: githubData.contributions,
                repos: githubData.public_repos,
                stars: githubData.total_stars || 0,
                followers: githubData.followers,
                joinedAt: githubData.created_at,
              };
              setUser(gameUser);
              setAchievements(defaultAchievements);
              setMissions(defaultMissions);
              loadLeaderboard();
            }
          } catch (fallbackError) {
            console.error('GitHub fallback failed:', fallbackError);
          }
        }
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [auth, user, setUser, setIsLoading, setAchievements, setMissions, loadLeaderboard, fetchGitHubData]);

  const startBattle = () => {
    if (!myBase) return;
    const level = Math.floor(myBase.level * 0.8) + 1;
    const enemy = generateAIBase(level);
    setEnemyBase(enemy);
    setBattleMode('attacking');
    setView('battle');
    setBattleScore(0);
    setAttackingUnits(myBase.resources > 100 ? 5 : 3);
    setGameMessage(`Attacking ${enemy.ownerUsername}'s base!`);
  };

  const attackBuilding = (buildingId: string) => {
    if (!enemyBase || attackingUnits <= 0) return;
    
    const building = enemyBase.buildings.find(b => b.id === buildingId);
    if (!building) return;
    
    const damage = myBase ? Math.floor(myBase.buildings.reduce((sum, b) => sum + b.damage, 0) / myBase.buildings.length) : 50;
    building.health -= damage;
    setAttackingUnits(prev => prev - 1);
    setBattleScore(prev => prev + damage);
    
    if (building.health <= 0) {
      setGameMessage(`Destroyed ${building.name}!`);
      setEnemyBase({
        ...enemyBase,
        buildings: enemyBase.buildings.filter(b => b.id !== buildingId),
        totalHealth: enemyBase.buildings.filter(b => b.id !== buildingId).reduce((sum, b) => sum + b.health, 0),
      });
      
      if (enemyBase.buildings.filter(b => b.id !== buildingId).length === 0) {
        winBattle();
      }
    } else {
      setSelectedBuilding(buildingId);
    }
  };

  const winBattle = async () => {
    if (!myBase || !enemyBase || !database) return;
    
    const reward = enemyBase.resources + Math.floor(enemyBase.level * 50);
    addResources(reward);
    setGameMessage(`Victory! +${reward} resources!`);
    setBattleMode('idle');
    
    if (user) {
      const statsRef = ref(database, `users/${user.uid}/stats`);
      const snapshot = await get(statsRef);
      const stats = snapshot.val() || { wins: 0, battles: 0, resources: 0 };
      await set(statsRef, {
        wins: stats.wins + 1,
        battles: stats.battles + 1,
        resources: myBase.resources + reward,
      });
      
      const leaderboardRef = ref(database, `leaderboard/${user.uid}`);
      await set(leaderboardRef, {
        username: user.username,
        avatarUrl: user.avatarUrl,
        score: (stats.wins + 1) * 100 + (myBase.resources + reward),
        wins: stats.wins + 1,
        battles: stats.battles + 1,
      });
    }
    
    setTimeout(() => {
      setEnemyBase(null);
      setView('base');
    }, 2000);
  };

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setCurrentBattle(null);
    setBattleMode('idle');
  };

  const handleGitHubLogin = async () => {
    if (!auth || !database || !githubProvider) return;
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, githubProvider);
      const firebaseUser = result.user;
      
      const githubData = await fetchGitHubData(firebaseUser as unknown as FirebaseUserWithReloadInfo);
      
      if (githubData) {
        const gameUser: GitHubUser = {
          uid: firebaseUser.uid,
          username: githubData.login,
          avatarUrl: githubData.avatar_url,
          email: githubData.email || firebaseUser.email || '',
          contributions: githubData.contributions,
          repos: githubData.public_repos,
          stars: githubData.total_stars || 0,
          followers: githubData.followers,
          joinedAt: githubData.created_at,
        };

        const userRef = ref(database, `users/${firebaseUser.uid}`);
        try {
          await set(userRef, gameUser);
          
          // Generate initial base if it doesn't exist
          const baseRef = ref(database, `bases/${firebaseUser.uid}`);
          const baseSnapshot = await get(baseRef);
          
          if (!baseSnapshot.exists()) {
            const initialBase: Base = {
              id: firebaseUser.uid,
              ownerId: firebaseUser.uid,
              ownerUsername: gameUser.username,
              ownerAvatar: gameUser.avatarUrl,
              buildings: [
                {
                  id: 'fortress',
                  name: 'Fortress',
                  type: 'follower',
                  level: 1,
                  maxLevel: 10,
                  health: 500,
                  maxHealth: 500,
                  damage: 50,
                  position: [0, 0, 0],
                  color: '#e74c3c',
                  upgradeCost: 100,
                }
              ],
              totalHealth: 500,
              resources: 100,
              level: 1,
            };
            await set(baseRef, initialBase);
          }
        } catch (dbError) {
          console.error('Database write failed during login:', dbError);
        }

        setUser(gameUser);
        setAchievements(defaultAchievements);
        setMissions(defaultMissions);
        loadLeaderboard();
      }
    } catch (error) {
      console.error('Login error:', error);
    }
    setIsLoading(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
        <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-8 max-w-md w-full text-center border border-purple-500/30">
          <div className="mb-6">
            <Sword className="w-16 h-16 mx-auto text-yellow-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">GitHub Wars</h1>
          <p className="text-gray-400 mb-8">Build your base. Attack others. Become the ultimate developer!</p>
          
          <button
            onClick={handleGitHubLogin}
            disabled={isLoading}
            className="w-full bg-gray-800 hover:bg-gray-700 text-white px-6 py-4 rounded-xl font-semibold flex items-center justify-center gap-3 transition-all border border-gray-600"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Github className="w-6 h-6" />}
            {isLoading ? 'Connecting...' : 'Login with GitHub'}
          </button>
          
          <p className="text-xs text-gray-500 mt-4">
            Your GitHub data will be used to generate your unique base
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex flex-col">
      <header className="bg-black/40 backdrop-blur-lg border-b border-purple-500/30 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Sword className="w-8 h-8 text-yellow-400" />
              <h1 className="text-2xl font-bold text-white">GitHub Wars</h1>
            </div>
            {myBase && (
              <div className="flex items-center gap-4 ml-6">
                <div className="flex items-center gap-2 bg-purple-500/20 px-3 py-1 rounded-full">
                  <Crown className="w-4 h-4 text-yellow-400" />
                  <span className="text-purple-300 font-medium">Level {myBase.level}</span>
                </div>
                <div className="flex items-center gap-2 bg-blue-500/20 px-3 py-1 rounded-full">
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="text-blue-300 font-medium">{myBase.resources} 💎</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative w-10 h-10 flex-shrink-0">
              <Image
                src={user.avatarUrl}
                alt={user.username}
                fill
                className="rounded-full border-2 border-purple-500"
                unoptimized
              />
            </div>
            <div>
              <div className="text-white font-medium">{user.username}</div>
              <div className="text-xs text-gray-400">{user.contributions} contributions</div>
            </div>
            <button onClick={handleLogout} className="text-gray-400 hover:text-white transition-colors">
              Logout
            </button>
          </div>
        </div>
      </header>
      
      <nav className="bg-black/20 px-6 py-3 flex gap-2 overflow-x-auto">
        {[
          { id: 'base', icon: Home, label: 'Base' },
          { id: 'players', icon: Users, label: 'Players' },
          { id: 'battle', icon: Sword, label: 'Battle' },
          { id: 'missions', icon: Target, label: 'Missions' },
          { id: 'clan', icon: Crown, label: 'Clan' },
          { id: 'chat', icon: MessageCircle, label: 'Chat' },
          { id: 'trade', icon: Coins, label: 'Trade' },
          { id: 'events', icon: Flame, label: 'Events' },
          { id: 'leaderboard', icon: Trophy, label: 'Rank' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as typeof view)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
              view === item.id ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </nav>
      
      <main className="flex-1 flex overflow-hidden">
        {view === 'base' && (
          <div className="flex-1 flex">
            <div className="flex-1 relative">
              {myBase && (
                <GameCanvas
                  buildings={myBase.buildings}
                  selectedBuildingId={selectedBuilding || undefined}
                  onBuildingClick={setSelectedBuilding}
                />
              )}
              {gameMessage && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 text-white px-6 py-3 rounded-xl animate-bounce">
                  {gameMessage}
                </div>
              )}
              
              {selectedBuilding && myBase && (
                <BuildingUpgradeModal
                  building={myBase.buildings.find(b => b.id === selectedBuilding)!}
                  onClose={() => setSelectedBuilding(null)}
                />
              )}
            </div>
            
            <div className="w-80 bg-black/40 backdrop-blur-lg border-l border-purple-500/30 p-4 overflow-y-auto">
              <h3 className="text-lg font-bold text-white mb-4">Your Base</h3>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-purple-500/20 p-3 rounded-lg">
                  <div className="text-2xl font-bold text-purple-300">{user.repos}</div>
                  <div className="text-xs text-gray-400">Repositories</div>
                </div>
                <div className="bg-yellow-500/20 p-3 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-300">{user.stars}</div>
                  <div className="text-xs text-gray-400">Stars</div>
                </div>
                <div className="bg-green-500/20 p-3 rounded-lg">
                  <div className="text-2xl font-bold text-green-300">{user.contributions}</div>
                  <div className="text-xs text-gray-400">Contributions</div>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <div className="text-2xl font-bold text-blue-300">{user.followers}</div>
                  <div className="text-xs text-gray-400">Followers</div>
                </div>
              </div>
              
              <button
                onClick={startBattle}
                className="w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
              >
                <Sword className="w-5 h-5" />
                Attack!
              </button>
              
              <h4 className="text-sm font-bold text-gray-400 mt-6 mb-3">Achievements</h4>
              <div className="space-y-2">
                {achievements.slice(0, 4).map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`p-3 rounded-lg flex items-center gap-3 ${
                      achievement.unlocked ? 'bg-yellow-500/20' : 'bg-gray-800/50'
                    }`}
                  >
                    <span className="text-2xl">{achievement.icon}</span>
                    <div>
                      <div className={`text-sm font-medium ${achievement.unlocked ? 'text-yellow-300' : 'text-gray-500'}`}>
                        {achievement.name}
                      </div>
                      <div className="text-xs text-gray-500">{achievement.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {view === 'battle' && (
          <div className="flex-1 flex">
            <div className="flex-1 relative">
              {enemyBase && (
                <>
                  <GameCanvas
                    buildings={enemyBase.buildings}
                    selectedBuildingId={selectedBuilding || undefined}
                    onBuildingClick={attackBuilding}
                    damagedBuildingIds={enemyBase.buildings.filter(b => b.health < b.maxHealth).map(b => b.id)}
                  />
                  <div className="absolute top-4 left-4 bg-black/80 text-white px-4 py-2 rounded-lg">
                    <div className="text-sm text-gray-400">Enemy Base</div>
                    <div className="font-bold">{enemyBase.ownerUsername}</div>
                    <div className="text-xs text-red-400">Level {enemyBase.level}</div>
                  </div>
                  <div className="absolute top-4 right-4 bg-black/80 text-white px-4 py-2 rounded-lg">
                    <div className="text-sm text-gray-400">Units Remaining</div>
                    <div className="font-bold text-green-400">{attackingUnits} ⚔️</div>
                  </div>
                </>
              )}
              {!enemyBase && (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Sword className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                    <h3 className="text-xl font-bold text-white mb-2">Ready for Battle?</h3>
                    <p className="text-gray-400 mb-4">Find an enemy base to attack</p>
                    <button
                      onClick={startBattle}
                      className="bg-red-600 hover:bg-red-500 text-white px-8 py-3 rounded-xl font-bold"
                    >
                      Find Battle
                    </button>
                  </div>
                </div>
              )}
              {gameMessage && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/80 text-white px-6 py-3 rounded-xl">
                  {gameMessage}
                </div>
              )}
            </div>
            
            <div className="w-80 bg-black/40 backdrop-blur-lg border-l border-purple-500/30 p-4 flex flex-col gap-4 overflow-y-auto">
              {enemyBase && <UnitSelectionPanel />}
              
              <h3 className="text-lg font-bold text-white">Battle Info</h3>
              
              {myBase && enemyBase && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-gray-800/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="relative w-8 h-8 flex-shrink-0">
                        <Image src={user.avatarUrl} alt="" fill className="rounded-full" unoptimized />
                      </div>
                      <span className="text-white font-medium">{user.username}</span>
                    </div>
                    <div className="text-green-400 font-bold">{myBase.resources}</div>
                  </div>
                  
                  <div className="text-center text-gray-500">VS</div>
                  
                  <div className="flex items-center justify-between bg-gray-800/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="relative w-8 h-8 flex-shrink-0">
                        <Image src={enemyBase.ownerAvatar} alt="" fill className="rounded-full" unoptimized />
                      </div>
                      <span className="text-white font-medium">{enemyBase.ownerUsername}</span>
                    </div>
                    <div className="text-red-400 font-bold">{enemyBase.resources}</div>
                  </div>
                  
                  <div className="bg-purple-500/20 p-4 rounded-lg">
                    <div className="text-sm text-gray-400 mb-1">Score</div>
                    <div className="text-3xl font-bold text-purple-300">{battleScore}</div>
                  </div>
                  
                  <button
                    onClick={() => {
                      setEnemyBase(null);
                      setBattleMode('idle');
                      setView('base');
                    }}
                    className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg"
                  >
                    Retreat
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        
        {view === 'missions' && <GitHubMissions />}
        
        {view === 'leaderboard' && (
          <div className="flex-1 p-6 overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">Leaderboard</h2>
            <div className="max-w-2xl">
              <div className="space-y-3">
                {leaderboard.map((entry, index) => (
                  <div
                    key={entry.username}
                    className={`flex items-center gap-4 p-4 rounded-xl ${
                      index === 0
                        ? 'bg-yellow-500/20 border border-yellow-500/30'
                        : index === 1
                        ? 'bg-gray-400/20 border border-gray-400/30'
                        : index === 2
                        ? 'bg-orange-500/20 border border-orange-500/30'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold ${
                      index === 0 ? 'bg-yellow-500 text-black' :
                      index === 1 ? 'bg-gray-400 text-black' :
                      index === 2 ? 'bg-orange-500 text-black' :
                      'bg-gray-700 text-white'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="relative w-12 h-12 flex-shrink-0">
                      <Image src={entry.avatarUrl} alt={entry.username} fill className="rounded-full" unoptimized />
                    </div>
                    <div className="flex-1">

                      <div className="font-bold text-white">{entry.username}</div>
                      <div className="text-sm text-gray-400">{entry.wins} wins / {entry.battles} battles</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-purple-300">{entry.score.toLocaleString()}</div>
                      <div className="text-xs text-gray-500">points</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'players' && <PlayerBrowser />}
        {view === 'clan' && <ClanManagement />}
        {view === 'chat' && <ChatPanel />}
        {view === 'trade' && <TradePanel />}
        {view === 'events' && <EventsPanel />}
      </main>
    </div>
  );
}
