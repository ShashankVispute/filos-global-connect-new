import { useState, useRef, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Send, MoreVertical, Heart, Edit2, Trash2, BellOff, Bell, UserX, Image as ImageIcon, Mic, Search, Check, CheckCheck, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMessages, CURRENT_USER_ID } from "@/contexts/MessagesContext";
import { useConversationMessages, type ConversationWithDetails } from "@/hooks/useRealtimeMessages";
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
    toggleMute, 
    deleteConversation, 
    markAsRead,
    refetchConversations,
  } = useMessages();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time messages for selected conversation
  const { messages: dbMessages, loading: msgsLoading, sendMessage: sendDbMessage } = useConversationMessages(selectedConvId);

  const selectedConv = dbConversations.find(c => c.id === selectedConvId) || null;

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

  // Filtered conversations for search
  const filteredConversations = conversations.filter(conv => {
    const name = getConvDisplayName(conv).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  // Chat view
  if (selectedConv) {
    const displayName = getConvDisplayName(selectedConv);
    const avatar = getConvAvatar(selectedConv);
    const isOnline = selectedConv.otherUser?.is_online || false;

    const filteredMessages = showSearch && searchQuery
      ? messages.filter(msg => msg.content.toLowerCase().includes(searchQuery.toLowerCase()))
      : messages;

    // Build a profile map for group chats
    const participantMap = new Map(
      selectedConv.participants.map(p => [p.id, p])
    );

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md h-[600px] flex flex-col p-0">
          <DialogHeader className="px-4 py-3 border-b border-border flex-shrink-0">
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
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search in conversation..." className="h-9" />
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
                const isMe = msg.sender_id === CURRENT_USER_ID;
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
        </DialogContent>
      </Dialog>
    );
  }

  // Conversation list view
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Messages</DialogTitle>
          <DialogDescription>Your conversations</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search conversations..." className="pl-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          
          <div className="space-y-1 max-h-[400px] overflow-y-auto">
            {dbLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No conversations found</div>
            ) : (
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
                          <img src={avatarUrl} alt={displayName} className="w-12 h-12 rounded-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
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
                        {lastMsg?.sender_id === CURRENT_USER_ID && "You: "}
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
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChatModal;
