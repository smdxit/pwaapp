
import React, { useState } from 'react';
import { useUserStore } from '../../shared/store/userStore';
import { Flame, Trophy, Users, ChevronRight, UserPlus, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { motion } from 'framer-motion';
import { toast } from '../../shared/store/toastStore';

export const Community = () => {
  const { gameState, user, addXp, joinCircle, inspireUser, handleInviteReward } = useUserStore();
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'circles'>('leaderboard');
  
  // Simulated Bots for Leaderboard
  const bots = [
    { id: '1', name: 'Sarah_Runs', xp: gameState.hp + 450, level: 3, avatar: '🏃‍♀️' },
    { id: 'me', name: user?.name || 'You', xp: gameState.hp, level: gameState.level, avatar: '👤', isMe: true },
    { id: '2', name: 'Keto_Mike', xp: Math.max(0, gameState.hp - 120), level: 2, avatar: '🥑' },
    { id: '3', name: 'Chef_Jen', xp: Math.max(0, gameState.hp - 350), level: 4, avatar: '👩‍🍳' },
  ].sort((a, b) => b.xp - a.xp);

  // Simulated Circles
  const circles = [
    { id: 'c1', name: 'Keto Beginners', members: '1.2k', hp: '45.2k', desc: 'Low carb support group.' },
    { id: 'c2', name: 'Amsterdam Runners', members: '850', hp: '32.1k', desc: 'Vondelpark meetup every Sunday.' },
    { id: 'c3', name: 'Plant Based Life', members: '3.4k', hp: '120k', desc: 'Recipes and vibes.' },
  ];

  const handleInspire = async (id: string, name: string) => {
    if (gameState.inspiredUserIds.includes(id)) return;

    // Haptic Feedback (Proposal 3.3)
    if (navigator.vibrate) navigator.vibrate(50);
    
    await inspireUser(id);
    toast.success(`You inspired ${name}! +5 XP`);
    await addXp(5);
  };

  const handleJoinCircle = async (circleName: string, id: string) => {
    if (gameState.joinedCircles.includes(id)) return;
    
    // Haptic
    if (navigator.vibrate) navigator.vibrate(100);

    await joinCircle(id);
    await addXp(150); // Big bonus triggers level up
    toast.success(`Joined ${circleName}! +150 XP`);
  };

  const handleInvite = async () => {
    if (navigator.share) {
        try {
            await navigator.share({
                title: 'Join me on Nutriqs!',
                text: 'Check out this AI food scanner. It\'s insane.',
                url: window.location.href
            });
            // Award on native share attempt
            await handleInviteReward();
        } catch (e) {
            // Dismissed or failed
        }
    } else {
        await handleInviteReward();
        toast.info("Invite Link Copied! (Demo)");
    }
  };

  return (
    <div className="h-full w-full bg-nutriqs-alabaster overflow-y-auto no-scrollbar pb-24">
      
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6 rounded-b-[40px] shadow-sm mb-6">
        <h1 className="text-3xl font-bold text-nutriqs-charcoal mb-2">Community</h1>
        <p className="text-gray-500 text-sm mb-6">Compete with friends and find your tribe.</p>
        
        <div className="flex bg-gray-100 p-1 rounded-xl">
            <button 
                onClick={() => setActiveTab('leaderboard')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'leaderboard' ? 'bg-white shadow text-nutriqs-green' : 'text-gray-400'}`}
            >
                Leaderboard
            </button>
            <button 
                onClick={() => setActiveTab('circles')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'circles' ? 'bg-white shadow text-nutriqs-green' : 'text-gray-400'}`}
            >
                Find Circles
            </button>
        </div>
      </div>

      {activeTab === 'leaderboard' ? (
        <div className="px-6 space-y-4">
            
            {/* Invite Card */}
            <div className="bg-gradient-to-r from-nutriqs-charcoal to-black text-white p-5 rounded-3xl flex items-center justify-between shadow-lg">
                <div>
                    <div className="font-bold text-lg">Invite Friends</div>
                    <div className="text-xs opacity-70 mb-2">Unlock Pro Mode for 1 month.</div>
                    <button onClick={handleInvite} className="px-4 py-1.5 bg-white/20 rounded-lg text-xs font-bold backdrop-blur-md">
                        Invite Now
                    </button>
                </div>
                <div className="text-4xl">💌</div>
            </div>

            <div className="flex justify-between items-center mt-6 mb-2">
                <span className="font-bold text-gray-400 text-xs uppercase tracking-wider">Weekly Ranking</span>
                <span className="font-bold text-nutriqs-green text-xs">Ends Sunday</span>
            </div>

            {/* List */}
            {bots.map((bot, index) => (
                <motion.div 
                    key={bot.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-4 rounded-2xl flex items-center gap-4 ${bot.isMe ? 'bg-white border-2 border-nutriqs-green shadow-md' : 'bg-white border border-gray-100'}`}
                >
                    <div className="font-bold text-gray-300 w-4 text-center">{index + 1}</div>
                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-xl">
                        {bot.avatar}
                    </div>
                    <div className="flex-1">
                        <div className="font-bold text-nutriqs-charcoal text-sm">{bot.name}</div>
                        <div className="text-xs text-gray-400 font-medium">{bot.xp} HP</div>
                    </div>
                    {!bot.isMe && (
                        <button 
                            onClick={() => handleInspire(bot.id, bot.name)}
                            disabled={gameState.inspiredUserIds.includes(bot.id)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                                gameState.inspiredUserIds.includes(bot.id) 
                                ? 'bg-nutriqs-coral text-white scale-110 shadow-md cursor-default' 
                                : 'bg-orange-50 text-nutriqs-coral hover:bg-orange-100'
                            }`}
                        >
                            <Flame size={16} className={gameState.inspiredUserIds.includes(bot.id) ? 'fill-white' : ''} />
                        </button>
                    )}
                </motion.div>
            ))}
        </div>
      ) : (
        <div className="px-6 space-y-4">
            <p className="text-sm text-gray-500 mb-4">Join a circle to boost your weekly HP bonus.</p>
            
            {circles.map((circle, i) => (
                <motion.div 
                    key={circle.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm"
                >
                    <div className="flex justify-between items-start mb-2">
                        <div className="bg-green-100 text-nutriqs-green px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                            Verified
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-gray-400">
                            <Users size={12} /> {circle.members}
                        </div>
                    </div>
                    
                    <h3 className="text-lg font-bold text-nutriqs-charcoal">{circle.name}</h3>
                    <p className="text-xs text-gray-500 mb-4">{circle.desc}</p>
                    
                    <div className="flex justify-between items-center">
                        <div>
                            <div className="text-lg font-bold text-nutriqs-charcoal">{circle.hp}</div>
                            <div className="text-[10px] text-gray-400 font-bold uppercase">Total HP</div>
                        </div>
                        
                        {gameState.joinedCircles.includes(circle.id) ? (
                            <button disabled className="px-6 py-2 bg-gray-100 text-gray-400 rounded-xl text-sm font-bold">
                                Joined
                            </button>
                        ) : (
                            <Button size="sm" onClick={() => handleJoinCircle(circle.name, circle.id)}>
                                Join Circle (+150 XP)
                            </Button>
                        )}
                    </div>
                </motion.div>
            ))}

            <div className="mt-8 p-6 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-center opacity-60">
                <Lock size={24} className="mb-2 text-gray-400" />
                <h3 className="font-bold text-nutriqs-charcoal">Create Your Own</h3>
                <p className="text-xs text-gray-500">Unlock Pro to lead a circle.</p>
            </div>
        </div>
      )}
    </div>
  );
};
