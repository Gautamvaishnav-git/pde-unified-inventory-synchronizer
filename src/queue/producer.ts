import { Queue } from 'bullmq';
import { redisConfig } from '../config/redis';
import { InternalInventory } from '../core/types';

export const INVENTORY_QUEUE_NAME = 'inventory-updates';

const inventoryQueue = new Queue(INVENTORY_QUEUE_NAME, {
    connection: redisConfig,
});

export const pushToQueue = async (inventory: InternalInventory) => {
    try {
        // Job ID is optional, but setting it to productId ensures we can debug easier.
        // However, for pure deduplication logic we might rely on the queue or worker.
        // Here we let BullMQ assign IDs or use a unique key if we want simple dedup.
        // For now, we push every update.
        await inventoryQueue.add('inventory-update', inventory, {
            removeOnComplete: true,
            removeOnFail: 1000,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
        });
        console.log(`[Queue] Pushed update for ${inventory.productId}`);
    } catch (error) {
        console.error(`[Queue] Failed to push update: ${error}`);
    }
};

export const pushToQueueInBulk = async (inventory: InternalInventory[]) => {
    try {
        await inventoryQueue.addBulk(inventory.map((inv) => ({
            name: 'inventory-update',
            data: inv,
            opts: {
                removeOnComplete: true,
                removeOnFail: 1000,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 1000,
                },
            }
        })))
    } catch (error) {
        console.error(`[Queue] Failed to push update: ${error}`);
    }
};