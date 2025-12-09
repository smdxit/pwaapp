
import React from 'react';
import { motion } from 'framer-motion';

export const SplashScreen = () => {
  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-nutriqs-alabaster"
    >
      <div className="flex flex-col items-center">
        {/* Animated Logo */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative w-24 h-24 mb-8"
        >
          <motion.div 
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="w-full h-full bg-nutriqs-green rounded-3xl flex items-center justify-center shadow-xl shadow-green-200"
          >
             <span className="text-white text-5xl font-bold">Q</span>
          </motion.div>
        </motion.div>

        {/* Brand Name */}
        <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-4xl font-bold text-nutriqs-charcoal tracking-tight mb-6"
        >
            Nutriqs
        </motion.h1>

        {/* The Frictionless Promise */}
        <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-gray-500 font-medium text-sm tracking-wide"
        >
            No Account Needed. Your Journey Starts Now.
        </motion.p>
      </div>

      {/* Loading Indicator */}
      <div className="absolute bottom-12 w-full flex justify-center">
         <motion.div 
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="w-6 h-6 border-2 border-gray-200 border-t-nutriqs-green rounded-full"
         />
      </div>
    </motion.div>
  );
};
