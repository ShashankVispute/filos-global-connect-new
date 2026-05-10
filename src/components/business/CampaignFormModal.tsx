import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createCampaign, type CollabType } from '@/services/collabApi';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  businessProfileId: string;
  onCreated: () => void;
}

const COLLAB_TYPES: { value: CollabType; label: string }[] = [
  { value: 'sponsored_post', label: 'Sponsored Post' },
  { value: 'affiliate', label: 'Affiliate Promotion' },
  { value: 'product_review', label: 'Product Review' },
  { value: 'long_term', label: 'Long-Term Partnership' },
  { value: 'exclusive', label: 'Exclusive Collaboration' },
];

const CampaignFormModal = ({ open, onOpenChange, businessProfileId, onCreated }: Props) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<CollabType>('sponsored_post');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [niches, setNiches] = useState('');
  const [platforms, setPlatforms] = useState('');
  const [followerMin, setFollowerMin] = useState('');
  const [exclusive, setExclusive] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) { toast.error('Title required'); return; }
    setSaving(true);
    try {
      await createCampaign({
        business_profile_id: businessProfileId,
        title: title.trim(),
        description: description.trim() || null,
        collaboration_type: type,
        budget_min: budgetMin ? Number(budgetMin) : null,
        budget_max: budgetMax ? Number(budgetMax) : null,
        target_niches: niches.split(',').map(s => s.trim()).filter(Boolean),
        platforms: platforms.split(',').map(s => s.trim()).filter(Boolean),
        follower_min: followerMin ? Number(followerMin) : 0,
        is_exclusive: exclusive,
        status: 'open',
      });
      toast.success('Campaign posted to the deal board');
      onCreated();
      onOpenChange(false);
      setTitle(''); setDescription(''); setBudgetMin(''); setBudgetMax('');
      setNiches(''); setPlatforms(''); setFollowerMin(''); setExclusive(false);
    } catch (e: any) {
      toast.error(e.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Campaign</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Summer launch reel" />
          </div>
          <div>
            <Label>Description / Brief</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} />
          </div>
          <div>
            <Label>Collaboration Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as CollabType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {COLLAB_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Budget min (₹)</Label>
              <Input type="number" value={budgetMin} onChange={e => setBudgetMin(e.target.value)} />
            </div>
            <div>
              <Label>Budget max (₹)</Label>
              <Input type="number" value={budgetMax} onChange={e => setBudgetMax(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Target niches (comma-separated)</Label>
            <Input value={niches} onChange={e => setNiches(e.target.value)} placeholder="fashion, tech, fitness" />
          </div>
          <div>
            <Label>Platforms (comma-separated)</Label>
            <Input value={platforms} onChange={e => setPlatforms(e.target.value)} placeholder="reels, shorts, youtube" />
          </div>
          <div>
            <Label>Minimum followers</Label>
            <Input type="number" value={followerMin} onChange={e => setFollowerMin(e.target.value)} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <Label>Exclusive partnership</Label>
              <p className="text-xs text-muted-foreground">Creator can't work with competitors during the campaign.</p>
            </div>
            <Switch checked={exclusive} onCheckedChange={setExclusive} />
          </div>
          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? 'Posting…' : 'Post to Deal Board'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CampaignFormModal;