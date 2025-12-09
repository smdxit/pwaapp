import React, { ReactNode } from 'react';

interface MobileContainerProps {
  children?: ReactNode;
}

export const MobileContainer = ({ children }: MobileContainerProps) => {
  return (
    <div className="min-h-screen w-full flex justify-center items-center bg-zinc-900 relative overflow-hidden">
        {/* Desktop Background Blur Effect */}
        <div className="absolute inset-0 z-0 opacity-20 hidden md:block">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1543362906-acfc16c67564?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center blur-3xl scale-110" />
        </div>

        {/* The Mobile Viewport Container */}
        <div className="w-full h-[100dvh] md:h-[850px] md:w-[428px] md:rounded-[40px] bg-nutriqs-alabaster relative z-10 shadow-2xl overflow-hidden flex flex-col font-sans text-nutriqs-charcoal border-neutral-800 md:border-8">
            {children}
        </div>
    </div>
  );
};