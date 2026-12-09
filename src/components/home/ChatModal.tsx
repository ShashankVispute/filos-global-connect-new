import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowLeft, Send, MoreVertical, Trash2, BellOff, Image as ImageIcon,
  Mic, Search, Check, CheckCheck, Users, AlertCircle, Reply, X
} from "lucide-react";
import { Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMessages } from "@/contexts/MessagesContext";
import { useConversationMessages, useE2EEStatus, type ConversationWithDetails } from "@/hooks/useRealtimeMessages";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import AiFriendChat from "@/components/home/AiFriendChat";

const AI_FRIEND_ID = "__ai_friend__";

interface MessageContact {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_online: boolean;
  last_seen: string | null;
}

type ListTab = "chats" | "followers" | "following";

interface ChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  embedded?: boolean;
}

const ChatModal = ({ open, onOpenChange, embedded = false }: ChatModalProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const openProfile = (profileId?: string | null) => {
    if (!profileId) return;
    setSelectedConvId(null);
    if (!embedded) onOpenChange(false);
    navigate(`/creator/${profileId}`);
  };
  const { isKidsModeActive } = useKidsMode();
  const {
    dbConversations, dbLoading, startConversationWith,
    toggleMute, deleteConversation, markAsRead,
    refetchConversations, currentUserId,
  } = useMessages();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [listQuery, setListQuery] = useState('');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [listTab, setListTab] = useState<ListTab>("chats");
  const [followers, setFollowers] = useState<MessageContact[]>([]);
  const [following, setFollowing] = useState<MessageContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null); // message id
  const [isSending, setIsSending] = useState(false);
  const [msgToDelete, setMsgToDelete] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Real-time messages for selected conversation (E2EE-aware)
  const {
    messages: dbMessages,
    loading: msgsLoading,
    sendError,
    sendMessage: sendDbMessage,
    deleteMessage: deleteDbMessage,
  } = useConversationMessages(selectedConvId);

  // E2EE status for indicator
  const isE2EE = useE2EEStatus(selectedConvId);

  const selectedConv = dbConversations.find(c => c.id === selectedConvId) || null;

  // ── Fetch followers/following for contact list ──────────────
  const fetchContacts = useCallback(async () => {
    if (!currentUserId || !open) { setFollowers([]); setFollowing([]); return; }
    setContactsLoading(true);

    const [followersRes, followingRes] = await Promise.all([
      (supabase as any).from("profile_follows").select("follower_profile_id").eq("following_profile_id", currentUserId),
      (supabase as any).from("profile_follows").select("following_profile_id").eq("follower_profile_id", currentUserId),
    ]);

    const followerIds = (followersRes.data || []).map((r: any) => r.follower_profile_id);
    const followingIds = (followingRes.data || []).map((r: any) => r.following_profile_id);
    const uniqueIds = Array.from(new Set([...followerIds, ...followingIds]));

    if (!uniqueIds.length) { setFollowers([]); setFollowing([]); setContactsLoading(false); return; }

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, is_online, last_seen")
      .in("id", uniqueIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));
    const byName = (a: MessageContact, b: MessageContact) =>
      (a.display_name || a.username).localeCompare(b.display_name || b.username);

    setFollowers(followerIds.map((id: string) => profileMap.get(id)).filter(Boolean).sort(byName));
    setFollowing(followingIds.map((id: string) => profileMap.get(id)).filter(Boolean).sort(byName));
    setContactsLoading(false);
  }, [currentUserId, open]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  // ── Filter for kids mode ─────────────────────────────────────
  const conversations = useMemo(() => {
    if (!isKidsModeActive) return dbConversations;
    return dbConversations.filter(conv => {
      if (!conv.lastMessage) return true;
      const txt = conv.lastMessage.decryptedContent ?? conv.lastMessage.content;
      return isContentSafeForKids(txt);
    });
  }, [dbConversations, isKidsModeActive]);

  const messages = useMemo(() => {
    if (!isKidsModeActive) return dbMessages;
    return dbMessages.filter(msg => isContentSafeForKids(msg.decryptedContent ?? msg.content));
  }, [dbMessages, isKidsModeActive]);

  // ── Auto-scroll ──────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Mark as read ─────────────────────────────────────────────
  useEffect(() => {
    if (selectedConvId) markAsRead(selectedConvId);
  }, [selectedConvId, markAsRead]);

  // ── Show send errors ─────────────────────────────────────────
  useEffect(() => {
    if (sendError) toast({ title: "Send failed", description: sendError, variant: "destructive" });
  }, [sendError, toast]);

  // ── Handlers ─────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConvId || isSending) return;
    setIsSending(true);
    await sendDbMessage(messageInput.trim());
    setMessageInput('');
    setReplyingTo(null);
    setIsSending(false);
    refetchConversations();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); }
    if (e.key === 'Escape' && replyingTo) setReplyingTo(null);
  };

  const handleToggleMute = (conversationId: string) => {
    toggleMute(conversationId);
    toast({ title: "Updated", description: "Notification settings changed" });
  };

  const handleStartConversation = async (otherProfileId: string) => {
    const conversationId = await startConversationWith(otherProfileId);
    if (!conversationId) { toast({ title: "Could not start chat", description: "Please try again." }); return; }
    setSelectedConvId(conversationId);
    refetchConversations();
  };

  const handleDeleteConversation = () => {
    if (!selectedConvId) return;
    deleteConversation(selectedConvId);
    toast({ title: "Conversation Deleted" });
    setSelectedConvId(null);
    setDeleteDialogOpen(false);
  };

  const handleDeleteMessage = async (messageId: string) => {
    await deleteDbMessage(messageId);
    setMsgToDelete(null);
    toast({ title: "Message deleted" });
  };

  const handleShareMedia = () => fileInputRef.current?.click();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedConvId) {
      const isImage = file.type.startsWith('image/');
      await sendDbMessage(`📎 Shared ${isImage ? 'photo' : 'file'}: ${file.name}`, 'image');
      toast({ title: "Media Shared", description: `${file.name} sent` });
      e.target.value = '';
    }
  };

  // ── Formatting helpers ───────────────────────────────────────
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return date.toLocaleDateString();
  };

  const formatLastSeen = (dateStr?: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    if (minutes < 60) return `Last seen ${minutes}m ago`;
    if (hours < 24) return `Last seen ${hours}h ago`;
    return `Last seen ${date.toLocaleDateString()}`;
  };

  const getConvDisplayName = (conv: ConversationWithDetails) =>
    conv.is_group ? (conv.title || 'Group Chat') : (conv.otherUser?.display_name || 'Unknown');

  const getConvAvatar = (conv: ConversationWithDetails) =>
    conv.is_group ? '/placeholder.svg' : (conv.otherUser?.avatar_url || '/placeholder.svg');

  const filteredConversations = conversations.filter(conv =>
    getConvDisplayName(conv).toLowerCase().includes(listQuery.toLowerCase())
  );
  const filteredFollowers = followers.filter(c =>
    `${c.display_name} ${c.username}`.toLowerCase().includes(listQuery.toLowerCase())
  );
  const filteredFollowing = following.filter(c =>
    `${c.display_name} ${c.username}`.toLowerCase().includes(listQuery.toLowerCase())
  );
  const isListLoading = listTab === "chats" ? dbLoading : contactsLoading;

  // ═══════════════════════════════════════════════════════════
  // AI Friend view
  // ═══════════════════════════════════════════════════════════
  if (selectedConvId === AI_FRIEND_ID) {
    return (
      <Dialog
        open={embedded ? true : open}
        onOpenChange={(val) => {
          if (embedded) {
            if (!val) setSelectedConvId(null);
          } else {
            onOpenChange(val);
          }
        }}
      >
        <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none [&>button]:hidden">
          <DialogTitle className="sr-only">Aria — Your AI Friend</DialogTitle>
          <DialogDescription className="sr-only">Chat with Aria, your virtual AI companion.</DialogDescription>
          <AiFriendChat onBack={() => setSelectedConvId(null)} />
        </DialogContent>
      </Dialog>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // Chat view
  // ═══════════════════════════════════════════════════════════
  if (selectedConv) {
    const displayName = getConvDisplayName(selectedConv);
    const avatar = getConvAvatar(selectedConv);
    const isOnline = selectedConv.otherUser?.is_online || false;
    const participantMap = new Map(selectedConv.participants.map(p => [p.id, p]));

    const filteredMessages = showSearch && chatSearchQuery
      ? messages.filter(msg => (msg.decryptedContent ?? msg.content).toLowerCase().includes(chatSearchQuery.toLowerCase()))
      : messages;

    const replyMsg = replyingTo ? messages.find(m => m.id === replyingTo) : null;

    return (
      <Dialog
        open={embedded ? true : open}
        onOpenChange={(val) => {
          if (embedded) {
            if (!val) setSelectedConvId(null);
          } else {
            onOpenChange(val);
          }
        }}
      >
        <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none bg-zinc-950 text-white [&>button]:hidden">
          <div className="h-full w-full bg-gradient-to-b from-zinc-900 to-zinc-950 text-white flex flex-col animate-in slide-in-from-right-4 duration-300">

            {/* ── Header ── */}
            <DialogHeader className="px-4 py-3 border-b border-white/10 flex-shrink-0 bg-zinc-900/90 backdrop-blur-md">
              <DialogDescription className="sr-only">Chat with {displayName}</DialogDescription>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => setSelectedConvId(null)} className="text-white/80 hover:text-white hover:bg-white/10">
                  <ArrowLeft size={20} />
                </Button>
                <button
                  type="button"
                  onClick={() => !selectedConv.is_group && openProfile(selectedConv.otherUser?.id)}
                  className={cn("relative shrink-0", !selectedConv.is_group && "cursor-pointer hover:opacity-90")}
                  aria-label={!selectedConv.is_group ? `View ${displayName}'s profile` : undefined}
                >
                  {selectedConv.is_group ? (
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Users size={20} className="text-primary" />
                    </div>
                  ) : (
                    <>
                      <img src={avatar} alt={displayName} className="w-10 h-10 rounded-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
                      {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
                    </>
                  )}
                </button>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <DialogTitle
                      onClick={() => !selectedConv.is_group && openProfile(selectedConv.otherUser?.id)}
                      className={cn("text-base", !selectedConv.is_group && "cursor-pointer hover:underline")}
                    >
                      {displayName}
                    </DialogTitle>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedConv.is_group
                      ? `${selectedConv.participants.length} members`
                      : isOnline ? 'Online' : formatLastSeen(selectedConv.otherUser?.last_seen)
                    }
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowSearch(!showSearch)} className="text-white/75 hover:text-white hover:bg-white/10">
                  <Search size={18} />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-white/75 hover:text-white hover:bg-white/10"><MoreVertical size={18} /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={() => handleToggleMute(selectedConv.id)}>
                      <BellOff size={16} className="mr-2" /> Mute notifications
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive focus:text-destructive">
                      <Trash2 size={16} className="mr-2" /> Delete conversation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </DialogHeader>

            {/* ── Search bar ── */}
            {showSearch && (
              <div className="px-4 py-2 border-b border-border">
                <Input value={chatSearchQuery} onChange={(e) => setChatSearchQuery(e.target.value)}
                  placeholder="Search in conversation..." className="h-9" autoFocus />
              </div>
            )}

            {/* ── Messages ── */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgsLoading ? (
                <div className="flex flex-col gap-3 animate-pulse">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className={cn("flex", i % 2 === 0 ? "justify-end" : "justify-start")}>
                      <div className={cn("h-10 rounded-2xl bg-muted", i % 2 === 0 ? "w-48" : "w-40")} />
                    </div>
                  ))}
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <p>{showSearch ? 'No messages found' : 'No messages yet'}</p>
                  {!showSearch && <p className="text-sm mt-1">Start the conversation!</p>}
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const isMe = msg.sender_id === currentUserId;
                  const sender = participantMap.get(msg.sender_id);
                  const displayText = msg.decryptedContent ?? msg.content;
                  const isEncryptedMsg = msg.is_encrypted;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 12, scale: 0.96, x: isMe ? 20 : -20 }}
                      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className={cn("flex group", isMe ? 'justify-end' : 'justify-start')}
                    >
                      {/* Avatar for others in group */}
                      {selectedConv.is_group && !isMe && (
                        <img
                          src={sender?.avatar_url || '/placeholder.svg'}
                          alt={sender?.display_name || ''}
                          className="w-7 h-7 rounded-full object-cover mr-2 mt-1 flex-shrink-0"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
                        />
                      )}

                      <div className="flex flex-col max-w-[75%]">
                        {selectedConv.is_group && !isMe && (
                          <p className="text-xs font-medium mb-1 ml-1 text-white/50">{sender?.display_name}</p>
                        )}

                        <motion.div
                          layout
                          whileHover={{ scale: 1.01, y: -1 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className={cn(
                            "rounded-2xl px-4 py-2.5 relative",
                            isMe
                              ? 'rounded-tr-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_8px_24px_-4px_rgba(99,102,241,0.4)]'
                              : 'rounded-tl-md border border-white/10 bg-zinc-800/90 text-zinc-100 backdrop-blur-sm shadow-[0_4px_12px_-2px_rgba(0,0,0,0.3)]'
                          )}
                        >
                          <p className="text-sm break-words leading-relaxed">{displayText}</p>

                          <div className={cn("flex items-center gap-1 mt-1", isMe ? 'justify-end' : 'justify-start')}>
                            <span className={cn("text-[10px]", isMe ? 'text-white/70' : 'text-white/45')}>
                              {formatTime(msg.created_at)}
                            </span>
                            {isMe && (
                              msg.status === 'read' ? (
                                <CheckCheck size={13} className="text-sky-300" />
                              ) : msg.status === 'delivered' ? (
                                <CheckCheck size={13} className="text-white/70" />
                              ) : (
                                <Check size={13} className="text-white/70" />
                              )
                            )}
                          </div>
                        </motion.div>
                      </div>

                      {/* Message actions (reply / delete) */}
                      <div className={cn(
                        "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mx-1 self-end",
                        isMe ? "order-first" : "order-last"
                      )}>
                        <Button
                          variant="ghost" size="icon"
                          className="h-7 w-7 text-white/60 hover:text-white hover:bg-white/10"
                          onClick={() => setReplyingTo(msg.id)}
                          title="Reply"
                        >
                          <Reply size={13} />
                        </Button>
                        {isMe && (
                          <Button
                            variant="ghost" size="icon"
                            className="h-7 w-7 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                            onClick={() => setMsgToDelete(msg.id)}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* ── Reply bar ── */}
            {replyMsg && (
              <div className="px-4 py-2 border-t border-border bg-muted/50 flex items-center gap-2">
                <div className="flex-1 border-l-2 border-primary pl-2">
                  <p className="text-xs font-medium text-primary">
                    {replyMsg.sender_id === currentUserId ? 'You' : (participantMap.get(replyMsg.sender_id)?.display_name || 'User')}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {replyMsg.decryptedContent ?? replyMsg.content}
                  </p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setReplyingTo(null)}>
                  <X size={14} />
                </Button>
              </div>
            )}

            {/* ── Input bar ── */}
            <div className="px-4 py-3 border-t border-white/10 flex-shrink-0 bg-zinc-950/90">
              {sendError && (
                <div className="flex items-center gap-2 text-xs text-rose-400 mb-2">
                  <AlertCircle size={13} />
                  {sendError}
                </div>
              )}
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-800/50 px-2 py-1.5 backdrop-blur-sm focus-within:border-white/20 focus-within:bg-zinc-800/70">
                <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect} className="hidden" />
                <Button variant="ghost" size="icon" onClick={handleShareMedia} title="Share media" className="text-white/60 hover:text-white hover:bg-white/10 h-8 w-8">
                  <ImageIcon size={17} />
                </Button>
                <Button variant="ghost" size="icon"
                  onClick={() => toast({ title: "Voice Message", description: "Hold to record (coming soon)" })}
                  title="Voice message"
                  className="text-white/60 hover:text-white hover:bg-white/10 h-8 w-8">
                  <Mic size={17} />
                </Button>
                <input
                  ref={inputRef}
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35 disabled:cursor-not-allowed"
                  disabled={isSending}
                />
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() || isSending}
                  aria-label="Send message"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0",
                    messageInput.trim() && !isSending
                      ? "bg-indigo-600 text-white hover:bg-indigo-500"
                      : "bg-white/5 text-white/30"
                  )}
                >
                  <Send size={16} />
                </motion.button>
              </div>
            </div>

            {/* ── Delete conversation dialog ── */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
                  <AlertDialogDescription>This will permanently delete this conversation for you.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteConversation}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* ── Delete message dialog ── */}
            <AlertDialog open={!!msgToDelete} onOpenChange={(o) => !o && setMsgToDelete(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Message?</AlertDialogTitle>
                  <AlertDialogDescription>This message will be permanently deleted.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => msgToDelete && handleDeleteMessage(msgToDelete)}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // Conversation list view
  // ═══════════════════════════════════════════════════════════
  const listItems = listTab === "chats"
    ? filteredConversations
    : listTab === "followers"
      ? filteredFollowers
      : filteredFollowing;

  const listContent = (
    <div className={cn(
      "w-full bg-gradient-to-b from-zinc-900 to-zinc-950 text-white flex flex-col",
      embedded ? "min-h-screen pb-20 max-w-md mx-auto" : "h-full animate-in slide-in-from-left-4 duration-300"
    )}>
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-white/10 bg-zinc-900/90 backdrop-blur sticky top-0 z-10">
        <div className="flex items-center gap-2">
          {!embedded && (
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)} aria-label="Close messages" className="text-white/80 hover:text-white hover:bg-white/10">
              <ArrowLeft size={20} />
            </Button>
          )}
          <div className="flex-1">
            <h2 className="text-lg font-semibold leading-none tracking-tight text-white">Chats</h2>
          </div>
        </div>
      </div>

          <div className="space-y-3 p-4 flex-1 overflow-hidden flex flex-col">
            {/* ── Search ── */}
            <div className="relative flex-shrink-0">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <Input
                placeholder="Search conversations..."
                className="pl-10 bg-zinc-800/60 border-white/10 text-white placeholder:text-white/35 rounded-xl"
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
              />
            </div>

            {/* ── List ── */}
            <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
              {/* AI Friend entry */}
              {listTab === "chats" && !listQuery && (
                <div
                  onClick={() => setSelectedConvId(AI_FRIEND_ID)}
                  className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer bg-gradient-to-r from-indigo-500/15 to-violet-600/15 hover:from-indigo-500/25 hover:to-violet-600/25 border border-indigo-500/25 transition-colors"
                >
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md">
                      <Sparkles size={20} />
                    </div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full border-2 border-zinc-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">Aria</span>
                      <span className="text-[10px] uppercase tracking-wide bg-indigo-500/25 text-indigo-300 px-1.5 py-0.5 rounded">AI</span>
                    </div>
                    <p className="text-xs text-white/55 truncate">Your AI friend · always here to chat</p>
                  </div>
                </div>
              )}

              {isListLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
                      <div className="w-12 h-12 rounded-full bg-muted" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-muted rounded w-32" />
                        <div className="h-3 bg-muted rounded w-48" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : listItems.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  {listTab === "chats" ? "No conversations yet" : `No ${listTab} found`}
                </div>
              ) : listTab === "chats" ? (
                filteredConversations.map((conv) => {
                  const name = getConvDisplayName(conv);
                  const avatarUrl = getConvAvatar(conv);
                  const lastMsg = conv.lastMessage;
                  const isOnline = conv.otherUser?.is_online || false;
                  const lastText = lastMsg?.decryptedContent ?? lastMsg?.content ?? '';
                  const isEncryptedLastMsg = lastMsg?.is_encrypted;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConvId(conv.id)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-2xl transition-colors cursor-pointer",
                        conv.unreadCount > 0 ? "bg-indigo-500/15 hover:bg-indigo-500/20 border border-indigo-500/20" : "hover:bg-white/5"
                      )}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          if (!conv.is_group && conv.otherUser?.id) {
                            e.stopPropagation();
                            openProfile(conv.otherUser.id);
                          }
                        }}
                        className={cn("relative shrink-0", !conv.is_group && "cursor-pointer hover:opacity-90")}
                        aria-label={!conv.is_group ? `View ${name}'s profile` : undefined}
                      >
                        {conv.is_group ? (
                          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                            <Users size={20} className="text-primary" />
                          </div>
                        ) : (
                          <>
                            <img src={avatarUrl} alt={name} className="w-12 h-12 rounded-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
                            {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
                          </>
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={cn("font-medium text-sm", conv.unreadCount > 0 ? "text-foreground" : "text-muted-foreground")}>
                            {name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {lastMsg ? formatTime(lastMsg.created_at) : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <p className={cn("text-sm truncate", conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground")}>
                            {lastMsg?.sender_id === currentUserId && "You: "}
                            {lastText || "No messages yet"}
                          </p>
                        </div>
                      </div>
                      {conv.unreadCount > 0 && (
                        <div className="min-w-[20px] h-5 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-xs text-primary-foreground font-medium px-1">{conv.unreadCount}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                (listTab === "followers" ? filteredFollowers : filteredFollowing).map((contact) => (
                  <div
                    key={contact.id}
                    onClick={() => handleStartConversation(contact.id)}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  >
                    <div className="relative">
                      <img src={contact.avatar_url || '/placeholder.svg'} alt={contact.display_name}
                        className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
                      {contact.is_online && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm text-foreground truncate">{contact.display_name}</span>
                        <span className="text-xs text-muted-foreground">@{contact.username}</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {contact.is_online ? 'Online' : contact.last_seen ? formatLastSeen(contact.last_seen) : 'Offline'}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0">Message</Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
  );

  if (embedded) {
    return listContent;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none [&>button]:hidden">
        <DialogTitle className="sr-only">Chats</DialogTitle>
        <DialogDescription className="sr-only">Your conversations, followers, and following.</DialogDescription>
        {listContent}
      </DialogContent>
    </Dialog>
  );
};

export default ChatModal;
