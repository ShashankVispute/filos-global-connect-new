import { Hash, AtSign } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagsProps {
  tags?: string[];
  mentions?: string[];
  className?: string;
  onTagClick?: (tag: string) => void;
  onMentionClick?: (mention: string) => void;
}

const Tags = ({ tags = [], mentions = [], className, onTagClick, onMentionClick }: TagsProps) => {
  if (tags.length === 0 && mentions.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {tags.map((tag, index) => (
        <button
          key={`tag-${index}`}
          onClick={() => onTagClick?.(tag)}
          className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <Hash size={10} />
          {tag.startsWith('#') ? tag.slice(1) : tag}
        </button>
      ))}
      
      {mentions.map((mention, index) => (
        <button
          key={`mention-${index}`}
          onClick={() => onMentionClick?.(mention)}
          className="inline-flex items-center gap-1 px-2 py-1 bg-secondary/10 text-secondary rounded-full text-xs font-medium hover:bg-secondary/20 transition-colors"
        >
          <AtSign size={10} />
          {mention.startsWith('@') ? mention.slice(1) : mention}
        </button>
      ))}
    </div>
  );
};

export default Tags;