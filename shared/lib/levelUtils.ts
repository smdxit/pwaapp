
export const getLevelInfo = (level: number) => {
    if (level >= 5) return { icon: '🌳', title: 'Wellspring', color: 'text-yellow-500', bg: 'bg-yellow-50', border: 'border-yellow-400' };
    if (level === 4) return { icon: '🎖️', title: 'Maestro', color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-300' };
    if (level === 3) return { icon: '🌾', title: 'Harvester', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-300' };
    if (level === 2) return { icon: '🌿', title: 'Cultivator', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-300' };
    return { icon: '🌱', title: 'Sprout', color: 'text-nutriqs-green', bg: 'bg-green-50', border: 'border-green-200' };
};
