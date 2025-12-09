
import React, { useEffect, useState } from 'react';
import { useUserStore } from '../../shared/store/userStore';
import { ScanResult } from '../../types';
import { db } from '../../shared/db';
import { Settings, Lock, X, Share2, Loader, Cloud, Trash2, Database, Target, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { toast } from '../../shared/store/toastStore';
import { generateShareCard } from '../../shared/lib/shareCardGenerator';
import { getLevelInfo } from '../../shared/lib/levelUtils';

export const Profile = () => {
  const { user, gameState, openSyncModal, deleteScan, openPrivacy, handleInviteReward } = useUserStore();
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    const load = async () => {
        if (!user) return;
        const data = await db.scans.where('userId').equals(user.id).reverse().toArray();
        setHistory(data);
    };
    load();
  }, [user, selectedScan]); // Reload when selectedScan closes (in case of delete)

  const handleShare = async () => {
    if (!selectedScan || !user) return;
    
    setIsSharing(true);
    try {
        const item = selectedScan.items[0];
        const blob = await generateShareCard({
            imageSrc: selectedScan.imageUrl,
            foodName: item.name,
            totalCalories: selectedScan.totalCalories,
            macros: item.macros,
            novaScore: item.novaScore,
            userName: user.name
        });

        if (blob && navigator.share) {
            const file = new File([blob], 'nutriqs-throwback.jpg', { type: 'image/jpeg' });
            await navigator.share({
                title: 'My Nutriqs Scan',
                text: `Throwback: ${selectedScan.totalCalories}kcal on Nutriqs! #ViralHealth ${window.location.origin}`,
                files: [file]
            });
            toast.success("Shared successfully!");
        } else if (blob) {
            // Fallback download
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'nutriqs-throwback.jpg';
            a.click();
            toast.success("Image Downloaded!");
        }
    } catch (e) {
        console.error("Share failed", e);
        toast.error("Sharing failed.");
    } finally {
        setIsSharing(false);
    }
  };

  const handleDelete = async () => {
      if (selectedScan && selectedScan.id) {
          if (confirm("Are you sure you want to delete this scan?")) {
              await deleteScan(selectedScan.id);
              setSelectedScan(null);
          }
      }
  };

  const handleInvite = async () => {
    if (navigator.share) {
        try {
            await navigator.share({
                title: 'Join me on Nutriqs!',
                text: 'Check out this AI food scanner. It\'s insane.',
                url: window.location.href
            });
            await handleInviteReward();
        } catch (e) {
            // Dismissed
        }
    } else {
        await handleInviteReward();
        toast.info("Invite Link Copied! (Demo)");
    }
  };

  if (!user) return null;

  const levelInfo = getLevelInfo(gameState.level);
  
  // XP Calculation based on Demo Curve (200 XP per level)
  const XP_PER_LEVEL = 200;
  const xpForNextLevel = gameState.level * XP_PER_LEVEL;
  const xpInCurrentLevel = gameState.xp % XP_PER_LEVEL;
  const progressPercent = (xpInCurrentLevel / XP_PER_LEVEL) * 100;

  return (
    <div className="h-full w-full bg-white overflow-y-auto no-scrollbar pb-24">
        {/* Header Image */}
        <div className="h-40 bg-gradient-to-br from-green-100 to-emerald-50 relative">
            <button 
                onClick={openSyncModal}
                className="absolute top-6 right-6 p-2 bg-white/50 backdrop-blur rounded-full hover:bg-white transition-colors"
            >
                <Settings size={20} className="text-nutriqs-charcoal" />
            </button>
        </div>

        {/* Profile Info */}
        <div className="px-6 -mt-12 relative z-10 mb-8">
            <div className="flex justify-between items-end mb-4">
                <div className={`w-24 h-24 rounded-full border-4 shadow-lg flex items-center justify-center text-4xl overflow-hidden ${levelInfo.border} ${levelInfo.bg}`}>
                    {levelInfo.icon}
                </div>
                <button 
                    onClick={openSyncModal}
                    className="h-10 px-4 bg-nutriqs-charcoal text-white text-xs font-bold rounded-full mb-2 shadow-lg hover:bg-black transition-colors"
                >
                    Sync Data (Soon)
                </button>
            </div>
            
            <h1 className="text-2xl font-bold text-nutriqs-charcoal">{user.name}</h1>
            
            {/* Level & XP Bar */}
            <div className="mt-2 mb-4">
                <div className="flex justify-between items-center text-xs font-bold mb-1">
                    <span className={levelInfo.color}>{levelInfo.title} (Lvl {gameState.level})</span>
                    <span className="text-gray-400">{gameState.xp} / {xpForNextLevel} XP</span>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div 
                        className={`h-full ${levelInfo.bg.replace('bg-', 'bg-gradient-to-r from-')}-400 to-${levelInfo.color.replace('text-', '')}`} 
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
            </div>

            {/* Daily Target Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 border border-gray-100">
                <Target size={14} className="text-nutriqs-green" />
                Daily Target: <span className="font-bold text-nutriqs-charcoal">{user.dailyCalorieTarget} kcal</span>
            </div>
        </div>

        {/* Stats Row */}
        <div className="flex border-b border-gray-100 pb-6 mb-6">
            <div className="flex-1 text-center border-r border-gray-100">
                <div className="text-lg font-bold text-nutriqs-charcoal">{history.length}</div>
                <div className="text-xs text-gray-400 font-bold uppercase">Scans</div>
            </div>
            <div className="flex-1 text-center border-r border-gray-100">
                <div className="text-lg font-bold text-nutriqs-charcoal">{gameState.currentStreak}</div>
                <div className="text-xs text-gray-400 font-bold uppercase">Streak</div>
            </div>
            <div className="flex-1 text-center">
                <div className="text-lg font-bold text-nutriqs-charcoal">{user.weightKg}</div>
                <div className="text-xs text-gray-400 font-bold uppercase">Weight</div>
            </div>
        </div>

        {/* Invite Card (Inserted into Feed) */}
        <div className="mx-6 mb-6 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-4 text-white flex justify-between items-center shadow-lg shadow-indigo-200">
            <div>
                <div className="font-bold text-sm">Friends make it easier</div>
                <div className="text-xs text-indigo-100 opacity-90 mb-2">Invite 3 friends to unlock badges.</div>
                <button onClick={handleInvite} className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-bold backdrop-blur-md transition-colors">
                    Invite Friends
                </button>
            </div>
            <div className="text-3xl">🤝</div>
        </div>

        {/* Gallery Grid */}
        <div className="px-1">
             <div className="grid grid-cols-3 gap-0.5">
                {history.map((scan) => (
                    <button 
                        key={scan.id} 
                        onClick={() => setSelectedScan(scan)}
                        className="aspect-square bg-gray-100 relative w-full h-full"
                    >
                        <img src={scan.imageUrl} className="w-full h-full object-cover" alt="scan" />
                        {scan.status === 'saved' && (
                             <div className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full shadow-sm" />
                        )}
                        {scan.status === 'pending_analysis' && (
                             <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                 <Cloud size={16} className="text-white opacity-80" />
                             </div>
                        )}
                    </button>
                ))}
                {/* Empty placeholders to fill grid look */}
                {[...Array(Math.max(0, 9 - history.length))].map((_, i) => (
                     <div key={i} className="aspect-square bg-gray-50 flex items-center justify-center">
                         <div className="w-2 h-2 bg-gray-200 rounded-full" />
                     </div>
                ))}
             </div>
        </div>

        {/* Scan Details Modal (Retrospective Sharing) */}
        <AnimatePresence>
            {selectedScan && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setSelectedScan(null)}
                    />
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                        className="relative bg-white w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl z-10"
                    >
                        <div className="relative aspect-square">
                            <img src={selectedScan.imageUrl} className="w-full h-full object-cover" alt="Detail" />
                            <button 
                                onClick={() => setSelectedScan(null)}
                                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md z-20"
                            >
                                <X size={20} />
                            </button>
                             <button 
                                onClick={handleDelete}
                                className="absolute top-4 left-4 p-2 bg-red-500/80 text-white rounded-full backdrop-blur-md z-20"
                            >
                                <Trash2 size={20} />
                            </button>
                            <div className="absolute bottom-4 left-4">
                                <span className={`px-3 py-1 rounded-lg text-xs font-bold text-white shadow-sm ${selectedScan.items[0]?.novaScore > 3 ? 'bg-nutriqs-coral' : 'bg-nutriqs-green'}`}>
                                    NOVA {selectedScan.items[0]?.novaScore}
                                </span>
                            </div>
                        </div>
                        
                        <div className="p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-xl text-nutriqs-charcoal">{selectedScan.items[0]?.name || "Unidentified"}</h3>
                                    <p className="text-gray-500 text-sm">{selectedScan.totalCalories} kcal</p>
                                </div>
                                <div className="text-right text-xs text-gray-400">
                                    <div>{new Date(selectedScan.createdAt).toLocaleDateString()}</div>
                                    {selectedScan.items[0]?.sourceDb && (
                                        <div className="flex items-center gap-1 mt-1 justify-end text-nutriqs-green">
                                            <Database size={10} /> {selectedScan.items[0].sourceDb}
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <div className="flex gap-2 mb-6">
                                <div className="flex-1 bg-gray-50 p-2 rounded-xl text-center">
                                    <div className="font-bold text-nutriqs-charcoal">{selectedScan.items[0]?.macros.protein}g</div>
                                    <div className="text-[10px] text-gray-400 uppercase">Prot</div>
                                </div>
                                <div className="flex-1 bg-gray-50 p-2 rounded-xl text-center">
                                    <div className="font-bold text-nutriqs-charcoal">{selectedScan.items[0]?.macros.carbs}g</div>
                                    <div className="text-[10px] text-gray-400 uppercase">Carb</div>
                                </div>
                                <div className="flex-1 bg-gray-50 p-2 rounded-xl text-center">
                                    <div className="font-bold text-nutriqs-charcoal">{selectedScan.items[0]?.macros.fat}g</div>
                                    <div className="text-[10px] text-gray-400 uppercase">Fat</div>
                                </div>
                            </div>

                            <Button 
                                fullWidth 
                                onClick={handleShare} 
                                disabled={isSharing || selectedScan.status === 'pending_analysis'}
                                className="flex items-center justify-center gap-2"
                            >
                                {isSharing ? <Loader size={18} className="animate-spin" /> : <Share2 size={18} />}
                                {isSharing ? "Creating..." : "Share This Memory"}
                            </Button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Locked Pro Section */}
        <div className="m-6 p-6 rounded-3xl bg-gray-900 text-white relative overflow-hidden">
             <div className="relative z-10">
                 <div className="flex items-center gap-2 mb-2 text-yellow-400 font-bold text-sm">
                     <Lock size={14} /> PRO FEATURE
                 </div>
                 <h3 className="text-lg font-bold mb-1">Weekly Analysis</h3>
                 <p className="text-xs text-gray-400 mb-4">See your macro trends and micronutrient breakdown.</p>
                 <button className="w-full py-3 bg-white/10 rounded-xl text-sm font-bold backdrop-blur-md">Join Waitlist</button>
             </div>
             {/* Abstract background */}
             <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-3xl opacity-20 -mr-10 -mt-10" />
        </div>

        {/* Footer */}
        <div className="text-center py-6 text-xs text-gray-300">
            <p className="mb-2">Nutriqs PWA v1.0.0 (Platinum)</p>
            <div className="flex justify-center gap-4">
                <button onClick={openPrivacy} className="hover:text-gray-500">Privacy Policy</button>
                <span>•</span>
                <a href="#" className="hover:text-gray-500">Terms</a>
            </div>
        </div>
    </div>
  );
};
