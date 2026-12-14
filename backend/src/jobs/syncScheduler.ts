import { config } from '../config/env';
import { syncService } from '../modules/sync/sync.service';

let intervalId: ReturnType<typeof setInterval> | null = null;

export function startSyncScheduler(): void {
  if (intervalId) return;
  const intervalMs = Math.max(5, config.syncIntervalMinutes) * 60 * 1000;
  intervalId = setInterval(() => {
    syncService.syncAll().catch((err) => {
      console.error('[syncScheduler] Scheduled sync failed:', err);
    });
  }, intervalMs);
}

export function stopSyncScheduler(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}
