
import React, { useEffect } from 'react';
import { MobileContainer } from './components/layout/MobileContainer';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { Dashboard } from './features/dashboard/Dashboard';
import { Scanner } from './features/scanner/Scanner';
import { Profile } from './features/profile/Profile';
import { Community } from './features/community/Community';
import { BottomNav } from './components/layout/BottomNav';
import { useUserStore } from './shared/store/userStore';
import { initDB } from './shared/db';
import { AnimatePresence, motion } from 'framer-motion';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { syncManager } from './shared/lib/syncManager';
import { ToastContainer } from './components/ui/ToastContainer';
import { LevelUpModal } from './components/gamification/LevelUpModal';
import { InAppBrowserDetector } from './components/layout/InAppBrowserDetector';
import { ChatOverlay } from './features/chat/ChatOverlay';
import { SyncModal } from './components/ui/SyncModal';
import { SplashScreen } from './components/ui/SplashScreen';
import { ProModal } from './components/ui/ProModal';
import { InstallPrompt } from './components/layout/InstallPrompt';
import { StreakModal } from './components/ui/StreakModal';
import { FloatingParticles } from './components/ui/FloatingParticles';
import { PrivacyModal } from './components/ui/PrivacyModal';

const AppContent = () => {
  const { view, initializeUser, isLoading } = useUserStore();

  useEffect(() => {
    initDB();
    initializeUser();
    // Initialize Offline Queue Processing
    syncManager.processQueue();
  }, []);

  const renderView = () => {
    switch (view) {
      case 'onboarding': return <OnboardingFlow />;
      case 'dashboard': return <Dashboard />;
      case 'scanner': return <Scanner />;
      case 'profile': return <Profile />;
      case 'community': return <Community />;
      case 'history': return <div className="h-full flex items-center justify-center text-gray-400">History Feed (Coming Soon)</div>;
      default: return <Dashboard />;
    }
  };

  const showNav = view !== 'onboarding' && view !== 'scanner';

  return (
    <>
        <ToastContainer />
        <LevelUpModal />
        <SyncModal />
        <ProModal />
        <StreakModal />
        <PrivacyModal />
        <ChatOverlay />
        <InstallPrompt />
        <InAppBrowserDetector />
        <FloatingParticles />
        
        {/* The Visionary Splash Screen */}
        <AnimatePresence>
            {isLoading && <SplashScreen key="splash" />}
        </AnimatePresence>
        
        {/* Main App Transition */}
        {!isLoading && (
            <AnimatePresence mode="wait">
                <motion.div 
                    key={view}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="h-full w-full"
                >
                    {renderView()}
                </motion.div>
            </AnimatePresence>
        )}
        
        {showNav && !isLoading && <BottomNav />}
    </>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
        <MobileContainer>
            <AppContent />
        </MobileContainer>
    </ErrorBoundary>
  );
};

export default App;
