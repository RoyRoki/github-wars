'use client';

import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { X, ArrowUp, Heart, Zap } from 'lucide-react';
import type { Building } from '@/types';

interface BuildingUpgradeModalProps {
  building: Building;
  onClose: () => void;
}

export default function BuildingUpgradeModal({ building, onClose }: BuildingUpgradeModalProps) {
  const { myBase, upgradeBuilding, addResources } = useGameStore();
  const [upgrading, setUpgrading] = useState(false);
  
  if (!myBase) return null;
  
  const canUpgrade = building.level < building.maxLevel && myBase.resources >= building.upgradeCost;
  
  const handleUpgrade = async () => {
    if (!canUpgrade) return;
    setUpgrading(true);
    
    setTimeout(() => {
      const success = upgradeBuilding(building.id);
      if (success) {
        addResources(10);
      }
      setUpgrading(false);
    }, 500);
  };
  
  const nextLevelStats = {
    health: Math.round(building.maxHealth * 1.2),
    damage: Math.round(building.damage * 1.1),
  };
  
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-gray-900 border border-purple-500/30 rounded-2xl p-6 w-96" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">{building.name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex items-center gap-4 mb-6">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl"
            style={{ backgroundColor: building.color + '30' }}
          >
            🏰
          </div>
          <div>
            <div className="text-2xl font-bold text-white">Level {building.level}</div>
            <div className="text-gray-400">Max Level: {building.maxLevel}</div>
          </div>
        </div>
        
        <div className="space-y-3 mb-6">
          <div className="bg-gray-800 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-400">
              <Heart className="w-4 h-4 text-red-400" />
              Health
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white">{Math.round(building.health)}</span>
              {building.level < building.maxLevel && (
                <span className="text-green-400">→ {nextLevelStats.health}</span>
              )}
            </div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-400">
              <Zap className="w-4 h-4 text-yellow-400" />
              Damage
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white">{Math.round(building.damage)}</span>
              {building.level < building.maxLevel && (
                <span className="text-green-400">→ {nextLevelStats.damage}</span>
              )}
            </div>
          </div>
        </div>
        
        {building.level < building.maxLevel ? (
          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-gray-400">Upgrade Cost:</span>
              <span className={`font-bold ${myBase.resources >= building.upgradeCost ? 'text-yellow-400' : 'text-red-400'}`}>
                {building.upgradeCost} 💎
              </span>
            </div>
            
            <button
              onClick={handleUpgrade}
              disabled={!canUpgrade || upgrading}
              className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                canUpgrade
                  ? 'bg-purple-600 hover:bg-purple-500 text-white'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              {upgrading ? (
                'Upgrading...'
              ) : (
                <>
                  <ArrowUp className="w-5 h-5" />
                  Upgrade to Level {building.level + 1}
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-lg p-3 text-center">
            <div className="text-yellow-400 font-bold">Max Level Reached!</div>
            <div className="text-gray-400 text-sm">This building is at maximum level</div>
          </div>
        )}
        
        <div className="mt-4 text-center text-gray-500 text-sm">
          Your resources: <span className="text-white">{myBase.resources} 💎</span>
        </div>
      </div>
    </div>
  );
}
