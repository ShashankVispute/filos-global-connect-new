import React, { useState, useCallback, ReactNode } from 'react';
import { AppStateContext, User, Post } from '@/hooks/useAppState';
import { mockUser, mockPosts } from '@/data/mockData';

interface AppStateProviderProps {
  children: ReactNode;
}

export const AppStateProvider: React.FC<AppStateProviderProps> = ({ children }) => {
  // Initialize state without coins
  const [user, setUser] = useState<User>({
    ...mockUser,
    stats: {
      posts: mockUser.stats.posts,
      followers: mockUser.stats.followers,
      following: mockUser.stats.following,
    },
    snapScore: 2750
  });

  const [posts, setPosts] = useState<Post[]>(mockPosts);

  const updatePostLike = useCallback((postId: string) => {
    setPosts(prevPosts => 
      prevPosts.map(post => {
        if (post.id === postId) {
          const isLiked = !post.engagement.isLiked;
          return {
            ...post,
            engagement: {
              ...post.engagement,
              isLiked,
              likes: isLiked ? post.engagement.likes + 1 : post.engagement.likes - 1
            }
          };
        }
        return post;
      })
    );
  }, []);

  const updatePostComment = useCallback((postId: string) => {
    setPosts(prevPosts => 
      prevPosts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            engagement: {
              ...post.engagement,
              comments: post.engagement.comments + 1
            }
          };
        }
        return post;
      })
    );
  }, []);

  const updatePostShare = useCallback((postId: string) => {
    setPosts(prevPosts => 
      prevPosts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            engagement: {
              ...post.engagement,
              shares: post.engagement.shares + 1
            }
          };
        }
        return post;
      })
    );
  }, []);

  const updateSnapScore = useCallback((points: number) => {
    setUser(prevUser => ({
      ...prevUser,
      snapScore: (prevUser.snapScore || 0) + points
    }));
  }, []);

  const followUser = useCallback((userId: string) => {
    setUser(prevUser => ({
      ...prevUser,
      stats: {
        ...prevUser.stats,
        following: prevUser.stats.following + 1
      }
    }));
  }, []);

  const value = {
    posts,
    user,
    updatePostLike,
    updatePostComment,
    updatePostShare,
    updateSnapScore,
    followUser
  };

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
};