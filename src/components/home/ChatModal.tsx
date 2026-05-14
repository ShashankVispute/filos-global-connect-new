import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Send, MoreVertical, Trash2, BellOff, Image as ImageIcon, Mic, Search, Check, CheckCheck, Users } from "lucide-react";
import { Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMessages } from "@/contexts/MessagesContext";
import { useConversationMessages, type ConversationWithDetails } from "@/hooks/useRealtimeMessages";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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
}

const ChatModal = ({ open, onOpenChange }: ChatModalProps) => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const { 
    dbConversations,
    dbLoading,
    startConversationWith,
    toggleMute, 
    deleteConversation, 
    markAsRead,
    refetchConversations,
    currentUserId,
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
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time messages for selected conversation
  const { messages: dbMessages, loading: msgsLoading, sendMessage: sendDbMessage } = useConversationMessages(selectedConvId);

  const selectedConv = dbConversations.find(c => c.id === selectedConvId) || null;

  const fetchContacts = useCallback(async () => {
    if (!currentUserId || !open) {
      setFollowers([]);
      setFollowing([]);
      return;
    }

    setContactsLoading(true);

    const [followersRes, followingRes] = await Promise.all([
      (supabase as any)
        .from("profile_follows")
        .select("follower_profile_id")
        .eq("following_profile_id", currentUserId),
      (supabase as any)
        .from("profile_follows")
        .select("following_profile_id")
        .eq("follower_profile_id", currentUserId),
    ]);

    const followerIds = (followersRes.data || []).map((row: any) => row.follower_profile_id);
    const followingIds = (followingRes.data || []).map((row: any) => row.following_profile_id);
    const uniqueIds = Array.from(new Set([...followerIds, ...followingIds]));

    if (!uniqueIds.length) {
      setFollowers([]);
      setFollowing([]);
      setContactsLoading(false);
      return;
    }

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, is_online, last_seen")
      .in("id", uniqueIds);

    const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));

    const nextFollowers = followerIds
      .map((id) => profileMap.get(id))
      .filter(Boolean) as MessageContact[];

    const nextFollowing = followingIds
      .map((id) => profileMap.get(id))
      .filter(Boolean) as MessageContact[];

    const byName = (a: MessageContact, b: MessageContact) =>
      (a.display_name || a.username).localeCompare(b.display_name || b.username);

    setFollowers(nextFollowers.sort(byName));
    setFollowing(nextFollowing.sort(byName));
    setContactsLoading(false);
  }, [currentUserId, open]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Filter conversations for kids mode
  const conversations = useMemo(() => {
    if (!isKidsModeActive) return dbConversations;
    return dbConversations.filter(conv => {
      if (!conv.lastMessage) return true;
      return isContentSafeForKids(conv.lastMessage.content);
    });
  }, [dbConversations, isKidsModeActive]);

  // Filter messages for kids mode
  const messages = useMemo(() => {
    if (!isKidsModeActive) return dbMessages;
    return dbMessages.filter(msg => isContentSafeForKids(msg.content));
  }, [dbMessages, isKidsModeActive]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Mark as read when opening conversation
  useEffect(() => {
    if (selectedConvId) {
      markAsRead(selectedConvId);
    }
  }, [selectedConvId, markAsRead]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConvId) return;
    await sendDbMessage(messageInput);
    setMessageInput('');
    refetchConversations();
  };

  const handleToggleMute = (conversationId: string) => {
    toggleMute(conversationId);
    toast({ title: "Updated", description: "Notification settings changed" });
  };

  const handleStartConversation = async (otherProfileId: string) => {
    const conversationId = await startConversationWith(otherProfileId);
    if (!conversationId) {
      toast({ title: "Could not start chat", description: "Please try again." });
      return;
    }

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

  const handleShareMedia = () => fileInputRef.current?.click();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedConvId) {
      const isImage = file.type.startsWith('image/');
      await sendDbMessage(`📎 Shared ${isImage ? 'photo' : 'file'}: ${file.name}`, 'image');
      toast({ title: "Media Shared", description: `${file.name} sent` });
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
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

  const getConvDisplayName = (conv: ConversationWithDetails) => {
    if (conv.is_group) return conv.title || 'Group Chat';
    return conv.otherUser?.display_name || 'Unknown';
  };

  const getConvAvatar = (conv: ConversationWithDetails) => {
    if (conv.is_group) return '/placeholder.svg';
    return conv.otherUser?.avatar_url || '/placeholder.svg';
  };

  const formatContactSubtitle = (contact: MessageContact) => {
    if (contact.is_online) return "Online";
    if (!contact.last_seen) return "Offline";
    return formatLastSeen(contact.last_seen);
  };

  // Filtered conversations for search
  const filteredConversations = conversations.filter(conv => {
    const name = getConvDisplayName(conv).toLowerCase();
    return name.includes(listQuery.toLowerCase());
  });

  const filteredFollowers = followers.filter((contact) => {
    const key = `${contact.display_name} ${contact.username}`.toLowerCase();
    return key.includes(listQuery.toLowerCase());
  });

  const filteredFollowing = following.filter((contact) => {
    const key = `${contact.display_name} ${contact.username}`.toLowerCase();
    return key.includes(listQuery.toLowerCase());
  });

  const listItems = listTab === "chats"
    ? filteredConversations
    : listTab === "followers"
      ? filteredFollowers
      : filteredFollowing;

  const isListLoading = listTab === "chats" ? dbLoading : contactsLoading;

  // AI Friend virtual conversation (placed after all hooks to keep hook order stable)
  if (selectedConvId === AI_FRIEND_ID) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none [&>button]:hidden">
          <DialogTitle className="sr-only">Aria — Your AI Friend</DialogTitle>
          <DialogDescription className="sr-only">Chat with Aria, your virtual AI companion.</DialogDescription>
          <AiFriendChat onBack={() => setSelectedConvId(null)} />
        </DialogContent>
      </Dialog>
    );
  }

  // Chat view
  if (selectedConv) {
    const displayName = getConvDisplayName(selectedConv);
    const avatar = getConvAvatar(selectedConv);
    const isOnline = selectedConv.otherUser?.is_online || false;

    const filteredMessages = showSearch && chatSearchQuery
      ? messages.filter(msg => msg.content.toLowerCase().includes(chatSearchQuery.toLowerCase()))
      : messages;

    // Build a profile map for group chats
    const participantMap = new Map(
      selectedConv.participants.map(p => [p.id, p])
    );

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none [&>button]:hidden">
          <div className="h-full w-full bg-background flex flex-col animate-in slide-in-from-right-4 duration-300">
          <DialogHeader className="px-4 py-3 border-b border-border flex-shrink-0 bg-background/95 backdrop-blur">
            <DialogDescription className="sr-only">Chat with {displayName}</DialogDescription>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setSelectedConvId(null)}>
                <ArrowLeft size={20} />
              </Button>
              <div className="relative">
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
              </div>
              <div className="flex-1">
                <DialogTitle className="text-base">{displayName}</DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {selectedConv.is_group 
                    ? `${selectedConv.participants.length} members`
                    : isOnline ? 'Online' : formatLastSeen(selectedConv.otherUser?.last_seen)
                  }
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowSearch(!showSearch)}>
                <Search size={18} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon"><MoreVertical size={18} /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => handleToggleMute(selectedConv.id)}>
                    <BellOff size={16} className="mr-2" /> Mute
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive focus:text-destructive">
                    <Trash2 size={16} className="mr-2" /> Delete Conversation
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </DialogHeader>

          {showSearch && (
            <div className="px-4 py-2 border-b border-border">
              <Input value={chatSearchQuery} onChange={(e) => setChatSearchQuery(e.target.value)} placeholder="Search in conversation..." className="h-9" />
            </div>
          )}
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {msgsLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading messages...</div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>{showSearch ? 'No messages found' : 'No messages yet'}</p>
                {!showSearch && <p className="text-sm">Start the conversation!</p>}
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isMe = msg.sender_id === currentUserId;
                const sender = participantMap.get(msg.sender_id);
                return (
                  <div key={msg.id} className={cn("flex", isMe ? 'justify-end' : 'justify-start')}>
                    <div className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2 shadow-sm",
                      isMe ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted text-foreground rounded-bl-md'
                    )}>
                      {selectedConv.is_group && !isMe && (
                        <p className="text-xs font-medium mb-1 opacity-70">{sender?.display_name}</p>
                      )}
                      <p className="text-sm break-words">{msg.content}</p>
                      <div className={cn("flex items-center gap-1 mt-1", isMe ? 'justify-end' : 'justify-start')}>
                        <span className={cn("text-xs", isMe ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                          {formatTime(msg.created_at)}
                        </span>
                        {isMe && (
                          msg.status === 'read' ? (
                            <CheckCheck size={14} className="text-blue-400" />
                          ) : msg.status === 'delivered' ? (
                            <CheckCheck size={14} className="text-primary-foreground/70" />
                          ) : (
                            <Check size={14} className="text-primary-foreground/70" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="px-4 py-3 border-t border-border flex-shrink-0 bg-background">
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect} className="hidden" />
              <Button variant="ghost" size="icon" onClick={handleShareMedia}><ImageIcon size={18} /></Button>
              <Button variant="ghost" size="icon" onClick={() => toast({ title: "Voice Message", description: "Hold to record" })}>
                <Mic size={18} />
              </Button>
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                placeholder="Type a message..."
                className="flex-1"
              />
              <Button onClick={handleSendMessage} size="icon" disabled={!messageInput.trim()} className="bg-primary hover:bg-primary/90">
                <Send size={18} />
              </Button>
            </div>
          </div>

          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently delete this conversation.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteConversation}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Conversation list view
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none [&>button]:hidden">
        <div className="h-full w-full bg-background flex flex-col animate-in slide-in-from-left-4 duration-300">
        <DialogHeader className="px-4 py-3 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)} aria-label="Close messages">
              <ArrowLeft size={20} />
            </Button>
            <div className="flex-1">
              <DialogTitle>Messages</DialogTitle>
              <DialogDescription>Chats, followers and following</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 p-4 flex-1 overflow-hidden">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
            <button
              onClick={() => setListTab("chats")}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                listTab === "chats" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              Chats ({conversations.length})
            </button>
            <button
              onClick={() => setListTab("followers")}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                listTab === "followers" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              Followers ({followers.length})
            </button>
            <button
              onClick={() => setListTab("following")}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                listTab === "following" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              Following ({following.length})
            </button>
          </div>

          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={listTab === "chats" ? "Search conversations..." : "Search people..."}
              className="pl-10"
              value={listQuery}
              onChange={(e) => setListQuery(e.target.value)}
            />
          </div>
          
          <div className="space-y-1 overflow-y-auto flex-1 pr-1">
            {listTab === "chats" && !listQuery && (
              <div
                onClick={() => setSelectedConvId(AI_FRIEND_ID)}
                className="flex items-center gap-3 p-3 rounded-lg cursor-pointer bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 hover:from-primary/15 hover:via-purple-500/15 hover:to-pink-500/15 border border-primary/20 transition-colors"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-md">
                    <Sparkles size={20} />
                  </div>
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">Aria</span>
                    <span className="text-[10px] uppercase tracking-wide bg-primary/20 text-primary px-1.5 py-0.5 rounded">AI</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    Your AI friend · always here to chat
                  </p>
                </div>
              </div>
            )}
            {isListLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading...</div>
            ) : listItems.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                {listTab === "chats" ? "No conversations found" : `No ${listTab} found`}
              </div>
            ) : (
              listTab === "chats" ? (
                filteredConversations.map((conv) => {
                  const displayName = getConvDisplayName(conv);
                  const avatarUrl = getConvAvatar(conv);
                  const lastMsg = conv.lastMessage;
                  const isOnline = conv.otherUser?.is_online || false;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConvId(conv.id)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer",
                        conv.unreadCount > 0 ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted"
                      )}
                    >
                      <div className="relative">
                        {conv.is_group ? (
                          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                            <Users size={20} className="text-primary" />
                          </div>
                        ) : (
                          <>
                            <img
                              src={avatarUrl}
                              alt={displayName}
                              className="w-12 h-12 rounded-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
                            />
                            {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
                          </>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={cn("font-medium text-sm", conv.unreadCount > 0 ? "text-foreground" : "text-muted-foreground")}>
                            {displayName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {lastMsg ? formatTime(lastMsg.created_at) : ''}
                          </span>
                        </div>
                        <p className={cn("text-sm truncate", conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground")}>
                          {lastMsg?.sender_id === currentUserId && "You: "}
                          {lastMsg?.content || "No messages yet"}
                        </p>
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
                      <img
                        src={contact.avatar_url || '/placeholder.svg'}
                        alt={contact.display_name}
                        className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
                      />
                      {contact.is_online && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm text-foreground truncate">{contact.display_name}</span>
                        <span className="text-xs text-muted-foreground">@{contact.username}</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {formatContactSubtitle(contact)}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0">
                      Message
                    </Button>
                  </div>
                ))
              )
            )}
          </div>
        </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChatModal;
