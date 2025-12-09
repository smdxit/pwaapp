
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, Sparkles, MessageCircle, BookOpen, CheckCircle } from 'lucide-react';
import { useUserStore } from '../../shared/store/userStore';
import { db } from '../../shared/db';
import { chatWithCindy, ChatContext } from '../../services/geminiService';
import { analytics } from '../../shared/lib/analytics';
import { CindyAvatar } from '../../components/ui/CindyAvatar';

interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export const ChatOverlay = () => {
    const { isChatOpen, closeChat } = useUserStore();
    const [activeTab, setActiveTab] = useState<'chat' | 'qa'>('chat');
    const [messages, setMessages] = useState<Message[]>([
        { id: 'init', role: 'model', text: "Hi! I'm Cindy. I can help you understand your food or reach your goals. What's on your mind?" }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [contextScan, setContextScan] = useState<ChatContext | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load context on open
    useEffect(() => {
        if (isChatOpen) {
            const loadContext = async () => {
                const lastScan = await db.scans.orderBy('createdAt').last();
                if (lastScan) {
                    setContextScan(lastScan);
                }
            };
            loadContext();
        }
    }, [isChatOpen]);

    // Auto-scroll
    useEffect(() => {
        if (activeTab === 'chat') {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, activeTab]);

    const handleSend = async (text: string = input) => {
        if (!text.trim()) return;

        const userMsg: Message = { id: Date.now().toString(), role: 'user', text };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        analytics.track('feature_clicked', { feature: 'ask_cindy', length: text.length });

        try {
            // Context passed securely with type safety
            const responseText = await chatWithCindy(text, contextScan || undefined);
            const modelMsg: Message = { 
                id: (Date.now() + 1).toString(), 
                role: 'model', 
                text: responseText 
            };
            setMessages(prev => [...prev, modelMsg]);
        } catch (e) {
            const errorMsg: Message = { id: 'err', role: 'model', text: "Sorry, I couldn't connect. Try again?" };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isChatOpen) return null;

    const QuickChips = [
        "Is my last meal healthy?",
        "High protein snack ideas?",
        "Explain NOVA score",
        "How much water should I drink?"
    ];

    const TrendingQA = [
        { q: "Is Intermittent Fasting effective for women?", a: "It can be, but women should be cautious. Fasting windows of 12-14 hours are generally safer than 16+ to prevent hormonal disruption." },
        { q: "Best vegan protein sources?", a: "Tempeh (19g/100g), Lentils (9g/100g), and Edamame are top tier. Don't forget nutritional yeast!" },
        { q: "Does eating late cause weight gain?", a: "Not directly. Weight gain is about total daily calories. However, late eating often leads to mindless snacking." },
        { q: "How accurately can AI count calories?", a: "AI estimates based on volume and food type. It's usually within 15-20% accuracy, similar to manual tracking labels." }
    ];

    return (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end pointer-events-none">
            {/* Backdrop */}
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto"
                onClick={closeChat}
            />

            {/* Chat Sheet */}
            <motion.div 
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="relative bg-nutriqs-alabaster w-full h-[85dvh] rounded-t-[32px] shadow-2xl pointer-events-auto flex flex-col overflow-hidden"
            >
                {/* Header */}
                <div className="bg-white px-6 py-4 border-b border-gray-100 shadow-sm z-10">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <CindyAvatar size={42} />
                            <div>
                                <h3 className="font-bold text-nutriqs-charcoal">Cindy</h3>
                                <div className="text-xs text-green-500 font-medium flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                    Online
                                </div>
                            </div>
                        </div>
                        <button onClick={closeChat} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                            <X size={20} />
                        </button>
                    </div>
                    
                    {/* Tab Switcher */}
                    <div className="flex bg-gray-100 p-1 rounded-xl">
                        <button 
                            onClick={() => setActiveTab('chat')}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'chat' ? 'bg-white shadow text-nutriqs-charcoal' : 'text-gray-400'}`}
                        >
                            <MessageCircle size={14} /> Chat
                        </button>
                        <button 
                            onClick={() => setActiveTab('qa')}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'qa' ? 'bg-white shadow text-nutriqs-charcoal' : 'text-gray-400'}`}
                        >
                            <BookOpen size={14} /> Community Q&A
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                {activeTab === 'chat' ? (
                    <>
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                            {/* Context Indicator */}
                            {contextScan && contextScan.items && contextScan.items.length > 0 && (
                                <div className="flex justify-center mb-4">
                                    <div className="bg-white border border-gray-200 rounded-full px-3 py-1 text-[10px] text-gray-500 flex items-center gap-1 shadow-sm">
                                        <Sparkles size={10} className="text-nutriqs-green" />
                                        Context: {contextScan.items[0]?.name || "Last Scan"}
                                    </div>
                                </div>
                            )}

                            {messages.map((msg) => (
                                <div 
                                    key={msg.id} 
                                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div 
                                        className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm
                                        ${msg.role === 'user' 
                                            ? 'bg-nutriqs-green text-white rounded-tr-none' 
                                            : 'bg-white text-nutriqs-charcoal border border-gray-100 rounded-tl-none'}`}
                                    >
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex justify-start">
                                     <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
                                         <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                                         <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                                         <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
                                     </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="bg-white p-4 border-t border-gray-100 pb-8">
                            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-3 pb-1">
                                {QuickChips.map((chip) => (
                                    <button 
                                        key={chip}
                                        onClick={() => handleSend(chip)}
                                        className="whitespace-nowrap px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-bold text-gray-600 transition-colors"
                                    >
                                        {chip}
                                    </button>
                                ))}
                            </div>

                            <div className="flex gap-2 items-center">
                                <input 
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                    placeholder="Ask me anything..."
                                    className="flex-1 h-12 bg-gray-100 rounded-full px-5 text-sm focus:outline-none focus:ring-2 focus:ring-nutriqs-green/20"
                                />
                                <button 
                                    onClick={() => handleSend()}
                                    disabled={!input.trim() || isLoading}
                                    className="w-12 h-12 bg-nutriqs-green text-white rounded-full flex items-center justify-center shadow-lg shadow-green-200 disabled:opacity-50 disabled:shadow-none transition-transform active:scale-95"
                                >
                                    <Send size={20} />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
                        {TrendingQA.map((item, idx) => (
                            <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                                <h4 className="font-bold text-nutriqs-charcoal text-sm mb-2">{item.q}</h4>
                                <p className="text-xs text-gray-500 leading-relaxed mb-2">{item.a}</p>
                                <div className="flex items-center gap-1 text-[10px] font-bold text-nutriqs-green bg-green-50 inline-block px-2 py-0.5 rounded">
                                    <CheckCircle size={10} /> Verified by Expert
                                </div>
                            </div>
                        ))}
                        
                        <div className="mt-4 text-center">
                            <p className="text-xs text-gray-400">Have a question? Ask Cindy in the Chat tab!</p>
                        </div>
                    </div>
                )}

            </motion.div>
        </div>
    );
};
