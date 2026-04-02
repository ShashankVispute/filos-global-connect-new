import { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageCircle, Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import { useMessages, CURRENT_USER_ID } from "@/contexts/MessagesContext";
import { cn } from "@/lib/utils";

interface MessagesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MessagesModal = ({ open, onOpenChange }: MessagesModalProps) => {
  const { isKidsModeActive } = useKidsMode();
  const { dbConversations, dbLoading } = useMessages();
  
  const conversations = useMemo(() => {
    if (!isKidsModeActive) return dbConversations;
    return dbConversations.filter(conv => {
      if (!conv.lastMessage) return true;
      return isContentSafeForKids(conv.lastMessage.content);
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
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search conversations..." className="pl-10" />
          </div>
          
          <div className="space-y-2">
            {dbLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading...</div>
            ) : conversations.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No conversations</div>
            ) : (
              conversations.map((conv) => {
                const displayName = conv.is_group ? (conv.title || 'Group Chat') : (conv.otherUser?.display_name || 'Unknown');
                const avatar = conv.otherUser?.avatar_url || '/placeholder.svg';
                const lastMsg = conv.lastMessage;
                
                return (
                  <div key={conv.id} className="flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer">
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
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full"></div>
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
                      <p className={cn("text-sm truncate", conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                        {lastMsg?.sender_id === CURRENT_USER_ID && "You: "}
                        {lastMsg?.content || "No messages yet"}
                      </p>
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
