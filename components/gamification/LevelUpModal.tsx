
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { Button } from '../ui/Button';
import { Share2, X, Loader } from 'lucide-react';
import { generateLevelUpCard } from '../../shared/lib/shareCardGenerator';
import { toast } from '../../shared/store/toastStore';

// Declare canvas-confetti global type
declare global {
    interface Window {
        confetti: any;
    }
}

export const LevelUpModal = () => {
    const { levelUpModalOpen, closeLevelUpModal, gameState, user } = useUserStore();
    const [isSharing, setIsSharing] = useState(false);

    useEffect(() => {
        if (levelUpModalOpen) {
            // Haptic Feedback (Proposal 3.3)
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

            if (window.confetti) {
                // Trigger confetti
                const duration = 3000;
                const end = Date.now() + duration;

                const frame = () => {
                    window.confetti({
                        particleCount: 2,
                        angle: 60,
                        spread: 55,
                        origin: { x: 0 },
                        colors: ['#27AE60', '#E67E22', '#FFFFFF']
                    });
                    window.confetti({
                        particleCount: 2,
                        angle: 120,
                        spread: 55,
                        origin: { x: 1 },
                        colors: ['#27AE60', '#E67E22', '#FFFFFF']
                    });

                    if (Date.now() < end) {
                        requestAnimationFrame(frame);
                    }
                };
                frame();
            }
        }
    }, [levelUpModalOpen]);

    const handleShare = async () => {
        if (!user) return;
        setIsSharing(true);
        try {
            const blob = await generateLevelUpCard({
                level: gameState.level,
                xp: gameState.xp,
                userName: user.name
            });

            if (blob && navigator.share) {
                const file = new File([blob], 'nutriqs-levelup.jpg', { type: 'image/jpeg' });
                await navigator.share({
                    title: 'Level Up on Nutriqs!',
                    text: `I just reached Level ${gameState.level} on Nutriqs! 🌿 #ViralHealth ${window.location.origin}`,
                    files: [file]
                });
                toast.success("Achievement Shared!");
            } else if (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'nutriqs-levelup.jpg';
                a.click();
                toast.success("Image Downloaded!");
            }
        } catch (e) {
            console.error(e);
            toast.error("Could not share.");
        } finally {
            setIsSharing(false);
        }
    };

    if (!levelUpModalOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
                onClick={closeLevelUpModal}
            />
            
            <motion.div 
                initial={{ scale: 0.5, opacity: 0, y: 50 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="relative bg-white w-full max-w-sm rounded-[40px] p-8 text-center shadow-2xl overflow-hidden"
            >
                {/* Background Rays */}
                <div className="absolute inset-0 animate-[spin_10s_linear_infinite] opacity-10 pointer-events-none">
                    <div className="w-full h-full bg-[conic-gradient(from_0deg,transparent_0deg,transparent_20deg,#27AE60_30deg,transparent_40deg,transparent_360deg)]" />
                </div>

                <div className="relative z-10">
                    <div className="text-nutriqs-coral font-bold tracking-widest uppercase mb-2">Level Up!</div>
                    
                    <motion.div 
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
                        className="w-32 h-32 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full mx-auto mb-6 flex items-center justify-center border-4 border-white shadow-xl text-6xl"
                    >
                        🌿
                    </motion.div>
                    
                    <h2 className="text-3xl font-bold text-nutriqs-charcoal mb-2">Level {gameState.level}</h2>
                    <p className="text-gray-500 mb-8">You are now a <span className="text-nutriqs-green font-bold">Cultivator</span>! Keep scanning to grow.</p>
                    
                    <div className="space-y-3">
                        <Button fullWidth onClick={closeLevelUpModal} className="bg-nutriqs-charcoal hover:bg-black">
                            Awesome!
                        </Button>
                        <Button 
                            fullWidth 
                            variant="ghost" 
                            onClick={handleShare} 
                            disabled={isSharing}
                            className="flex gap-2 items-center justify-center text-sm"
                        >
                            {isSharing ? <Loader size={16} className="animate-spin" /> : <Share2 size={16} />}
                            {isSharing ? "Generating..." : "Share Achievement"}
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
