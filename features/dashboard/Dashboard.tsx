
import React, { useEffect, useState } from 'react';
import { useUserStore } from '../../shared/store/userStore';
import { db } from '../../shared/db';
import { ScanResult } from '../../types';
import { Flame, Info, ChevronRight, MessageCircle, CloudOff, Loader, Droplets, Scale, Bell, Lock, TrendingUp, Share2, X, Utensils, Beef } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from '../../shared/store/toastStore';
import { getLevelInfo } from '../../shared/lib/levelUtils';
import { generateProgressCard } from '../../shared/lib/shareCardGenerator';
import { Button } from '../../components/ui/Button';

// The "Lonely Avocado" SVG Component
const EmptyStateIllustration = () => (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-4">
        <motion.g animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}>
            <path d="M60 100C82.0914 100 100 82.0914 100 60C100 37.9086 82.0914 20 60 20C37.9086 20 20 37.9086 20 60C20 82.0914 37.9086 100 60 100Z" fill="#27AE60" fillOpacity="0.2"/>
            <path d="M60 90C76.5685 90 90 76.5685 90 60C90 43.4315 76.5685 30 60 30C43.4315 30 30 43.4315 30 60C30 76.5685 43.4315 90 60 90Z" fill="#27AE60"/>
            <path d="M60 80C71.0457 80 80 71.0457 80 60C80 48.9543 71.0457 40 60 40C48.9543 40 40 48.9543 40 60C40 71.0457 48.9543 80 60 80Z" fill="#F1C40F"/>
            <circle cx="60" cy="65" r="12" fill="#795548"/>
            {/* Eyes */}
            <circle cx="55" cy="55" r="2" fill="black"/>
            <circle cx="65" cy="55" r="2" fill="black"/>
            {/* Sad Mouth */}
            <path d="M56 60 Q60 58 64 60" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
        </motion.g>
    </svg>
);

