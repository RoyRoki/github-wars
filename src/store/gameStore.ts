import { create } from 'zustand';
import type { GitHubUser, Base, Battle, Achievement, LeaderboardEntry, Mission, Building, UnitType, Clan, ChatMessage, Trade, GameEvent, GitHubIssue } from '@/types';

export const UNIT_TYPES: UnitType[] = [
  { id: 'contributor', name: 'Contributor', type: 'contributor', damage: 10, health: 50, speed: 1, cost: 10, icon: '👨‍💻', description: 'Basic unit' },
  { id: 'star_collector', name: 'Star Collector', type: 'star_collector', damage: 25, health: 30, speed: 1.5, cost: 25, icon: '⭐', description: 'High damage, low health' },
  { id: 'issue_handler', name: 'Issue Handler', type: 'issue_handler', damage: 15, health: 40, speed: 1.2, cost: 15, icon: '🐛', description: 'Balanced unit' },
  { id: 'pr_merger', name: 'PR Merger', type: 'pr_merger', damage: 50, health: 100, speed: 0.8, cost: 50, icon: '🔀', description: 'Elite unit - high stats' },
  { id: 'code_ninja', name: 'Code Ninja', type: 'pr_merger', damage: 75, health: 80, speed: 1.3, cost: 80, icon: '🥷', description: 'Stealth attacker' },
  { id: 'bot_army', name: 'Bot Army', type: 'contributor', damage: 5, health: 150, speed: 0.5, cost: 40, icon: '🤖', description: 'Swarm unit - many bots' },
  { id: 'super_star', name: 'Super Star', type: 'star_collector', damage: 100, health: 60, speed: 2, cost: 150, icon: '🌟', description: 'Legendary unit' },
];

interface GameState {
  user: GitHubUser | null;
  myBase: Base | null;
  currentBattle: Battle | null;
  achievements: Achievement[];
  leaderboard: LeaderboardEntry[];
  missions: Mission[];
  clan: Clan | null;
  chatMessages: ChatMessage[];
  trades: Trade[];
  activeEvent: GameEvent | null;
  githubIssues: GitHubIssue[];
  playerBases: Base[];
  selectedUnits: UnitType[];
  isLoading: boolean;
  battleMode: 'idle' | 'attacking' | 'defending';
  currentView: 'base' | 'battle' | 'missions' | 'leaderboard' | 'clan' | 'chat' | 'trade' | 'events' | 'players';
  
  setUser: (user: GitHubUser | null) => void;
  setMyBase: (base: Base | null) => void;
  setCurrentBattle: (battle: Battle | null) => void;
  setBattleMode: (mode: 'idle' | 'attacking' | 'defending') => void;
  setCurrentView: (view: GameState['currentView']) => void;
  setAchievements: (achievements: Achievement[]) => void;
  unlockAchievement: (id: string) => void;
  setLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
  setMissions: (missions: Mission[]) => void;
  completeMission: (id: string) => void;
  setClan: (clan: Clan | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  setChatMessages: (messages: ChatMessage[]) => void;
  setTrades: (trades: Trade[]) => void;
  addTrade: (trade: Trade) => void;
  updateTrade: (tradeId: string, status: Trade['status']) => void;
  setActiveEvent: (event: GameEvent | null) => void;
  setGithubIssues: (issues: GitHubIssue[]) => void;
  setPlayerBases: (bases: Base[]) => void;
  selectUnit: (unit: UnitType) => void;
  deselectUnit: (unitType: UnitType['type']) => void;
  clearSelectedUnits: () => void;
  setIsLoading: (loading: boolean) => void;
  addResources: (amount: number) => void;
  spendResources: (amount: number) => boolean;
  upgradeBuilding: (buildingId: string) => boolean;
}

const generateBuildings = (repos: number, contributions: number, stars: number, followers: number): Building[] => {
  const buildings: Building[] = [];
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9', '#a29bfe', '#fd79a8'];
  
  const repoCount = Math.min(repos, 12);
  for (let i = 0; i < repoCount; i++) {
    const angle = (i / repoCount) * Math.PI * 2;
    const radius = 3 + (i % 3) * 1.5;
    const baseHealth = 100 + contributions / 10;
    const baseDamage = 10 + stars;
    const level = Math.floor(Math.random() * 5) + 1;
    
    buildings.push({
      id: `repo-${i}`,
      name: `Repo ${i + 1}`,
      type: 'repo',
      level,
      maxLevel: 10,
      health: baseHealth * (1 + level * 0.2),
      maxHealth: baseHealth * (1 + level * 0.2),
      damage: baseDamage * (1 + level * 0.1),
      position: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius],
      color: colors[i % colors.length],
      upgradeCost: Math.floor(50 * Math.pow(1.5, level)),
    });
  }
  
