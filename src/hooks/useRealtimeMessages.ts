import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useCurrentProfileId } from './useCurrentProfileId';
import { decryptEnvelope, encryptEnvelope, getConversationKey } from '@/lib/e2ee';

export type DbMessage = Tables<'messages'> & {
  decryptedContent?: string;
  is_encrypted?: boolean | null;
};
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

// ──────────────────────────────────────────
// useConversations
// ──────────────────────────────────────────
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
        let lastMessage = (lastMsgs?.[0] as DbMessage) || null;
        if (lastMessage) {
          const key = await getConversationKey(conv.id, currentUserId, (otherUser as any)?.public_key);
          const { text, isEncrypted } = await decryptEnvelope(key, lastMessage.content);
          lastMessage = { ...lastMessage, decryptedContent: text, is_encrypted: isEncrypted };
        }

        return {
          id: conv.id,
          title: conv.title,
          is_group: conv.is_group,
          created_at: conv.created_at,
          participants: convParticipants,
          lastMessage,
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

// ──────────────────────────────────────────
// useConversationMessages
// ──────────────────────────────────────────
export function useConversationMessages(conversationId: string | null) {
  const { profileId: currentUserId } = useCurrentProfileId();
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const decryptMsg = useCallback(
    async (msg: DbMessage): Promise<DbMessage> => {
      if (!conversationId) return msg;
      const key = await getConversationKey(conversationId, currentUserId);
      const { text, isEncrypted } = await decryptEnvelope(key, msg.content);
      return { ...msg, decryptedContent: text, is_encrypted: isEncrypted };
    },
    [conversationId, currentUserId]
  );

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

    const decrypted = await Promise.all(((data || []) as DbMessage[]).map(decryptMsg));
    setMessages(decrypted);
    setLoading(false);

    // Mark as read
    await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('profile_id', currentUserId);
  }, [conversationId, currentUserId]);

  useEffect(() => {
    if (!conversationId || !currentUserId) return;
    fetchMessages();

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, async (payload) => {
        const rawMsg = payload.new as DbMessage;
        const newMsg = await decryptMsg(rawMsg);
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          const tempIdx = prev.findIndex(
            m => m.id.startsWith('temp-') && m.sender_id === newMsg.sender_id && (m.content === newMsg.content || m.decryptedContent === newMsg.decryptedContent)
          );
          if (tempIdx !== -1) {
            const next = [...prev];
            next[tempIdx] = newMsg;
            return next;
          }
          return [...prev, newMsg];
        });

        // Mark as read when viewing this conversation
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
      }, async (payload) => {
        const updated = await decryptMsg(payload.new as DbMessage);
        setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
      })
      .on('postgres_changes', {
        event: 'DELETE', schema: 'public', table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const deleted = payload.old as { id: string };
        setMessages(prev => prev.filter(m => m.id !== deleted.id));
      })
      .subscribe();

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [conversationId, currentUserId, fetchMessages]);

  // ──────────────────────────────────────────
  // sendMessage
  // ──────────────────────────────────────────
  const sendMessage = useCallback(
    async (content: string, type: string = 'text', mediaUrl?: string): Promise<DbMessage | null> => {
      if (!conversationId || !content.trim() || !currentUserId) return null;
      setSendError(null);

      const trimmed = content.trim();
      const key = await getConversationKey(conversationId, currentUserId);
      const encryptedContent = key ? await encryptEnvelope(key, trimmed) : trimmed;
      const isEncrypted = Boolean(key);

      const tempId = `temp-${Date.now()}`;
      const optimistic: DbMessage = {
        id: tempId,
        conversation_id: conversationId,
        sender_id: currentUserId,
        content: encryptedContent,
        decryptedContent: trimmed,
        is_encrypted: isEncrypted,
        message_type: type,
        media_url: mediaUrl || null,
        status: 'sent',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Add optimistic message instantly to UI
      setMessages(prev => [...prev, optimistic]);

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: currentUserId,
          content: encryptedContent,
          message_type: type,
          media_url: mediaUrl || null,
          status: 'sent',
        })
        .select()
        .single();

      if (error) {
        console.error('Failed to send message:', error);
        setSendError('Failed to send message. Please try again.');
        // Remove the temporary message on failure
        setMessages(prev => prev.filter(m => m.id !== tempId));
        return null;
      }

      // Replace optimistic message with actual DB row (preserving decryptedContent)
      const savedMsg: DbMessage = {
        ...(data as DbMessage),
        decryptedContent: trimmed,
        is_encrypted: isEncrypted,
      };
      setMessages(prev => prev.map(m => (m.id === tempId ? savedMsg : m)));

      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      // Progress delivery status: sent → delivered
      if (data) {
        const msgId = (data as any).id;
        setTimeout(async () => {
          await supabase.from('messages').update({ status: 'delivered' }).eq('id', msgId);
        }, 800);
      }

      return data as DbMessage;
    },
    [conversationId, currentUserId]
  );

  // ──────────────────────────────────────────
  // deleteMessage
  // ──────────────────────────────────────────
  const deleteMessage = useCallback(async (messageId: string) => {
    if (!currentUserId) return;
    await supabase
      .from('messages')
      .delete()
      .eq('id', messageId)
      .eq('sender_id', currentUserId); // Only delete own messages
  }, [currentUserId]);

  return { messages, loading, sendError, sendMessage, deleteMessage, refetch: fetchMessages, currentUserId };
}

// ──────────────────────────────────────────
// useProfile helper
// ──────────────────────────────────────────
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

// ──────────────────────────────────────────
// useE2EEStatus
// ──────────────────────────────────────────
export function useE2EEStatus(conversationId: string | null) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!conversationId) {
      setReady(false);
      return;
    }
    getConversationKey(conversationId).then((k) => {
      if (!cancelled) setReady(Boolean(k));
    });
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  return ready;
}
