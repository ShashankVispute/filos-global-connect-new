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
  const [likedPosts, setLikedPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [taggedPosts, setTaggedPosts] = useState<Post[]>([]);

  const updatePostLike = useCallback((postId: string) => {
    setPosts(prevPosts => 
      prevPosts.map(post => {
        if (post.id === postId) {
          const isLiked = !post.engagement.isLiked;
          const updatedPost = {
            ...post,
            engagement: {
              ...post.engagement,
              isLiked,
              likes: isLiked ? post.engagement.likes + 1 : post.engagement.likes - 1
            }
          };
          
          // Update liked posts
          if (isLiked) {
            setLikedPosts(prev => [...prev, updatedPost]);
          } else {
            setLikedPosts(prev => prev.filter(p => p.id !== postId));
          }
          
          return updatedPost;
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

  const loadMorePosts = useCallback(() => {
    // Simulate loading more posts
    const newPosts = mockPosts.map(post => ({
      ...post,
      id: `${post.id}_${Date.now()}`,
    }));
    setPosts(prevPosts => [...prevPosts, ...newPosts]);
  }, []);

  const toggleSavePost = useCallback((postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    setSavedPosts(prevSaved => {
      const isAlreadySaved = prevSaved.some(p => p.id === postId);
      if (isAlreadySaved) {
        return prevSaved.filter(p => p.id !== postId);
      } else {
        return [...prevSaved, post];
      }
    });
  }, [posts]);

  const value = {
    posts,
    user,
    updatePostLike,
    updatePostComment,
    updatePostShare,
    updateSnapScore,
    followUser,
    loadMorePosts,
    likedPosts,
    savedPosts,
    taggedPosts,
    toggleSavePost
  };

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
};