  if (followers > 0) {
    const level = Math.floor(followers / 100) + 1;
    const baseHealth = 500 + followers * 10;
    buildings.push({
      id: 'fortress',
      name: 'Fortress',
      type: 'follower',
      level,
      maxLevel: 10,
      health: baseHealth * (1 + level * 0.2),
      maxHealth: baseHealth * (1 + level * 0.2),
      damage: (50 + followers) * (1 + level * 0.1),
      position: [0, 0, 0],
      color: '#e74c3c',
      upgradeCost: Math.floor(100 * Math.pow(1.5, level)),
    });
  }
  
  return buildings;
};

export const useGameStore = create<GameState>((set, get) => ({
  user: null,
  myBase: null,
  currentBattle: null,
  achievements: [],
  leaderboard: [],
  missions: [],
  clan: null,
  chatMessages: [],
  trades: [],
  activeEvent: null,
  githubIssues: [],
  playerBases: [],
  selectedUnits: [],
  isLoading: false,
  battleMode: 'idle',
  currentView: 'base',
  
  setUser: (user) => {
    if (user) {
      const base: Base = {
        id: user.uid,
        ownerId: user.uid,
        ownerUsername: user.username,
        ownerAvatar: user.avatarUrl,
        buildings: generateBuildings(user.repos, user.contributions, user.stars, user.followers),
        totalHealth: 1000 + user.contributions * 2 + user.followers * 5,
        resources: user.stars * 10 + user.repos * 5,
        level: Math.floor((user.contributions + user.repos * 10) / 100) + 1,
      };
      set({ user, myBase: base });
    } else {
      set({ user: null, myBase: null });
    }
  },
  
  setMyBase: (base) => set({ myBase: base }),
  setCurrentBattle: (battle) => set({ currentBattle: battle }),
  setBattleMode: (mode) => set({ battleMode: mode }),
  setCurrentView: (view) => set({ currentView: view }),
  
  setAchievements: (achievements) => set({ achievements }),
  
  unlockAchievement: (id) => set((state) => ({
    achievements: state.achievements.map((a) =>
      a.id === id ? { ...a, unlocked: true } : a
    ),
  })),
  
  setLeaderboard: (leaderboard) => set({ leaderboard }),
  
  setMissions: (missions) => set({ missions }),
  
  completeMission: (id) => set((state) => ({
    missions: state.missions.map((m) =>
      m.id === id ? { ...m, completed: true } : m
    ),
  })),
  
  setClan: (clan) => set({ clan }),
  
  addChatMessage: (message) => set((state) => ({
    chatMessages: [...state.chatMessages.slice(-99), message],
  })),
  
  setChatMessages: (messages) => set({ chatMessages: messages }),
  
  setTrades: (trades) => set({ trades }),
  
  addTrade: (trade) => set((state) => ({
    trades: [...state.trades, trade],
  })),
  
  updateTrade: (tradeId, status) => set((state) => ({
    trades: state.trades.map((t) =>
      t.id === tradeId ? { ...t, status } : t
    ),
  })),
  
  setActiveEvent: (event) => set({ activeEvent: event }),
  
  setGithubIssues: (issues) => set({ githubIssues: issues }),
  
  setPlayerBases: (bases) => set({ playerBases: bases }),
  
  selectUnit: (unit) => set((state) => {
    if (state.selectedUnits.find((u) => u.type === unit.type)) return state;
    return { selectedUnits: [...state.selectedUnits, unit] };
  }),
  
  deselectUnit: (unitType) => set((state) => ({
    selectedUnits: state.selectedUnits.filter((u) => u.type !== unitType),
  })),
  
  clearSelectedUnits: () => set({ selectedUnits: [] }),
  
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  addResources: (amount) => set((state) => {
    if (!state.myBase) return state;
    return {
      myBase: {
        ...state.myBase,
        resources: state.myBase.resources + amount,
      },
    };
  }),
  
  spendResources: (amount) => {
    const state = get();
    if (!state.myBase || state.myBase.resources < amount) return false;
    set({
      myBase: {
        ...state.myBase,
        resources: state.myBase.resources - amount,
      },
    });
    return true;
  },
  
  upgradeBuilding: (buildingId) => {
    const state = get();
    if (!state.myBase) return false;
    
    const building = state.myBase.buildings.find((b) => b.id === buildingId);
    if (!building || building.level >= building.maxLevel) return false;
    if (state.myBase.resources < building.upgradeCost) return false;
    
    const newBuildings = state.myBase.buildings.map((b) => {
      if (b.id !== buildingId) return b;
      const newLevel = b.level + 1;
      return {
        ...b,
        level: newLevel,
        health: b.maxHealth * 1.2,
        maxHealth: b.maxHealth * 1.2,
        damage: b.damage * 1.1,
        upgradeCost: Math.floor(b.upgradeCost * 1.5),
      };
    });
    
    set({
      myBase: {
        ...state.myBase,
        buildings: newBuildings,
        resources: state.myBase.resources - building.upgradeCost,
      },
    });
    return true;
  },
}));
