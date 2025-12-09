
import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Image as ImageIcon, Check, Share2, Save, WifiOff, RefreshCw, Loader, Info, RotateCcw, Database, AlertTriangle, Zap, ZapOff } from 'lucide-react';
import { useUserStore } from '../../shared/store/userStore';
import { analyzeFoodImage } from '../../services/geminiService';
import { FoodItem } from '../../types';
import { Button } from '../../components/ui/Button';
import { db } from '../../shared/db';
import { processImageForAI } from '../../shared/lib/imageUtils';
import { calculatePHash, findSimilarScans } from '../../shared/lib/hashUtils';
import { FEATURE_FLAGS } from '../../shared/config/featureFlags';
import { analytics } from '../../shared/lib/analytics';
import { syncManager } from '../../shared/lib/syncManager';
import { toast } from '../../shared/store/toastStore';
import { generateShareCard } from '../../shared/lib/shareCardGenerator';

export const Scanner = () => {
  const { setView, addXp, user, triggerParticle, openInstallPrompt, updateStreak } = useUserStore();
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<{items: FoodItem[], totalCalories: number, reasoning: string} | null>(null);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [isSharing, setIsSharing] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [currentPHash, setCurrentPHash] = useState<string | undefined>(undefined);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [flashOn, setFlashOn] = useState(false);

  const capture = useCallback(async () => {
    // Haptic Feedback (Proposal 3.3)
    if (navigator.vibrate) navigator.vibrate(50);

    const image = webcamRef.current?.getScreenshot();
    if (image) {
      processCapturedImage(image);
    }
  }, [webcamRef]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result as string;
            processCapturedImage(base64);
        };
        reader.readAsDataURL(file);
    }
  };

  const processCapturedImage = (image: string) => {
      setImageSrc(image);
      // Turn off flash if on
      if (flashOn) toggleFlash();
      
      // OFFLINE HANDLING (Phase 2)
      if (!navigator.onLine) {
        handleOfflineCapture(image);
      } else {
        handleAnalysis(image);
      }
  };

  const toggleCamera = () => {
      setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  const toggleFlash = () => {
      const stream = webcamRef.current?.video?.srcObject as MediaStream;
      const track = stream?.getVideoTracks()[0];
      
      if (track) {
          try {
              const capabilities = track.getCapabilities() as any;
              if (capabilities.torch) {
                  track.applyConstraints({
                      advanced: [{ torch: !flashOn } as any]
                  });
                  setFlashOn(!flashOn);
              } else {
                  toast.info("Flash not supported on this device/camera.");
              }
          } catch (e) {
              console.error("Flash error", e);
              toast.info("Could not toggle flash.");
          }
      }
  };

  const handleOfflineCapture = async (rawBase64: string) => {
    if (!user) return;
    
    try {
        analytics.track('scan_initiated', { mode: 'offline' });
        
        // Save immediately as pending
        await db.scans.add({
            userId: user.id,
            createdAt: Date.now(),
            status: 'pending_analysis',
            items: [], // Empty initially
            totalCalories: 0,
            imageUrl: rawBase64,
            mealType: 'lunch', 
            syncStatus: 'pending_sync',
            syncedAt: undefined
        });

        // Notify and redirect using Toast
        toast.warning("You are offline. Saved to drafts for later.");
        setView('dashboard');
        
    } catch (e) {
        console.error("Offline save failed", e);
        toast.error("Failed to save offline scan.");
    }
  };

  const handleAnalysis = async (rawBase64: string, forceFresh = false) => {
    setIsAnalyzing(true);
    analytics.track('scan_initiated', { mode: 'online', force: forceFresh });
    
    const timer = setInterval(() => {
        setAnalysisStep(s => (s + 1) % 3);
    }, 1200);

    try {
      let cachedResultFound = false;
      let calculatedHash: string | undefined = undefined;

      // PHASE 4: Live Caching Logic (Financial Defense)
      // Only use cache if not forcing fresh analysis
      if ((FEATURE_FLAGS.CACHE_BLOCKING_ENABLED || FEATURE_FLAGS.SHADOW_MODE_CACHING)) {
        calculatedHash = await calculatePHash(rawBase64);
        setCurrentPHash(calculatedHash);
        console.log(`[Live Cache] pHash: ${calculatedHash}`);
        
        if (FEATURE_FLAGS.CACHE_BLOCKING_ENABLED && !forceFresh) {
            const matches = await findSimilarScans(calculatedHash);
            
            if (matches.length > 0) {
                // Retrieve full data from DB
                const cachedScan = await db.scans.get(matches[0].id);
                if (cachedScan && cachedScan.items.length > 0) {
                     console.log(`[Live Cache] HIT! Using cached data from Scan #${cachedScan.id}`);
                     analytics.track('shadow_cache_hit', { distance: matches[0].distance, live_block: true });
                     
                     // Use cached data instead of API
                     setResult({
                         items: cachedScan.items,
                         totalCalories: cachedScan.totalCalories,
                         reasoning: "Matched from recent similar scan." // Mock reasoning for cache
                     });
                     setFromCache(true);
                     toast.info("Instant Result (Cached)");
                     cachedResultFound = true;
                }
            }
        }
      }

      if (!cachedResultFound) {
          setFromCache(false);
          // PHASE 2: Web Worker Compression
          const optimizedImage = await processImageForAI(rawBase64);
          const data = await analyzeFoodImage(optimizedImage);
          setResult(data);
          analytics.track('scan_completed', { success: true, itemCount: data.items.length });
      }

    } catch (error) {
      console.error(error);
      analytics.track('scan_failed', { error: String(error) });
      toast.error("AI Analysis failed. Please try again.");
      setImageSrc(null);
    } finally {
      clearInterval(timer);
      setIsAnalyzing(false);
    }
  };

  const handleSave = async (share: boolean) => {
    if (!result || !user || !imageSrc) return;

    if (share) setIsSharing(true);

    // 1. Save to DB
    await db.scans.add({
        userId: user.id,
        createdAt: Date.now(),
        status: share ? 'shared' : 'saved',
        items: result.items,
        totalCalories: result.totalCalories,
        imageUrl: imageSrc,
        pHash: currentPHash, // Reuse hash calculated during analysis
        mealType: 'lunch', 
        syncStatus: 'synced',
        syncedAt: Date.now()
    });

    // 2. Handle Sharing (Phase 4)
    if (share) {
        try {
            const blob = await generateShareCard({
                imageSrc,
                foodName: result.items[0].name,
                totalCalories: result.totalCalories,
                macros: result.items[0].macros,
                novaScore: result.items[0].novaScore,
                userName: user.name
            });

            if (blob && navigator.share) {
                const file = new File([blob], 'nutriqs-story.jpg', { type: 'image/jpeg' });
                await navigator.share({
                    title: 'My Nutriqs Scan',
                    text: `Just tracked ${result.totalCalories}kcal with Nutriqs! #ViralHealth ${window.location.origin}`,
                    files: [file]
                });
            } else {
                // Fallback for desktop or non-supported browsers: Download
                if (blob) {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'nutriqs-story.jpg';
                    a.click();
                    toast.success("Image Downloaded!");
                } else {
                    toast.error("Could not generate image.");
                }
            }
        } catch (e) {
            console.error("Share failed", e);
            toast.error("Sharing failed, but saved to history.");
        } finally {
            setIsSharing(false);
        }
    }

    // Visual Reward Physics
    const reward = share ? 50 : 20;
    triggerParticle(`+${reward} XP`, "#27AE60", window.innerWidth/2, window.innerHeight - 100);
    
    await addXp(reward); 
    await updateStreak(); // Core Habit Loop Logic
    toast.success(share ? "Journey Shared!" : "Meal Saved!");
    
    // Retention Hook: Trigger Install Prompt after successful engagement (Spec 6.3)
    setTimeout(() => openInstallPrompt(), 2000);

    setView('dashboard');
  };

  const showNovaInfo = (score: number) => {
      const msgs = {
          1: "Unprocessed or minimally processed foods.",
          2: "Processed culinary ingredients.",
          3: "Processed foods.",
          4: "Ultra-processed food formulations."
      };
      toast.info(`NOVA ${score}: ${msgs[score as 1|2|3|4]}`);
  };

  const loadingTexts = [
      "Identifying ingredients...",
      "Calculating volume...",
      "Verifying nutritional density..."
  ];

  const isLowConfidence = result?.items.some(i => i.confidence === 'low' || i.confidence === 'medium');

  return (
    <div className="h-full w-full bg-black relative flex flex-col">
      {/* Top Bar */}
      <div className="absolute top-0 left-0 w-full p-6 z-20 flex justify-between items-center text-white">
        <button onClick={() => setView('dashboard')} className="p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60">
            <X size={24} />
        </button>
        
        <span className="font-semibold text-sm tracking-wider opacity-80">AI SCANNER</span>
        
        <div className="flex gap-4">
            {facingMode === 'environment' && (
                <button 
                    onClick={toggleFlash} 
                    className={`p-2 backdrop-blur-md rounded-full transition-colors ${flashOn ? 'bg-yellow-400 text-black' : 'bg-black/40 text-white hover:bg-black/60'}`}
                >
                    {flashOn ? <Zap size={24} fill="currentColor" /> : <ZapOff size={24} />}
                </button>
            )}
            <button onClick={toggleCamera} className="p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60">
                <RotateCcw size={24} />
            </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 relative overflow-hidden bg-black">
        {!imageSrc ? (
             <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: facingMode }}
                className="h-full w-full object-cover"
            />
        ) : (
            <img src={imageSrc} className="h-full w-full object-cover" alt="Captured" />
        )}

        {!imageSrc && (
             <motion.div 
                className="absolute top-0 left-0 w-full h-1 bg-nutriqs-green shadow-[0_0_20px_rgba(39,174,96,0.8)] z-10"
                animate={{ top: ["10%", "90%", "10%"] }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
             />
        )}

        {/* Reference Object Hint (Proposal 4.2 / UX Gap) */}
        {!imageSrc && (
            <div className="absolute bottom-48 w-full text-center z-20 px-6">
                <div className="bg-black/50 backdrop-blur-md text-white/90 text-xs py-2 px-4 rounded-full inline-block border border-white/10">
                    💡 Tip: Place a card or coin next to food for size accuracy.
                </div>
            </div>
        )}

        {!imageSrc && (
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-20 pointer-events-none">
                {[...Array(9)].map((_, i) => <div key={i} className="border border-white/50" />)}
            </div>
        )}
      </div>

      {/* Analysis Overlay */}
      <AnimatePresence>
        {isAnalyzing && (
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center text-white"
                role="status" aria-live="polite"
            >
                <div className="w-24 h-24 rounded-full border-t-4 border-nutriqs-green animate-spin mb-8" />
                <motion.p 
                    key={analysisStep}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                    className="text-xl font-medium"
                >
                    {loadingTexts[analysisStep]}
                </motion.p>
            </motion.div>
        )}
      </AnimatePresence>

      {/* Controls */}
      {!imageSrc && (
          <div className="h-48 bg-black/80 backdrop-blur-xl absolute bottom-0 w-full flex items-center justify-around pb-8 pt-4 rounded-t-3xl">
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-4 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
                <ImageIcon size={24} />
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileUpload} 
            />

            {/* Shutter Button: Corrected Spec (Green Ring, White Inner) */}
            <button 
                onClick={capture}
                className="w-20 h-20 rounded-full border-[6px] border-nutriqs-green flex items-center justify-center p-1 bg-transparent"
                aria-label="Capture Food Image"
            >
                <motion.div 
                    whileTap={{ scale: 0.9 }}
                    className="w-full h-full bg-white rounded-full transition-transform" 
                />
            </button>
            <div className="w-14" />
          </div>
      )}

      {/* Result Modal */}
      {result && (
         <motion.div 
            initial={{ y: "100%" }} animate={{ y: 0 }}
            className="absolute bottom-0 w-full bg-nutriqs-alabaster rounded-t-[40px] z-40 p-6 shadow-2xl h-[85%] overflow-y-auto"
         >
             <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-6" />
             
             <div className="flex justify-between items-start mb-1">
                 <h2 className="text-2xl font-bold text-nutriqs-charcoal">Scan Complete</h2>
                 {fromCache && (
                     <button 
                        onClick={() => handleAnalysis(imageSrc!, true)}
                        className="text-xs text-nutriqs-coral font-bold flex items-center gap-1 bg-orange-50 px-2 py-1 rounded-lg"
                     >
                         <RefreshCw size={10} /> Not correct?
                     </button>
                 )}
             </div>
             
             <div className="flex justify-between items-center mb-6">
                 <p className="text-gray-500 text-sm">{result.items.length} items identified</p>
                 {result.items[0]?.sourceDb && (
                     <div className="text-[10px] text-gray-400 flex items-center gap-1">
                         <Database size={10} /> Source: {result.items[0].sourceDb}
                     </div>
                 )}
             </div>

             <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg mb-6 group">
                <img src={imageSrc!} className="w-full h-full object-cover" alt="food" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-4 text-white">
                    <div className="flex justify-between items-end">
                        <div>
                            <h3 className="font-bold text-lg">{result.items[0].name}</h3>
                            <div className="flex gap-2 text-xs opacity-90 mt-1">
                                <span>{result.totalCalories} kcal</span>
                                <span>•</span>
                                <span>P: {result.items[0].macros.protein}g</span>
                            </div>
                        </div>
                        <button 
                            onClick={() => showNovaInfo(result.items[0].novaScore)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${result.items[0].novaScore > 3 ? 'bg-red-500' : 'bg-nutriqs-green'}`}
                        >
                            NOVA {result.items[0].novaScore} <Info size={10} />
                        </button>
                    </div>
                </div>
             </div>

             {/* Low Confidence Warning (Spec 4.1.5) */}
             {isLowConfidence && !fromCache && (
                 <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-2xl text-yellow-800 text-xs">
                     <div className="flex items-center gap-2 font-bold mb-1">
                         <AlertTriangle size={14} /> Confidence: {result.items[0].confidence.toUpperCase()}
                     </div>
                     <p className="leading-relaxed opacity-90 italic">"{result.reasoning}"</p>
                 </div>
             )}

             <div className="space-y-3 mt-auto pb-4">
                 <Button 
                    fullWidth 
                    onClick={() => handleSave(true)} 
                    disabled={isSharing}
                    className="flex gap-2 items-center justify-center"
                 >
                    {isSharing ? (
                        <>
                            <Loader size={18} className="animate-spin" />
                            Creating Story...
                        </>
                    ) : (
                        <>
                            <Share2 size={18} /> Share Journey (+50 XP)
                        </>
                    )}
                 </Button>
                 <Button fullWidth variant="ghost" onClick={() => handleSave(false)} className="flex gap-2 items-center justify-center">
                    <Save size={18} /> Maybe Later
                 </Button>
             </div>
         </motion.div>
      )}
    </div>
  );
};
