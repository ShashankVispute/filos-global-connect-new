import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';

export interface Message {
  id: string;
  text: string;
  sender: 'me' | 'other';
  timestamp: Date;
  type?: 'text' | 'image' | 'voice';
  mediaUrl?: string;
  isRead?: boolean;
  isDelivered?: boolean;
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
  unreadCount: number;
  isTyping?: boolean;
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
  setTypingStatus: (conversationId: string, isTyping: boolean) => void;
  getConversation: (conversationId: string) => Conversation | undefined;
}

const MessagesContext = createContext<MessagesContextType | null>(null);

export const useMessages = () => {
  const context = useContext(MessagesContext);
  if (!context) {
    throw new Error('useMessages must be used within MessagesProvider');
  }
  return context;
};

// Helper to ensure dates are Date objects
const ensureDate = (date: Date | string | number): Date => {
  if (date instanceof Date) return date;
  return new Date(date);
};

// Helper to safely parse stored conversations
const parseStoredConversations = (data: string | null): Conversation[] | null => {
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    return parsed.map((conv: Conversation) => ({
      ...conv,
      lastSeen: conv.lastSeen ? new Date(conv.lastSeen) : undefined,
      messages: conv.messages.map((msg: Message) => ({
        ...msg,
        text: typeof msg.text === 'string' ? msg.text : String(msg.text || ''),
        timestamp: new Date(msg.timestamp)
      }))
    }));
  } catch {
    return null;
  }
};

interface MessagesProviderProps {
  children: ReactNode;
}

const initialConversations: Conversation[] = [
  {
    id: '1',
    user: 'sarah_dev',
    displayName: 'Sarah Dev',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=100&h=100&fit=crop&crop=face',
    isVirtualFriend: true,
    isMuted: false,
    isBlocked: false,
    isOnline: true,
    unreadCount: 1,
    messages: [
      { id: '1', text: 'Hey! How are you doing?', sender: 'other', timestamp: new Date(Date.now() - 120000), type: 'text', isRead: true, isDelivered: true },
      { id: '2', text: "I'm doing great! Thanks for asking 😊", sender: 'me', timestamp: new Date(Date.now() - 60000), type: 'text', isRead: true, isDelivered: true },
      { id: '3', text: "That's awesome! Want to hang out this weekend?", sender: 'other', timestamp: new Date(Date.now() - 30000), type: 'text', isRead: false, isDelivered: true },
    ]
  },
  {
    id: '2',
    user: 'alex_photo',
    displayName: 'Alex Photo',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
    isVirtualFriend: false,
    isMuted: false,
    isBlocked: false,
    isOnline: false,
    lastSeen: new Date(Date.now() - 1800000),
    unreadCount: 0,
    messages: [
      { id: '1', text: 'Great shot! 📸', sender: 'other', timestamp: new Date(Date.now() - 3600000), type: 'text', isRead: true, isDelivered: true },
      { id: '2', text: 'Thanks! I was experimenting with lighting', sender: 'me', timestamp: new Date(Date.now() - 3500000), type: 'text', isRead: true, isDelivered: true },
    ]
  },
  {
    id: '3',
    user: 'mike_travels',
    displayName: 'Mike Travels',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    isVirtualFriend: false,
    isMuted: false,
    isBlocked: false,
    isOnline: true,
    unreadCount: 1,
    messages: [
      { id: '1', text: 'Thanks for following!', sender: 'other', timestamp: new Date(Date.now() - 10800000), type: 'text', isRead: false, isDelivered: true },
    ]
  },
  {
    id: '4',
    user: 'priya_art',
    displayName: 'Priya Art',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
    isVirtualFriend: true,
    isMuted: false,
    isBlocked: false,
    isOnline: false,
    lastSeen: new Date(Date.now() - 7200000),
    unreadCount: 0,
    messages: [
      { id: '1', text: 'Your artwork is amazing!', sender: 'me', timestamp: new Date(Date.now() - 86400000), type: 'text', isRead: true, isDelivered: true },
      { id: '2', text: 'Thank you so much! 🎨', sender: 'other', timestamp: new Date(Date.now() - 82800000), type: 'text', isRead: true, isDelivered: true },
    ]
  }
];

