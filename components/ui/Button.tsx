import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  className, 
  variant = 'primary', 
  size = 'md', 
  fullWidth = false,
  children, 
  ...props 
}) => {
  
  const variants = {
    primary: 'bg-nutriqs-green text-white shadow-lg shadow-nutriqs-green/30 hover:bg-green-600',
    secondary: 'bg-nutriqs-charcoal text-white hover:bg-gray-700',
    ghost: 'bg-transparent text-nutriqs-charcoal border border-nutriqs-charcoal/20 hover:bg-nutriqs-charcoal/5',
    danger: 'bg-nutriqs-coral text-white hover:bg-orange-600'
  };

  const sizes = {
    sm: 'h-8 px-4 text-xs',
    md: 'h-12 px-6 text-sm font-semibold rounded-2xl',
    lg: 'h-14 px-8 text-base font-bold rounded-2xl',
    icon: 'h-12 w-12 rounded-full flex items-center justify-center p-0'
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
};