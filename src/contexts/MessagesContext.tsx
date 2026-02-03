import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';

export interface Message {
  id: string;
  text: string;
  sender: 'me' | 'other';
  timestamp: Date;
  type?: 'text' | 'image' | 'voice';
  mediaUrl?: string;
}

export interface Conversation {
  id: string;
  user: string;
  displayName: string;
  avatar: string;
  isVirtualFriend: boolean;
  isMuted: boolean;
  isBlocked: boolean;
  isOnline: boolean;
  lastSeen?: Date;
  messages: Message[];
}

interface MessagesContextType {
  conversations: Conversation[];
  unreadCount: number;
  sendMessage: (conversationId: string, text: string, type?: 'text' | 'image' | 'voice', mediaUrl?: string) => void;
  toggleVirtualFriend: (conversationId: string) => void;
  editDisplayName: (conversationId: string, newName: string) => void;
  toggleMute: (conversationId: string) => void;
  blockUser: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  clearChat: (conversationId: string) => void;
  markAsRead: (conversationId: string) => void;
}

const MessagesContext = createContext<MessagesContextType | null>(null);

export const useMessages = () => {
  const context = useContext(MessagesContext);
  if (!context) {
    throw new Error('useMessages must be used within MessagesProvider');
  }
  return context;
};

interface MessagesProviderProps {
  children: ReactNode;
}

export const MessagesProvider: React.FC<MessagesProviderProps> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: '1',
      user: 'sarah_dev',
      displayName: 'Sarah Dev',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=40&h=40&fit=crop',
      isVirtualFriend: true,
      isMuted: false,
      isBlocked: false,
      isOnline: true,
      messages: [
        { id: '1', text: 'Hey! How are you doing?', sender: 'other', timestamp: new Date(Date.now() - 120000), type: 'text' },
        { id: '2', text: "I'm doing great! Thanks for asking 😊", sender: 'me', timestamp: new Date(Date.now() - 60000), type: 'text' },
        { id: '3', text: "That's awesome! Want to hang out this weekend?", sender: 'other', timestamp: new Date(Date.now() - 30000), type: 'text' },
      ]
    },
    {
      id: '2',
      user: 'alex_photo',
      displayName: 'Alex Photo',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop',
      isVirtualFriend: false,
      isMuted: false,
      isBlocked: false,
      isOnline: false,
      lastSeen: new Date(Date.now() - 1800000),
      messages: [
        { id: '1', text: 'Great shot! 📸', sender: 'other', timestamp: new Date(Date.now() - 3600000), type: 'text' },
        { id: '2', text: 'Thanks! I was experimenting with lighting', sender: 'me', timestamp: new Date(Date.now() - 3500000), type: 'text' },
      ]
    },
    {
      id: '3',
      user: 'mike_travels',
      displayName: 'Mike Travels',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop',
      isVirtualFriend: false,
      isMuted: false,
      isBlocked: false,
      isOnline: true,
      messages: [
        { id: '1', text: 'Thanks for following!', sender: 'other', timestamp: new Date(Date.now() - 10800000), type: 'text' },
      ]
    },
    {
      id: '4',
      user: 'priya_art',
      displayName: 'Priya Art',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop',
      isVirtualFriend: true,
      isMuted: false,
      isBlocked: false,
      isOnline: false,
      lastSeen: new Date(Date.now() - 7200000),
      messages: [
        { id: '1', text: 'Your artwork is amazing!', sender: 'me', timestamp: new Date(Date.now() - 86400000), type: 'text' },
        { id: '2', text: 'Thank you so much! 🎨', sender: 'other', timestamp: new Date(Date.now() - 82800000), type: 'text' },
      ]
    }
  ]);

  const unreadCount = conversations.filter(c => 
    c.messages.length > 0 && 
    c.messages[c.messages.length - 1].sender === 'other'
  ).length;

  const sendMessage = useCallback((conversationId: string, text: string, type: 'text' | 'image' | 'voice' = 'text', mediaUrl?: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: 'me',
      timestamp: new Date(),
      type,
      mediaUrl
    };

    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, messages: [...conv.messages, newMessage] }
        : conv
    ));

    // Simulate reply after 2-4 seconds for demo
    if (Math.random() > 0.5) {
      setTimeout(() => {
        const replies = [
          "That's interesting! 🤔",
          "I totally agree! 👍",
          "Haha, nice one! 😄",
          "Tell me more!",
          "Sounds great! ✨",
          "I love that idea! 💡"
        ];
        const replyMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: replies[Math.floor(Math.random() * replies.length)],
          sender: 'other',
          timestamp: new Date(),
          type: 'text'
        };

        setConversations(prev => prev.map(conv =>
          conv.id === conversationId
            ? { ...conv, messages: [...conv.messages, replyMessage] }
            : conv
        ));
      }, 2000 + Math.random() * 2000);
    }
  }, []);

  const toggleVirtualFriend = useCallback((conversationId: string) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, isVirtualFriend: !conv.isVirtualFriend }
        : conv
    ));
  }, []);

  const editDisplayName = useCallback((conversationId: string, newName: string) => {
    if (!newName.trim()) return;
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, displayName: newName }
        : conv
    ));
  }, []);

  const toggleMute = useCallback((conversationId: string) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, isMuted: !conv.isMuted }
        : conv
    ));
  }, []);

  const blockUser = useCallback((conversationId: string) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, isBlocked: true }
        : conv
    ));
  }, []);

  const deleteConversation = useCallback((conversationId: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== conversationId));
  }, []);

  const clearChat = useCallback((conversationId: string) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, messages: [] }
        : conv
    ));
  }, []);

  const markAsRead = useCallback((conversationId: string) => {
    // In a real app, this would update read status
    console.log('Marked as read:', conversationId);
  }, []);

  const value: MessagesContextType = {
    conversations,
    unreadCount,
    sendMessage,
    toggleVirtualFriend,
    editDisplayName,
    toggleMute,
    blockUser,
    deleteConversation,
    clearChat,
    markAsRead
  };

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
};
