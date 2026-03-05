'use client';

import { useState, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { database, ref, set, get, onValue } from '@/lib/firebase';
import { Coins, ArrowRight, Check, X, User } from 'lucide-react';
import type { Trade } from '@/types';
import Image from 'next/image';

export default function TradePanel() {
  const { user, myBase, trades, setTrades, addTrade, updateTrade, addResources, spendResources } = useGameStore();
  const [sendAmount, setSendAmount] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [recipientUsername, setRecipientUsername] = useState('');
  const [recipientAvatar, setRecipientAvatar] = useState('');
  const [activeTab, setActiveTab] = useState<'send' | 'received'>('send');
  const [sending, setSending] = useState(false);
  
  useEffect(() => {
    if (!user || !database) return;
    
    const tradesRef = ref(database, `trades`);
    const unsubscribe = onValue(tradesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const allTrades: Trade[] = Object.values(data);
        const filtered = allTrades.filter(
          (t) => t.toUid === user.uid || t.fromUid === user.uid
        );
        setTrades(filtered);
      }
    });
    
    return () => unsubscribe();
  }, [user, setTrades]);
  
  const handleSearchUser = async () => {
    if (!recipientId.trim() || !database) return;
    
    try {
      const userRef = ref(database, `users/${recipientId}`);
      const snapshot = await get(userRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        setRecipientUsername(data.username || 'Unknown');
        setRecipientAvatar(data.avatarUrl || '');
      } else {
        setRecipientUsername('User not found');
        setRecipientAvatar('');
      }
    } catch (error) {
      console.error('Error searching user:', error);
      setRecipientUsername('User not found');
    }
  };
  
  const handleSendTrade = async () => {
    if (!user || !myBase || !recipientId || !sendAmount || !database) return;
    
    const amount = parseInt(sendAmount);
    if (amount <= 0 || amount > myBase.resources) return;
    
    setSending(true);
    
    const trade: Trade = {
      id: `trade-${Date.now()}`,
      fromUid: user.uid,
      fromUsername: user.username,
      toUid: recipientId,
      toUsername: recipientUsername,
      amount,
      status: 'pending',
      createdAt: Date.now(),
    };
    
    try {
      spendResources(amount);
      await set(ref(database, `trades/${trade.id}`), trade);
      addTrade(trade);
      setSendAmount('');
      setRecipientId('');
      setRecipientUsername('');
      setRecipientAvatar('');
    } catch (error) {
      console.error('Error sending trade:', error);
    }
    
    setSending(false);
  };
  
  const handleAcceptTrade = async (tradeId: string) => {
    if (!myBase || !database) return;
    
    const trade = trades.find((t) => t.id === tradeId);
    if (!trade) return;
    
    try {
      addResources(trade.amount);
      await set(ref(database, `trades/${tradeId}/status`), 'completed');
      updateTrade(tradeId, 'completed');
    } catch (error) {
      console.error('Error accepting trade:', error);
    }
  };
  
  const handleRejectTrade = async (tradeId: string) => {
    if (!database) return;
    const trade = trades.find((t) => t.id === tradeId);
    if (!trade) return;
    
    try {
      const senderRef = ref(database, `users/${trade.fromUid}/resources`);
      const senderSnapshot = await get(senderRef);
      if (senderSnapshot.exists()) {
        await set(senderRef, senderSnapshot.val() + trade.amount);
      }
      
      await set(ref(database, `trades/${tradeId}/status`), 'rejected');
      updateTrade(tradeId, 'rejected');
    } catch (error) {
      console.error('Error rejecting trade:', error);
    }
  };
  
  if (!user || !myBase) return null;
  
  const sentTrades = trades.filter((t) => t.fromUid === user.uid);
  const receivedTrades = trades.filter((t) => t.toUid === user.uid);
  
  return (
    <div className="h-full flex flex-col bg-gray-900 p-4">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <Coins className="w-6 h-6 text-yellow-400" />
          Trade Center
        </h2>
        <p className="text-gray-400 text-sm mt-1">Send and receive resources</p>
      </div>
      
      <div className="bg-gray-800 rounded-xl p-4 mb-4">
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-400">Your Balance</span>
          <span className="text-2xl font-bold text-yellow-400">{myBase.resources} 💎</span>
        </div>
        
        <div className="space-y-3">
          <div>
            <label className="text-gray-400 text-sm">Recipient ID</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                placeholder="Enter user ID"
                className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleSearchUser}
                className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white"
              >
                <User className="w-5 h-5" />
              </button>
            </div>
            {recipientUsername && (
              <div className="flex items-center gap-2 mt-2 text-sm">
                <div className="relative w-6 h-6 flex-shrink-0">
                  <Image
                    src={recipientAvatar}
                    alt=""
                    fill
                    className="rounded-full"
                    unoptimized
                  />
                </div>
                <span className="text-green-400">{recipientUsername}</span>
              </div>
            )}
          </div>
          
          <div>
            <label className="text-gray-400 text-sm">Amount</label>
            <input
              type="number"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              placeholder="Amount to send"
              max={myBase.resources}
              className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          
          <button
            onClick={handleSendTrade}
            disabled={!recipientId || !sendAmount || parseInt(sendAmount) > myBase.resources || sending}
            className="w-full py-3 bg-yellow-600 hover:bg-yellow-500 rounded-lg text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {sending ? 'Sending...' : (
              <>
                Send <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>
      
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveTab('send')}
          className={`flex-1 py-2 rounded-lg font-medium ${
            activeTab === 'send' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400'
          }`}
        >
          Sent ({sentTrades.length})
        </button>
        <button
          onClick={() => setActiveTab('received')}
          className={`flex-1 py-2 rounded-lg font-medium ${
            activeTab === 'received' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400'
          }`}
        >
          Received ({receivedTrades.length})
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-2">
        {(activeTab === 'send' ? sentTrades : receivedTrades).map((trade) => (
          <div key={trade.id} className="bg-gray-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="relative w-8 h-8 flex-shrink-0">
                  <Image
                    src={activeTab === 'send' ? `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.toUsername}` : (trade.fromUid === user?.uid ? `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.toUsername}` : `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.fromUsername}`)}
                    alt=""
                    fill
                    className="rounded-full"
                    unoptimized
                  />
                </div>
                <div>
                  <div className="text-white text-sm font-medium">
                    {activeTab === 'send' ? `To: ${trade.toUsername}` : `From: ${trade.fromUsername}`}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(trade.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-yellow-400 font-bold">{trade.amount} 💎</div>
                <div className={`text-xs ${
                  trade.status === 'completed' ? 'text-green-400' :
                  trade.status === 'rejected' ? 'text-red-400' :
                  'text-yellow-400'
                }`}>
                  {trade.status}
                </div>
              </div>
            </div>
            
            {activeTab === 'received' && trade.status === 'pending' && (
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => handleAcceptTrade(trade.id)}
                  className="flex-1 py-1 bg-green-600 hover:bg-green-500 rounded text-white text-sm font-medium flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" /> Accept
                </button>
                <button
                  onClick={() => handleRejectTrade(trade.id)}
                  className="flex-1 py-1 bg-red-600 hover:bg-red-500 rounded text-white text-sm font-medium flex items-center justify-center gap-1"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
        
        {(activeTab === 'send' ? sentTrades : receivedTrades).length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <Coins className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No trades yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
