import { useState, useCallback, createContext, useContext } from 'react';

// Types
export interface User {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  verified: boolean;
  bio: string;
  stats: {
    posts: number;
    followers: number;
    following: number;
  };
  location: string;
  snapScore?: number;
}

export interface Post {
  id: string;
  author: {
    username: string;
    avatar: string;
    verified: boolean;
  };
  content: {
    type: 'image' | 'video' | 'carousel';
    media: string[];
    caption: string;
    location?: string;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    isLiked: boolean;
  };
  timestamp: string;
}

export interface Clip {
  id: string;
  author: {
    username: string;
    avatar: string;
    verified?: boolean;
  };
  video: string;
  thumbnail: string;
  caption: string;
  tags: string[];
  music: {
    title: string;
    artist: string;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    isLiked: boolean;
  };
  timestamp: string;
}

export interface AppState {
  posts: Post[];
  clips: Clip[];
  user: User;
  updatePostLike: (postId: string) => void;
  updatePostComment: (postId: string) => void;
  updatePostShare: (postId: string) => void;
  updateClipLike: (clipId: string) => void;
  updateClipComment: (clipId: string) => void;
  updateClipShare: (clipId: string) => void;
  updateSnapScore: (points: number) => void;
  followUser: (userId: string) => void;
  loadMorePosts: () => void;
  loadMoreClips: () => void;
  likedPosts: Post[];
  savedPosts: Post[];
  taggedPosts: Post[];
  toggleSavePost: (postId: string) => void;
}

// Create context
const AppStateContext = createContext<AppState | null>(null);

// Hook to use app state
export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
};

// Provider component will be created separately
export { AppStateContext };