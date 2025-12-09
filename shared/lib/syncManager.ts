
import { db } from '../db';
import { analytics } from './analytics';
import { analyzeFoodImage } from '../../services/geminiService';
import { processImageForAI } from './imageUtils';
import { calculatePHash } from './hashUtils';

/**
 * SyncManager (Phase 2)
 * Handles "Optimistic Offline Queue".
 * - Syncs finished scans.
 * - Processes 'pending_analysis' scans by running AI when connection returns.
 */

class SyncManager {
    private isSyncing = false;
    private MAX_RETRIES = 3;

    constructor() {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', this.handleOnline);
        }
    }

    private handleOnline = () => {
        console.log('[SyncManager] Back Online. Processing queue...');
        this.processQueue();
    };

    public async processQueue() {
        if (this.isSyncing) return;
        if (!navigator.onLine) return;

        this.isSyncing = true;

        try {
            await this.processPendingAnalyses();
            await this.syncFinishedScans();
        } catch (error) {
            console.error('[SyncManager] Global Sync failed:', error);
        } finally {
            this.isSyncing = false;
        }
    }

    private async processPendingAnalyses() {
        // Find items that were captured offline and need AI Analysis
        const pendingAnalysis = await db.scans
            .where('status')
            .equals('pending_analysis')
            .toArray();

        if (pendingAnalysis.length > 0) {
            console.log(`[SyncManager] Processing ${pendingAnalysis.length} offline captures...`);
            
            for (const item of pendingAnalysis) {
                // Skip if retried too many times to prevent blocking queue
                if ((item.retryCount || 0) >= this.MAX_RETRIES) {
                    await db.scans.update(item.id!, {
                        status: 'failed',
                        syncStatus: 'failed'
                    });
                    continue;
                }

                try {
                    // Optimize and Analyze
                    const optimized = await processImageForAI(item.imageUrl);
                    
                    // CRITICAL: Calculate pHash for offline items so they contribute to cache index
                    const pHash = await calculatePHash(item.imageUrl);
                    
                    const result = await analyzeFoodImage(optimized);
                    
                    // Update Record
                    await db.scans.update(item.id!, {
                        status: 'saved', // Auto-save to history
                        items: result.items,
                        totalCalories: result.totalCalories,
                        pHash: pHash, // Save the calculated hash
                        syncStatus: 'synced', // Mark as synced since we just processed it locally
                        syncedAt: Date.now()
                    });
                    
                    analytics.track('scan_completed', { mode: 'offline_processed', success: true });
                } catch (e) {
                    console.error(`[SyncManager] Failed to analyze offline item ${item.id}`, e);
                    // Increment retry count
                    await db.scans.update(item.id!, {
                        retryCount: (item.retryCount || 0) + 1
                    });
                }
            }
        }
    }

    private async syncFinishedScans() {
        // Existing logic for items that just need backend sync (Phase 3 feature)
        const pendingSync = await db.scans
            .where('syncStatus')
            .equals('pending_sync')
            .and(item => item.status !== 'pending_analysis') // Skip ones we haven't analyzed yet
            .toArray();

        for (const item of pendingSync) {
            try {
                 // Simulate Cloud Sync
                 await new Promise(r => setTimeout(r, 500));
                 await db.scans.update(item.id!, {
                    syncStatus: 'synced',
                    syncedAt: Date.now()
                });
                analytics.track('scan_synced', { id: item.id });
            } catch (e) {
                // Ignore sync errors for now, will retry next time
            }
        }
    }
}

export const syncManager = new SyncManager();
