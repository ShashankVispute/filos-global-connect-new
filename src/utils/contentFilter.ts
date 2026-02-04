// Content filtering utility for Kids Mode
// Filters out any potentially inappropriate content

// List of words/patterns to filter (keeping it kid-safe)
const inappropriatePatterns = [
  /adult/i, /violence/i, /alcohol/i, /beer/i, /wine/i, /smoking/i,
  /drug/i, /gambling/i, /casino/i, /dating/i, /nightclub/i,
  /blood/i, /gore/i, /murder/i, /kill/i, /weapon/i, /gun/i,
  /horror/i, /scary/i, /nude/i, /explicit/i, /mature/i,
  /curse/i, /profanity/i, /hate/i, /racist/i, /violent/i
];

// Allowed categories for kids
export const kidsAllowedCategories = [
  'educational', 'creative', 'games', 'stories', 'music', 'art', 
  'nature', 'animals', 'food', 'travel', 'culture', 'festival'
];

// Kid-friendly keywords that indicate safe content
const kidsFriendlyKeywords = [
  /family/i, /kid/i, /children/i, /learn/i, /education/i,
  /nature/i, /animal/i, /pet/i, /flower/i, /garden/i,
  /art/i, /craft/i, /draw/i, /paint/i, /music/i, /dance/i,
  /food/i, /cook/i, /bake/i, /travel/i, /adventure/i,
  /yoga/i, /fitness/i, /sport/i, /festival/i, /celebration/i,
  /photo/i, /architecture/i, /heritage/i, /wildlife/i
];

/**
 * Check if content is appropriate for kids
 */
export const isContentSafeForKids = (text: string): boolean => {
  if (!text) return true;
  
  // Check for inappropriate content
  for (const pattern of inappropriatePatterns) {
    if (pattern.test(text)) {
      return false;
    }
  }
  
  return true;
};

/**
 * Check if content has kid-friendly keywords
 */
export const isKidFriendly = (text: string): boolean => {
  if (!text) return false;
  
  for (const pattern of kidsFriendlyKeywords) {
    if (pattern.test(text)) {
      return true;
    }
  }
  
  return false;
};

/**
 * Filter posts for kids mode
 */
export const filterPostsForKids = <T extends { content: { caption: string } }>(
  posts: T[]
): T[] => {
  return posts.filter(post => {
    // Check if caption is safe
    if (!isContentSafeForKids(post.content.caption)) {
      return false;
    }
    return true;
  });
};

/**
 * Filter messages for kids mode (in case messaging is accessible)
 */
export const filterMessagesForKids = <T extends { text: string }>(
  messages: T[]
): T[] => {
  return messages.filter(msg => isContentSafeForKids(msg.text));
};

/**
 * Sanitize text for kids - replace any potentially inappropriate content
 */
export const sanitizeForKids = (text: string): string => {
  if (!text) return text;
  
  let sanitized = text;
  for (const pattern of inappropriatePatterns) {
    sanitized = sanitized.replace(pattern, '***');
  }
  return sanitized;
};
