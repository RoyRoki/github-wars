'use client';

import { useGameStore, UNIT_TYPES } from '@/store/gameStore';
import { Users, X, Check } from 'lucide-react';

export default function UnitSelectionPanel() {
  const { myBase, selectedUnits, selectUnit, deselectUnit, clearSelectedUnits } = useGameStore();
  
  if (!myBase) return null;
  
  const totalCost = selectedUnits.reduce((sum, u) => sum + u.cost, 0);
  
  const handleToggleUnit = (unit: typeof UNIT_TYPES[0]) => {
    const isSelected = selectedUnits.find((u) => u.type === unit.type);
    if (isSelected) {
      deselectUnit(unit.type);
    } else {
      if (myBase.resources >= unit.cost) {
        selectUnit(unit);
      }
    }
  };
  
  return (
    <div className="bg-black/80 backdrop-blur-lg rounded-xl p-4 w-72">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-bold flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-400" />
          Deploy Units
        </h3>
        <button onClick={clearSelectedUnits} className="text-gray-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>
      
      <div className="space-y-2 mb-4">
        {UNIT_TYPES.map((unit) => {
          const isSelected = selectedUnits.find((u) => u.type === unit.type);
          const canAfford = myBase.resources >= unit.cost;
          
          return (
            <button
              key={unit.id}
              onClick={() => handleToggleUnit(unit)}
              disabled={!canAfford && !isSelected}
              className={`w-full p-3 rounded-lg flex items-center gap-3 transition-all ${
                isSelected
                  ? 'bg-purple-600 border-2 border-purple-400'
                  : canAfford
                  ? 'bg-gray-800 border-2 border-gray-700 hover:border-purple-500'
                  : 'bg-gray-900 border-2 border-gray-800 opacity-50 cursor-not-allowed'
              }`}
            >
              <span className="text-2xl">{unit.icon}</span>
              <div className="flex-1 text-left">
                <div className="text-white font-medium">{unit.name}</div>
                <div className="text-xs text-gray-400">{unit.description}</div>
              </div>
              <div className="text-right">
                <div className={`font-bold ${canAfford ? 'text-yellow-400' : 'text-gray-500'}`}>
                  {unit.cost} 💎
                </div>
                <div className="text-xs text-gray-500">DMG: {unit.damage}</div>
              </div>
              {isSelected && (
                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}
            </button>
          );
        })}
      </div>
      
      <div className="border-t border-gray-700 pt-4">
        <div className="flex justify-between items-center mb-3">
          <span className="text-gray-400">Total Cost:</span>
          <span className={`font-bold ${totalCost <= myBase.resources ? 'text-yellow-400' : 'text-red-400'}`}>
            {totalCost} 💎
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Available:</span>
          <span className="text-white font-bold">{myBase.resources} 💎</span>
        </div>
      </div>
    </div>
  );
}