export const MessagesProvider: React.FC<MessagesProviderProps> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const stored = parseStoredConversations(localStorage.getItem('filos_conversations'));
    return stored || initialConversations;
  });

  // Persist conversations to localStorage
  useEffect(() => {
    localStorage.setItem('filos_conversations', JSON.stringify(conversations));
  }, [conversations]);

  // Calculate unread count
  const unreadCount = conversations.reduce((acc, conv) => acc + conv.unreadCount, 0);

  const sendMessage = useCallback((conversationId: string, text: string, type: 'text' | 'image' | 'voice' = 'text', mediaUrl?: string) => {
    // Ensure text is a string
    const safeText = typeof text === 'string' ? text : String(text || '');
    
    const newMessage: Message = {
      id: Date.now().toString(),
      text: safeText,
      sender: 'me',
      timestamp: new Date(),
      type,
      mediaUrl,
      isDelivered: false,
      isRead: false
    };

    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, messages: [...conv.messages, newMessage], unreadCount: 0 }
        : conv
    ));

    // Simulate delivery after 500ms
    setTimeout(() => {
      setConversations(prev => prev.map(conv =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: conv.messages.map(msg =>
                msg.id === newMessage.id ? { ...msg, isDelivered: true } : msg
              )
            }
          : conv
      ));
    }, 500);

    // Simulate read receipt after 1s
    setTimeout(() => {
      setConversations(prev => prev.map(conv =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: conv.messages.map(msg =>
                msg.id === newMessage.id ? { ...msg, isRead: true } : msg
              )
            }
          : conv
      ));
    }, 1000);

    // Simulate typing indicator
    setTimeout(() => {
      setConversations(prev => prev.map(conv =>
        conv.id === conversationId
          ? { ...conv, isTyping: true }
          : conv
      ));
    }, 1500);

    // Simulate reply after 2-4 seconds for demo
    const shouldReply = Math.random() > 0.3; // 70% chance of reply
    if (shouldReply) {
      const replyDelay = 2500 + Math.random() * 2000;
      
      setTimeout(() => {
        const replies = [
          "That's interesting! 🤔",
          "I totally agree! 👍",
          "Haha, nice one! 😄",
          "Tell me more!",
          "Sounds great! ✨",
          "I love that idea! 💡",
          "Thanks for sharing! 🙏",
          "That's so cool! 🎉",
          "I was thinking the same! 😊",
          "Can't wait to hear more! 🌟"
        ];
        
        const replyMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: replies[Math.floor(Math.random() * replies.length)],
          sender: 'other',
          timestamp: new Date(),
          type: 'text',
          isDelivered: true,
          isRead: false
        };

        setConversations(prev => prev.map(conv =>
          conv.id === conversationId
            ? { 
                ...conv, 
                messages: [...conv.messages, replyMessage],
                isTyping: false,
                unreadCount: conv.unreadCount + 1
              }
            : conv
        ));
      }, replyDelay);
    } else {
      // Clear typing indicator if no reply
      setTimeout(() => {
        setConversations(prev => prev.map(conv =>
          conv.id === conversationId
            ? { ...conv, isTyping: false }
            : conv
        ));
      }, 2500);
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
        ? { ...conv, messages: [], unreadCount: 0 }
        : conv
    ));
  }, []);

  const markAsRead = useCallback((conversationId: string) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? {
            ...conv,
            unreadCount: 0,
            messages: conv.messages.map(msg =>
              msg.sender === 'other' ? { ...msg, isRead: true } : msg
            )
          }
        : conv
    ));
  }, []);

  const setTypingStatus = useCallback((conversationId: string, isTyping: boolean) => {
    setConversations(prev => prev.map(conv =>
      conv.id === conversationId
        ? { ...conv, isTyping }
        : conv
    ));
  }, []);

  const getConversation = useCallback((conversationId: string) => {
    return conversations.find(conv => conv.id === conversationId);
  }, [conversations]);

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
    markAsRead,
    setTypingStatus,
    getConversation
  };

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
};
