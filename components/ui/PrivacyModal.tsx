
import React from 'react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../shared/store/userStore';
import { X, ShieldCheck, Lock } from 'lucide-react';

export const PrivacyModal = () => {
    const { isPrivacyOpen, closePrivacy } = useUserStore();

    if (!isPrivacyOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={closePrivacy}
            />
            
            <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative bg-white w-full max-w-lg rounded-[32px] p-8 shadow-2xl overflow-y-auto max-h-[85vh]"
            >
                <button onClick={closePrivacy} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                    <X size={20} />
                </button>

                <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-green-100 text-nutriqs-green rounded-full flex items-center justify-center">
                        <ShieldCheck size={24} />
                    </div>
                    <h2 className="text-2xl font-bold text-nutriqs-charcoal">Privacy & Data</h2>
                </div>

                <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
                    <section>
                        <h3 className="font-bold text-nutriqs-charcoal mb-2 flex items-center gap-2">
                            <Lock size={14} className="text-gray-400" /> 1. Local-First Architecture
                        </h3>
                        <p>
                            Nutriqs is designed as a "Local-First" application. Your health data (weight, goals, history) is stored directly on your device using IndexedDB. We do not maintain a central database of user profiles for the Demo version.
                        </p>
                    </section>

                    <section>
                        <h3 className="font-bold text-nutriqs-charcoal mb-2 flex items-center gap-2">
                            <Lock size={14} className="text-gray-400" /> 2. Image Processing
                        </h3>
                        <p>
                            When you scan a meal, the image is transmitted securely to our AI providers (Google Gemini) for analysis. <strong>We process images ephemerally.</strong> The raw image data is not retained on our servers after the analysis is complete.
                        </p>
                    </section>

                    <section>
                        <h3 className="font-bold text-nutriqs-charcoal mb-2 flex items-center gap-2">
                            <Lock size={14} className="text-gray-400" /> 3. Analytics Air-Gap
                        </h3>
                        <p>
                            We use anonymous analytics to improve the app. We strictly decouple your Health Identity (scan history) from your Analytics Identity (usage stats). No Personal Identifiable Information (PII) or food logs are sent to analytics providers.
                        </p>
                    </section>

                    <section>
                        <h3 className="font-bold text-nutriqs-charcoal mb-2 flex items-center gap-2">
                            <Lock size={14} className="text-gray-400" /> 4. Caching
                        </h3>
                        <p>
                            To save data and speed up results, we use anonymized mathematical fingerprints (hashes) of images. If you scan the exact same image twice, we may return the previous result without re-processing. This hash cannot be reverse-engineered into an image.
                        </p>
                    </section>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                    <button onClick={closePrivacy} className="px-6 py-3 bg-nutriqs-charcoal text-white font-bold rounded-xl text-sm">
                        I Understand
                    </button>
                </div>
            </motion.div>
        </div>
    );
};
