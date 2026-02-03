import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Camera, Image, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useRef, useState } from "react";
import { useStories } from "@/contexts/StoriesContext";

interface StoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const StoryModal = ({ open, onOpenChange }: StoryModalProps) => {
  const { toast } = useToast();
  const { addStory } = useStories();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleAddStory = (type: 'camera' | 'gallery') => {
    if (type === 'gallery') {
      fileInputRef.current?.click();
    } else {
      // Simulate camera capture with a sample image
      const sampleImages = [
        "https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=400&h=700&fit=crop",
        "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=700&fit=crop",
        "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop"
      ];
      const randomImage = sampleImages[Math.floor(Math.random() * sampleImages.length)];
      setPreviewImage(randomImage);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        // Create a preview URL
        const url = URL.createObjectURL(file);
        setPreviewImage(url);
      } else {
        toast({
          title: "Invalid File",
          description: "Please select an image or video file",
          variant: "destructive",
        });
      }
    }
  };

  const handleUploadStory = () => {
    if (!previewImage) return;
    
    setIsUploading(true);
    
    // Simulate upload delay
    setTimeout(() => {
      addStory(previewImage);
      toast({
        title: "Story Uploaded! 🎉",
        description: "Your story is now visible to your friends",
      });
      setIsUploading(false);
      setPreviewImage(null);
      onOpenChange(false);
    }, 1000);
  };

  const handleCancel = () => {
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    handleCancel();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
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
        
        {previewImage ? (
          <div className="space-y-4">
            <div className="relative aspect-[9/16] max-h-[400px] bg-black rounded-lg overflow-hidden">
              <img 
                src={previewImage} 
                alt="Story preview" 
                className="w-full h-full object-cover"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancel}
                className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full"
              >
                <X size={20} />
              </Button>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUploadStory}
                className="flex-1 bg-gradient-primary"
                disabled={isUploading}
              >
                {isUploading ? "Uploading..." : "Share Story"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Button
              onClick={() => handleAddStory('camera')}
              className="w-full flex items-center gap-3 p-6 bg-gradient-primary hover:opacity-90"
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
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StoryModal;
