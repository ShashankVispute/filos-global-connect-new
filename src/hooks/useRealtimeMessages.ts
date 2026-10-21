import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useCurrentProfileId } from './useCurrentProfileId';
import {
  initializeE2EEForUser,
  establishConversationKey,
  encryptMessage,
  decryptMessage,
  importPublicKey,
  loadPrivateKeyLocally,
  getCachedKey,
  setCachedKey,
} from '@/lib/e2ee';

export type DbMessage = Tables<'messages'> & {
  encrypted_content?: string | null;
  iv?: string | null;
  is_encrypted?: boolean | null;
  decryptedContent?: string; // client-side only, not persisted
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
// E2EE: publish our public key to Supabase
// ──────────────────────────────────────────
async function publishPublicKey(profileId: string, publicKeyJwk: string) {
  await (supabase as any)
    .from('user_public_keys')
    .upsert({ profile_id: profileId, public_key: publicKeyJwk, updated_at: new Date().toISOString() }, { onConflict: 'profile_id' });
}

// Fetch their public key from Supabase
async function fetchPublicKey(profileId: string): Promise<string | null> {
  const { data } = await (supabase as any)
    .from('user_public_keys')
    .select('public_key')
    .eq('profile_id', profileId)
    .maybeSingle();
  return data?.public_key ?? null;
}

// Try to establish a shared key for a 1:1 conversation
async function tryEstablishKey(myProfileId: string, otherProfileId: string, conversationId: string) {
  if (getCachedKey(conversationId)) return;
  const theirPubKeyJwk = await fetchPublicKey(otherProfileId);
  if (!theirPubKeyJwk) return;
  await establishConversationKey(myProfileId, theirPubKeyJwk, conversationId);
}

// Decrypt a single message in-place (adds decryptedContent field)
async function decryptDbMessage(msg: DbMessage): Promise<DbMessage> {
  if (!msg.is_encrypted || !msg.encrypted_content || !msg.iv) {
    return { ...msg, decryptedContent: msg.content };
  }
  const key = getCachedKey(msg.conversation_id);
  if (!key) return { ...msg, decryptedContent: '🔒 (key unavailable)' };
  const plain = await decryptMessage(key, msg.encrypted_content, msg.iv);
  return { ...msg, decryptedContent: plain ?? '🔒 (decryption failed)' };
}

// ──────────────────────────────────────────
// useConversations
// ──────────────────────────────────────────
export function useConversations() {
  const { profileId: currentUserId } = useCurrentProfileId();
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const e2eeInitialized = useRef(false);

  // Initialize E2EE once when user is known
  useEffect(() => {
    if (!currentUserId || e2eeInitialized.current) return;
    e2eeInitialized.current = true;
    initializeE2EEForUser(currentUserId).then(({ publicKeyJwk }) => {
      publishPublicKey(currentUserId, publicKeyJwk).catch(console.error);
    });
  }, [currentUserId]);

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

    // Establish keys for 1:1 conversations
    await Promise.all(
      convs
        .filter(c => !c.is_group)
        .map(async (conv) => {
          const others = allParticipants
            ?.filter(p => p.conversation_id === conv.id && p.profile_id !== currentUserId)
            .map(p => p.profile_id) || [];
          if (others[0]) {
            await tryEstablishKey(currentUserId, others[0], conv.id).catch(() => {});
          }
        })
    );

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
        const rawLastMsg = (lastMsgs?.[0] as DbMessage) || null;
        const lastMessage = rawLastMsg ? await decryptDbMessage(rawLastMsg) : null;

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

    const rawMsgs = (data || []) as DbMessage[];
    const decrypted = await Promise.all(rawMsgs.map(decryptDbMessage));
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
        const newMsg = payload.new as DbMessage;
        // Avoid duplicates
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return prev; // We'll add it after decryption below
        });
        const decrypted = await decryptDbMessage(newMsg);
        setMessages(prev => {
          if (prev.some(m => m.id === decrypted.id)) return prev;
          return [...prev, decrypted];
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
        const updated = payload.new as DbMessage;
        const decrypted = await decryptDbMessage(updated);
        setMessages(prev => prev.map(m => (m.id === decrypted.id ? decrypted : m)));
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
  // sendMessage with E2EE
  // ──────────────────────────────────────────
  const sendMessage = useCallback(
    async (content: string, type: string = 'text', mediaUrl?: string): Promise<DbMessage | null> => {
      if (!conversationId || !content.trim() || !currentUserId) return null;
      setSendError(null);

      const sharedKey = getCachedKey(conversationId);
      let msgPayload: Record<string, unknown>;

      if (sharedKey) {
        // E2EE path: encrypt the message
        const { ciphertext, iv } = await encryptMessage(sharedKey, content.trim());
        msgPayload = {
          conversation_id: conversationId,
          sender_id: currentUserId,
          content: '[encrypted]', // placeholder, real content is encrypted
          encrypted_content: ciphertext,
          iv,
          is_encrypted: true,
          message_type: type,
          media_url: mediaUrl || null,
          status: 'sent',
        };
      } else {
        // Fallback: no key available (other user hasn't published their public key yet)
        msgPayload = {
          conversation_id: conversationId,
          sender_id: currentUserId,
          content: content.trim(),
          is_encrypted: false,
          message_type: type,
          media_url: mediaUrl || null,
          status: 'sent',
        };
      }

      const { data, error } = await supabase
        .from('messages')
        .insert(msgPayload as any)
        .select()
        .single();

      if (error) {
        console.error('Failed to send message:', error);
        setSendError('Failed to send message. Please try again.');
        return null;
      }

      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      // Progress delivery status: sent → delivered → (read on recipient side)
      if (data) {
        const msgId = (data as any).id;
        setTimeout(async () => {
          await supabase.from('messages').update({ status: 'delivered' }).eq('id', msgId);
        }, 800);
      }

      const optimistic: DbMessage = {
        ...(data as DbMessage),
        decryptedContent: content.trim(),
      };
      return optimistic;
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
// useE2EEStatus — tells UI if a conversation is encrypted
// ──────────────────────────────────────────
export function useE2EEStatus(conversationId: string | null) {
  const [isEncrypted, setIsEncrypted] = useState(false);

  useEffect(() => {
    if (!conversationId) { setIsEncrypted(false); return; }
    setIsEncrypted(!!getCachedKey(conversationId));
  }, [conversationId]);

  return isEncrypted;
}
