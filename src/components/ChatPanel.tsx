'use client';

import { useState, useRef, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { database, ref, push, onValue } from '@/lib/firebase';
import { MessageCircle, Send, Hash, Users, Coins } from 'lucide-react';
import type { ChatMessage } from '@/types';
import Image from 'next/image';

type ChatRoom = 'global' | 'clan' | 'trade';

export default function ChatPanel() {
  const { user, clan, chatMessages, setChatMessages } = useGameStore();
  const [currentRoom, setCurrentRoom] = useState<ChatRoom>('global');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const rooms: { id: ChatRoom; label: string; icon: React.ReactNode }[] = [
    { id: 'global', label: 'Global', icon: <Hash className="w-4 h-4" /> },
    { id: 'clan', label: 'Clan', icon: <Users className="w-4 h-4" /> },
    { id: 'trade', label: 'Trade', icon: <Coins className="w-4 h-4" /> },
  ];
  
  useEffect(() => {
    if (!user || !database) return;
    
    const chatRef = ref(database, `chat/${currentRoom}`);
    const unsubscribe = onValue(chatRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const messages = Object.values(data) as ChatMessage[];
        const sorted = messages.sort((a, b) => a.timestamp - b.timestamp);
        setChatMessages(sorted.slice(-50));
      }
    });
    
    return () => unsubscribe();
  }, [currentRoom, user, setChatMessages]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);
  
  const handleSend = async () => {
    if (!user || !message.trim() || !database) return;
    
    setSending(true);
    
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: user.uid,
      senderUsername: user.username,
      senderAvatar: user.avatarUrl,
      message: message.trim(),
      roomId: currentRoom,
      timestamp: Date.now(),
    };
    
    try {
      const chatRef = ref(database, `chat/${currentRoom}`);
      await push(chatRef, newMessage);
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
    
    setSending(false);
  };
  
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  return (
    <div className="h-full flex flex-col bg-gray-900">
      <div className="p-3 border-b border-gray-800">
        <div className="flex gap-1">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => setCurrentRoom(room.id)}
              disabled={room.id === 'clan' && !clan}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                currentRoom === room.id
                  ? 'bg-purple-600 text-white'
                  : room.id === 'clan' && !clan
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {room.icon}
              {room.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatMessages
          .filter((msg) => msg.roomId === currentRoom)
          .map((msg) => {
            const isOwn = msg.senderId === user?.uid;
            return (
              <div key={msg.id} className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
                <div className="relative w-8 h-8 flex-shrink-0">
                  <Image
                    src={msg.senderAvatar}
                    alt={msg.senderUsername}
                    fill
                    className="rounded-full"
                    unoptimized
                  />
                </div>
                <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div className={`flex items-center gap-2 mb-1 ${isOwn ? 'flex-row-reverse' : ''}`}>
                    <span className="text-xs font-medium text-gray-400">{msg.senderUsername}</span>
                    <span className="text-xs text-gray-600">{formatTime(msg.timestamp)}</span>
                  </div>
                  <div
                    className={`px-3 py-2 rounded-lg text-sm ${
                      isOwn
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-800 text-gray-200'
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            );
          })}
        
        {chatMessages.filter((msg) => msg.roomId === currentRoom).length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No messages yet</p>
            <p className="text-xs">Be the first to say something!</p>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      <div className="p-3 border-t border-gray-800">
        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={currentRoom === 'clan' && !clan ? 'Join a clan first' : `Message #${currentRoom}...`}
            disabled={currentRoom === 'clan' && !clan}
            className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!message.trim() || sending || (currentRoom === 'clan' && !clan)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
