import fetch from 'node-fetch';
import { MarketplaceBResponse } from '../core/types';
import { normalizeMarketplaceB } from '../normalization';
import { pushToQueueInBulk } from '../queue/producer';

export class PollingServiceB {
    private url: string;
    private intervalMs: number;
    private timer: NodeJS.Timeout | null = null;
    private isRunning: boolean = false;

    constructor(url: string, intervalMs: number = 300000) { // 5 mins default
        this.url = url;
        this.intervalMs = intervalMs;
    }

    async start() {
        if (this.isRunning) return;
        this.isRunning = true;
        console.log(`[PollingB] Service started. Polling every ${this.intervalMs}ms`);

        // Initial poll
        await this.poll();

        this.timer = setInterval(() => this.poll(), this.intervalMs);
    }

    stop() {
        if (this.timer) clearInterval(this.timer);
        this.isRunning = false;
        console.log('[PollingB] Service stopped');
    }

    private async poll() {
        try {
            console.log(`[PollingB] Fetching inventory from ${this.url}...`);
            const response = await fetch(this.url);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data: MarketplaceBResponse = await response.json();
            console.log(`[PollingB] Retrieved ${data.items.length} items`);

            // Bulk push to queue
            const internalInventory = data.items.map(normalizeMarketplaceB);
            await pushToQueueInBulk(internalInventory);
        } catch (error: any) {
            console.error(`[PollingB] Error fetching inventory: ${error.message}`);
        }
    }
}
