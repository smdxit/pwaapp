import { db } from '../db';

/**
 * Perceptual Hash (pHash) Implementation
 * Used for Shadow Mode Caching to detect identical food scans.
 * 
 * Algorithm:
 * 1. Resize to 32x32
 * 2. Convert to Grayscale
 * 3. Calculate Mean Value
 * 4. Generate Binary Hash (1 if > mean, 0 if < mean)
 */

export const calculatePHash = async (imageSrc: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = imageSrc;
        
        img.onload = () => {
            const size = 32;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            
            if (!ctx) {
                reject(new Error("Canvas context unavailable for pHash"));
                return;
            }

            // 1. Resize
            ctx.drawImage(img, 0, 0, size, size);
            
            // 2. Grayscale & Pixel Data
            const imageData = ctx.getImageData(0, 0, size, size);
            const data = imageData.data;
            let totalBrightness = 0;
            const grayScales: number[] = [];

            for (let i = 0; i < data.length; i += 4) {
                // Luminance formula: 0.299*R + 0.587*G + 0.114*B
                const avg = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                grayScales.push(avg);
                totalBrightness += avg;
            }

            // 3. Calculate Mean
            const mean = totalBrightness / (size * size);

            // 4. Generate Hash
            let hash = '';
            for (let i = 0; i < grayScales.length; i++) {
                hash += grayScales[i] >= mean ? '1' : '0';
            }

            // Convert binary string to Hex for compactness
            const hexHash = parseInt(hash, 2).toString(16);
            resolve(hexHash);
        };

        img.onerror = (err) => reject(err);
    });
};

/**
 * Calculates Hamming Distance between two hashes.
 * 0 = Identical images.
 * < 5 = Very similar.
 */
export const hammingDistance = (hash1: string, hash2: string): number => {
    let dist = 0;
    // Simple XOR approximation for hex strings (converting to binary first would be more precise but this suffices for shadow mode)
    const len = Math.max(hash1.length, hash2.length);
    for (let i = 0; i < len; i++) {
        if (hash1[i] !== hash2[i]) dist++;
    }
    return dist;
};

/**
 * Searches the local database for visually similar scans.
 * Used in Phase 2 Shadow Mode to verify if pHash is working correctly.
 */
export const findSimilarScans = async (targetHash: string, threshold = 5): Promise<{ id: number, distance: number }[]> => {
    try {
        // Optimization: In a real app we might store hashes in a separate index or tree structure.
        // For Phase 2 Demo with limited local scans, iterating latest 50 is acceptable.
        const recentScans = await db.scans.orderBy('createdAt').reverse().limit(50).toArray();
        const matches: { id: number, distance: number }[] = [];

        for (const scan of recentScans) {
            if (scan.pHash) {
                const dist = hammingDistance(targetHash, scan.pHash);
                if (dist <= threshold) {
                    matches.push({ id: scan.id!, distance: dist });
                }
            }
        }
        return matches;
    } catch (e) {
        console.error("Failed to find similar scans", e);
        return [];
    }
};