
import React from 'react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { Button } from './Button';
import { Cloud, X } from 'lucide-react';
import { toast } from '../../shared/store/toastStore';
import { analytics } from '../../shared/lib/analytics';

export const SyncModal = () => {
    const { isSyncModalOpen, closeSyncModal } = useUserStore();

    if (!isSyncModalOpen) return null;

    const handleNotify = () => {
        analytics.track('feature_clicked', { feature: 'sync_waitlist' });
        toast.success("You're on the list! We'll notify you.");
        closeSyncModal();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={closeSyncModal}
            />
            
            <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative bg-white w-full max-w-sm rounded-[32px] p-6 shadow-2xl overflow-hidden"
            >
                <button onClick={closeSyncModal} className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                    <X size={20} />
                </button>

                <div className="flex flex-col items-center text-center mt-4">
                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6 text-blue-500">
                        <Cloud size={40} />
                    </div>
                    
                    <h2 className="text-2xl font-bold text-nutriqs-charcoal mb-3">Sync Coming Soon</h2>
                    
                    <p className="text-gray-500 text-sm mb-8 leading-relaxed">
                        Currently, all your data lives securely on this device 
                        <span className="inline-block px-2 py-0.5 mx-1 bg-gray-100 rounded text-xs font-bold text-gray-600">Offline Mode</span>.
                        <br/><br/>
                        Soon, you'll be able to create an account to sync your history across your phone, tablet, and desktop.
                    </p>
                    
                    <Button fullWidth onClick={handleNotify} className="bg-nutriqs-charcoal">
                        Notify Me When Ready
                    </Button>
                </div>
            </motion.div>
        </div>
    );
};
