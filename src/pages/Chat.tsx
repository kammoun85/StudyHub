import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { useAuth, cn } from '../App';
import { db } from '../firebase';
import { Send, ArrowLeft, User, Sparkles, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getChatSupportResponse } from '../services/gemini';

export function ChatList() {
  const { user, profile } = useAuth();
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChats(chatData);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Messages</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Link
          to="/chats/global"
          className="p-6 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-3xl text-white shadow-lg hover:scale-[1.02] transition-all"
        >
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold mb-1">Global Chat</h3>
          <p className="text-indigo-100/80 text-sm">Connect with everyone on StudyHub</p>
        </Link>

        {profile?.major && (
          <Link
            to={`/chats/${profile.major.replace(/\s+/g, '-').toLowerCase()}`}
            className="p-6 bg-white border border-gray-100 rounded-3xl shadow-sm hover:border-indigo-100 hover:scale-[1.02] transition-all"
          >
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4 text-indigo-600">
              <User className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-1">{profile.major} Class</h3>
            <p className="text-gray-500 text-sm">Chat with your fellow students</p>
          </Link>
        )}
      </div>

      <h2 className="text-xl font-bold mb-4">Direct Messages</h2>
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading chats...</div>
      ) : chats.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-3xl border border-gray-100 border-dashed">
          <p className="text-gray-500">No direct messages yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {chats.map((chat) => (
            <Link
              key={chat.id}
              to={`/chats/${chat.id}`}
              className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:border-indigo-100 transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                {chat.id.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-gray-900 truncate">Chat {chat.id.slice(0, 8)}</h4>
                <p className="text-sm text-gray-500 truncate">{chat.lastMessage || 'No messages'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatRoom() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const isGlobal = id === 'global';
  const isClass = id && id.includes('-'); // Simple heuristic for class chats

  useEffect(() => {
    if (!id || !user) return;

    // For global/class chats, we use a different collection structure or a shared chat doc
    // For simplicity in this demo, we'll use the same collection but with a fixed ID
    const q = query(
      collection(db, 'chats', id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgData);
    });

    return unsubscribe;
  }, [id, user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id || !user) return;

    const text = newMessage;
    setNewMessage('');

    try {
      // Ensure the chat document exists for global/class chats
      if (isGlobal || isClass) {
        await setDoc(doc(db, 'chats', id), {
          participants: [], // Special case for public chats
          updatedAt: serverTimestamp(),
          type: isGlobal ? 'global' : 'class'
        }, { merge: true });
      }

      await addDoc(collection(db, 'chats', id, 'messages'), {
        chatId: id,
        senderId: user.uid,
        senderName: profile?.name || user.displayName,
        text,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'chats', id), {
        lastMessage: text,
        updatedAt: serverTimestamp()
      });

      if (text.toLowerCase().includes('@ai')) {
        const aiResponse = await getChatSupportResponse(text, `Context: ${id} chat room.`);
        await addDoc(collection(db, 'chats', id, 'messages'), {
          chatId: id,
          senderId: 'ai-assistant',
          senderName: 'AI Assistant',
          text: aiResponse,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error('Send error:', error);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-white">
      <div className="p-4 border-b border-gray-100 flex items-center gap-4">
        <button onClick={() => navigate('/chats')} className="p-2 text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center text-white font-bold",
            isGlobal ? "bg-indigo-600" : "bg-emerald-600"
          )}>
            {isGlobal ? 'G' : 'C'}
          </div>
          <div>
            <h3 className="font-bold text-gray-900 capitalize">{id?.replace(/-/g, ' ')} Chat</h3>
            <p className="text-xs text-emerald-500 font-medium">Public Discussion</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex flex-col max-w-[80%]",
              msg.senderId === user?.uid ? "ml-auto items-end" : "mr-auto items-start"
            )}
          >
            <span className="text-[10px] text-gray-400 mb-1 px-1">
              {msg.senderName || 'User'}
            </span>
            <div
              className={cn(
                "px-4 py-2 rounded-2xl text-sm shadow-sm",
                msg.senderId === user?.uid 
                  ? "bg-indigo-600 text-white rounded-tr-none" 
                  : msg.senderId === 'ai-assistant'
                    ? "bg-amber-50 text-amber-900 border border-amber-100 rounded-tl-none italic"
                    : "bg-gray-100 text-gray-800 rounded-tl-none"
              )}
            >
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={sendMessage} className="p-4 border-t border-gray-100 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-indigo-500 transition-all"
          />
          <button type="submit" className="p-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all">
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
