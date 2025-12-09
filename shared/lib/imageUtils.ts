
import { FEATURE_FLAGS } from '../config/featureFlags';

/**
 * IMAGE PIPELINE (Phase 2)
 * Handles compression and resizing using a Web Worker to prevent UI jank.
 */

interface CompressionOptions {
  maxWidth: number;
  quality: number; // 0 to 1
}

// ---------------------------------------------------------------------------
// WORKER CODE (Inlined to avoid bundler config complexity in this environment)
// ---------------------------------------------------------------------------
const workerCode = `
self.onmessage = async (e) => {
  const { file, maxWidth, quality } = e.data;
  
  try {
    const bitmap = await createImageBitmap(file);
    const scale = maxWidth / Math.max(bitmap.width, bitmap.height);
    const width = bitmap.width * Math.min(1, scale);
    const height = bitmap.height * Math.min(1, scale);
    
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    if (!ctx) throw new Error("Worker Canvas Context Failed");
    
    ctx.drawImage(bitmap, 0, 0, width, height);
    
    // Convert to Blob
    const blob = await canvas.convertToBlob({
      type: 'image/webp',
      quality: quality
    });
    
    // Convert Blob to DataURL for easy transport back (or send Blob)
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onloadend = () => {
      self.postMessage({ success: true, dataUrl: reader.result });
    };
    
  } catch (error) {
    self.postMessage({ success: false, error: error.message });
  }
};
`;

let worker: Worker | null = null;

const getWorker = () => {
  if (typeof window === 'undefined') return null;
  if (!worker) {
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    worker = new Worker(URL.createObjectURL(blob));
  }
  return worker;
};

// Legacy Main Thread Fallback
const compressMainThread = (file: File | Blob, options: CompressionOptions): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scaleSize = options.maxWidth / Math.max(img.width, img.height);
        const width = img.width * Math.min(1, scaleSize);
        const height = img.height * Math.min(1, scaleSize);

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            reject(new Error("Canvas context unavailable"));
            return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/webp', options.quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export const processImageForAI = async (imageSrc: string): Promise<string> => {
    // Convert Base64/URL to Blob
    const res = await fetch(imageSrc);
    const blob = await res.blob();

    if (FEATURE_FLAGS.USE_WEB_WORKERS && typeof OffscreenCanvas !== 'undefined') {
        return new Promise((resolve, reject) => {
            const w = getWorker();
            if (!w) {
                // Fallback if worker creation fails
                return compressMainThread(blob, { maxWidth: 1024, quality: 0.8 }).then(resolve).catch(reject);
            }

            w.onmessage = (e) => {
                if (e.data.success) resolve(e.data.dataUrl);
                else reject(new Error(e.data.error));
            };

            w.postMessage({ 
                file: blob, 
                maxWidth: 1024, 
                quality: 0.8 
            });
        });
    } else {
        return compressMainThread(blob, { maxWidth: 1024, quality: 0.8 });
    }
};
