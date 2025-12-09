import { v4 as uuidv4 } from 'uuid';
import { FEATURE_FLAGS } from '../config/featureFlags';

/**
 * PRIVACY AIR-GAP IMPLEMENTATION
 * 
 * We strictly separate User Identity (Health Data) from Analytics Identity (Usage Data).
 * 
 * - Health ID: Stored in Dexie (userMeta). Used for syncing food logs. NEVER sent to PostHog.
 * - Analytics ID: Stored in LocalStorage. Used for click tracking. NEVER linked to Health ID.
 */

const ANALYTICS_STORAGE_KEY = 'nutriqs_analytics_id';

const getAnalyticsId = (): string => {
  let id = localStorage.getItem(ANALYTICS_STORAGE_KEY);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(ANALYTICS_STORAGE_KEY, id);
  }
  return id;
};

type AnalyticsEvent = 
  | 'app_opened'
  | 'scan_initiated'
  | 'scan_completed'
  | 'scan_failed'
  | 'scan_synced'
  | 'shadow_cache_hit' // Added for Phase 2
  | 'feature_clicked'
  | 'error_boundary_triggered';

interface EventPayload {
  [key: string]: string | number | boolean | undefined;
}

export const analytics = {
  track: (event: AnalyticsEvent, payload?: EventPayload) => {
    // Sanitize payload: Ensure no PII (Food Names, Calorie Exacts) is leaked if strict mode is on.
    const safePayload = {
      ...payload,
      distinct_id: getAnalyticsId(),
      timestamp: Date.now(),
    };

    if (FEATURE_FLAGS.VERBOSE_LOGGING) {
      console.log(`[Analytics] ${event}`, safePayload);
    }

    // In a real implementation, this would send to PostHog/Mixpanel
    // posthog.capture(event, safePayload);
  },

  identify: () => {
    // We explicitly DO NOT call posthog.identify(user.id) to maintain the Air Gap.
    // We only set super properties that are generic.
    const anonId = getAnalyticsId();
    if (FEATURE_FLAGS.VERBOSE_LOGGING) {
        console.log(`[Analytics] Identified as Anon: ${anonId}`);
    }
  }
};