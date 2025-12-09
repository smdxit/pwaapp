
import React from 'react';

export const CindyAvatar = ({ size = 40, className = "" }: { size?: number, className?: string }) => {
    return (
        <svg 
            width={size} 
            height={size} 
            viewBox="0 0 100 100" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <circle cx="50" cy="50" r="50" fill="#E0E7FF" />
            
            {/* Messy Bun */}
            <circle cx="50" cy="30" r="15" fill="#5D4037" />
            <circle cx="40" cy="35" r="12" fill="#5D4037" />
            <circle cx="60" cy="35" r="12" fill="#5D4037" />
            
            {/* Face */}
            <circle cx="50" cy="60" r="25" fill="#FFCCBC" />
            
            {/* Glasses */}
            <circle cx="42" cy="58" r="8" stroke="#333" strokeWidth="2" fill="rgba(255,255,255,0.3)" />
            <circle cx="58" cy="58" r="8" stroke="#333" strokeWidth="2" fill="rgba(255,255,255,0.3)" />
            <path d="M50 58H50" stroke="#333" strokeWidth="2" />
            
            {/* Smile */}
            <path d="M45 70 Q50 75 55 70" stroke="#333" strokeWidth="2" strokeLinecap="round" />
            
            {/* Sparkles */}
            <path d="M80 20L82 25L87 27L82 29L80 34L78 29L73 27L78 25Z" fill="#FFD700" />
        </svg>
    );
};
