import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Globe, TrendingUp, MapPin, Users } from "lucide-react";

interface GlobalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GlobalModal = ({ open, onOpenChange }: GlobalModalProps) => {
  const globalFeatures = [
    {
      id: '1',
      title: 'Trending Now',
      description: 'See what\'s popular worldwide',
      icon: TrendingUp,
      stats: '2.3M posts'
    },
    {
      id: '2',
      title: 'Nearby Stories',
      description: 'Discover content from your area',
      icon: MapPin,
      stats: '156 nearby'
    },
    {
      id: '3',
      title: 'Global Community',
      description: 'Connect with users worldwide',
      icon: Users,
      stats: '45M users'
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe size={20} />
            Global Features
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {globalFeatures.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.id} className="flex items-center gap-4 p-4 hover:bg-muted rounded-lg transition-colors cursor-pointer border border-border/50">
                <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center">
                  <Icon size={20} className="text-primary-foreground" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-sm">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                  <p className="text-xs text-primary font-medium">{feature.stats}</p>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GlobalModal;