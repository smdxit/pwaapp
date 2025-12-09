
import { create } from 'zustand';
import { UserProfile, GamificationState, ViewState, ActivityLevel, AppState } from '../../types';
import { db } from '../db';
import { v4 as uuidv4 } from 'uuid';
import { toast } from './toastStore';

const DEFAULT_GAME_STATE: GamificationState = {
  xp: 0,
  hp: 0,
  level: 1,
  currentStreak: 0,
  lastLogDate: null,
  dailyWaterCount: 0,
  dailyWeightLogged: false,
  joinedCircles: [],
  inspiredUserIds: []
};

// Mifflin-St Jeor Calculation
const calculateTDEE = (weight: number, height: number, age: number, gender: 'male' | 'female', activity: ActivityLevel) => {
  const s = gender === 'male' ? 5 : -161;
  const rmr = (10 * weight) + (6.25 * height) - (5 * age) + s;
  
  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    extra_active: 1.9
  };
  
  return Math.round(rmr * multipliers[activity]);
};

// Helper to check and reset daily stats
const checkDailyReset = (gameState: GamificationState): GamificationState => {
    const today = new Date().toISOString().split('T')[0];
    if (gameState.lastLogDate !== today) {
        return {
            ...gameState,
            // Note: We don't update lastLogDate here, only when an action confirms activity
            dailyWaterCount: 0,
            dailyWeightLogged: false,
            inspiredUserIds: [] // Reset daily interactions
        };
    }
    return gameState;
};

