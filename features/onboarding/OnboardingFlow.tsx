
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { ChevronRight, Ruler, Weight, User as UserIcon, Flame, Check } from 'lucide-react';
import { useUserStore } from '../../shared/store/userStore';
import { ActivityLevel } from '../../types';

export const OnboardingFlow = () => {
  const { completeOnboarding } = useUserStore();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    age: 25,
    gender: 'male' as 'male'|'female',
    heightCm: 175,
    weightKg: 80,
    goalWeightKg: 75,
    activityLevel: 'sedentary' as ActivityLevel
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const handleComplete = () => {
    completeOnboarding(formData);
  };

  const ActivityOption = ({ level, label, desc, metrics, multiplier, icon }: { level: ActivityLevel, label: string, desc: string, metrics: string, multiplier: string, icon: string }) => {
    const isSelected = formData.activityLevel === level;
    
    return (
        <motion.button
            layout
            onClick={() => setFormData({...formData, activityLevel: level})}
            className={`w-full p-4 rounded-2xl border-2 text-left mb-3 transition-all relative overflow-hidden ${isSelected ? 'border-nutriqs-green bg-green-50 shadow-md' : 'border-gray-100 bg-white'}`}
        >
            <motion.div layout className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-3">
                    <span className="text-2xl">{icon}</span>
                    <span className={`font-bold ${isSelected ? 'text-nutriqs-green' : 'text-nutriqs-charcoal'}`}>{label}</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-500 font-mono">x{multiplier}</span>
                    {isSelected && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={16} className="text-nutriqs-green" /></motion.div>}
                </div>
            </motion.div>
            
            <AnimatePresence>
                {isSelected ? (
                    <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                         <p className="text-xs text-gray-600 font-medium mb-2 mt-2 leading-relaxed ml-10">{desc}</p>
                         <div className="inline-block bg-white border border-green-100 px-2 py-1 rounded-md ml-10">
                             <p className="text-[10px] text-nutriqs-green font-bold uppercase tracking-wide">{metrics}</p>
                         </div>
                    </motion.div>
                ) : (
                    <motion.p initial={{ opacity: 0.5 }} className="text-xs text-gray-400 truncate mt-1 ml-10">
                        {desc}
                    </motion.p>
                )}
            </AnimatePresence>
        </motion.button>
    );
  };

  return (
    <div className="h-full w-full bg-nutriqs-alabaster p-6 flex flex-col justify-between pt-12 pb-8">
      
      {/* Progress Bar */}
      <div className="w-full h-2 bg-gray-200 rounded-full mb-8">
        <motion.div 
            className="h-full bg-nutriqs-green rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        
        {/* STEP 1: Biometrics */}
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1"
          >
            <h1 className="text-3xl font-bold text-nutriqs-charcoal mb-2">Who are you?</h1>
            <p className="text-gray-500 mb-8">We need this to calculate your metabolic engine.</p>

            <div className="space-y-6">
                <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-600">First Name</label>
                    <input 
                        type="text" 
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full h-14 px-4 rounded-2xl border border-gray-200 focus:border-nutriqs-green focus:outline-none bg-white text-lg"
                        placeholder="Alex"
                    />
                </div>

                <div className="flex gap-4">
                     <div className="flex-1">
                        <label className="block text-sm font-semibold mb-2 text-gray-600">Gender</label>
                        <div className="flex gap-2">
                            {['male', 'female'].map(g => (
                                <button
                                    key={g}
                                    onClick={() => setFormData({...formData, gender: g as any})}
                                    className={`flex-1 h-12 rounded-xl border text-sm font-medium capitalize ${formData.gender === g ? 'bg-nutriqs-charcoal text-white border-nutriqs-charcoal' : 'bg-white border-gray-200 text-gray-500'}`}
                                >
                                    {g}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="w-24">
                        <label className="block text-sm font-semibold mb-2 text-gray-600">Age</label>
                        <input 
                            type="number" 
                            value={formData.age}
                            onChange={(e) => setFormData({...formData, age: Number(e.target.value)})}
                            className="w-full h-12 px-4 rounded-xl border border-gray-200 text-center bg-white"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                     <div>
                        <label className="flex items-center gap-2 text-sm font-semibold mb-2 text-gray-600">
                            <Ruler size={16} /> Height (cm)
                        </label>
                        <input 
                            type="range" 
                            min="140" max="220" 
                            value={formData.heightCm}
                            onChange={(e) => setFormData({...formData, heightCm: Number(e.target.value)})}
                            className="w-full accent-nutriqs-green"
                        />
                         <div className="text-center font-bold text-2xl text-nutriqs-green">{formData.heightCm} cm</div>
                     </div>
                     
                     <div>
                        <label className="flex items-center gap-2 text-sm font-semibold mb-2 text-gray-600">
                            <Weight size={16} /> Weight (kg)
                        </label>
                        <input 
                            type="range" 
                            min="40" max="150" 
                            value={formData.weightKg}
                            onChange={(e) => setFormData({...formData, weightKg: Number(e.target.value)})}
                            className="w-full accent-nutriqs-green"
                        />
                        <div className="text-center font-bold text-2xl text-nutriqs-green">{formData.weightKg} kg</div>
                     </div>
                </div>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Activity */}
        {step === 2 && (
             <motion.div 
             key="step2"
             initial={{ opacity: 0, x: 20 }}
             animate={{ opacity: 1, x: 0 }}
             exit={{ opacity: 0, x: -20 }}
             className="flex-1 overflow-y-auto no-scrollbar"
           >
             <h1 className="text-3xl font-bold text-nutriqs-charcoal mb-2">How active are you?</h1>
             <p className="text-gray-500 mb-6">Select the best match to reveal details.</p>

             <div className="pb-4">
                <ActivityOption 
                    level="sedentary" 
                    label="Sedentary" 
                    icon="🪑"
                    desc="This is the best choice if you work a desk job, drive to work, and relax in the evenings. It accounts for basic daily movements." 
                    metrics="< 3,000 steps/day"
                    multiplier="1.2"
                />
                <ActivityOption 
                    level="light" 
                    label="Lightly Active" 
                    icon="🚶"
                    desc="Select this if you are a teacher, retail worker on feet, or have a desk job but do light yoga/walking a few times a week." 
                    metrics="4,000 - 7,000 steps/day"
                    multiplier="1.375"
                />
                 <ActivityOption 
                    level="moderate" 
                    label="Moderately Active" 
                    icon="👟"
                    desc="Ideal for people who jog, cycle, or lift weights regularly (30-60 mins/session) during the week." 
                    metrics="8,000 - 11,000 steps/day"
                    multiplier="1.55"
                />
                 <ActivityOption 
                    level="active" 
                    label="Very Active" 
                    icon="🔥"
                    desc="Best for daily intense gym-goers, construction workers, or manual laborers active all day." 
                    metrics="> 12,000 steps/day"
                    multiplier="1.725"
                />
                <ActivityOption 
                    level="extra_active" 
                    label="Extra Active" 
                    icon="⚡"
                    desc="Reserved for professional athletes, marathon training, or double-day training sessions." 
                    metrics="Extreme Exertion"
                    multiplier="1.9"
                />
             </div>
           </motion.div>
        )}

        {/* STEP 3: Goal */}
        {step === 3 && (
            <motion.div 
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1"
          >
            <h1 className="text-3xl font-bold text-nutriqs-charcoal mb-2">Set your goal</h1>
            <p className="text-gray-500 mb-8">We recommend a sustainable pace of 0.5kg/week.</p>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-8 text-center">
                <span className="text-gray-400 text-sm uppercase font-bold tracking-wider">Goal Weight</span>
                <div className="text-6xl font-bold text-nutriqs-green my-4">{formData.goalWeightKg} <span className="text-2xl text-gray-400 font-normal">kg</span></div>
                
                <div className="flex justify-center gap-4">
                    <button onClick={() => setFormData(f => ({...f, goalWeightKg: f.goalWeightKg - 0.5}))} className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl font-bold">-</button>
                    <button onClick={() => setFormData(f => ({...f, goalWeightKg: f.goalWeightKg + 0.5}))} className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl font-bold">+</button>
                </div>
            </div>

            {/* Timeline Calc */}
            <div className="bg-nutriqs-charcoal text-white p-6 rounded-3xl relative overflow-hidden">
                <div className="relative z-10">
                    <div className="text-sm opacity-70 mb-1">Estimated Goal Date</div>
                    <div className="text-2xl font-bold">
                        {(() => {
                            const diff = Math.abs(formData.weightKg - formData.goalWeightKg);
                            const weeks = diff / 0.5;
                            const date = new Date();
                            date.setDate(date.getDate() + (weeks * 7));
                            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                        })()}
                    </div>
                    <div className="mt-4 text-xs opacity-60">Based on a 500kcal daily deficit.</div>
                </div>
                <Flame className="absolute -right-4 -bottom-4 text-white opacity-10" size={120} />
            </div>

          </motion.div>
        )}

      </AnimatePresence>

      <div className="mt-8">
        {step < 3 ? (
             <Button fullWidth size="lg" onClick={nextStep} disabled={step===1 && !formData.name}>
                Continue
             </Button>
        ) : (
            <Button fullWidth size="lg" onClick={handleComplete}>
                Start Journey
            </Button>
        )}
       
      </div>
    </div>
  );
};
