import React from 'react';
import { useToastStore } from '../../shared/store/toastStore';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();

  const icons = {
    success: <CheckCircle size={20} className="text-nutriqs-green" />,
    error: <AlertCircle size={20} className="text-red-500" />,
    warning: <AlertCircle size={20} className="text-nutriqs-coral" />,
    info: <Info size={20} className="text-blue-500" />,
  };

  return (
    <div className="fixed top-4 left-0 w-full z-[100] flex flex-col items-center pointer-events-none px-4 space-y-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="pointer-events-auto bg-white/95 backdrop-blur-md shadow-lg border border-gray-100 rounded-2xl px-4 py-3 min-w-[300px] max-w-md flex items-center gap-3"
          >
            {icons[t.type]}
            <p className="flex-1 text-sm font-medium text-nutriqs-charcoal">{t.message}</p>
            <button 
              onClick={() => removeToast(t.id)}
              className="p-1 hover:bg-gray-100 rounded-full text-gray-400"
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};