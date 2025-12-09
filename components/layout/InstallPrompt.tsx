
import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { analytics } from '../../shared/lib/analytics';
import { useUserStore } from '../../shared/store/userStore';

export const InstallPrompt = () => {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const { isInstallPromptOpen, closeInstallPrompt } = useUserStore();

    useEffect(() => {
        const handler = (e: Event) => {
            // Prevent Chrome 67 and earlier from automatically showing the prompt
            e.preventDefault();
            // Stash the event so it can be triggered later.
            setDeferredPrompt(e);
            console.log("PWA Install Prompt intercepted");
        };

        window.addEventListener('beforeinstallprompt', handler);

        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        
        // Show the install prompt
        deferredPrompt.prompt();
        
        // Wait for the user to respond to the prompt
        const { outcome } = await deferredPrompt.userChoice;
        
        analytics.track('feature_clicked', { feature: 'pwa_install', outcome });
        
        setDeferredPrompt(null);
        closeInstallPrompt();
    };

    // Only show if we have the prompt capability AND the app logic requested it
    const show = deferredPrompt && isInstallPromptOpen;

    return (
        <AnimatePresence>
            {show && (
                <motion.div 
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    className="fixed bottom-24 left-4 right-4 z-50"
                >
                    <div className="bg-nutriqs-charcoal text-white p-4 rounded-2xl shadow-xl flex items-center justify-between">
                        <div className="flex-1 pr-4">
                            <div className="text-sm font-bold mb-1">Install App</div>
                            <div className="text-xs text-gray-300">Add to Home Screen to keep your streak alive! 🔥</div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={closeInstallPrompt}
                                className="p-2 bg-white/10 rounded-full hover:bg-white/20"
                            >
                                <X size={16} />
                            </button>
                            <Button size="sm" onClick={handleInstall} className="bg-nutriqs-green text-white border-0 h-9 px-3">
                                <Download size={16} className="mr-1" /> Install
                            </Button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
