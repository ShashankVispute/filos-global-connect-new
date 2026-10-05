export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_campaigns: {
        Row: {
          budget: number | null
          business_profile_id: string
          caption: string | null
          click_url: string | null
          clicks: number
          created_at: string
          creative_url: string | null
          ends_at: string | null
          id: string
          impressions: number
          starts_at: string | null
          status: string
          target: Json
          title: string
          updated_at: string
        }
        Insert: {
          budget?: number | null
          business_profile_id: string
          caption?: string | null
          click_url?: string | null
          clicks?: number
          created_at?: string
          creative_url?: string | null
          ends_at?: string | null
          id?: string
          impressions?: number
          starts_at?: string | null
          status?: string
          target?: Json
          title: string
          updated_at?: string
        }
        Update: {
          budget?: number | null
          business_profile_id?: string
          caption?: string | null
          click_url?: string | null
          clicks?: number
          created_at?: string
          creative_url?: string | null
          ends_at?: string | null
          id?: string
          impressions?: number
          starts_at?: string | null
          status?: string
          target?: Json
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_campaigns_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_profiles: {
        Row: {
          business_name: string
          category: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          location: string | null
          logo_url: string | null
          profile_id: string
          social_links: Json
          updated_at: string
          website: string | null
        }
        Insert: {
          business_name: string
          category?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          profile_id: string
          social_links?: Json
          updated_at?: string
          website?: string | null
        }
        Update: {
          business_name?: string
          category?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          profile_id?: string
          social_links?: Json
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          brief_url: string | null
          budget_max: number | null
          budget_min: number | null
          business_profile_id: string
          collaboration_type: string
          created_at: string
          description: string | null
          ends_at: string | null
          follower_max: number | null
          follower_min: number
          id: string
          is_exclusive: boolean
          platforms: string[]
          starts_at: string | null
          status: string
          target_locations: string[]
          target_niches: string[]
          title: string
          updated_at: string
        }
        Insert: {
          brief_url?: string | null
          budget_max?: number | null
          budget_min?: number | null
          business_profile_id: string
          collaboration_type?: string
          created_at?: string
          description?: string | null
          ends_at?: string | null
          follower_max?: number | null
          follower_min?: number
          id?: string
          is_exclusive?: boolean
          platforms?: string[]
          starts_at?: string | null
          status?: string
          target_locations?: string[]
          target_niches?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          brief_url?: string | null
          budget_max?: number | null
          budget_min?: number | null
          business_profile_id?: string
          collaboration_type?: string
          created_at?: string
          description?: string | null
          ends_at?: string | null
          follower_max?: number | null
          follower_min?: number
          id?: string
          is_exclusive?: boolean
          platforms?: string[]
          starts_at?: string | null
          status?: string
          target_locations?: string[]
          target_niches?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clip_comments: {
        Row: {
          clip_id: string
          content: string
          created_at: string
          id: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          clip_id: string
          content?: string
          created_at?: string
          id?: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          clip_id?: string
          content?: string
          created_at?: string
          id?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      clip_likes: {
        Row: {
          clip_id: string
          created_at: string
          id: string
          profile_id: string
        }
        Insert: {
          clip_id: string
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          clip_id?: string
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: []
      }
      clip_reports: {
        Row: {
          clip_id: string
          created_at: string
          id: string
          reason: string
          reporter_profile_id: string
        }
        Insert: {
          clip_id: string
          created_at?: string
          id?: string
          reason?: string
          reporter_profile_id: string
        }
        Update: {
          clip_id?: string
          created_at?: string
          id?: string
          reason?: string
          reporter_profile_id?: string
        }
        Relationships: []
      }
      collab_messages: {
        Row: {
          attachment_url: string | null
          content: string
          created_at: string
          id: string
          request_id: string
          sender_profile_id: string
        }
        Insert: {
          attachment_url?: string | null
          content?: string
          created_at?: string
          id?: string
          request_id: string
          sender_profile_id: string
        }
        Update: {
          attachment_url?: string | null
          content?: string
          created_at?: string
          id?: string
          request_id?: string
          sender_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collab_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "collab_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      collab_requests: {
        Row: {
          business_profile_id: string
          campaign_id: string | null
          created_at: string
          creator_profile_id: string
          deliverables: Json
          id: string
          initiated_by: string
          message: string | null
          offer_amount: number | null
          status: string
          updated_at: string
        }
        Insert: {
          business_profile_id: string
          campaign_id?: string | null
          created_at?: string
          creator_profile_id: string
          deliverables?: Json
          id?: string
          initiated_by: string
          message?: string | null
          offer_amount?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_profile_id?: string
          campaign_id?: string | null
          created_at?: string
          creator_profile_id?: string
          deliverables?: Json
          id?: string
          initiated_by?: string
          message?: string | null
          offer_amount?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collab_requests_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collab_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collab_requests_creator_profile_id_fkey"
            columns: ["creator_profile_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          ai_analysis: Json | null
          content_id: string
          content_type: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          status: string
          updated_at: string
        }
        Insert: {
          ai_analysis?: Json | null
          content_id: string
          content_type: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          ai_analysis?: Json | null
          content_id?: string
          content_type?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          id: string
          is_muted: boolean
          joined_at: string
          last_read_at: string | null
          profile_id: string
        }
        Insert: {
          conversation_id: string
          id?: string
          is_muted?: boolean
          joined_at?: string
          last_read_at?: string | null
          profile_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          is_muted?: boolean
          joined_at?: string
          last_read_at?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_group: boolean
          title: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_group?: boolean
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_group?: boolean
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_profiles: {
        Row: {
          audience_demographics: Json
          categories: string[]
          created_at: string
          engagement_rate: number
          follower_count: number
          id: string
          location: string | null
          media_kit_url: string | null
          niche: string | null
          platforms: string[]
          profile_id: string
          rate_card: Json
          social_links: Json
          updated_at: string
        }
        Insert: {
          audience_demographics?: Json
          categories?: string[]
          created_at?: string
          engagement_rate?: number
          follower_count?: number
          id?: string
          location?: string | null
          media_kit_url?: string | null
          niche?: string | null
          platforms?: string[]
          profile_id: string
          rate_card?: Json
          social_links?: Json
          updated_at?: string
        }
        Update: {
          audience_demographics?: Json
          categories?: string[]
          created_at?: string
          engagement_rate?: number
          follower_count?: number
          id?: string
          location?: string | null
          media_kit_url?: string | null
          niche?: string | null
          platforms?: string[]
          profile_id?: string
          rate_card?: Json
          social_links?: Json
          updated_at?: string
        }
        Relationships: []
      }
      creator_shortlist: {
        Row: {
          business_profile_id: string
          created_at: string
          creator_profile_id: string
          id: string
        }
        Insert: {
          business_profile_id: string
          created_at?: string
          creator_profile_id: string
          id?: string
        }
        Update: {
          business_profile_id?: string
          created_at?: string
          creator_profile_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_shortlist_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_shortlist_creator_profile_id_fkey"
            columns: ["creator_profile_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_comments: {
        Row: {
          content: string
          created_at: string
          drop_id: string
          id: string
          profile_id: string
        }
        Insert: {
          content: string
          created_at?: string
          drop_id: string
          id?: string
          profile_id: string
        }
        Update: {
          content?: string
          created_at?: string
          drop_id?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_comments_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_contributions: {
        Row: {
          created_at: string
          drop_id: string
          id: string
          kind: string
          media_url: string | null
          profile_id: string
          text_content: string | null
        }
        Insert: {
          created_at?: string
          drop_id: string
          id?: string
          kind: string
          media_url?: string | null
          profile_id: string
          text_content?: string | null
        }
        Update: {
          created_at?: string
          drop_id?: string
          id?: string
          kind?: string
          media_url?: string | null
          profile_id?: string
          text_content?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drop_contributions_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_highlights: {
        Row: {
          best_moments: Json
          contribution_count: number
          created_at: string
          drop_id: string
          groups: Json
          id: string
          summary: string
          translation: Json | null
          updated_at: string
        }
        Insert: {
          best_moments?: Json
          contribution_count?: number
          created_at?: string
          drop_id: string
          groups?: Json
          id?: string
          summary: string
          translation?: Json | null
          updated_at?: string
        }
        Update: {
          best_moments?: Json
          contribution_count?: number
          created_at?: string
          drop_id?: string
          groups?: Json
          id?: string
          summary?: string
          translation?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_highlights_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: true
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_members: {
        Row: {
          created_at: string
          drop_id: string
          id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          drop_id: string
          id?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          drop_id?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_members_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_memories: {
        Row: {
          created_at: string
          drop_id: string
          id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          drop_id: string
          id?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          drop_id?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_memories_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          drop_id: string
          id: string
          is_read: boolean
          kind: string
          recipient_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          drop_id: string
          id?: string
          is_read?: boolean
          kind: string
          recipient_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          drop_id?: string
          id?: string
          is_read?: boolean
          kind?: string
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_notifications_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_poll_votes: {
        Row: {
          created_at: string
          drop_id: string
          id: string
          option_index: number
          profile_id: string
        }
        Insert: {
          created_at?: string
          drop_id: string
          id?: string
          option_index: number
          profile_id: string
        }
        Update: {
          created_at?: string
          drop_id?: string
          id?: string
          option_index?: number
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_poll_votes_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_reactions: {
        Row: {
          contribution_id: string | null
          created_at: string
          drop_id: string
          emoji: string
          id: string
          profile_id: string
        }
        Insert: {
          contribution_id?: string | null
          created_at?: string
          drop_id: string
          emoji: string
          id?: string
          profile_id: string
        }
        Update: {
          contribution_id?: string | null
          created_at?: string
          drop_id?: string
          emoji?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_reactions_contribution_id_fkey"
            columns: ["contribution_id"]
            isOneToOne: false
            referencedRelation: "drop_contributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drop_reactions_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drops: {
        Row: {
          caption: string | null
          category: string
          challenge: string | null
          contribute: string
          cover_url: string | null
          created_at: string
          drop_type: string
          event_info: Json | null
          expires_at: string
          id: string
          lat: number | null
          lng: number | null
          location_name: string | null
          music_artist: string | null
          music_title: string | null
          poll: Json | null
          profile_id: string
          stickers: Json
          title: string
          verification_reasons: Json
          verification_status: string
          visibility: string
        }
        Insert: {
          caption?: string | null
          category?: string
          challenge?: string | null
          contribute?: string
          cover_url?: string | null
          created_at?: string
          drop_type?: string
          event_info?: Json | null
          expires_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          music_artist?: string | null
          music_title?: string | null
          poll?: Json | null
          profile_id: string
          stickers?: Json
          title: string
          verification_reasons?: Json
          verification_status?: string
          visibility?: string
        }
        Update: {
          caption?: string | null
          category?: string
          challenge?: string | null
          contribute?: string
          cover_url?: string | null
          created_at?: string
          drop_type?: string
          event_info?: Json | null
          expires_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          music_artist?: string | null
          music_title?: string | null
          poll?: Json | null
          profile_id?: string
          stickers?: Json
          title?: string
          verification_reasons?: Json
          verification_status?: string
          visibility?: string
        }
        Relationships: []
      }
      event_checkins: {
        Row: {
          created_at: string
          distance_m: number | null
          drop_id: string
          id: string
          lat: number
          lng: number
          profile_id: string
          verified: boolean
        }
        Insert: {
          created_at?: string
          distance_m?: number | null
          drop_id: string
          id?: string
          lat: number
          lng: number
          profile_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          distance_m?: number | null
          drop_id?: string
          id?: string
          lat?: number
          lng?: number
          profile_id?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "event_checkins_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      live_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          profile_id: string
          session_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind?: string
          profile_id: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          profile_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_comments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          ended_at: string | null
          event_drop_id: string | null
          host_id: string
          id: string
          lat: number | null
          lng: number | null
          peak_viewers: number
          started_at: string
          status: string
          title: string
          verification_reasons: Json
          verification_status: string
        }
        Insert: {
          ended_at?: string | null
          event_drop_id?: string | null
          host_id: string
          id?: string
          lat?: number | null
          lng?: number | null
          peak_viewers?: number
          started_at?: string
          status?: string
          title: string
          verification_reasons?: Json
          verification_status?: string
        }
        Update: {
          ended_at?: string | null
          event_drop_id?: string | null
          host_id?: string
          id?: string
          lat?: number | null
          lng?: number | null
          peak_viewers?: number
          started_at?: string
          status?: string
          title?: string
          verification_reasons?: Json
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_event_drop_id_fkey"
            columns: ["event_drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          media_url: string | null
          message_type: string
          sender_id: string
          status: string
          updated_at: string
        }
        Insert: {
          content?: string
          conversation_id: string
          created_at?: string
          id?: string
          media_url?: string | null
          message_type?: string
          sender_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          media_url?: string | null
          message_type?: string
          sender_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_boosts: {
        Row: {
          budget: number
          clicks: number
          created_at: string
          duration_days: number
          ends_at: string | null
          estimated_reach: number
          id: string
          impressions: number
          payment_status: string
          post_id: string
          profile_id: string
          starts_at: string
          status: string
          target_audience: string | null
          updated_at: string
        }
        Insert: {
          budget?: number
          clicks?: number
          created_at?: string
          duration_days?: number
          ends_at?: string | null
          estimated_reach?: number
          id?: string
          impressions?: number
          payment_status?: string
          post_id: string
          profile_id: string
          starts_at?: string
          status?: string
          target_audience?: string | null
          updated_at?: string
        }
        Update: {
          budget?: number
          clicks?: number
          created_at?: string
          duration_days?: number
          ends_at?: string | null
          estimated_reach?: number
          id?: string
          impressions?: number
          payment_status?: string
          post_id?: string
          profile_id?: string
          starts_at?: string
          status?: string
          target_audience?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      post_fact_checks: {
        Row: {
          checked_at: string
          confidence: number
          created_at: string
          id: string
          model: string | null
          post_id: string
          reasoning: string
          sources: Json
          updated_at: string
          verdict: string
        }
        Insert: {
          checked_at?: string
          confidence?: number
          created_at?: string
          id?: string
          model?: string | null
          post_id: string
          reasoning?: string
          sources?: Json
          updated_at?: string
          verdict: string
        }
        Update: {
          checked_at?: string
          confidence?: number
          created_at?: string
          id?: string
          model?: string | null
          post_id?: string
          reasoning?: string
          sources?: Json
          updated_at?: string
          verdict?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          profile_id?: string
        }
        Relationships: []
      }
      post_saves: {
        Row: {
          created_at: string
          id: string
          post_id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          profile_id?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          caption: string | null
          comments_count: number | null
          created_at: string | null
          id: string
          likes_count: number | null
          media_url: string | null
          post_type: string
          profile_id: string
          shares_count: number | null
          tags: string[] | null
          thumbnail_url: string | null
          updated_at: string | null
          views_count: number
        }
        Insert: {
          caption?: string | null
          comments_count?: number | null
          created_at?: string | null
          id?: string
          likes_count?: number | null
          media_url?: string | null
          post_type?: string
          profile_id: string
          shares_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
          views_count?: number
        }
        Update: {
          caption?: string | null
          comments_count?: number | null
          created_at?: string | null
          id?: string
          likes_count?: number | null
          media_url?: string | null
          post_type?: string
          profile_id?: string
          shares_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "posts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_blocks: {
        Row: {
          blocked_profile_id: string
          blocker_profile_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_profile_id: string
          blocker_profile_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_profile_id?: string
          blocker_profile_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      profile_follows: {
        Row: {
          created_at: string
          follower_profile_id: string
          following_profile_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_profile_id: string
          following_profile_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_profile_id?: string
          following_profile_id?: string
          id?: string
        }
        Relationships: []
      }
      profile_interests: {
        Row: {
          created_at: string
          display_order: number
          id: string
          interest_key: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          interest_key: string
          profile_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          interest_key?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_interests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_status: {
        Row: {
          created_at: string
          currently_doing: string | null
          id: string
          profile_id: string
          status_emoji: string | null
          status_text: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          currently_doing?: string | null
          id?: string
          profile_id: string
          status_emoji?: string | null
          status_text?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          currently_doing?: string | null
          id?: string
          profile_id?: string
          status_emoji?: string | null
          status_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_status_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_themes: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          theme_key: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          theme_key?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          theme_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_themes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_widgets: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_enabled: boolean
          profile_id: string
          widget_key: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_enabled?: boolean
          profile_id: string
          widget_key: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_enabled?: boolean
          profile_id?: string
          widget_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_widgets_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string
          age: number | null
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          created_at: string
          currently_listening_artist: string | null
          currently_listening_cover: string | null
          currently_listening_title: string | null
          currently_watching: string | null
          currently_watching_cover: string | null
          display_name: string
          gender: string | null
          id: string
          is_online: boolean
          joined_at: string | null
          last_seen: string | null
          profile_mode: string
          relationship_status: string | null
          ui_theme: string
          updated_at: string
          user_id: string | null
          username: string
          website: string | null
        }
        Insert: {
          account_type?: string
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          currently_listening_artist?: string | null
          currently_listening_cover?: string | null
          currently_listening_title?: string | null
          currently_watching?: string | null
          currently_watching_cover?: string | null
          display_name: string
          gender?: string | null
          id?: string
          is_online?: boolean
          joined_at?: string | null
          last_seen?: string | null
          profile_mode?: string
          relationship_status?: string | null
          ui_theme?: string
          updated_at?: string
          user_id?: string | null
          username: string
          website?: string | null
        }
        Update: {
          account_type?: string
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          currently_listening_artist?: string | null
          currently_listening_cover?: string | null
          currently_listening_title?: string | null
          currently_watching?: string | null
          currently_watching_cover?: string | null
          display_name?: string
          gender?: string | null
          id?: string
          is_online?: boolean
          joined_at?: string | null
          last_seen?: string | null
          profile_mode?: string
          relationship_status?: string | null
          ui_theme?: string
          updated_at?: string
          user_id?: string | null
          username?: string
          website?: string | null
        }
        Relationships: []
      }
      stories: {
        Row: {
          captured_in_app: boolean
          created_at: string
          event_drop_id: string | null
          expires_at: string
          id: string
          lat: number | null
          lng: number | null
          media_hash: string | null
          media_type: string
          media_url: string
          profile_id: string
          verification_reasons: Json
          verification_status: string
          visibility: string
        }
        Insert: {
          captured_in_app?: boolean
          created_at?: string
          event_drop_id?: string | null
          expires_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          media_hash?: string | null
          media_type?: string
          media_url: string
          profile_id: string
          verification_reasons?: Json
          verification_status?: string
          visibility?: string
        }
        Update: {
          captured_in_app?: boolean
          created_at?: string
          event_drop_id?: string | null
          expires_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          media_hash?: string | null
          media_type?: string
          media_url?: string
          profile_id?: string
          verification_reasons?: Json
          verification_status?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_event_drop_id_fkey"
            columns: ["event_drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      story_audience: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          story_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          story_id: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_audience_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          id: string
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        Insert: {
          id?: string
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          id?: string
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      top_friends: {
        Row: {
          created_at: string
          display_order: number
          friend_profile_id: string
          id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          friend_profile_id: string
          id?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          friend_profile_id?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "top_friends_friend_profile_id_fkey"
            columns: ["friend_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "top_friends_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_contribute_drop: {
        Args: { _drop_id: string; _uid: string }
        Returns: boolean
      }
      can_view_drop: {
        Args: { _drop_id: string; _uid: string }
        Returns: boolean
      }
      can_view_story: {
        Args: { _story_id: string; _uid: string }
        Returns: boolean
      }
      distance_m: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      generate_unique_username: {
        Args: { base_value: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_event_attendee: {
        Args: { _drop_id: string; _uid: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
