import React, { createContext, useContext, ReactNode, useCallback } from 'react';
import { useConversations, useConversationMessages, CURRENT_USER_ID, type ConversationWithDetails, type DbMessage } from '@/hooks/useRealtimeMessages';
import { supabase } from '@/integrations/supabase/client';

export { CURRENT_USER_ID };
export type { ConversationWithDetails, DbMessage };

// Legacy types kept for backward compatibility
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
  // New real-time data
  dbConversations: ConversationWithDetails[];
  dbLoading: boolean;
  totalUnread: number;
  refetchConversations: () => void;
  
  // Legacy interface (mapped from DB)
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

interface MessagesProviderProps {
  children: ReactNode;
}

// Map DB conversations to legacy format for backward compatibility
function mapToLegacy(dbConvs: ConversationWithDetails[]): Conversation[] {
  return dbConvs.map(conv => {
    const other = conv.otherUser;
    return {
      id: conv.id,
      user: other?.username || conv.title || 'Unknown',
      displayName: conv.is_group ? (conv.title || 'Group Chat') : (other?.display_name || 'Unknown'),
      avatar: other?.avatar_url || '/placeholder.svg',
      isVirtualFriend: false,
      isMuted: false,
      isBlocked: false,
      isOnline: other?.is_online || false,
      lastSeen: other?.last_seen ? new Date(other.last_seen) : undefined,
      messages: [], // Messages are loaded separately per conversation
      unreadCount: conv.unreadCount,
      isTyping: false,
    };
  });
}

export const MessagesProvider: React.FC<MessagesProviderProps> = ({ children }) => {
  const { conversations: dbConversations, loading: dbLoading, totalUnread, refetch: refetchConversations } = useConversations();

  const legacyConversations = mapToLegacy(dbConversations);

  const sendMessage = useCallback(async (conversationId: string, text: string, type: 'text' | 'image' | 'voice' = 'text', mediaUrl?: string) => {
    if (!text.trim()) return;
    
    await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: CURRENT_USER_ID,
      content: text.trim(),
      message_type: type,
      media_url: mediaUrl || null,
      status: 'sent',
    });

    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    refetchConversations();
  }, [refetchConversations]);

  const toggleMute = useCallback(async (conversationId: string) => {
    const { data } = await supabase
      .from('conversation_participants')
      .select('is_muted')
      .eq('conversation_id', conversationId)
      .eq('profile_id', CURRENT_USER_ID)
      .single();

    if (data) {
      await supabase
        .from('conversation_participants')
        .update({ is_muted: !data.is_muted })
        .eq('conversation_id', conversationId)
        .eq('profile_id', CURRENT_USER_ID);
    }
    refetchConversations();
  }, [refetchConversations]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    // Remove participant (conversation stays for other users)
    await supabase
      .from('conversation_participants')
      .delete()
      .eq('conversation_id', conversationId)
      .eq('profile_id', CURRENT_USER_ID);
    refetchConversations();
  }, [refetchConversations]);

  const clearChat = useCallback(async (conversationId: string) => {
    // For MVP, we mark all messages as read rather than deleting
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', CURRENT_USER_ID);
    refetchConversations();
  }, [refetchConversations]);

  const markAsRead = useCallback(async (conversationId: string) => {
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', CURRENT_USER_ID);
    refetchConversations();
  }, [refetchConversations]);

  // Stubs for features that need more DB work
  const toggleVirtualFriend = useCallback((_id: string) => {}, []);
  const editDisplayName = useCallback((_id: string, _name: string) => {}, []);
  const blockUser = useCallback((_id: string) => {}, []);
  const setTypingStatus = useCallback((_id: string, _typing: boolean) => {}, []);
  const getConversation = useCallback((id: string) => {
    return legacyConversations.find(c => c.id === id);
  }, [legacyConversations]);

  const value: MessagesContextType = {
    dbConversations,
    dbLoading,
    totalUnread,
    refetchConversations,
    conversations: legacyConversations,
    unreadCount: totalUnread,
    sendMessage,
    toggleVirtualFriend,
    editDisplayName,
    toggleMute,
    blockUser,
    deleteConversation,
    clearChat,
    markAsRead,
    setTypingStatus,
    getConversation,
  };

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
};
