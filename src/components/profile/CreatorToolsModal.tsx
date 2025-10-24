import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TrendingUp, DollarSign, Users, BarChart3, Award, Sparkles } from "lucide-react";

interface CreatorToolsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CreatorToolsModal = ({ open, onOpenChange }: CreatorToolsModalProps) => {
  const tools = [
    {
      id: 'analytics',
      icon: BarChart3,
      title: 'Analytics',
      description: 'Track your content performance and audience insights',
      color: 'text-blue-500'
    },
    {
      id: 'monetization',
      icon: DollarSign,
      title: 'Monetization',
      description: 'Earn from your content with ads and subscriptions',
      color: 'text-green-500'
    },
    {
      id: 'audience',
      icon: Users,
      title: 'Audience Insights',
      description: 'Understand your followers and their interests',
      color: 'text-purple-500'
    },
    {
      id: 'trends',
      icon: TrendingUp,
      title: 'Trending Content',
      description: 'Discover what\'s trending in your niche',
      color: 'text-orange-500'
    },
    {
      id: 'badges',
      icon: Award,
      title: 'Creator Badges',
      description: 'Unlock achievements and show your expertise',
      color: 'text-yellow-500'
    },
    {
      id: 'ai',
      icon: Sparkles,
      title: 'AI Assistant',
      description: 'Get AI-powered content suggestions and ideas',
      color: 'text-pink-500'
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles size={20} className="text-primary" />
            Creator Tools
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 mt-4">
          {tools.map((tool) => {
            const Icon = tool.icon;
            
            return (
              <button
                key={tool.id}
                onClick={() => console.log('Tool clicked:', tool.id)}
                className="w-full p-4 bg-card border border-border rounded-xl hover:bg-secondary/50 transition-all duration-300 hover:shadow-medium hover:-translate-y-0.5 text-left group"
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 bg-secondary rounded-lg ${tool.color} group-hover:scale-110 transition-transform`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-sm text-foreground mb-1">{tool.title}</h3>
                    <p className="text-xs text-muted-foreground">{tool.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 p-4 bg-gradient-primary rounded-xl text-center">
          <p className="text-sm font-medium text-primary-foreground">
            Unlock more creator tools with Premium
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreatorToolsModal;
