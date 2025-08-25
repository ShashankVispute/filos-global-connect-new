// Mock data for Filos social media platform

export const mockUser = {
  id: "user_1",
  username: "priya_delhi",
  displayName: "Priya Sharma",
  avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
  verified: true,
  bio: "Digital creator 🎨 | Mumbai to Delhi | Spreading positivity ✨",
  stats: {
    posts: 127,
    followers: 15400,
    following: 890,
    coins: 2750
  },
  location: "Delhi, India"
};

export const mockStories = [
  {
    id: "story_1",
    user: {
      username: "arjun_mumbai",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
    },
    hasNew: true
  },
  {
    id: "story_2", 
    user: {
      username: "diya_bangalore",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
    },
    hasNew: true
  },
  {
    id: "story_3",
    user: {
      username: "raj_kolkata",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face"
    },
    hasNew: false
  },
  {
    id: "story_4",
    user: {
      username: "maya_chennai",
      avatar: "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face"  
    },
    hasNew: true
  }
];

export const mockPosts = [
  {
    id: "post_1",
    author: {
      username: "rohan_travel",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=400&fit=crop"],
      caption: "Golden hour at the Taj Mahal 🕌✨ India's eternal beauty never fails to amaze! #TajMahal #India #GoldenHour @travel_official",
      location: "Agra, Uttar Pradesh"
    },
    engagement: {
      likes: 1247,
      comments: 89,
      shares: 56,
      isLiked: false
    },
    timestamp: "2h"
  },
  {
    id: "post_2", 
    author: {
      username: "asha_foodie",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "carousel" as const,
      media: [
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=400&fit=crop"
      ],
      caption: "Made authentic Rajasthani thali today! 🍛 Recipe in my bio. Which dish should I try next? Drop suggestions! 👇 #Rajasthani #Food #Homemade @foodie_friends",
      location: "Jaipur, Rajasthan"
    },
    engagement: {
      likes: 892,
      comments: 124,
      shares: 31,
      isLiked: true
    },
    timestamp: "4h"
  },
  {
    id: "post_3",
    author: {
      username: "dev_music",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "video" as const,
      media: ["https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop"],
      caption: "New fusion track mixing classical sitar with modern beats 🎵 What do you think? Full version releasing tomorrow! #MusicProducer #Fusion #IndianClassical @music_lovers",
      location: "Mumbai, Maharashtra"
    },
    engagement: {
      likes: 2156,
      comments: 203,
      shares: 187,
      isLiked: false
    },
    timestamp: "6h"
  },
  {
    id: "post_4",
    author: {
      username: "kavya_art",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&h=400&fit=crop"],
      caption: "Completed this mandala art piece after 3 days of meditation and focus 🎨🧘‍♀️ Art heals the soul #MandalaArt #Meditation #IndianArt @art_community",
      location: "Rishikesh, Uttarakhand"
    },
    engagement: {
      likes: 756,
      comments: 45,
      shares: 23,
      isLiked: true
    },
    timestamp: "8h"
  }
];

export const mockTrendingTopics = [
  { tag: "#DiwaliFestival", posts: "125K" },
  { tag: "#IndianCulture", posts: "89K" },
  { tag: "#BollywoodMusic", posts: "67K" },
  { tag: "#IndiaTech", posts: "45K" },
  { tag: "#SpiceLife", posts: "34K" }
];

export const mockLanguages = [
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "hi", name: "हिंदी", flag: "🇮🇳" },
  { code: "ta", name: "தமிழ்", flag: "🇮🇳" },
  { code: "te", name: "తెలుగు", flag: "🇮🇳" },
  { code: "bn", name: "বাংলা", flag: "🇮🇳" },
  { code: "mr", name: "मराठी", flag: "🇮🇳" },
  { code: "gu", name: "ગુજરાતી", flag: "🇮🇳" },
  { code: "kn", name: "ಕನ್ನಡ", flag: "🇮🇳" }
];