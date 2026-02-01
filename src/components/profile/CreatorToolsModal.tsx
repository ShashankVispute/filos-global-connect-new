import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sparkles, BarChart3, Video, Calendar, Users, Zap, Award, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface CreatorToolsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CreatorToolsModal = ({ open, onOpenChange }: CreatorToolsModalProps) => {
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const { toast } = useToast();

  const tools = [
    {
      id: 'analytics',
      icon: BarChart3,
      title: 'Analytics Dashboard',
      description: 'Track your performance and audience insights',
      color: 'bg-blue-500/10 text-blue-500',
      stats: { views: '145K', engagement: '12.5%', growth: '+23%' }
    },
    {
      id: 'content',
      icon: Video,
      title: 'Content Studio',
      description: 'Create and schedule your posts',
      color: 'bg-purple-500/10 text-purple-500',
      stats: { scheduled: 12, drafts: 5, published: 127 }
    },
    {
      id: 'audience',
      icon: Users,
      title: 'Audience Insights',
      description: 'Understand your followers better',
      color: 'bg-green-500/10 text-green-500',
      stats: { followers: '15.4K', topAge: '18-24', topLocation: 'Delhi' }
    },
    {
      id: 'monetization',
      icon: Zap,
      title: 'Monetization',
      description: 'Earn from your content',
      color: 'bg-yellow-500/10 text-yellow-500',
      stats: { earnings: '₹24,500', thisMonth: '₹8,200', pending: '₹1,300' }
    },
    {
      id: 'collaboration',
      icon: Award,
      title: 'Brand Collaborations',
      description: 'Partner with brands',
      color: 'bg-pink-500/10 text-pink-500',
      stats: { active: 3, completed: 15, pending: 5 }
    },
    {
      id: 'trends',
      icon: TrendingUp,
      title: 'Trending Topics',
      description: 'Stay ahead with trending content',
      color: 'bg-orange-500/10 text-orange-500',
      stats: { trending: 24, relevant: 8, opportunities: 12 }
    }
  ];

  const renderToolDetails = (toolId: string) => {
    const tool = tools.find(t => t.id === toolId);
    if (!tool) return null;

    return (
      <div className="space-y-4">
        <button 
          onClick={() => setSelectedTool(null)}
          className="text-primary text-sm mb-2"
        >
          ← Back to Tools
        </button>
        
        <div className={`p-6 rounded-xl ${tool.color}`}>
          <div className="flex items-center gap-3 mb-4">
            {<tool.icon size={32} />}
            <h3 className="text-xl font-bold">{tool.title}</h3>
          </div>
          <p className="text-sm opacity-80 mb-6">{tool.description}</p>
          
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(tool.stats).map(([key, value]) => (
              <div key={key} className="bg-background/50 p-3 rounded-lg">
                <p className="text-xs opacity-60 capitalize">{key}</p>
                <p className="text-lg font-bold">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {toolId === 'analytics' && (
          <div className="space-y-3">
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-semibold mb-2 text-sm">Recent Performance</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last 7 days</span>
                  <span className="font-semibold text-green-500">+15.3%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last 30 days</span>
                  <span className="font-semibold text-green-500">+23.1%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Best performing post</span>
                  <span className="font-semibold">2.5K likes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {toolId === 'content' && (
          <div className="space-y-3">
            <button className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium">
              Create New Post
            </button>
            <button className="w-full py-3 bg-secondary text-secondary-foreground rounded-lg font-medium">
              View Scheduled Posts
            </button>
            <button className="w-full py-3 bg-muted rounded-lg font-medium">
              Manage Drafts
            </button>
          </div>
        )}

        {toolId === 'monetization' && (
          <div className="space-y-3">
            <div className="p-4 bg-gradient-primary text-primary-foreground rounded-lg">
              <p className="text-sm opacity-80 mb-1">Total Earnings</p>
              <p className="text-3xl font-bold">₹24,500</p>
              <p className="text-xs opacity-70 mt-2">+45% from last month</p>
            </div>
            <button className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium">
              Withdraw Earnings
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) setSelectedTool(null);
      onOpenChange(isOpen);
    }}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles size={20} />
            Creator Tools
          </DialogTitle>
          <DialogDescription>
            Manage your content and track your performance
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto">
          {selectedTool ? (
            renderToolDetails(selectedTool)
          ) : (
            <div className="space-y-3">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    onClick={() => setSelectedTool(tool.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all border border-border/50 hover:scale-[1.02] ${tool.color}`}
                  >
                    <div className="w-12 h-12 bg-background/50 rounded-full flex items-center justify-center">
                      <Icon size={24} />
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="font-semibold text-sm">{tool.title}</h3>
                      <p className="text-xs opacity-70">{tool.description}</p>
                    </div>
                  </button>
                );
              })}

              <div className="mt-6 p-4 bg-gradient-primary text-primary-foreground rounded-xl text-center">
                <Sparkles size={24} className="mx-auto mb-2" />
                <p className="text-sm font-medium">Unlock Premium Features</p>
                <p className="text-xs opacity-80 mt-1">Get advanced analytics and insights</p>
                <button className="mt-3 px-6 py-2 bg-background text-foreground rounded-lg text-sm font-medium">
                  Upgrade Now
                </button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreatorToolsModal;
