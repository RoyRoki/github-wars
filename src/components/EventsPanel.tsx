'use client';

import { useState, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { Trophy, Star, Shield, GitPullRequest, Clock, Check, Flame } from 'lucide-react';
import type { GameEvent } from '@/types';

export default function EventsPanel() {
  const { activeEvent, setActiveEvent, addResources } = useGameStore();
  const [selectedEvent, setSelectedEvent] = useState<GameEvent | null>(null);
  const [timeLeft, setTimeLeft] = useState('');
  
  useEffect(() => {
    if (!activeEvent) {
      const now = Date.now();
      const initialEvents: GameEvent[] = [
        {
          id: 'star_rush',
          type: 'star_rush',
          name: 'Star Rush',
          description: 'Collect stars from battles to earn bonus rewards!',
          startTime: now - 86400000,
          endTime: now + 86400000 * 3,
          reward: 500,
          target: 100,
          progress: 35,
          isActive: true,
        },
        {
          id: 'repo_defense',
          type: 'repo_defense',
          name: 'Repo Defense',
          description: 'Defend your base against waves of attackers!',
          startTime: now,
          endTime: now + 86400000 * 2,
          reward: 300,
          target: 10,
          progress: 4,
          isActive: true,
        },
      ];
      setActiveEvent(initialEvents[0]);
    }
  }, [activeEvent, setActiveEvent]);
  
  useEffect(() => {
    if (!activeEvent) return;
    
    const updateTime = () => {
      const remaining = activeEvent.endTime - Date.now();
      if (remaining <= 0) {
        setTimeLeft('Ended');
        return;
      }
      
      const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
      const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      
      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`);
      } else {
        setTimeLeft(`${minutes}m`);
      }
    };
    
    updateTime();
    const interval = setInterval(updateTime, 60000);
    
    return () => clearInterval(interval);
  }, [activeEvent]);
  
  const getEventIcon = (type: GameEvent['type']) => {
    switch (type) {
      case 'star_rush': return <Star className="w-6 h-6 text-yellow-400" />;
      case 'repo_defense': return <Shield className="w-6 h-6 text-blue-400" />;
      case 'pr_marathon': return <GitPullRequest className="w-6 h-6 text-purple-400" />;
      case 'clan_war': return <Trophy className="w-6 h-6 text-red-400" />;
    }
  };
  
  const getEventColor = (type: GameEvent['type']) => {
    switch (type) {
      case 'star_rush': return 'from-yellow-600 to-orange-600';
      case 'repo_defense': return 'from-blue-600 to-cyan-600';
      case 'pr_marathon': return 'from-purple-600 to-pink-600';
      case 'clan_war': return 'from-red-600 to-rose-600';
    }
  };
  
  const handleJoinEvent = () => {
    if (!selectedEvent) return;
    setActiveEvent(selectedEvent);
  };
  
  const handleClaimReward = () => {
    if (!activeEvent || activeEvent.progress < activeEvent.target) return;
    
    addResources(activeEvent.reward);
    setActiveEvent({
      ...activeEvent,
      isActive: false,
    });
  };
  
  return (
    <div className="h-full flex flex-col bg-gray-900 p-4">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <Flame className="w-6 h-6 text-orange-400" />
          Events
        </h2>
        <p className="text-gray-400 text-sm mt-1">Complete events for exclusive rewards!</p>
      </div>
      
      <div className="mb-6">
        <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          Active Event
        </h3>
        
        {activeEvent && (
          <div className={`bg-gradient-to-r ${getEventColor(activeEvent.type)} rounded-2xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                {getEventIcon(activeEvent.type)}
                <div>
                  <h4 className="text-xl font-bold text-white">{activeEvent.name}</h4>
                  <div className="flex items-center gap-1 text-white/70 text-sm">
                    <Clock className="w-4 h-4" />
                    {timeLeft} left
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-white">{activeEvent.reward}</div>
                <div className="text-white/70 text-sm">💎 reward</div>
              </div>
            </div>
            
            <p className="text-white/80 text-sm mb-4">{activeEvent.description}</p>
            
            <div className="bg-black/30 rounded-lg p-3 mb-3">
              <div className="flex justify-between text-white text-sm mb-2">
                <span>Progress</span>
                <span>{activeEvent.progress}/{activeEvent.target}</span>
              </div>
              <div className="h-2 bg-black/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white/80 rounded-full transition-all"
                  style={{ width: `${Math.min((activeEvent.progress / activeEvent.target) * 100, 100)}%` }}
                />
              </div>
            </div>
            
            {activeEvent.progress >= activeEvent.target && activeEvent.isActive ? (
              <button
                onClick={handleClaimReward}
                className="w-full py-3 bg-white text-gray-900 font-bold rounded-lg flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                Claim Reward!
              </button>
            ) : (
              <div className="text-center text-white/70 text-sm">
                {activeEvent.progress >= activeEvent.target
                  ? 'Event ended'
                  : `${activeEvent.target - activeEvent.progress} more to complete`}
              </div>
            )}
          </div>
        )}
      </div>
      
      <div>
        <h3 className="text-lg font-bold text-white mb-3">Upcoming Events</h3>
        
        <div className="space-y-3">
          {['pr_marathon', 'clan_war'].map((type) => {
            const eventType = type as GameEvent['type'];
            return (
              <div
                key={eventType}
                className="bg-gray-800 border border-gray-700 rounded-xl p-4 cursor-pointer hover:border-purple-500 transition-all"
                onClick={() => setSelectedEvent({
                  id: eventType,
                  type: eventType,
                  name: eventType === 'pr_marathon' ? 'PR Marathon' : 'Clan War',
                  description: eventType === 'pr_marathon'
                    ? 'Merge as many PRs as possible!'
                    : 'Battle against other clans!',
                  startTime: Date.now() + 86400000,
                  endTime: Date.now() + 86400000 * 4,
                  reward: eventType === 'pr_marathon' ? 400 : 1000,
                  target: eventType === 'pr_marathon' ? 20 : 5,
                  progress: 0,
                  isActive: false,
                })}
              >
                <div className="flex items-center gap-3">
                  {getEventIcon(eventType)}
                  <div className="flex-1">
                    <h4 className="text-white font-medium">
                      {eventType === 'pr_marathon' ? 'PR Marathon' : 'Clan War'}
                    </h4>
                    <p className="text-gray-400 text-sm">
                      Starts in 1 day • {eventType === 'pr_marathon' ? '400' : '1000'} 💎
                    </p>
                  </div>
                  <span className="text-gray-500 text-sm">Upcoming</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setSelectedEvent(null)}>
          <div className="bg-gray-900 border border-purple-500/30 rounded-2xl p-6 w-96" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              {getEventIcon(selectedEvent.type)}
              <h3 className="text-xl font-bold text-white">{selectedEvent.name}</h3>
            </div>
            
            <p className="text-gray-400 mb-4">{selectedEvent.description}</p>
            
            <div className="bg-gray-800 rounded-lg p-4 mb-4">
              <div className="flex justify-between text-gray-400 text-sm mb-2">
                <span>Target</span>
                <span className="text-white">{selectedEvent.target}</span>
              </div>
              <div className="flex justify-between text-gray-400 text-sm">
                <span>Reward</span>
                <span className="text-yellow-400">{selectedEvent.reward} 💎</span>
              </div>
            </div>
            
            <button
              onClick={handleJoinEvent}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-white font-bold"
            >
              Get Notified
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
