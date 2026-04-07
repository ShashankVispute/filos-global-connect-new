import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useCurrentProfileId } from './useCurrentProfileId';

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
  otherUser: DbProfile | null;
}

export function useConversations() {
  const { profileId: currentUserId } = useCurrentProfileId();
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    if (!currentUserId) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const { data: participantRows } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('profile_id', currentUserId);

    if (!participantRows?.length) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const convIds = participantRows.map(p => p.conversation_id);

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

    const { data: allParticipants } = await supabase
      .from('conversation_participants')
      .select('conversation_id, profile_id, is_muted, last_read_at')
      .in('conversation_id', convIds);

    const profileIds = [...new Set(allParticipants?.map(p => p.profile_id) || [])];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .in('id', profileIds);

    const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

    const convsWithDetails: ConversationWithDetails[] = await Promise.all(
      convs.map(async (conv) => {
        const convParticipants = allParticipants
          ?.filter(p => p.conversation_id === conv.id)
          .map(p => profileMap.get(p.profile_id))
          .filter(Boolean) as DbProfile[];

        const myParticipant = allParticipants?.find(
          p => p.conversation_id === conv.id && p.profile_id === currentUserId
        );

        const { data: lastMsgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1);

        let unreadCount = 0;
        if (myParticipant?.last_read_at) {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .neq('sender_id', currentUserId)
            .gt('created_at', myParticipant.last_read_at);
          unreadCount = count || 0;
        }

        const otherUser = convParticipants.find(p => p.id !== currentUserId) || null;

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

    convsWithDetails.sort((a, b) => {
      const aTime = a.lastMessage?.created_at || a.created_at;
      const bTime = b.lastMessage?.created_at || b.created_at;
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });

    setConversations(convsWithDetails);
    setLoading(false);
  }, [currentUserId]);

  useEffect(() => {
    fetchConversations();

    const channel = supabase
      .channel('conversations-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => fetchConversations())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchConversations())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchConversations]);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return { conversations, loading, totalUnread, refetch: fetchConversations, currentUserId };
}

export function useConversationMessages(conversationId: string | null) {
  const { profileId: currentUserId } = useCurrentProfileId();
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!conversationId || !currentUserId) {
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

    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId);
  }, [conversationId, currentUserId]);

  useEffect(() => {
    if (!conversationId || !currentUserId) return;

    fetchMessages();

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const newMsg = payload.new as DbMessage;
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        if (newMsg.sender_id !== currentUserId) {
          supabase
            .from('conversation_participants')
            .update({ last_read_at: new Date().toISOString() })
            .eq('conversation_id', conversationId)
            .eq('profile_id', currentUserId)
            .then();
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const updated = payload.new as DbMessage;
        setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
      })
      .subscribe();

    channelRef.current = channel;

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, currentUserId, fetchMessages]);

  const sendMessage = useCallback(
    async (content: string, type: string = 'text', mediaUrl?: string) => {
      if (!conversationId || !content.trim() || !currentUserId) return;

      const { data, error } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        content: content.trim(),
        message_type: type,
        media_url: mediaUrl || null,
        status: 'sent',
      }).select().single();

      if (error) {
        console.error('Failed to send message:', error);
        return null;
      }

      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      if (data) {
        setTimeout(async () => {
          await supabase.from('messages').update({ status: 'delivered' }).eq('id', data.id);
        }, 500);
        setTimeout(async () => {
          await supabase.from('messages').update({ status: 'read' }).eq('id', data.id);
        }, 1500);
      }

      return data;
    },
    [conversationId, currentUserId]
  );

  return { messages, loading, sendMessage, refetch: fetchMessages, currentUserId };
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
