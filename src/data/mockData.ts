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
    following: 890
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
  },
  {
    id: "post_5",
    author: {
      username: "fitness_rahul",
      avatar: "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=400&fit=crop"],
      caption: "Morning yoga at the beach hits different! 🧘‍♂️🌅 #FitnessMotivation #Yoga #BeachLife @fitness_community",
      location: "Goa, India"
    },
    engagement: {
      likes: 1423,
      comments: 167,
      shares: 89,
      isLiked: false
    },
    timestamp: "10h"
  },
  {
    id: "post_6",
    author: {
      username: "neha_fashion",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "carousel" as const,
      media: [
        "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop"
      ],
      caption: "Traditional meets modern! Which outfit is your favorite? 👗✨ #Fashion #IndianWear #Style @fashion_trends",
      location: "Delhi, India"
    },
    engagement: {
      likes: 2891,
      comments: 234,
      shares: 145,
      isLiked: true
    },
    timestamp: "12h"
  },
  {
    id: "post_7",
    author: {
      username: "tech_vikram",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=400&fit=crop"],
      caption: "Just built this IoT device for smart home automation! Tech is amazing 🤖💡 #IoT #Tech #Innovation @tech_enthusiasts",
      location: "Bangalore, Karnataka"
    },
    engagement: {
      likes: 567,
      comments: 78,
      shares: 34,
      isLiked: false
    },
    timestamp: "14h"
  },
  {
    id: "post_8",
    author: {
      username: "mountains_ananya",
      avatar: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop"],
      caption: "Summit views from Kedarkantha! The trek was worth every step 🏔️ #Trekking #Himalayas #Adventure @mountain_lovers",
      location: "Kedarkantha, Uttarakhand"
    },
    engagement: {
      likes: 3456,
      comments: 289,
      shares: 234,
      isLiked: true
    },
    timestamp: "16h"
  },
  {
    id: "post_9",
    author: {
      username: "streetfood_raj",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "video" as const,
      media: ["https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=400&fit=crop"],
      caption: "Best pani puri in all of Mumbai! The perfect blend of spicy and tangy 🤤 #StreetFood #Mumbai #PaniPuri @foodie_gang",
      location: "Mumbai, Maharashtra"
    },
    engagement: {
      likes: 1789,
      comments: 156,
      shares: 67,
      isLiked: false
    },
    timestamp: "18h"
  },
  {
    id: "post_10",
    author: {
      username: "photography_sam",
      avatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1586348943529-beaae6c28db9?w=400&h=400&fit=crop"],
      caption: "The colors of India during festival season! 🎨🎉 #Photography #Festival #Colors #India @photo_community",
      location: "Varanasi, Uttar Pradesh"
    },
    engagement: {
      likes: 4523,
      comments: 345,
      shares: 289,
      isLiked: true
    },
    timestamp: "20h"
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

export const mockClips = [
  {
    id: "clip_1",
    author: {
      username: "dance_queen_maya",
      avatar: "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    video: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=700&fit=crop",
    caption: "Traditional Bharatanatyam fusion with modern beats! 💃✨",
    tags: ["#Bharatanatyam", "#Dance", "#Culture", "#India", "#Fusion"],
    music: {
      title: "Classical Fusion Beat",
      artist: "DJ Priya"
    },
    engagement: {
      likes: 12400,
      comments: 892,
      shares: 245,
      isLiked: false
    },
    timestamp: "2h"
  },
  {
    id: "clip_2", 
    author: {
      username: "chef_arjun",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    video: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=700&fit=crop",
    caption: "30-second dal makhani recipe that'll blow your mind! 🍛",
    tags: ["#Cooking", "#Recipe", "#DalMakhani", "#IndianFood", "#QuickRecipe"],
    music: {
      title: "Cooking Vibes",
      artist: "Kitchen Beats"
    },
    engagement: {
      likes: 8900,
      comments: 567,
      shares: 123,
      isLiked: true
    },
    timestamp: "4h"
  },
  {
    id: "clip_3",
    author: {
      username: "travel_nomad_raj",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    video: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop",
    caption: "Sunrise at Taj Mahal hits different when you're alone 🌅",
    tags: ["#TajMahal", "#Sunrise", "#Travel", "#Agra", "#India", "#Heritage"],
    music: {
      title: "Morning Raag",
      artist: "Sitar Strings"
    },
    engagement: {
      likes: 15600,
      comments: 1200,
      shares: 890,
      isLiked: false
    },
    timestamp: "6h"
  }
];