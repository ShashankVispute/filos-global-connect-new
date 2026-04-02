import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

// The current user's profile ID (hardcoded for MVP without auth)
export const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export type DbMessage = Tables<'messages'>;
export type DbProfile = Tables<'profiles'>;
export type DbConversation = Tables<'conversations'>;
export type DbParticipant = Tables<'conversation_participants'>;

export interface ConversationWithDetails {
  id: string;
  title: string | null;
  is_group: boolean;
  created_at: string;
  participants: DbProfile[];
  lastMessage: DbMessage | null;
  unreadCount: number;
  otherUser: DbProfile | null; // For 1-on-1 chats
}

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    // Get conversations the current user participates in
    const { data: participantRows } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('profile_id', CURRENT_USER_ID);

    if (!participantRows?.length) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const convIds = participantRows.map(p => p.conversation_id);

    // Fetch conversations
    const { data: convs } = await supabase
      .from('conversations')
      .select('*')
      .in('id', convIds)
      .order('updated_at', { ascending: false });

    if (!convs) {
      setConversations([]);
      setLoading(false);
      return;
    }

    // Fetch all participants for these conversations
    const { data: allParticipants } = await supabase
      .from('conversation_participants')
      .select('conversation_id, profile_id, is_muted, last_read_at')
      .in('conversation_id', convIds);

    // Fetch all profiles
    const profileIds = [...new Set(allParticipants?.map(p => p.profile_id) || [])];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .in('id', profileIds);

    const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

    // Fetch last message for each conversation
    const convsWithDetails: ConversationWithDetails[] = await Promise.all(
      convs.map(async (conv) => {
        const convParticipants = allParticipants
          ?.filter(p => p.conversation_id === conv.id)
          .map(p => profileMap.get(p.profile_id))
          .filter(Boolean) as DbProfile[];

        const myParticipant = allParticipants?.find(
          p => p.conversation_id === conv.id && p.profile_id === CURRENT_USER_ID
        );

        // Get last message
        const { data: lastMsgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1);

        // Count unread messages (messages after my last_read_at from others)
        let unreadCount = 0;
        if (myParticipant?.last_read_at) {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .neq('sender_id', CURRENT_USER_ID)
            .gt('created_at', myParticipant.last_read_at);
          unreadCount = count || 0;
        }

        const otherUser = convParticipants.find(p => p.id !== CURRENT_USER_ID) || null;

        return {
          id: conv.id,
          title: conv.title,
          is_group: conv.is_group,
          created_at: conv.created_at,
          participants: convParticipants,
          lastMessage: lastMsgs?.[0] || null,
          unreadCount,
          otherUser,
        };
      })
    );

    // Sort by last message time
    convsWithDetails.sort((a, b) => {
      const aTime = a.lastMessage?.created_at || a.created_at;
      const bTime = b.lastMessage?.created_at || b.created_at;
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });

    setConversations(convsWithDetails);
    setLoading(false);
  }, []);

  // Real-time subscription for new messages (to update conversation list)
  useEffect(() => {
    fetchConversations();

    const channel = supabase
      .channel('conversations-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          fetchConversations();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchConversations]);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return { conversations, loading, totalUnread, refetch: fetchConversations };
}

export function useConversationMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch messages for conversation
  const fetchMessages = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    setMessages(data || []);
    setLoading(false);

    // Mark as read
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', CURRENT_USER_ID);
  }, [conversationId]);

  // Real-time subscription for this conversation's messages
  useEffect(() => {
    if (!conversationId) return;

    fetchMessages();

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as DbMessage;
          setMessages(prev => {
            // Avoid duplicates
            if (prev.some(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          // Mark as read if from someone else
          if (newMsg.sender_id !== CURRENT_USER_ID) {
            supabase
              .from('conversation_participants')
              .update({ last_read_at: new Date().toISOString() })
              .eq('conversation_id', conversationId)
              .eq('profile_id', CURRENT_USER_ID)
              .then();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as DbMessage;
          setMessages(prev =>
            prev.map(m => (m.id === updated.id ? updated : m))
          );
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, fetchMessages]);

  // Send a message
  const sendMessage = useCallback(
    async (content: string, type: string = 'text', mediaUrl?: string) => {
      if (!conversationId || !content.trim()) return;

      const { data, error } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: CURRENT_USER_ID,
        content: content.trim(),
        message_type: type,
        media_url: mediaUrl || null,
        status: 'sent',
      }).select().single();

      if (error) {
        console.error('Failed to send message:', error);
        return null;
      }

      // Update conversation's updated_at
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      // Simulate delivery status after 500ms
      if (data) {
        setTimeout(async () => {
          await supabase
            .from('messages')
            .update({ status: 'delivered' })
            .eq('id', data.id);
        }, 500);

        // Simulate read status after 1.5s
        setTimeout(async () => {
          await supabase
            .from('messages')
            .update({ status: 'read' })
            .eq('id', data.id);
        }, 1500);
      }

      return data;
    },
    [conversationId]
  );

  return { messages, loading, sendMessage, refetch: fetchMessages };
}

export function useProfile(profileId: string | null) {
  const [profile, setProfile] = useState<DbProfile | null>(null);

  useEffect(() => {
    if (!profileId) return;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .single()
      .then(({ data }) => setProfile(data));
  }, [profileId]);

  return profile;
}
