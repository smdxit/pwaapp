
import React from 'react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { Button } from './Button';
import { X, Check, Lock, Star, Zap, Crown } from 'lucide-react';
import { toast } from '../../shared/store/toastStore';
import { analytics } from '../../shared/lib/analytics';

export const ProModal = () => {
    const { isProModalOpen, closeProModal } = useUserStore();

    if (!isProModalOpen) return null;

    const handleJoinWaitlist = () => {
        analytics.track('feature_clicked', { feature: 'pro_waitlist' });
        toast.success("Added to priority access list!");
        closeProModal();
    };

    const FeatureRow = ({ text, pro = false }: { text: string, pro?: boolean }) => (
        <div className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${pro ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-nutriqs-green'}`}>
                <Check size={12} strokeWidth={3} />
            </div>
            <span className="text-sm text-nutriqs-charcoal flex-1">{text}</span>
            {pro && <Crown size={14} className="text-yellow-500" />}
        </div>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={closeProModal}
            />
            
            <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 30 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative bg-white w-full max-w-sm rounded-[36px] overflow-hidden shadow-2xl"
            >
                {/* Header Graphic */}
                <div className="h-32 bg-nutriqs-charcoal relative overflow-hidden flex items-center justify-center">
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black" />
                    <div className="relative z-10 text-center">
                        <div className="w-12 h-12 bg-gradient-to-tr from-yellow-300 to-yellow-500 rounded-2xl mx-auto mb-2 flex items-center justify-center shadow-lg shadow-yellow-500/30">
                            <Crown className="text-white" size={24} />
                        </div>
                        <h2 className="text-white font-bold text-lg tracking-wide">Nutriqs PRO</h2>
                    </div>
                    <button onClick={closeProModal} className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6">
                    <div className="text-center mb-6">
                        <p className="text-gray-500 text-sm">Upgrade your health stack.</p>
                        <div className="text-3xl font-bold text-nutriqs-charcoal mt-1">
                            $25<span className="text-sm text-gray-400 font-normal">/mo</span>
                        </div>
                    </div>

                    <div className="space-y-1 mb-8">
                        <FeatureRow text="Unlimited AI Food Scans" />
                        <FeatureRow text="Cloud Sync & Backup" />
                        <FeatureRow text="Weekly Macro Trends" pro />
                        <FeatureRow text="Micronutrient Breakdown" pro />
                        <FeatureRow text="Create Public Circles" pro />
                        <FeatureRow text="Priority Support from Cindy" pro />
                    </div>

                    <Button fullWidth onClick={handleJoinWaitlist} className="bg-nutriqs-charcoal h-14 text-base shadow-xl">
                        Join Pro Waitlist
                    </Button>
                    <p className="text-[10px] text-center text-gray-400 mt-4">
                        No payment required today. You'll be notified when spots open.
                    </p>
                </div>
            </motion.div>
        </div>
    );
};
