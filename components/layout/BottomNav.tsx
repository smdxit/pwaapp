import React from 'react';
import { Home, User, ScanLine, History, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { ViewState } from '../../types';

export const BottomNav = () => {
  const { view, setView } = useUserStore();

  const NavItem = ({ id, icon: Icon, label }: { id: ViewState, icon: any, label: string }) => {
    const isActive = view === id;
    return (
      <button 
        onClick={() => setView(id)}
        className={`flex flex-col items-center justify-center w-16 h-full space-y-1 ${isActive ? 'text-nutriqs-green' : 'text-gray-400'}`}
      >
        <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
        <span className="text-[10px] font-medium">{label}</span>
      </button>
    );
  };

  return (
    <div className="absolute bottom-0 left-0 w-full h-24 pb-6 bg-white/90 backdrop-blur-lg border-t border-gray-100 flex items-center justify-around z-50">
      <NavItem id="dashboard" icon={Home} label="Home" />
      <NavItem id="community" icon={Users} label="Community" />

      {/* Floating Action Button */}
      <div className="relative -top-6">
        <motion.button
          whileTap={{ scale: 0.9 }}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          onClick={() => setView('scanner')}
          className="w-16 h-16 rounded-full bg-nutriqs-coral shadow-lg shadow-nutriqs-coral/40 flex items-center justify-center text-white border-4 border-nutriqs-alabaster"
        >
          <ScanLine size={32} />
        </motion.button>
      </div>

      <NavItem id="history" icon={History} label="History" />
      <NavItem id="profile" icon={User} label="Me" />
    </div>
  );
};
