import { useState, useRef, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Send, MoreVertical, Heart, Edit2, Trash2, BellOff, Bell, UserX, Image as ImageIcon, Mic, Search, Check, CheckCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMessages, type Message, type Conversation } from "@/contexts/MessagesContext";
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
import { isContentSafeForKids, sanitizeForKids } from "@/utils/contentFilter";

interface ChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ChatModal = ({ open, onOpenChange }: ChatModalProps) => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const { 
    conversations: allConversations, 
    sendMessage, 
    toggleVirtualFriend, 
    editDisplayName, 
    toggleMute, 
    blockUser, 
    deleteConversation, 
    clearChat,
    markAsRead 
  } = useMessages();

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clearChatDialogOpen, setClearChatDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Apply kids mode filter to conversations - filter messages with unsafe content
  const conversations = useMemo(() => {
    if (!isKidsModeActive) return allConversations;
    return allConversations.map(conv => ({
      ...conv,
      messages: conv.messages.filter(msg => isContentSafeForKids(msg.text))
    }));
  }, [allConversations, isKidsModeActive]);

  // Sync selected conversation with context
  useEffect(() => {
    if (selectedConversation) {
      const updated = conversations.find(c => c.id === selectedConversation.id);
      if (updated) {
        setSelectedConversation(updated);
      }
    }
  }, [conversations, selectedConversation?.id]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.messages]);

  // Mark as read when opening conversation
  useEffect(() => {
    if (selectedConversation) {
      markAsRead(selectedConversation.id);
    }
  }, [selectedConversation?.id, markAsRead]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    sendMessage(selectedConversation.id, messageInput);
    setMessageInput('');
  };

  const handleEditName = (conversationId: string, newName: string) => {
    if (!newName.trim()) return;
    editDisplayName(conversationId, newName);
    setEditingName(null);
    setEditNameValue('');
    toast({
      title: "Name Updated",
      description: `Changed to ${newName}`,
    });
  };

  const handleToggleMute = (conversationId: string) => {
    const conv = conversations.find(c => c.id === conversationId);
    toggleMute(conversationId);
    toast({
      title: conv?.isMuted ? "Conversation Unmuted" : "Conversation Muted",
      description: conv?.isMuted ? "You'll receive notifications again" : "You won't receive notifications",
    });
  };

  const handleBlockUser = (conversationId: string) => {
    blockUser(conversationId);
    toast({
      title: "User Blocked",
      description: "You won't receive messages from this user",
      variant: "destructive",
    });
    setSelectedConversation(null);
  };

  const handleDeleteConversation = (conversationId: string) => {
    deleteConversation(conversationId);
    toast({
      title: "Conversation Deleted",
      description: "The conversation has been removed",
    });
    setSelectedConversation(null);
    setDeleteDialogOpen(false);
  };

  const handleClearChat = (conversationId: string) => {
    clearChat(conversationId);
    toast({
      title: "Chat Cleared",
      description: "All messages have been deleted",
    });
    setClearChatDialogOpen(false);
  };

  const handleShareMedia = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedConversation) {
      const isImage = file.type.startsWith('image/');
      sendMessage(
        selectedConversation.id, 
        `📎 Shared ${isImage ? 'photo' : 'file'}: ${file.name}`,
        'image'
      );
      toast({
        title: "Media Shared",
        description: `${file.name} sent successfully`,
      });
    }
  };

  const handleVoiceMessage = () => {
    toast({
      title: "Voice Message",
      description: "Hold to record a voice message",
    });
  };

  // Helper to safely get Date object
  const ensureDate = (date: Date | string | number): Date => {
    if (date instanceof Date) return date;
    return new Date(date);
  };

  const formatTime = (date: Date | string | number) => {
    const dateObj = ensureDate(date);
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return dateObj.toLocaleDateString();
  };

  const formatLastSeen = (date?: Date | string | number) => {
    if (!date) return '';
    const dateObj = ensureDate(date);
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 60) return `Last seen ${minutes}m ago`;
    if (hours < 24) return `Last seen ${hours}h ago`;
    return `Last seen ${dateObj.toLocaleDateString()}`;
  };

  // Filter conversations
  const filteredConversations = conversations.filter(conv => 
    !conv.isBlocked && 
    (conv.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
     conv.user.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (selectedConversation) {
    const filteredMessages = showSearch && searchQuery
      ? selectedConversation.messages.filter(msg => 
          msg.text.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : selectedConversation.messages;

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md h-[600px] flex flex-col p-0">
          <DialogHeader className="px-4 py-3 border-b border-border flex-shrink-0">
            <DialogDescription className="sr-only">
              Chat with {selectedConversation.displayName}
            </DialogDescription>
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft size={20} />
              </Button>
              <div className="relative">
                <img
                  src={selectedConversation.avatar}
                  alt={selectedConversation.user}
                  className="w-10 h-10 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/placeholder.svg';
                  }}
                />
                {selectedConversation.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                )}
              </div>
              <div className="flex-1">
                {editingName === selectedConversation.id ? (
                  <Input
                    value={editNameValue}
                    onChange={(e) => setEditNameValue(e.target.value)}
                    onBlur={() => handleEditName(selectedConversation.id, editNameValue)}
                    onKeyPress={(e) => e.key === 'Enter' && handleEditName(selectedConversation.id, editNameValue)}
                    className="h-8 text-sm"
                    autoFocus
                  />
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <DialogTitle className="text-base">{selectedConversation.displayName}</DialogTitle>
                      {selectedConversation.isVirtualFriend && (
                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                          Virtual Friend
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {selectedConversation.isOnline 
                        ? 'Online' 
                        : formatLastSeen(selectedConversation.lastSeen)
                      }
                    </p>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSearch(!showSearch)}
              >
                <Search size={18} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical size={18} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => {
                    setEditingName(selectedConversation.id);
                    setEditNameValue(selectedConversation.displayName);
                  }}>
                    <Edit2 size={16} className="mr-2" />
                    Edit Name
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toggleVirtualFriend(selectedConversation.id)}>
                    <Heart size={16} className="mr-2" />
                    {selectedConversation.isVirtualFriend ? 'Remove Virtual Friend' : 'Set as Virtual Friend'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleToggleMute(selectedConversation.id)}>
                    {selectedConversation.isMuted ? <Bell size={16} className="mr-2" /> : <BellOff size={16} className="mr-2" />}
                    {selectedConversation.isMuted ? 'Unmute' : 'Mute Notifications'}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setClearChatDialogOpen(true)}>
                    <Trash2 size={16} className="mr-2" />
                    Clear Chat
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => handleBlockUser(selectedConversation.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <UserX size={16} className="mr-2" />
                    Block User
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setDeleteDialogOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 size={16} className="mr-2" />
                    Delete Conversation
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </DialogHeader>

          {showSearch && (
            <div className="px-4 py-2 border-b border-border">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in conversation..."
                className="h-9"
              />
            </div>
          )}
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredMessages.length === 0 && showSearch ? (
              <div className="text-center text-muted-foreground py-8">
                No messages found
              </div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No messages yet</p>
                <p className="text-sm">Start the conversation!</p>
              </div>
            ) : (
              filteredMessages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    message.sender === 'me' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2 shadow-sm",
                      message.sender === 'me'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-muted text-foreground rounded-bl-md'
                    )}
                  >
                    <p className="text-sm break-words">{typeof message.text === 'string' ? message.text : String(message.text || '')}</p>
                    <div className={cn(
                      "flex items-center gap-1 mt-1",
                      message.sender === 'me' ? 'justify-end' : 'justify-start'
                    )}>
                      <span className={cn(
                        "text-xs",
                        message.sender === 'me' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                      )}>
                        {formatTime(message.timestamp)}
                      </span>
                      {message.sender === 'me' && (
                        message.isRead ? (
                          <CheckCheck size={14} className="text-blue-400" />
                        ) : message.isDelivered ? (
                          <CheckCheck size={14} className="text-primary-foreground/70" />
                        ) : (
                          <Check size={14} className="text-primary-foreground/70" />
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
            {selectedConversation?.isTyping && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-2xl px-4 py-3 rounded-bl-md">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="px-4 py-3 border-t border-border flex-shrink-0 bg-background">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button variant="ghost" size="icon" onClick={handleShareMedia}>
                <ImageIcon size={18} />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleVoiceMessage}>
                <Mic size={18} />
              </Button>
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                placeholder="Type a message..."
                className="flex-1"
              />
              <Button 
                onClick={handleSendMessage} 
                size="icon" 
                disabled={!messageInput.trim()}
                className="bg-primary hover:bg-primary/90"
              >
                <Send size={18} />
              </Button>
            </div>
          </div>

          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this conversation. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleDeleteConversation(selectedConversation.id)}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={clearChatDialogOpen} onOpenChange={setClearChatDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear Chat History?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will delete all messages in this conversation. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleClearChat(selectedConversation.id)}>
                  Clear
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Messages
          </DialogTitle>
          <DialogDescription>
            Your conversations with friends
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search conversations..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="space-y-1 max-h-[400px] overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No conversations found</p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const lastMessage = conversation.messages[conversation.messages.length - 1];
                const hasUnread = lastMessage?.sender === 'other';
                
                return (
                  <div 
                    key={conversation.id} 
                    onClick={() => setSelectedConversation(conversation)}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer",
                      hasUnread ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted"
                    )}
                  >
                    <div className="relative">
                      <img
                        src={conversation.avatar}
                        alt={conversation.user}
                        className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.svg';
                        }}
                      />
                      {conversation.isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                      )}
                      {conversation.isMuted && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-muted rounded-full flex items-center justify-center">
                          <BellOff size={10} className="text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "font-medium text-sm",
                            hasUnread ? "text-foreground" : "text-muted-foreground"
                          )}>
                            {conversation.displayName}
                          </span>
                          {conversation.isVirtualFriend && (
                            <Heart size={12} className="text-primary fill-primary" />
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {lastMessage ? formatTime(lastMessage.timestamp) : ''}
                        </span>
                      </div>
                      <p className={cn(
                        "text-sm truncate",
                        hasUnread ? "text-foreground font-medium" : "text-muted-foreground"
                      )}>
                        {lastMessage?.sender === 'me' && "You: "}
                        {lastMessage?.text || "No messages yet"}
                      </p>
                    </div>
                    {hasUnread && (
                      <div className="w-2.5 h-2.5 bg-primary rounded-full" />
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
