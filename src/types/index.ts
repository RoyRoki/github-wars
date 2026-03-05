export interface GitHubUser {
  uid: string;
  username: string;
  avatarUrl: string;
  email?: string;
  contributions: number;
  repos: number;
  stars: number;
  followers: number;
  joinedAt: string;
}

export interface Building {
  id: string;
  name: string;
  type: 'repo' | 'contribution' | 'star' | 'follower';
  level: number;
  maxLevel: number;
  health: number;
  maxHealth: number;
  damage: number;
  position: [number, number, number];
  color: string;
  upgradeCost: number;
}

export interface Base {
  id: string;
  ownerId: string;
  ownerUsername: string;
  ownerAvatar: string;
  buildings: Building[];
  totalHealth: number;
  resources: number;
  level: number;
  isClanBase?: boolean;
  clanId?: string;
}

export interface UnitType {
  id: string;
  name: string;
  type: 'contributor' | 'star_collector' | 'issue_handler' | 'pr_merger';
  damage: number;
  health: number;
  speed: number;
  cost: number;
  icon: string;
  description: string;
}

export interface Unit {
  id: string;
  type: UnitType['type'];
  damage: number;
  health: number;
  maxHealth: number;
  speed: number;
  position: [number, number, number];
  isDead: boolean;
}

export interface Battle {
  id: string;
  attackerId: string;
  defenderId: string;
  attackerUsername: string;
  defenderUsername: string;
  attackerAvatar: string;
  defenderAvatar: string;
  status: 'active' | 'completed' | 'defender_revenge';
  attackerScore: number;
  defenderScore: number;
  winner: string | null;
  units: Unit[];
  startedAt: number;
  endedAt?: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  requirement: number;
  type: 'contributions' | 'repos' | 'stars' | 'followers' | 'battles' | 'wins';
  reward: number;
  unlocked: boolean;
}

export interface LeaderboardEntry {
  username: string;
  avatarUrl: string;
  score: number;
  wins: number;
  battles: number;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  reward: number;
  requirement: number;
  completed: boolean;
  type: 'battle' | 'collect' | 'upgrade' | 'github_issue';
  issueUrl?: string;
}

export interface Clan {
  id: string;
  name: string;
  tag: string;
  leaderId: string;
  members: ClanMember[];
  base: Base;
  totalWins: number;
  createdAt: number;
}

export interface ClanMember {
  uid: string;
  username: string;
  avatarUrl: string;
  role: 'leader' | 'elder' | 'member';
  joinedAt: number;
  contribution: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  message: string;
  roomId: string;
  timestamp: number;
}

export interface Trade {
  id: string;
  fromUid: string;
  fromUsername: string;
  toUid: string;
  toUsername: string;
  amount: number;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  createdAt: number;
}

export interface GameEvent {
  id: string;
  type: 'star_rush' | 'repo_defense' | 'pr_marathon' | 'clan_war';
  name: string;
  description: string;
  startTime: number;
  endTime: number;
  reward: number;
  target: number;
  progress: number;
  isActive: boolean;
}

export interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  labels: string[];
  state: 'open' | 'closed';
  html_url: string;
}
