import { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";

interface MessagesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MessagesModal = ({ open, onOpenChange }: MessagesModalProps) => {
  const { isKidsModeActive } = useKidsMode();
  
  const allConversations = [
    {
      id: '1',
      user: 'sarah_dev',
      lastMessage: 'Hey! How are you doing?',
      time: '2m ago',
      unread: true,
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=40&h=40&fit=crop'
    },
    {
      id: '2',
      user: 'alex_photo',
      lastMessage: 'Great shot! 📸',
      time: '1h ago',
      unread: false,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop'
    },
    {
      id: '3',
      user: 'mike_travels',
      lastMessage: 'Thanks for following!',
      time: '3h ago',
      unread: false,
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop'
    }
  ];

  // Filter conversations for kids mode
  const conversations = useMemo(() => {
    if (!isKidsModeActive) return allConversations;
    return allConversations.filter(conv => isContentSafeForKids(conv.lastMessage));
  }, [isKidsModeActive]);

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
            <Input 
              placeholder="Search conversations..."
              className="pl-10"
            />
          </div>
          
          <div className="space-y-2">
            {conversations.map((conversation) => (
              <div key={conversation.id} className="flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer">
                <div className="relative">
                  <img
                    src={conversation.avatar}
                    alt={conversation.user}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  {conversation.unread && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={`font-medium text-sm ${conversation.unread ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {conversation.user}
                    </span>
                    <span className="text-xs text-muted-foreground">{conversation.time}</span>
                  </div>
                  <p className={`text-sm truncate ${conversation.unread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {conversation.lastMessage}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MessagesModal;