import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Camera, Film, MessageCircle, Upload, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface CreatePostModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreatePost: (type: string, caption: string, file?: File) => Promise<any>;
}

const POST_TYPES = [
  { key: 'thought', label: 'Thought', icon: MessageCircle, color: 'bg-yellow-400 text-yellow-900' },
  { key: 'photo', label: 'Photo', icon: Camera, color: 'bg-pink-400 text-pink-900' },
  { key: 'clip', label: 'Clip', icon: Film, color: 'bg-purple-400 text-purple-900' },
];

const CreatePostModal = ({ open, onOpenChange, onCreatePost }: CreatePostModalProps) => {
  const [type, setType] = useState('thought');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    if (!caption.trim() && !file) {
      toast.error('Add some content first!');
      return;
    }
    setUploading(true);
    try {
      await onCreatePost(type, caption, file || undefined);
      toast.success('Posted! ✨');
      setCaption('');
      setFile(null);
      setPreview(null);
      onOpenChange(false);
    } catch (err) {
      toast.error('Failed to post. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const needsMedia = type === 'photo' || type === 'clip';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Create Post</DialogTitle>
        </DialogHeader>

        {/* Type Selector */}
        <div className="flex gap-2">
          {POST_TYPES.map(t => (
            <button
              key={t.key}
              onClick={() => { setType(t.key); setFile(null); setPreview(null); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                type === t.key ? `${t.color} scale-105 shadow-md` : 'bg-muted text-muted-foreground'
              }`}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {/* Media Upload */}
        {needsMedia && (
          <div className="relative">
            {preview ? (
              <div className="relative rounded-xl overflow-hidden">
                {type === 'photo' ? (
                  <img src={preview} alt="Preview" className="w-full h-48 object-cover" />
                ) : (
                  <video src={preview} className="w-full h-48 object-cover" controls />
                )}
                <button
                  onClick={() => { setFile(null); setPreview(null); }}
                  className="absolute top-2 right-2 p-1 bg-black/50 rounded-full"
                >
                  <X size={14} className="text-white" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full h-40 border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center gap-2 hover:bg-muted/50 transition-colors"
              >
                <Upload size={24} className="text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  Tap to upload {type === 'photo' ? 'an image' : 'a video'}
                </span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept={type === 'photo' ? 'image/*' : 'video/*'}
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        )}

        {/* Caption */}
        <textarea
          value={caption}
          onChange={e => setCaption(e.target.value)}
          placeholder={type === 'thought' ? "What's on your mind? 💭" : 'Add a caption...'}
          className="w-full p-3 rounded-xl bg-muted/50 border border-border text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
          rows={type === 'thought' ? 4 : 2}
          maxLength={500}
        />

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={uploading || (!caption.trim() && !file)}
          className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          {uploading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Posting...
            </>
          ) : (
            'Post ✨'
          )}
        </button>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePostModal;
