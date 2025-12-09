
// Domain Entities

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'extra_active';

export interface UserProfile {
  id: string; // UUID
  onboardingCompleted: boolean;
  name: string;
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  startWeightKg: number; // The baseline weight at start of journey
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  tdee: number;
  dailyCalorieTarget: number;
  createdAt: number;
}

export interface GamificationState {
  xp: number;
  hp: number; // Weekly Health Points
  level: number;
  currentStreak: number;
  lastLogDate: string | null; // ISO Date YYYY-MM-DD
  dailyWaterCount: number; // Reset daily
  dailyWeightLogged: boolean; // Reset daily
  joinedCircles: string[]; // List of Circle IDs
  inspiredUserIds: string[]; // List of User/Bot IDs inspired today
}

export interface MacroBreakdown {
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem {
  name: string;
  calories: number;
  macros: MacroBreakdown;
  novaScore: 1 | 2 | 3 | 4;
  weightG: number;
  confidence: 'low' | 'medium' | 'high';
  sourceDb?: string; // e.g. "USDA", "CARICOMFOODS"
}

export interface ScanResult {
  id?: number; // Dexie auto-increment
  userId: string;
  imageUrl: string; // Base64 or Blob URL
  pHash?: string; // Perceptual Hash for caching
  createdAt: number; // Renamed from timestamp to match Master Plan
  syncedAt?: number; // For offline queue
  status: 'pending_analysis' | 'analyzed' | 'saved' | 'shared' | 'failed';
  items: FoodItem[];
  totalCalories: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  syncStatus: 'synced' | 'pending_sync' | 'failed';
  retryCount?: number; // For SyncManager resilience
}

// Visual Particle for Gamification
export interface Particle {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

// App State
export type ViewState = 'onboarding' | 'dashboard' | 'scanner' | 'profile' | 'history' | 'community';

// UI Types
export interface NavItem {
  id: ViewState;
  label: string;
  icon: any;
}

export interface AppState {
  view: ViewState;
  user: UserProfile | null;
  gameState: GamificationState;
  isLoading: boolean;
  
  // Modals
  levelUpModalOpen: boolean;
  isChatOpen: boolean;
  isSyncModalOpen: boolean;
  isProModalOpen: boolean;
  isStreakModalOpen: boolean;
  isPrivacyOpen: boolean;
  isInstallPromptOpen: boolean;

  // Visuals
  particles: Particle[];
  
  // Actions
  setView: (view: ViewState) => void;
  initializeUser: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<void>;
  addXp: (amount: number) => Promise<void>;
  joinCircle: (circleId: string) => Promise<void>;
  inspireUser: (targetId: string) => Promise<void>;
  completeOnboarding: (data: Partial<UserProfile>) => Promise<void>;
  closeLevelUpModal: () => void;
  openChat: () => void;
  closeChat: () => void;
  
  // Daily Actions
  logWater: (e?: React.MouseEvent) => Promise<void>;
  logWeight: (newWeight: number) => Promise<void>;
  updateStreak: () => Promise<void>; // Logic to increment/reset streak
  handleInviteReward: () => Promise<void>; // Logic for viral loop reward
  openSyncModal: () => void;
  closeSyncModal: () => void;

  // Pro Features
  openProModal: () => void;
  closeProModal: () => void;

  // Streak Features
  openStreakModal: () => void;
  closeStreakModal: () => void;

  // Privacy
  openPrivacy: () => void;
  closePrivacy: () => void;

  // Install Prompt
  openInstallPrompt: () => void;
  closeInstallPrompt: () => void;

  // Visuals
  triggerParticle: (text: string, color: string, x?: number, y?: number) => void;
  removeParticle: (id: string) => void;
  deleteScan: (id: number) => Promise<void>;
}
