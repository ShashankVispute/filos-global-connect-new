import { useState } from 'react';
import { ProfileStatus } from '@/hooks/useProfileData';
import { Edit3, X, Check } from 'lucide-react';

const MOOD_EMOJIS = ['😊', '🔥', '😴', '🎉', '💪', '🤔', '😎', '🥰', '✨', '🎵', '📚', '🏃', '🍕', '🌙', '💻', '🎮'];

interface StatusEditorProps {
  status: ProfileStatus;
  onSave: (status: ProfileStatus) => void;
  readOnly?: boolean;
}

const StatusEditor = ({ status, onSave, readOnly = false }: StatusEditorProps) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(status);

  // Keep draft in sync when status changes externally
  const statusKey = `${status.status_emoji}|${status.status_text}|${status.currently_doing}`;
  const [prevKey, setPrevKey] = useState(statusKey);
  if (statusKey !== prevKey && !editing) {
    setDraft(status);
    setPrevKey(statusKey);
  }
  const [showEmojis, setShowEmojis] = useState(false);

  const handleSave = () => {
    onSave(draft);
    setEditing(false);
    setShowEmojis(false);
  };

  if (readOnly || !editing) {
    if (readOnly && !status.status_text && !status.currently_doing) {
      return null;
    }

    return (
      <div
        onClick={() => !readOnly && setEditing(true)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/50 border border-border/50 ${
          !readOnly ? 'cursor-pointer hover:bg-muted transition-colors' : ''
        }`}
      >
        <span className="text-lg">{status.status_emoji}</span>
        <div className="flex-1 min-w-0">
          {status.status_text && (
            <p className="text-xs font-medium text-foreground truncate">{status.status_text}</p>
          )}
          {status.currently_doing && (
            <p className="text-[10px] text-muted-foreground truncate">
              Currently: {status.currently_doing}
            </p>
          )}
          {!status.status_text && !status.currently_doing && (
            <p className="text-xs text-muted-foreground italic">Tap to set your status...</p>
          )}
        </div>
        {!readOnly && <Edit3 size={12} className="text-muted-foreground" />}
      </div>
    );
  }

  return (
    <div className="space-y-2 p-3 rounded-xl bg-muted/50 border border-border/50 animate-scale-in">
      {/* Emoji picker */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowEmojis(!showEmojis)}
          className="text-2xl hover:scale-125 transition-transform"
        >
          {draft.status_emoji}
        </button>
        <input
          value={draft.status_text}
          onChange={e => setDraft({ ...draft, status_text: e.target.value })}
          placeholder="How are you feeling?"
          className="flex-1 text-xs bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground"
          maxLength={60}
          autoFocus
        />
        <button onClick={handleSave} className="p-1 rounded-full bg-primary text-primary-foreground">
          <Check size={12} />
        </button>
        <button onClick={() => { setEditing(false); setDraft(status); }} className="p-1 rounded-full bg-muted">
          <X size={12} className="text-muted-foreground" />
        </button>
      </div>

      {showEmojis && (
        <div className="flex flex-wrap gap-1 animate-fade-in">
          {MOOD_EMOJIS.map(emoji => (
            <button
              key={emoji}
              onClick={() => { setDraft({ ...draft, status_emoji: emoji }); setShowEmojis(false); }}
              className={`text-lg p-1 rounded hover:bg-muted transition-colors ${
                draft.status_emoji === emoji ? 'bg-primary/20 scale-110' : ''
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <input
        value={draft.currently_doing}
        onChange={e => setDraft({ ...draft, currently_doing: e.target.value })}
        placeholder="Currently doing..."
        className="w-full text-[10px] bg-transparent border-none outline-none text-muted-foreground placeholder:text-muted-foreground/60"
        maxLength={50}
      />
    </div>
  );
};

export default StatusEditor;
