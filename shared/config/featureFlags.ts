
export const FEATURE_FLAGS = {
  // Operational Safety
  SHADOW_MODE_CACHING: true, // Log pHash matches
  CACHE_BLOCKING_ENABLED: true, // PHASE 4: If true, return cached result instead of calling API (Cost Saving)
  
  // Feature Gates
  ENABLE_COMMUNITY: true, // Community is now active (Phase 3)
  ENABLE_AI_CHAT: true,   // "Ask Cindy" (Phase 3)
  ENABLE_PRO_SUBSCRIPTION: false, // "Coming Soon" state for payments
  
  // Performance
  USE_WEB_WORKERS: typeof window !== 'undefined' && 'Worker' in window,
  
  // Debug
  VERBOSE_LOGGING: process.env.NODE_ENV === 'development',
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export const isFeatureEnabled = (flag: FeatureFlag): boolean => {
  return FEATURE_FLAGS[flag];
};
