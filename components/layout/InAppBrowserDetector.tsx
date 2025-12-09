import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';

export const InAppBrowserDetector = () => {
    const [isInApp, setIsInApp] = useState(false);

    useEffect(() => {
        const ua = navigator.userAgent || navigator.vendor;
        // Simple regex to detect Instagram, FB, LinkedIn, etc.
        const isInstagram = ua.indexOf('Instagram') > -1;
        const isFB = ua.indexOf('FBAN') > -1 || ua.indexOf('FBAV') > -1;
        const isLinkedIn = ua.indexOf('LinkedIn') > -1;
        
        if (isInstagram || isFB || isLinkedIn) {
            setIsInApp(true);
        }
    }, []);

    if (!isInApp) return null;

    return (
        <div className="fixed top-0 left-0 w-full bg-nutriqs-coral text-white z-[60] px-4 py-3 flex items-center justify-between shadow-md">
            <div className="text-xs font-bold flex-1 pr-2">
                For the best experience (and to save your data), open in your system browser.
            </div>
            <div className="flex gap-2">
                <Button size="sm" variant="secondary" className="bg-white/20 text-white border-0 h-8 text-[10px]" onClick={() => setIsInApp(false)}>
                    Dismiss
                </Button>
            </div>
        </div>
    );
};
