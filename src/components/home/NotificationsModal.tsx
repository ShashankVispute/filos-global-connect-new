import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Bell, Heart, MessageCircle, UserPlus } from "lucide-react";

interface NotificationsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NotificationsModal = ({ open, onOpenChange }: NotificationsModalProps) => {
  const notifications = [
    {
      id: '1',
      type: 'like',
      user: 'sarah_dev',
      action: 'liked your post',
      time: '2m ago',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=40&h=40&fit=crop'
    },
    {
      id: '2',
      type: 'comment',
      user: 'alex_photo',
      action: 'commented on your photo',
      time: '5m ago',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop'
    },
    {
      id: '3',
      type: 'follow',
      user: 'mike_travels',
      action: 'started following you',
      time: '1h ago',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop'
    }
  ];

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell size={20} />
            Notifications
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div key={notification.id} className="flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer">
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
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationsModal;