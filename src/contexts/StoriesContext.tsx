import React, { createContext, useContext, useState, ReactNode } from 'react';

interface StoryItem {
  id: string;
  image: string;
  timestamp: Date;
}

interface UserStory {
  id: string;
  user: {
    username: string;
    avatar: string;
  };
  stories: StoryItem[];
  hasViewed: boolean;
}

interface StoriesContextType {
  userStories: UserStory[];
  myStories: StoryItem[];
  addStory: (image: string) => void;
  markAsViewed: (userId: string) => void;
  deleteMyStory: (storyId: string) => void;
}

const StoriesContext = createContext<StoriesContextType | null>(null);

export const useStories = () => {
  const context = useContext(StoriesContext);
  if (!context) {
    throw new Error('useStories must be used within StoriesProvider');
  }
  return context;
};

interface StoriesProviderProps {
  children: ReactNode;
}

export const StoriesProvider: React.FC<StoriesProviderProps> = ({ children }) => {
  const [myStories, setMyStories] = useState<StoryItem[]>([]);
  
  const [userStories, setUserStories] = useState<UserStory[]>([
    {
      id: "user_1",
      user: {
        username: "arjun_mumbai",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
      },
      stories: [
        {
          id: "s1_1",
          image: "https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 3600000)
        },
        {
          id: "s1_2",
          image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 1800000)
        }
      ],
      hasViewed: false
    },
    {
      id: "user_2",
      user: {
        username: "diya_bangalore",
        avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
      },
      stories: [
        {
          id: "s2_1",
          image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 7200000)
        }
      ],
      hasViewed: false
    },
    {
      id: "user_3",
      user: {
        username: "raj_kolkata",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face"
      },
      stories: [
        {
          id: "s3_1",
          image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 14400000)
        },
        {
          id: "s3_2",
          image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 10800000)
        },
        {
          id: "s3_3",
          image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 7200000)
        }
      ],
      hasViewed: true
    },
    {
      id: "user_4",
      user: {
        username: "maya_chennai",
        avatar: "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face"
      },
      stories: [
        {
          id: "s4_1",
          image: "https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&h=700&fit=crop",
          timestamp: new Date(Date.now() - 5400000)
        }
      ],
      hasViewed: false
    }
  ]);

  const addStory = (image: string) => {
    const newStory: StoryItem = {
      id: `my_${Date.now()}`,
      image,
      timestamp: new Date()
    };
    setMyStories(prev => [...prev, newStory]);
  };

  const markAsViewed = (userId: string) => {
    setUserStories(prev => 
      prev.map(user => 
        user.id === userId ? { ...user, hasViewed: true } : user
      )
    );
  };

  const deleteMyStory = (storyId: string) => {
    setMyStories(prev => prev.filter(s => s.id !== storyId));
  };

  const value: StoriesContextType = {
    userStories,
    myStories,
    addStory,
    markAsViewed,
    deleteMyStory
  };

  return (
    <StoriesContext.Provider value={value}>
      {children}
    </StoriesContext.Provider>
  );
};
