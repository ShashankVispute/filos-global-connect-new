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
  },
  {
    id: "post_11",
    author: {
      username: "wellness_priya",
      avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=400&fit=crop"],
      caption: "Ayurvedic morning routine for glowing skin ✨🌿 #Ayurveda #SkinCare #Wellness @beauty_secrets",
      location: "Kerala, India"
    },
    engagement: {
      likes: 2134,
      comments: 198,
      shares: 112,
      isLiked: false
    },
    timestamp: "22h"
  },
  {
    id: "post_12",
    author: {
      username: "wildlife_aditya",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1564760055775-d63b17a55c44?w=400&h=400&fit=crop"],
      caption: "Spotted this magnificent Bengal tiger at Ranthambore! 🐅 #Wildlife #Tiger #Nature @wildlife_photographers",
      location: "Ranthambore National Park, Rajasthan"
    },
    engagement: {
      likes: 5678,
      comments: 456,
      shares: 334,
      isLiked: true
    },
    timestamp: "1d"
  },
  {
    id: "post_13",
    author: {
      username: "architecture_meera",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "carousel" as const,
      media: [
        "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=400&h=400&fit=crop"
      ],
      caption: "Architectural marvels of Jaipur's old city 🏰 #Architecture #Jaipur #Heritage @architecture_lovers",
      location: "Jaipur, Rajasthan"
    },
    engagement: {
      likes: 1876,
      comments: 134,
      shares: 89,
      isLiked: false
    },
    timestamp: "1d"
  },
  {
    id: "post_14",
    author: {
      username: "cafe_hopper_sid",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop"],
      caption: "Found the coziest cafe in Bangalore with the best filter coffee ☕ #CafeHopping #Coffee #Bangalore @coffee_addicts",
      location: "Bangalore, Karnataka"
    },
    engagement: {
      likes: 987,
      comments: 76,
      shares: 45,
      isLiked: true
    },
    timestamp: "1d"
  },
  {
    id: "post_15",
    author: {
      username: "handloom_crafts",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&h=400&fit=crop"],
      caption: "Supporting local artisans! This Banarasi silk took 3 months to weave 🧵✨ #Handloom #IndianCrafts #Sustainable @crafts_india",
      location: "Varanasi, Uttar Pradesh"
    },
    engagement: {
      likes: 3421,
      comments: 267,
      shares: 189,
      isLiked: false
    },
    timestamp: "2d"
  },
  {
    id: "post_16",
    author: {
      username: "startup_founder",
      avatar: "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=400&h=400&fit=crop"],
      caption: "From garage to Series A! Thank you India for believing in our vision 🚀 #Startup #Entrepreneurship #MadeInIndia @startup_ecosystem",
      location: "Gurugram, Haryana"
    },
    engagement: {
      likes: 2789,
      comments: 234,
      shares: 156,
      isLiked: true
    },
    timestamp: "2d"
  },
  {
    id: "post_17",
    author: {
      username: "monsoon_lover",
      avatar: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "video" as const,
      media: ["https://images.unsplash.com/photo-1433863448220-78aaa064ff47?w=400&h=400&fit=crop"],
      caption: "Monsoon magic in the Western Ghats 🌧️🌿 #Monsoon #WesternGhats #Nature @nature_photography",
      location: "Lonavala, Maharashtra"
    },
    engagement: {
      likes: 4567,
      comments: 345,
      shares: 234,
      isLiked: false
    },
    timestamp: "2d"
  },
  {
    id: "post_18",
    author: {
      username: "pottery_passion",
      avatar: "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400&h=400&fit=crop"],
      caption: "Hand-crafted terracotta pottery using traditional techniques 🏺 #Pottery #Handmade #TraditionalArt @artisan_crafts",
      location: "Kolkata, West Bengal"
    },
    engagement: {
      likes: 1234,
      comments: 98,
      shares: 67,
      isLiked: true
    },
    timestamp: "3d"
  },
  {
    id: "post_19",
    author: {
      username: "festival_diaries",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "carousel" as const,
      media: [
        "https://images.unsplash.com/photo-1604608672516-f1b9b1a0d0f4?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&h=400&fit=crop"
      ],
      caption: "Durga Puja celebrations in full swing! The pandals are breathtaking this year 🪔 #DurgaPuja #Festival #Bengal @festival_india",
      location: "Kolkata, West Bengal"
    },
    engagement: {
      likes: 6789,
      comments: 567,
      shares: 445,
      isLiked: false
    },
    timestamp: "3d"
  },
  {
    id: "post_20",
    author: {
      username: "desert_wanderer",
      avatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: {
      type: "image" as const,
      media: ["https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=400&h=400&fit=crop"],
      caption: "Camping under the stars in the Thar Desert 🏜️⭐ #Desert #Camping #Rajasthan #Stargazing @adventure_seekers",
      location: "Jaisalmer, Rajasthan"
    },
    engagement: {
      likes: 3890,
      comments: 289,
      shares: 178,
      isLiked: true
    },
    timestamp: "3d"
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