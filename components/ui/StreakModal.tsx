
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { db } from '../../shared/db';
import { X, Flame, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from './Button';

export const StreakModal = () => {
    const { isStreakModalOpen, closeStreakModal, gameState } = useUserStore();
    const [activeDates, setActiveDates] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (isStreakModalOpen) {
            const loadDates = async () => {
                const scans = await db.scans.toArray();
                const dates = new Set(
                    scans.map(s => new Date(s.createdAt).toISOString().split('T')[0])
                );
                setActiveDates(dates);
            };
            loadDates();
        }
    }, [isStreakModalOpen]);

    if (!isStreakModalOpen) return null;

    // Generate Calendar Days (Simple current month view for MVP)
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const monthName = today.toLocaleString('default', { month: 'long' });

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={closeStreakModal}
            />
            
            <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 30 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative bg-white w-full max-w-sm rounded-[36px] overflow-hidden shadow-2xl p-6"
            >
                <button onClick={closeStreakModal} className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                    <X size={20} />
                </button>

                <div className="flex flex-col items-center text-center mb-6">
                    <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4 text-nutriqs-coral">
                        <Flame size={32} fill="currentColor" />
                    </div>
                    <h2 className="text-2xl font-bold text-nutriqs-charcoal">{gameState.currentStreak} Day Streak!</h2>
                    <p className="text-gray-500 text-sm">You're on fire. Keep logging daily.</p>
                </div>

                {/* Calendar Grid */}
                <div className="bg-gray-50 p-4 rounded-2xl mb-6">
                    <div className="flex items-center gap-2 mb-4 font-bold text-nutriqs-charcoal">
                        <CalendarIcon size={16} />
                        {monthName}
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                        {['S','M','T','W','T','F','S'].map((d,i) => (
                            <div key={i} className="text-[10px] font-bold text-gray-400 text-center">{d}</div>
                        ))}
                        {daysArray.map(day => {
                            const dateStr = new Date(today.getFullYear(), today.getMonth(), day).toISOString().split('T')[0];
                            const isActive = activeDates.has(dateStr);
                            const isToday = day === today.getDate();
                            
                            return (
                                <div 
                                    key={day} 
                                    className={`aspect-square rounded-lg flex items-center justify-center text-xs font-bold
                                        ${isActive ? 'bg-nutriqs-coral text-white shadow-sm' : 'bg-white text-gray-300'}
                                        ${isToday ? 'ring-2 ring-nutriqs-charcoal' : ''}
                                    `}
                                >
                                    {day}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <Button fullWidth onClick={closeStreakModal} className="bg-nutriqs-charcoal">
                    Keep It Going
                </Button>
            </motion.div>
        </div>
    );
};
