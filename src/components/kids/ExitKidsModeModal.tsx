import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { useToast } from "@/hooks/use-toast";
import { Shield, Lock } from "lucide-react";

interface ExitKidsModeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ExitKidsModeModal = ({ open, onOpenChange }: ExitKidsModeModalProps) => {
  const { toggleKidsMode, settings } = useKidsMode();
  const { toast } = useToast();
  const [pin, setPin] = useState('');
  const [attempts, setAttempts] = useState(0);

  const handleExit = () => {
    if (toggleKidsMode(pin)) {
      toast({
        title: "Kids Mode Disabled",
        description: "You've exited Kids Mode",
      });
      setPin('');
      setAttempts(0);
      onOpenChange(false);
    } else {
      setAttempts(a => a + 1);
      toast({
        title: "Incorrect PIN",
        description: `Please enter the correct parental PIN. ${3 - attempts} attempts remaining.`,
        variant: "destructive",
      });
      setPin('');
      
      if (attempts >= 2) {
        toast({
          title: "Too Many Attempts",
          description: "Please try again later.",
          variant: "destructive",
        });
        onOpenChange(false);
        setAttempts(0);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="text-primary" size={24} />
            Exit Kids Mode
          </DialogTitle>
          <DialogDescription>
            Enter your parental PIN to exit Kids Mode
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center">
              <Lock size={40} className="text-white" />
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              Parental PIN (Default: 1234)
            </label>
            <Input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter 4-digit PIN"
              maxLength={4}
              className="text-center text-2xl tracking-widest"
            />
          </div>
          
          <div className="flex gap-3">
            <Button
              onClick={() => {
                setPin('');
                onOpenChange(false);
              }}
              variant="outline"
              className="flex-1 rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleExit}
              disabled={pin.length !== 4}
              className="flex-1 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
            >
              Exit Kids Mode
            </Button>
          </div>
          
          <p className="text-xs text-center text-muted-foreground">
            Screen time used: {settings.screenTimeUsed} / {settings.screenTimeLimit} minutes
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExitKidsModeModal;
