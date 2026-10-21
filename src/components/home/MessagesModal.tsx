import { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MessageCircle, Search, Users, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import { useMessages } from "@/contexts/MessagesContext";
import { cn } from "@/lib/utils";

interface MessagesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MessagesModal = ({ open, onOpenChange }: MessagesModalProps) => {
  const { isKidsModeActive } = useKidsMode();
  const { dbConversations, dbLoading, currentUserId } = useMessages();

  const conversations = useMemo(() => {
    if (!isKidsModeActive) return dbConversations;
    return dbConversations.filter(conv => {
      if (!conv.lastMessage) return true;
      const txt = conv.lastMessage.decryptedContent ?? conv.lastMessage.content;
      return isContentSafeForKids(txt);
    });
  }, [dbConversations, isKidsModeActive]);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle size={20} />
            Messages
          </DialogTitle>
          <DialogDescription className="flex items-center gap-1 text-xs">
            <Lock size={10} className="text-emerald-500" />
            End-to-end encrypted
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search conversations..." className="pl-10" />
          </div>

          <div className="space-y-2">
            {dbLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
                    <div className="w-12 h-12 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted rounded w-28" />
                      <div className="h-3 bg-muted rounded w-40" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No conversations</div>
            ) : (
              conversations.map((conv) => {
                const displayName = conv.is_group
                  ? (conv.title || 'Group Chat')
                  : (conv.otherUser?.display_name || 'Unknown');
                const avatar = conv.otherUser?.avatar_url || '/placeholder.svg';
                const lastMsg = conv.lastMessage;
                const lastText = lastMsg?.decryptedContent ?? lastMsg?.content ?? '';
                const isEncrypted = lastMsg?.is_encrypted;

                return (
                  <div
                    key={conv.id}
                    className={cn(
                      "flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer",
                      conv.unreadCount > 0 && "bg-primary/5 hover:bg-primary/10"
                    )}
                  >
                    <div className="relative">
                      {conv.is_group ? (
                        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                          <Users size={20} className="text-primary" />
                        </div>
                      ) : (
                        <img src={avatar} alt={displayName} className="w-12 h-12 rounded-full object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
                      )}
                      {conv.unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-[9px] text-primary-foreground font-bold">{conv.unreadCount}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={cn("font-medium text-sm", conv.unreadCount > 0 ? 'text-foreground' : 'text-muted-foreground')}>
                          {displayName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {lastMsg ? formatTime(lastMsg.created_at) : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isEncrypted && <Lock size={9} className="text-emerald-500 flex-shrink-0" />}
                        <p className={cn("text-sm truncate", conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                          {lastMsg?.sender_id === currentUserId && "You: "}
                          {lastText || "No messages yet"}
                        </p>
                      </div>
                    </div>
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

export default MessagesModal;
