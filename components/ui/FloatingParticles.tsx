
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';

export const FloatingParticles = () => {
    const { particles } = useUserStore();

    return (
        <div className="fixed inset-0 pointer-events-none z-[150] overflow-hidden">
            <AnimatePresence>
                {particles.map(particle => (
                    <motion.div
                        key={particle.id}
                        initial={{ opacity: 0, y: particle.y, x: particle.x, scale: 0.5 }}
                        animate={{ 
                            opacity: [0, 1, 1, 0], 
                            y: particle.y - 100, 
                            scale: 1 
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="absolute font-bold text-lg drop-shadow-md whitespace-nowrap"
                        style={{ color: particle.color }}
                    >
                        {particle.text}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};
