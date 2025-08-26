import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Camera, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface StoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const StoryModal = ({ open, onOpenChange }: StoryModalProps) => {
  const handleAddStory = (type: 'camera' | 'gallery') => {
    toast.success(`Opening ${type === 'camera' ? 'camera' : 'gallery'} to add story!`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus size={20} />
            Add Your Story
          </DialogTitle>
        </DialogHeader>
        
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