export const useUserStore = create<AppState>((set, get) => ({
  view: 'onboarding', // Default start, will check auth in init
  user: null,
  gameState: DEFAULT_GAME_STATE,
  isLoading: true,
  levelUpModalOpen: false,
  isChatOpen: false,
  isSyncModalOpen: false,
  isProModalOpen: false,
  isStreakModalOpen: false,
  isPrivacyOpen: false,
  isInstallPromptOpen: false,
  particles: [],

  setView: (view) => set({ view }),

  initializeUser: async () => {
    set({ isLoading: true });
    try {
      const user = await db.userMeta.get('me');
      const rawGameState = await db.gameState.get('me');
      
      if (user && user.onboardingCompleted) {
        // Backfill startWeightKg for existing users if missing (Schema migration)
        if (typeof user.startWeightKg === 'undefined') {
            user.startWeightKg = user.weightKg; // Assume current is start if unknown
            await db.userMeta.put(user, 'me');
        }

        // Merge with default to ensure fields exist and apply daily reset
        const currentState = { ...DEFAULT_GAME_STATE, ...rawGameState };
        const checkedState = checkDailyReset(currentState);
        
        // If reset happened, save it
        if (checkedState.dailyWaterCount !== currentState.dailyWaterCount) {
            await db.gameState.put(checkedState, 'me');
        }

        set({ 
          user, 
          gameState: checkedState,
          view: 'dashboard',
          isLoading: false 
        });
      } else {
        set({ view: 'onboarding', isLoading: false });
      }
    } catch (e) {
      console.error("Failed to init user", e);
      set({ isLoading: false });
    }
  },

  updateProfile: async (updates) => {
    const { user } = get();
    if (!user) return;
    
    const updatedUser = { ...user, ...updates };
    
    // Recalculate TDEE if biometrics changed
    if (updates.weightKg || updates.heightCm || updates.age || updates.activityLevel) {
        updatedUser.tdee = calculateTDEE(
            updatedUser.weightKg, 
            updatedUser.heightCm, 
            updatedUser.age, 
            updatedUser.gender, 
            updatedUser.activityLevel
        );
        // Default deficit 500
        updatedUser.dailyCalorieTarget = updatedUser.tdee - 500;
    }

    await db.userMeta.put(updatedUser, 'me');
    set({ user: updatedUser });
  },

  completeOnboarding: async (data) => {
    const newUser: UserProfile = {
      id: uuidv4(),
      onboardingCompleted: true,
      name: data.name || 'Guest',
      age: data.age || 25,
      gender: data.gender || 'male',
      heightCm: data.heightCm || 170,
      weightKg: data.weightKg || 70,
      startWeightKg: data.weightKg || 70, // Initialize baseline
      goalWeightKg: data.goalWeightKg || 65,
      activityLevel: data.activityLevel || 'sedentary',
      tdee: 0,
      dailyCalorieTarget: 0,
      createdAt: Date.now()
    };

    // Calculate initial TDEE
    newUser.tdee = calculateTDEE(newUser.weightKg, newUser.heightCm, newUser.age, newUser.gender, newUser.activityLevel);
    newUser.dailyCalorieTarget = newUser.tdee - 500;

    // Initial streak state - don't set lastLogDate yet until they act
    const initialGameState = { ...DEFAULT_GAME_STATE };

    await db.userMeta.put(newUser, 'me');
    await db.gameState.put(initialGameState, 'me');
    
    set({ user: newUser, gameState: initialGameState, view: 'dashboard' });
  },

  addXp: async (amount) => {
    const { gameState } = get();
    const current = checkDailyReset(gameState);

    const newXp = current.xp + amount;
    // DEMO TUNING: Reduced divisor from 1000 to 200 to allow quick level up during first session
    const newLevel = Math.floor(newXp / 200) + 1;
    
    const leveledUp = newLevel > current.level;

    const newGameState = {
        ...current,
        xp: newXp,
        level: newLevel,
        hp: current.hp + amount // 1:1 ratio as per plan
    };
    
    await db.gameState.put(newGameState, 'me');
    set({ 
        gameState: newGameState,
        levelUpModalOpen: leveledUp 
    });
  },

  joinCircle: async (circleId: string) => {
    const { gameState } = get();
    if (gameState.joinedCircles.includes(circleId)) return;

    const newGameState = {
        ...gameState,
        joinedCircles: [...gameState.joinedCircles, circleId]
    };

    await db.gameState.put(newGameState, 'me');
    set({ gameState: newGameState });
  },

  inspireUser: async (targetId: string) => {
    const { gameState } = get();
    if (gameState.inspiredUserIds.includes(targetId)) return;

    const newGameState = {
        ...gameState,
        inspiredUserIds: [...gameState.inspiredUserIds, targetId]
    };

    await db.gameState.put(newGameState, 'me');
    set({ gameState: newGameState });
  },

  // STREAK & VIRAL LOGIC
  updateStreak: async () => {
      const { gameState, addXp, triggerParticle } = get();
      const current = checkDailyReset(gameState);
      
      const today = new Date().toISOString().split('T')[0];
      const lastLog = current.lastLogDate;
      
      let newStreak = current.currentStreak;
      let streakUpdated = false;

      // Logic:
      // 1. If lastLog was yesterday, increment.
      // 2. If lastLog was today, do nothing (idempotent).
      // 3. If lastLog was older than yesterday, reset to 1.
      
      if (lastLog === today) {
          // Already logged today
          return;
      }

      if (lastLog) {
          const lastDate = new Date(lastLog);
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = yesterday.toISOString().split('T')[0];

          if (lastLog === yesterdayStr) {
              // Perfect continuity
              newStreak += 1;
              streakUpdated = true;
          } else {
              // Missed a day (or more)
              newStreak = 1;
              streakUpdated = true;
          }
      } else {
          // First ever log
          newStreak = 1;
          streakUpdated = true;
      }

      const updates: Partial<GamificationState> = {
          currentStreak: newStreak,
          lastLogDate: today
      };

      // Merge logic
      const newGameState = { ...current, ...updates };
      await db.gameState.put(newGameState, 'me');
      set({ gameState: newGameState });

      // Weekly Bonus Check (Proposal 3.2)
      if (streakUpdated && newStreak > 0 && newStreak % 7 === 0) {
          toast.success(`🔥 ${newStreak} Day Streak! +150 XP Bonus`);
          triggerParticle("STREAK BONUS! +150 XP", "#E67E22", window.innerWidth/2, window.innerHeight/2);
          await addXp(150);
      }
  },

  handleInviteReward: async () => {
      const { addXp, triggerParticle } = get();
      // Per spec: "Invite Friend | +100 pts"
      // In demo mode, we award this when they click the share button since we can't track real installs
      await addXp(100);
      triggerParticle("+100 XP", "#27AE60");
      toast.success("Invite shared! Reward unlocked.");
  },

  logWater: async (e) => {
    const { gameState, addXp, triggerParticle } = get();
    // Use fresh state
    const current = checkDailyReset(gameState);
    
    if (current.dailyWaterCount >= 5) {
        toast.info("Hydration goal met for today!");
        return;
    }

    const newCount = current.dailyWaterCount + 1;
    const newGameState = {
        ...current,
        dailyWaterCount: newCount
    };

    await db.gameState.put(newGameState, 'me');
    set({ gameState: newGameState });

    // UI Feedback
    if (e) triggerParticle("+2 XP", "#3B82F6", e.clientX, e.clientY);
    await addXp(2);
    
    // Water counts as activity for streak? 
    // Proposal says "Habit Core" includes Water. 
    // But usually Streak is tied to "Main Action" (Scan). 
    // Let's be generous in Demo: Water counts.
    get().updateStreak();
  },

  logWeight: async (newWeight) => {
    const { gameState, addXp, updateProfile, triggerParticle, updateStreak } = get();
    const current = checkDailyReset(gameState);

    // Update Profile
    await updateProfile({ weightKg: newWeight });

    // XP Reward (Once per day)
    if (!current.dailyWeightLogged) {
        const newGameState = {
            ...current,
            dailyWeightLogged: true
        };
        await db.gameState.put(newGameState, 'me');
        set({ gameState: newGameState });
        
        triggerParticle("+10 XP", "#E67E22");
        await addXp(10);
        await updateStreak(); // Logging weight keeps streak alive
    }
  },

  closeLevelUpModal: () => set({ levelUpModalOpen: false }),
  
  openChat: () => set({ isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false }),

  openSyncModal: () => set({ isSyncModalOpen: true }),
  closeSyncModal: () => set({ isSyncModalOpen: false }),

  openProModal: () => set({ isProModalOpen: true }),
  closeProModal: () => set({ isProModalOpen: false }),

  openStreakModal: () => set({ isStreakModalOpen: true }),
  closeStreakModal: () => set({ isStreakModalOpen: false }),

  openPrivacy: () => set({ isPrivacyOpen: true }),
  closePrivacy: () => set({ isPrivacyOpen: false }),

  openInstallPrompt: () => set({ isInstallPromptOpen: true }),
  closeInstallPrompt: () => set({ isInstallPromptOpen: false }),

  // Visuals
  triggerParticle: (text, color, x, y) => {
      const id = uuidv4();
      // Default center if no coords
      const startX = x || window.innerWidth / 2;
      const startY = y || window.innerHeight / 2;
      
      set(s => ({
          particles: [...s.particles, { id, text, color, x: startX, y: startY }]
      }));

      // Cleanup
      setTimeout(() => {
          set(s => ({ particles: s.particles.filter(p => p.id !== id) }));
      }, 2000);
  },
  
  removeParticle: (id) => set(s => ({ particles: s.particles.filter(p => p.id !== id) })),

  deleteScan: async (id) => {
      await db.scans.delete(id);
      // Optional: Refresh logs logic is handled by LiveQuery in components
      toast.success("Scan deleted.");
  }
}));
