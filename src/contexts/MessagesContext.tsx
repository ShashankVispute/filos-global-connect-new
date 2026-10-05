import React, { createContext, useContext, ReactNode, useCallback } from 'react';
import { useConversations, useConversationMessages, type ConversationWithDetails, type DbMessage } from '@/hooks/useRealtimeMessages';
import { supabase } from '@/integrations/supabase/client';

export type { ConversationWithDetails, DbMessage };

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
  dbConversations: ConversationWithDetails[];
  dbLoading: boolean;
  totalUnread: number;
  refetchConversations: () => void;
  currentUserId: string | null;
  conversations: Conversation[];
  unreadCount: number;
  sendMessage: (conversationId: string, text: string, type?: 'text' | 'image' | 'voice', mediaUrl?: string) => void;
  startConversationWith: (otherProfileId: string) => Promise<string | null>;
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
  if (!context) throw new Error('useMessages must be used within MessagesProvider');
  return context;
};

interface MessagesProviderProps { children: ReactNode; }

function mapToLegacy(dbConvs: ConversationWithDetails[], currentUserId: string | null): Conversation[] {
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
      messages: [],
      unreadCount: conv.unreadCount,
      isTyping: false,
    };
  });
}

export const MessagesProvider: React.FC<MessagesProviderProps> = ({ children }) => {
  const { conversations: dbConversations, loading: dbLoading, totalUnread, refetch: refetchConversations, currentUserId } = useConversations();

  const legacyConversations = mapToLegacy(dbConversations, currentUserId ?? null);

  const sendMessage = useCallback(async (conversationId: string, text: string, type: 'text' | 'image' | 'voice' = 'text', mediaUrl?: string) => {
    if (!text.trim() || !currentUserId) return;

    await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: currentUserId,
      content: text.trim(),
      message_type: type,
      media_url: mediaUrl || null,
      status: 'sent',
    });

    await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
    refetchConversations();
  }, [refetchConversations, currentUserId]);

  const startConversationWith = useCallback(async (otherProfileId: string) => {
    if (!currentUserId || !otherProfileId || otherProfileId === currentUserId) return null;

    const [mineRes, theirsRes] = await Promise.all([
      supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('profile_id', currentUserId),
      supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('profile_id', otherProfileId),
    ]);

    const myIds = new Set((mineRes.data || []).map((row) => row.conversation_id));
    const mutualIds = (theirsRes.data || [])
      .map((row) => row.conversation_id)
      .filter((id) => myIds.has(id));

    if (mutualIds.length > 0) {
      const { data: existing } = await supabase
        .from('conversations')
        .select('id, is_group, updated_at')
        .in('id', mutualIds)
        .eq('is_group', false)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing?.id) {
        return existing.id;
      }
    }

    const now = new Date().toISOString();
    const { data: created, error: createError } = await supabase
      .from('conversations')
      .insert({
        created_by: currentUserId,
        is_group: false,
        updated_at: now,
      })
      .select('id')
      .single();

    if (createError || !created?.id) {
      return null;
    }

    await supabase.from('conversation_participants').insert([
      {
        conversation_id: created.id,
        profile_id: currentUserId,
        last_read_at: now,
      },
      {
        conversation_id: created.id,
        profile_id: otherProfileId,
      },
    ]);

    refetchConversations();
    return created.id;
  }, [currentUserId, refetchConversations]);

  const toggleMute = useCallback(async (conversationId: string) => {
    if (!currentUserId) return;
    const { data } = await supabase
      .from('conversation_participants')
      .select('is_muted')
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId)
      .single();

    if (data) {
      await supabase
        .from('conversation_participants')
        .update({ is_muted: !data.is_muted })
        .eq('conversation_id', conversationId)
        .eq('profile_id', currentUserId);
    }
    refetchConversations();
  }, [refetchConversations, currentUserId]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    if (!currentUserId) return;
    await supabase
      .from('conversation_participants')
      .delete()
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId);
    refetchConversations();
  }, [refetchConversations, currentUserId]);

  const clearChat = useCallback(async (conversationId: string) => {
    if (!currentUserId) return;
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId);
    refetchConversations();
  }, [refetchConversations, currentUserId]);

  const markAsRead = useCallback(async (conversationId: string) => {
    if (!currentUserId) return;
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId);
    refetchConversations();
    window.dispatchEvent(new Event('filos:read'));
  }, [refetchConversations, currentUserId]);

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
    currentUserId: currentUserId ?? null,
    conversations: legacyConversations,
    unreadCount: totalUnread,
    sendMessage,
    startConversationWith,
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