export const Dashboard = () => {
  const { user, gameState, openChat, logWater, logWeight, openProModal, openStreakModal } = useUserStore();
  const [weightInputOpen, setWeightInputOpen] = useState(false);
  const [tempWeight, setTempWeight] = useState(0);
  const [showWeightSuccess, setShowWeightSuccess] = useState(false);
  const [isSharingProgress, setIsSharingProgress] = useState(false);
  
  // Use LiveQuery to auto-update UI when SyncManager modifies DB
  const todaysLogs = useLiveQuery(
    () => user ? db.scans.where('userId').equals(user.id).reverse().toArray() : [],
    [user?.id]
  );
  
  const consumed = todaysLogs?.reduce((acc, curr) => acc + (curr.totalCalories || 0), 0) || 0;
  const proteinConsumed = todaysLogs?.reduce((acc, curr) => 
    acc + curr.items.reduce((sum, item) => sum + (item.macros?.protein || 0), 0), 0
  ) || 0;

  useEffect(() => {
    if (user) setTempWeight(user.weightKg);
  }, [user]);

  if (!user) return null;

  // Calorie Stats
  const calorieProgressPercent = Math.min((consumed / user.dailyCalorieTarget) * 100, 100);
  const isOver = consumed > user.dailyCalorieTarget;
  
  // Weight Journey Stats
  // We use startWeightKg from profile. If missing (legacy), fallback to current + small buffer
  const startWeight = user.startWeightKg || (user.weightKg > user.goalWeightKg ? user.weightKg + 1 : user.weightKg - 1);
  const totalToLose = Math.abs(startWeight - user.goalWeightKg);
  const lostSoFar = Math.abs(startWeight - user.weightKg);
  const isLossGoal = user.goalWeightKg < startWeight;
  
  // Progress is clamped between 0 and 100
  let weightJourneyPercent = 0;
  if (totalToLose > 0) {
      // Logic: If losing weight, lostSoFar/totalToLose. If gaining, gainedSoFar/totalToGain.
      weightJourneyPercent = Math.min(Math.max((lostSoFar / totalToLose) * 100, 0), 100);
  }

  const levelInfo = getLevelInfo(gameState.level);
  
  // Calculate Goal Date Dynamically
  const calculateGoalDate = () => {
    const diff = Math.abs(user.weightKg - user.goalWeightKg);
    if (diff <= 0.1) return "Goal Reached!";
    
    const weeksNeeded = diff / 0.5;
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (weeksNeeded * 7));
    
    // If over budget today, visually push the date out (simulated delay)
    if (isOver) {
        targetDate.setDate(targetDate.getDate() + 1); // +1 day delay per bad day
    }
    
    return targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleWeightSubmit = async () => {
    if (tempWeight > 0) {
        await logWeight(tempWeight);
        setWeightInputOpen(false);
        // Only show modal if it was logged successfully today to avoid spamming
        // (Note: logWeight handles daily check, but we show share option anyway for user gratification)
        setShowWeightSuccess(true);
    }
  };

  const handleShareProgress = async () => {
    setIsSharingProgress(true);
    try {
        const blob = await generateProgressCard({
            startWeight: startWeight,
            currentWeight: user.weightKg,
            streak: gameState.currentStreak,
            userName: user.name
        });

        if (blob && navigator.share) {
            const file = new File([blob], 'nutriqs-progress.jpg', { type: 'image/jpeg' });
            await navigator.share({
                title: 'My Progress',
                text: `Making moves on Nutriqs! Down to ${user.weightKg}kg. 🔥 #ViralHealth ${window.location.origin}`,
                files: [file]
            });
            toast.success("Progress Shared!");
        } else if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'nutriqs-progress.jpg';
            a.click();
            toast.success("Image Downloaded!");
        }
    } catch (e) {
        console.error(e);
        toast.error("Share failed");
    } finally {
        setIsSharingProgress(false);
        setShowWeightSuccess(false);
    }
  };

  // Rough protein target estimation (1.6g per kg of lean mass approx, simplified for MVP)
  const proteinTarget = Math.round(user.weightKg * 1.6);

  return (
    <div className="h-full w-full overflow-y-auto no-scrollbar pb-24 bg-nutriqs-alabaster relative">
        {/* Header */}
        <div className="px-6 pt-8 pb-4 flex justify-between items-center bg-white sticky top-0 z-10 shadow-sm/50">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-nutriqs-green rounded-lg flex items-center justify-center text-white font-bold text-xs">
                    Q
                </div>
                <span className="font-bold text-nutriqs-charcoal tracking-tight">Nutriqs</span>
            </div>
            <div className="flex gap-3">
                <button onClick={() => toast.info("No new notifications")} className="relative p-1 hover:bg-gray-100 rounded-full transition-colors">
                    <motion.div
                        animate={{ rotate: [0, -15, 15, -15, 15, 0] }}
                        transition={{ repeat: Infinity, repeatDelay: 5, duration: 0.5 }}
                    >
                        <Bell size={24} className="text-nutriqs-charcoal" />
                    </motion.div>
                </button>
                <button onClick={openChat} className="relative p-1 hover:bg-gray-100 rounded-full transition-colors">
                     <MessageCircle size={24} className="text-nutriqs-charcoal" />
                     <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-nutriqs-coral rounded-full animate-pulse border border-white" />
                </button>
            </div>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Dynamic Timeline Widget (Weight Journey) */}
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden">
                <div className="flex justify-between items-center mb-4 relative z-10">
                     <div>
                        <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Weight Journey</div>
                        <div className="font-bold text-nutriqs-charcoal">
                            {startWeight} <span className="text-gray-300 mx-1">→</span> {user.goalWeightKg} kg
                        </div>
                     </div>
                     <div className="text-right">
                         <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Est. Goal Date</div>
                         <div className={`font-bold transition-colors ${isOver ? 'text-nutriqs-coral' : 'text-nutriqs-green'}`}>
                             {calculateGoalDate()}
                         </div>
                     </div>
                </div>

                {/* The Timeline Bar */}
                <div className="h-4 bg-gray-100 rounded-full relative overflow-hidden">
                    {/* Background pattern for timeline track */}
                    <div className="absolute inset-0 opacity-10" 
                        style={{backgroundImage: 'repeating-linear-gradient(45deg, #ccc 0, #ccc 1px, transparent 0, transparent 50%)', backgroundSize: '10px 10px'}} 
                    />

                    {/* Progress Fill */}
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${weightJourneyPercent}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={`h-full absolute left-0 top-0 rounded-full ${isOver ? 'bg-gradient-to-r from-orange-400 to-red-500' : 'bg-gradient-to-r from-emerald-400 to-emerald-600'}`} 
                    />
                    
                    {/* Elastic Regression Visual (Phase 2/5 Spec) */}
                    {isOver && (
                         <div className="absolute inset-0 z-10 flex items-center">
                             {/* Animate chevron pattern moving backwards to signify regression */}
                             <motion.div 
                                 initial={{ x: 0 }} 
                                 animate={{ x: "-100%" }} 
                                 transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                 className="w-full h-full flex items-center justify-end pr-2 gap-1"
                             >
                                 {[...Array(20)].map((_, i) => (
                                     <ChevronRight key={i} size={12} className="text-white/60 transform rotate-180" strokeWidth={3} />
                                 ))}
                             </motion.div>
                         </div>
                    )}
                </div>
                
                {isOver && (
                    <div className="flex items-center gap-2 mt-3 text-xs text-nutriqs-coral font-bold animate-pulse">
                        <TrendingUp className="transform rotate-180" size={14} />
                        <span>Daily budget exceeded. Timeline regression active.</span>
                    </div>
                )}
            </div>

            {/* HUD Stats */}
            <div className="grid grid-cols-3 gap-3">
                {/* 1. Calories (The Fuel Gauge) */}
                <div className="bg-white p-3 rounded-2xl border border-gray-100 flex flex-col items-center justify-center aspect-square shadow-sm">
                    <div className="relative w-12 h-12 flex items-center justify-center mb-1">
                         <svg className="w-full h-full transform -rotate-90">
                             <circle cx="24" cy="24" r="20" stroke="#f3f4f6" strokeWidth="4" fill="none" />
                             <motion.circle 
                                cx="24" cy="24" r="20" stroke={isOver ? '#E67E22' : '#27AE60'} strokeWidth="4" fill="none" 
                                strokeDasharray="125"
                                strokeDashoffset={125 - (125 * (calorieProgressPercent/100))}
                                strokeLinecap="round"
                             />
                         </svg>
                         <Flame size={16} className={isOver ? 'text-nutriqs-coral' : 'text-nutriqs-green'} />
                    </div>
                    <div className="text-xs font-bold text-gray-400">cals left</div>
                    <div className="font-bold text-nutriqs-charcoal">{Math.max(0, user.dailyCalorieTarget - consumed)}</div>
                </div>
                
                {/* 2. Protein (The Builder) */}
                <div className="bg-white p-3 rounded-2xl border border-gray-100 flex flex-col items-center justify-center aspect-square shadow-sm">
                    <Beef size={24} className="text-blue-500 mb-2" />
                    <div className="text-xs font-bold text-gray-400">protein</div>
                    <div className="font-bold text-nutriqs-charcoal flex items-baseline gap-0.5">
                        {Math.round(proteinConsumed)}<span className="text-xs text-gray-400 font-normal">/{proteinTarget}g</span>
                    </div>
                     <div className="w-8 h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${Math.min((proteinConsumed / proteinTarget) * 100, 100)}%` }} />
                    </div>
                </div>

                {/* 3. Streak (The Chain) */}
                <button 
                    onClick={openStreakModal}
                    className="bg-white p-3 rounded-2xl border border-gray-100 flex flex-col items-center justify-center aspect-square shadow-sm hover:bg-gray-50 active:scale-95 transition-all"
                >
                    <Flame size={24} className="text-nutriqs-coral mb-2" />
                    <div className="text-xs font-bold text-gray-400">streak</div>
                    <div className="font-bold text-nutriqs-charcoal">{gameState.currentStreak} Days</div>
                </button>
            </div>

            {/* Daily Actions (Water & Weight) */}
            <div className="grid grid-cols-2 gap-3">
                {/* Water Tracker */}
                <button 
                    onClick={(e) => logWater(e)}
                    className="bg-blue-50 hover:bg-blue-100 transition-colors p-4 rounded-3xl flex flex-col items-center text-center relative overflow-hidden"
                >
                    <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Hydration</div>
                    <div className="flex gap-1 mb-1">
                        {[...Array(5)].map((_, i) => (
                            <Droplets 
                                key={i} 
                                size={18} 
                                className={i < gameState.dailyWaterCount ? "text-blue-500 fill-blue-500" : "text-blue-200"} 
                            />
                        ))}
                    </div>
                    <div className="text-xs text-blue-400 font-medium">{gameState.dailyWaterCount}/5 (+2 XP)</div>
                </button>

                {/* Weigh In */}
                <div className="bg-white p-4 rounded-3xl border border-gray-100 flex flex-col items-center text-center justify-center relative">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Weigh In</div>
                    
                    {!weightInputOpen ? (
                        <button 
                            onClick={() => setWeightInputOpen(true)}
                            className={`flex items-center gap-2 font-bold text-lg ${gameState.dailyWeightLogged ? 'text-nutriqs-green' : 'text-nutriqs-charcoal'}`}
                        >
                            <Scale size={20} />
                            {user.weightKg} kg
                        </button>
                    ) : (
                        <div className="flex items-center gap-2 animate-in fade-in zoom-in">
                            <input 
                                type="number" 
                                value={tempWeight} 
                                onChange={(e) => setTempWeight(Number(e.target.value))}
                                className="w-16 p-1 bg-gray-100 rounded text-center font-bold text-nutriqs-charcoal"
                                autoFocus
                            />
                            <button onClick={handleWeightSubmit} className="w-8 h-8 bg-nutriqs-green rounded-full text-white flex items-center justify-center">
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    )}
                    <div className="text-[10px] text-gray-400 mt-1">
                        {gameState.dailyWeightLogged ? 'Logged today' : 'Log for +10 XP'}
                    </div>
                </div>
            </div>

            {/* Recent Scans (Drafts) */}
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="font-bold text-lg text-nutriqs-charcoal">Today's Fuel</h2>
                    <button className="text-xs font-bold text-nutriqs-green">View All</button>
                </div>
                
                {!todaysLogs || todaysLogs.length === 0 ? (
                    <div className="w-full py-10 bg-white border-2 border-dashed border-gray-100 rounded-3xl flex flex-col items-center justify-center text-center p-6 shadow-sm">
                        <EmptyStateIllustration />
                        <h3 className="font-bold text-nutriqs-charcoal text-sm">The plate is empty!</h3>
                        <p className="text-xs text-gray-400 mb-0">Snap your first meal to start the engine.</p>
                    </div>
                ) : (
                    <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x pb-4">
                        {todaysLogs.map(log => {
                            const isPending = log.status === 'pending_analysis';
                            return (
                                <div key={log.id} className="min-w-[140px] snap-center">
                                    <div className="w-full aspect-square rounded-2xl overflow-hidden relative shadow-md mb-2 group">
                                        <img src={log.imageUrl} className={`w-full h-full object-cover transition-all ${isPending ? 'grayscale blur-[1px]' : ''}`} alt="log" />
                                        
                                        {/* Badge Overlay */}
                                        <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[10px] text-white font-bold flex items-center gap-1">
                                            {isPending ? (
                                                <>
                                                    <Loader size={10} className="animate-spin" />
                                                    Waiting...
                                                </>
                                            ) : (
                                                `${log.totalCalories} kcal`
                                            )}
                                        </div>

                                        {/* Pending Indicator Center */}
                                        {isPending && (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <div className="bg-white/90 p-2 rounded-full shadow-lg">
                                                    <CloudOff size={20} className="text-gray-400" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-xs font-bold truncate text-nutriqs-charcoal px-1">
                                        {isPending ? "Analyzing..." : log.items[0]?.name}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* LOCKED FEATURE: Weekly Trends (Pro Teaser) */}
            <button 
                onClick={openProModal}
                className="w-full p-5 rounded-3xl bg-white border border-gray-100 shadow-sm relative overflow-hidden text-left group"
            >
                <div className="flex justify-between items-start mb-2 relative z-10">
                    <div>
                        <div className="flex items-center gap-2 text-yellow-500 font-bold text-xs uppercase tracking-wider mb-1">
                            <Lock size={12} /> Pro Feature
                        </div>
                        <h3 className="font-bold text-nutriqs-charcoal">Macro Trends</h3>
                    </div>
                    <div className="bg-gray-100 p-2 rounded-full text-gray-400 group-hover:bg-yellow-50 group-hover:text-yellow-500 transition-colors">
                        <TrendingUp size={20} />
                    </div>
                </div>
                
                {/* Blurred Content */}
                <div className="flex items-end gap-2 h-16 opacity-30 filter blur-sm">
                    <div className="w-1/7 h-[40%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[60%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[30%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[80%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[50%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[70%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                    <div className="w-1/7 h-[90%] bg-nutriqs-green rounded-t-lg flex-1"></div>
                </div>
                
                <div className="absolute inset-0 flex items-center justify-center z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-white/20 backdrop-blur-[1px]">
                     <div className="bg-nutriqs-charcoal text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">
                         Unlock Insights
                     </div>
                </div>
            </button>

            {/* WEIGHT LOG SUCCESS MODAL */}
            <AnimatePresence>
                {showWeightSuccess && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center px-6 pointer-events-none">
                         <div className="absolute inset-0 pointer-events-auto" onClick={() => setShowWeightSuccess(false)} />
                         <motion.div 
                            initial={{ y: 50, opacity: 0, scale: 0.9 }}
                            animate={{ y: 0, opacity: 1, scale: 1 }}
                            exit={{ y: 50, opacity: 0, scale: 0.9 }}
                            className="bg-nutriqs-charcoal text-white w-full max-w-sm rounded-3xl p-6 shadow-2xl pointer-events-auto relative"
                         >
                             <button onClick={() => setShowWeightSuccess(false)} className="absolute top-4 right-4 text-gray-400">
                                 <X size={20} />
                             </button>
                             <div className="text-center">
                                 <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-green-400">
                                     <Scale size={32} />
                                 </div>
                                 <h3 className="font-bold text-xl mb-1">Weight Logged!</h3>
                                 <p className="text-sm text-gray-300 mb-6">You're tracking towards your goal.</p>
                                 
                                 <Button 
                                    fullWidth 
                                    onClick={handleShareProgress}
                                    disabled={isSharingProgress}
                                    className="bg-white text-nutriqs-charcoal hover:bg-gray-100 flex items-center justify-center gap-2"
                                >
                                     {isSharingProgress ? <Loader size={18} className="animate-spin" /> : <Share2 size={18} />}
                                     {isSharingProgress ? "Generating..." : "Share Progress Card"}
                                 </Button>
                             </div>
                         </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div>
    </div>
  );
};
