import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Send, MoreVertical, Heart, Edit2, Trash2, BellOff, Bell, UserX, Image as ImageIcon, Mic, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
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

interface Message {
  id: string;
  text: string;
  sender: 'me' | 'other';
  timestamp: Date;
}

interface Conversation {
  id: string;
  user: string;
  displayName: string;
  avatar: string;
  isVirtualFriend: boolean;
  isMuted: boolean;
  isBlocked: boolean;
  messages: Message[];
}

interface ChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ChatModal = ({ open, onOpenChange }: ChatModalProps) => {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: '1',
      user: 'sarah_dev',
      displayName: 'Sarah Dev',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b793?w=40&h=40&fit=crop',
      isVirtualFriend: true,
      isMuted: false,
      isBlocked: false,
      messages: [
        { id: '1', text: 'Hey! How are you doing?', sender: 'other', timestamp: new Date(Date.now() - 120000) },
        { id: '2', text: "I'm doing great! Thanks for asking", sender: 'me', timestamp: new Date(Date.now() - 60000) },
      ]
    },
    {
      id: '2',
      user: 'alex_photo',
      displayName: 'Alex Photo',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop',
      isVirtualFriend: false,
      isMuted: false,
      isBlocked: false,
      messages: [
        { id: '1', text: 'Great shot! 📸', sender: 'other', timestamp: new Date(Date.now() - 3600000) },
      ]
    },
    {
      id: '3',
      user: 'mike_travels',
      displayName: 'Mike Travels',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop',
      isVirtualFriend: false,
      isMuted: false,
      isBlocked: false,
      messages: [
        { id: '1', text: 'Thanks for following!', sender: 'other', timestamp: new Date(Date.now() - 10800000) },
      ]
    }
  ]);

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

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.messages]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: messageInput,
      sender: 'me',
      timestamp: new Date()
    };

    setConversations(prev => prev.map(conv => 
      conv.id === selectedConversation.id 
        ? { ...conv, messages: [...conv.messages, newMessage] }
        : conv
    ));

    setSelectedConversation(prev => 
      prev ? { ...prev, messages: [...prev.messages, newMessage] } : null
    );

    setMessageInput('');
  };

  const toggleVirtualFriend = (conversationId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { ...conv, isVirtualFriend: !conv.isVirtualFriend }
        : conv
    ));
    
    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(prev => 
        prev ? { ...prev, isVirtualFriend: !prev.isVirtualFriend } : null
      );
    }
  };

  const handleEditName = (conversationId: string, newName: string) => {
    if (!newName.trim()) return;
    
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { ...conv, displayName: newName }
        : conv
    ));
    
    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(prev => 
        prev ? { ...prev, displayName: newName } : null
      );
    }
    
    setEditingName(null);
    setEditNameValue('');
    toast({
      title: "Name Updated",
      description: `Changed to ${newName}`,
    });
  };

  const toggleMute = (conversationId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { ...conv, isMuted: !conv.isMuted }
        : conv
    ));
    
    if (selectedConversation?.id === conversationId) {
      const isMuted = !selectedConversation.isMuted;
      setSelectedConversation(prev => 
        prev ? { ...prev, isMuted } : null
      );
      toast({
        title: isMuted ? "Conversation Muted" : "Conversation Unmuted",
        description: isMuted ? "You won't receive notifications" : "You'll receive notifications again",
      });
    }
  };

  const handleBlockUser = (conversationId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { ...conv, isBlocked: true }
        : conv
    ));
    toast({
      title: "User Blocked",
      description: "You won't receive messages from this user",
      variant: "destructive",
    });
    setSelectedConversation(null);
  };

  const handleDeleteConversation = (conversationId: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== conversationId));
    toast({
      title: "Conversation Deleted",
      description: "The conversation has been removed",
    });
    setSelectedConversation(null);
    setDeleteDialogOpen(false);
  };

  const handleClearChat = (conversationId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { ...conv, messages: [] }
        : conv
    ));
    
    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(prev => 
        prev ? { ...prev, messages: [] } : null
      );
    }
    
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
      const newMessage: Message = {
        id: Date.now().toString(),
        text: `📎 Shared ${file.type.startsWith('image/') ? 'photo' : 'file'}: ${file.name}`,
        sender: 'me',
        timestamp: new Date()
      };

      setConversations(prev => prev.map(conv => 
        conv.id === selectedConversation.id 
          ? { ...conv, messages: [...conv.messages, newMessage] }
          : conv
      ));

      setSelectedConversation(prev => 
        prev ? { ...prev, messages: [...prev.messages, newMessage] } : null
      );

      toast({
        title: "Media Shared",
        description: `${file.name} sent successfully`,
      });
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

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
              <img
                src={selectedConversation.avatar}
                alt={selectedConversation.user}
                className="w-10 h-10 rounded-full object-cover"
              />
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
                  <div className="flex items-center gap-2">
                    <DialogTitle className="text-base">{selectedConversation.displayName}</DialogTitle>
                    {selectedConversation.isVirtualFriend && (
                      <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                        Virtual Friend
                      </span>
                    )}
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
                  <DropdownMenuItem onClick={() => toggleMute(selectedConversation.id)}>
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
            ) : (
              filteredMessages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'me' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                    message.sender === 'me'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p className={`text-xs mt-1 ${
                    message.sender === 'me' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                  }`}>
                    {formatTime(message.timestamp)}
                  </p>
                </div>
              </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="px-4 py-3 border-t border-border flex-shrink-0">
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
              <Button variant="ghost" size="icon" onClick={() => {
                toast({
                  title: "Voice Message",
                  description: "Hold to record a voice message",
                });
              }}>
                <Mic size={18} />
              </Button>
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                placeholder="Type a message..."
                className="flex-1"
              />
              <Button onClick={handleSendMessage} size="icon" disabled={!messageInput.trim()}>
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
          <DialogTitle>Messages</DialogTitle>
          <DialogDescription>
            Select a conversation to start chatting
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {conversations.filter(conv => !conv.isBlocked).map((conversation) => {
            const lastMessage = conversation.messages[conversation.messages.length - 1];
            return (
              <div
                key={conversation.id}
                onClick={() => setSelectedConversation(conversation)}
                className="flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer"
              >
                <div className="relative">
                  <img
                    src={conversation.avatar}
                    alt={conversation.user}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  {conversation.isVirtualFriend && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                      <Heart size={12} className="text-primary-foreground fill-current" />
                    </div>
                  )}
                  {conversation.isMuted && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-muted rounded-full flex items-center justify-center border border-border">
                      <BellOff size={12} className="text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-foreground">
                      {conversation.displayName}
                    </span>
                    {lastMessage && (
                      <span className="text-xs text-muted-foreground">
                        {formatTime(lastMessage.timestamp)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm truncate text-muted-foreground">
                    {lastMessage ? lastMessage.text : 'No messages yet'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChatModal;
