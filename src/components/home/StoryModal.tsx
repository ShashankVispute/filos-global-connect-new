import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Camera, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useRef } from "react";

interface StoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const StoryModal = ({ open, onOpenChange }: StoryModalProps) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddStory = (type: 'camera' | 'gallery') => {
    if (type === 'gallery') {
      fileInputRef.current?.click();
    } else {
      // Trigger camera (would need getUserMedia API in real app)
      toast({
        title: "Camera Access",
        description: "Camera feature would open here in a real app",
      });
      onOpenChange(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        toast({
          title: "Story Uploaded!",
          description: `Your story "${file.name}" has been added successfully`,
        });
        onOpenChange(false);
      } else {
        toast({
          title: "Invalid File",
          description: "Please select an image or video file",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus size={20} />
            Add Your Story
          </DialogTitle>
          <DialogDescription>
            Share a moment with your friends by uploading a photo or video
          </DialogDescription>
        </DialogHeader>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="space-y-4">
          <Button
            onClick={() => handleAddStory('camera')}
            className="w-full flex items-center gap-3 p-6 bg-gradient-primary hover:bg-gradient-primary/90"
          >
            <Camera size={24} />
            <div className="text-left">
              <p className="font-medium">Take Photo</p>
              <p className="text-sm opacity-90">Capture a new moment</p>
            </div>
          </Button>
          
          <Button
            onClick={() => handleAddStory('gallery')}
            variant="outline"
            className="w-full flex items-center gap-3 p-6"
          >
            <Image size={24} />
            <div className="text-left">
              <p className="font-medium">Choose from Gallery</p>
              <p className="text-sm text-muted-foreground">Select an existing photo</p>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StoryModal;