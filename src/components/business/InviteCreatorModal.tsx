import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createCollabRequest, type Campaign } from '@/services/collabApi';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  businessProfileId: string;
  creator: { id: string; profiles?: { display_name?: string } };
  campaigns: Campaign[];
  onSent: () => void;
}

const InviteCreatorModal = ({ open, onOpenChange, businessProfileId, creator, campaigns, onSent }: Props) => {
  const [campaignId, setCampaignId] = useState<string>('none');
  const [message, setMessage] = useState('');
  const [offer, setOffer] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await createCollabRequest({
        campaign_id: campaignId === 'none' ? null : campaignId,
        business_profile_id: businessProfileId,
        creator_profile_id: creator.id,
        initiated_by: 'brand',
        message: message.trim() || null,
        offer_amount: offer ? Number(offer) : null,
        status: 'pending',
      });
      toast.success('Invite sent');
      onSent();
    } catch (e: any) {
      toast.error(e.message || 'Failed to send');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Invite {creator.profiles?.display_name || 'Creator'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Attach to campaign (optional)</Label>
            <Select value={campaignId} onValueChange={setCampaignId}>
              <SelectTrigger><SelectValue placeholder="Direct invite" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— Direct invite —</SelectItem>
                {campaigns.map(c => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Message</Label>
            <Textarea rows={4} value={message} onChange={e => setMessage(e.target.value)} placeholder="Tell the creator about the brief…" />
          </div>
          <div>
            <Label>Offer (₹)</Label>
            <Input type="number" value={offer} onChange={e => setOffer(e.target.value)} />
          </div>
          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? 'Sending…' : 'Send Invite'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InviteCreatorModal;