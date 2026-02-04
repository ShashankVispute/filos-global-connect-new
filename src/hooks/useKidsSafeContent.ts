import { useMemo } from 'react';
import { useKidsMode } from '@/contexts/KidsModeContext';
import { filterPostsForKids, isContentSafeForKids } from '@/utils/contentFilter';
import type { Post, Clip } from '@/hooks/useAppState';

/**
 * Hook to get filtered content based on Kids Mode status
 */
export const useKidsSafeContent = () => {
  const { isKidsModeActive } = useKidsMode();

  const filterPosts = useMemo(() => {
    return (posts: Post[]): Post[] => {
      if (!isKidsModeActive) return posts;
      return filterPostsForKids(posts);
    };
  }, [isKidsModeActive]);

  const filterClips = useMemo(() => {
    return (clips: Clip[]): Clip[] => {
      if (!isKidsModeActive) return clips;
      return clips.filter(clip => isContentSafeForKids(clip.caption));
    };
  }, [isKidsModeActive]);

  const isContentSafe = useMemo(() => {
    return (text: string): boolean => {
      if (!isKidsModeActive) return true;
      return isContentSafeForKids(text);
    };
  }, [isKidsModeActive]);

  return {
    isKidsModeActive,
    filterPosts,
    filterClips,
    isContentSafe,
  };
};
