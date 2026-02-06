import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Bell, Heart, MessageCircle, UserPlus, Check } from "lucide-react";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";

interface NotificationsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NotificationsModal = ({ open, onOpenChange }: NotificationsModalProps) => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const [notifications, setNotifications] = useState([
    {
      id: '1',
      type: 'like',
      user: 'sarah_dev',
      action: 'liked your post',
      time: '2m ago',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=40&h=40&fit=crop',
      read: false
    },
    {
      id: '2',
      type: 'comment',
      user: 'alex_photo',
      action: 'commented on your photo',
      time: '5m ago',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop',
      read: false
    },
    {
      id: '3',
      type: 'follow',
      user: 'mike_travels',
      action: 'started following you',
      time: '1h ago',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop',
      read: true
    }
  ]);

  const handleNotificationClick = (id: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
    toast({
      title: "Notification viewed",
      description: "Opening notification details...",
    });
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    toast({
      title: "✓ All notifications marked as read",
      description: "Your notification inbox is now clear",
    });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart size={16} className="text-red-500" />;
      case 'comment':
        return <MessageCircle size={16} className="text-primary" />;
      case 'follow':
        return <UserPlus size={16} className="text-green-500" />;
      default:
        return <Bell size={16} className="text-muted-foreground" />;
    }
  };

  // Filter notifications for kids mode
  const displayNotifications = useMemo(() => {
    if (!isKidsModeActive) return notifications;
    return notifications.filter(n => isContentSafeForKids(n.action) && isContentSafeForKids(n.user));
  }, [notifications, isKidsModeActive]);

  const unreadCount = displayNotifications.filter(n => !n.read).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={20} />
              Notifications
              {unreadCount > 0 && (
                <span className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                <Check size={14} />
                Mark all read
              </button>
            )}
          </DialogTitle>
          <DialogDescription>
            Stay updated with your activity
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-2">
          {displayNotifications.map((notification) => (
            <div 
              key={notification.id} 
              onClick={() => handleNotificationClick(notification.id)}
              className={`flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer ${
                !notification.read ? 'bg-primary/5 border-l-2 border-primary' : ''
              }`}
            >
              <img
                src={notification.avatar}
                alt={notification.user}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{notification.user}</span>
                  {getIcon(notification.type)}
                </div>
                <p className="text-sm text-muted-foreground">{notification.action}</p>
                <p className="text-xs text-muted-foreground">{notification.time}</p>
              </div>
              {!notification.read && (
                <div className="w-2 h-2 bg-primary rounded-full"></div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationsModal;