// Personalized feed ranking engine based on likes, shares, genres/interests,
// watchtime per category, and optional gender cohort affinity — with strict
// political & religious neutrality (no amplification or profiling on those topics).

export interface UserAffinityState {
  watchTimeByCategory: Record<string, number>; // category/tag -> total seconds watched
  likedTags: Record<string, number>; // tag/category -> count
  sharedTags: Record<string, number>; // tag/category -> count
}

export interface RankableItem {
  id: string;
  profileId: string;
  caption: string;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt: string;
  authorGender?: string | null;
  musicTitle?: string | null;
}

export interface RankContext {
  profileId: string;
  userGender?: string | null;
  interests: string[];
  likedCreatorIds: Set<string>;
  followingIds: Set<string>;
  affinity: UserAffinityState;
}

const STORAGE_PREFIX = "filos_rec_affinity_v1_";

// Terms excluded from personalization & dampened to prevent political/religious bias
const POLITICAL_RELIGIOUS_TERMS = [
  "politic", "politics", "political", "election", "elections", "vote", "voting",
  "parliament", "senate", "congress", "bjp", "aap", "democrat", "republican",
  "leftwing", "rightwing", "liberal", "conservative", "government", "minister",
  "prime minister", "president", "modi", "rahul", "trump", "biden", "propaganda",
  "protest", "rally", "party", "manifesto", "geopolitics", "sanctions",
  "religion", "religious", "temple", "mosque", "church", "gurudwara", "synagogue",
  "hindu", "hinduism", "muslim", "islam", "islamic", "christian", "christianity",
  "sikh", "sikhism", "buddhist", "buddhism", "jewish", "judaism", "atheist",
  "quran", "bible", "gita", "torah", "allah", "jesus", "ram", "shiva", "krishna",
  "waheguru", "prayer", "sermon", "communal", "sectarian", "blasphemy",
];

// Genre / category keyword map for automatic category inference from captions & tags
const GENRE_KEYWORDS: Record<string, string[]> = {
  music: ["music", "song", "sing", "concert", "guitar", "piano", "dj", "beats", "rap", "pop", "lofi", "vinyl", "track"],
  tech: ["tech", "code", "coding", "ai", "dev", "software", "app", "gadget", "laptop", "startup", "programming"],
  travel: ["travel", "trip", "flight", "beach", "mountain", "trek", "explore", "vacation", "delhi", "mumbai", "goa", "hotel"],
  food: ["food", "chai", "coffee", "cafe", "recipe", "cook", "cooking", "dinner", "pizza", "biryani", "dessert", "brunch"],
  fitness: ["gym", "workout", "fitness", "run", "running", "yoga", "health", "protein", "cardio", "training"],
  gaming: ["game", "gaming", "esports", "valorant", "minecraft", "ps5", "xbox", "stream", "fps"],
  fashion: ["fashion", "style", "outfit", "ootd", "streetwear", "makeup", "skincare", "beauty"],
  comedy: ["funny", "meme", "memes", "comedy", "laugh", "skit", "joke", "prank"],
  movies: ["movie", "movies", "cinema", "film", "series", "netflix", "anime", "trailer", "review"],
  art: ["art", "design", "draw", "painting", "photo", "photography", "sketch", "creative"],
};

const normalize = (val: string) => val.toLowerCase().replace(/^#/, "").trim();

export function containsPoliticalOrReligiousContent(caption: string, tags: string[] = []): boolean {
  const haystack = `${caption} ${tags.join(" ")}`.toLowerCase();
  return POLITICAL_RELIGIOUS_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
  });
}

export function extractCategories(caption: string, tags: string[] = [], musicTitle?: string | null): string[] {
  const result = new Set<string>();
  const lowerCaption = caption.toLowerCase();

  for (const rawTag of tags) {
    const clean = normalize(rawTag);
    if (clean && !containsPoliticalOrReligiousContent(clean, [])) {
      result.add(clean);
    }
  }

  for (const [genre, keywords] of Object.entries(GENRE_KEYWORDS)) {
    if (keywords.some((kw) => lowerCaption.includes(kw) || tags.some((t) => normalize(t).includes(kw)))) {
      result.add(genre);
    }
  }

  if (musicTitle) {
    result.add("music");
  }

  return Array.from(result);
}

export function getUserAffinity(profileId: string): UserAffinityState {
  const empty: UserAffinityState = { watchTimeByCategory: {}, likedTags: {}, sharedTags: {} };
  if (!profileId || typeof window === "undefined") return empty;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${profileId}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      watchTimeByCategory: parsed.watchTimeByCategory || {},
      likedTags: parsed.likedTags || {},
      sharedTags: parsed.sharedTags || {},
    };
  } catch {
    return empty;
  }
}

function saveUserAffinity(profileId: string, state: UserAffinityState) {
  if (!profileId || typeof window === "undefined") return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${profileId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function recordWatchTime(profileId: string, tags: string[], caption: string, seconds: number, musicTitle?: string | null) {
  if (!profileId || seconds < 1.5) return;
  // Never build watchtime profile on political or religious content
  if (containsPoliticalOrReligiousContent(caption, tags)) return;

  const cats = extractCategories(caption, tags, musicTitle);
  if (cats.length === 0) return;

  const state = getUserAffinity(profileId);
  const capped = Math.min(seconds, 120);
  for (const c of cats) {
    state.watchTimeByCategory[c] = (state.watchTimeByCategory[c] || 0) + capped;
  }
  saveUserAffinity(profileId, state);
}

export function recordLikeAffinity(profileId: string, tags: string[], caption: string, musicTitle?: string | null) {
  if (!profileId) return;
  if (containsPoliticalOrReligiousContent(caption, tags)) return;

  const cats = extractCategories(caption, tags, musicTitle);
  if (cats.length === 0) return;

  const state = getUserAffinity(profileId);
  for (const c of cats) {
    state.likedTags[c] = (state.likedTags[c] || 0) + 1;
  }
  saveUserAffinity(profileId, state);
}

export function recordShareAffinity(profileId: string, tags: string[], caption: string, musicTitle?: string | null) {
  if (!profileId) return;
  if (containsPoliticalOrReligiousContent(caption, tags)) return;

  const cats = extractCategories(caption, tags, musicTitle);
  if (cats.length === 0) return;

  const state = getUserAffinity(profileId);
  for (const c of cats) {
    state.sharedTags[c] = (state.sharedTags[c] || 0) + 1;
  }
  saveUserAffinity(profileId, state);
}

export function scoreContentItem(item: RankableItem, ctx: RankContext): number {
  const isSensitiveTopic = containsPoliticalOrReligiousContent(item.caption, item.tags);

  // Neutralize personalization & apply a strong dampening factor for political/religious topics
  // so the algorithm never creates political or religious bias.
  if (isSensitiveTopic) {
    const ageHours = Math.max(1, (Date.now() - new Date(item.createdAt).getTime()) / 3600000);
    return 10 / Math.sqrt(ageHours);
  }

  const categories = extractCategories(item.caption, item.tags, item.musicTitle);
  const normalizedInterests = ctx.interests.map(normalize);

  // 1. Genre / declared interest match
  const interestMatches = categories.filter((c) => normalizedInterests.includes(c)).length;
  const interestScore = interestMatches * 28;

  // 2. Likes affinity (past liked tags + past liked creators)
  let likeAffinityScore = 0;
  for (const c of categories) {
    likeAffinityScore += Math.min(25, (ctx.affinity.likedTags[c] || 0) * 6);
  }
  if (ctx.likedCreatorIds.has(item.profileId)) {
    likeAffinityScore += 18;
  }

  // 3. Share affinity (shares are a high-intent signal)
  let shareAffinityScore = 0;
  for (const c of categories) {
    shareAffinityScore += Math.min(32, (ctx.affinity.sharedTags[c] || 0) * 9);
  }

  // 4. Category watchtime affinity (logarithmic so one binge doesn't dominate forever)
  let watchTimeScore = 0;
  for (const c of categories) {
    const secs = ctx.affinity.watchTimeByCategory[c] || 0;
    if (secs > 0) {
      watchTimeScore += Math.min(30, Math.log1p(secs) * 6.5);
    }
  }

  // 5. Mild gender cohort relevance (soft boost when user & creator share non-empty gender,
  //    kept small so diverse creators always surface)
  let genderScore = 0;
  if (
    ctx.userGender &&
    item.authorGender &&
    ctx.userGender !== "prefer not to say" &&
    item.authorGender.toLowerCase() === ctx.userGender.toLowerCase()
  ) {
    genderScore = 6;
  }

  // 6. Following boost + social proof (likes, comments, shares)
  const followBoost = ctx.followingIds.has(item.profileId) ? 20 : 0;
  const socialEngagement =
    Math.log1p(item.likesCount) * 4 +
    Math.log1p(item.commentsCount) * 5 +
    Math.log1p(item.sharesCount) * 7;

  // 7. Time decay (fresh content stays competitive)
  const ageHours = Math.max(0.5, (Date.now() - new Date(item.createdAt).getTime()) / 3600000);
  const recencyScore = 40 / Math.pow(ageHours + 2, 0.65);

  return (
    interestScore +
    likeAffinityScore +
    shareAffinityScore +
    watchTimeScore +
    genderScore +
    followBoost +
    socialEngagement +
    recencyScore
  );
}
