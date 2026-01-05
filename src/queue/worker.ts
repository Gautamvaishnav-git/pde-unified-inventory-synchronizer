import { Worker } from 'bullmq';
import { redisConfig } from '../config/redis';
import { INVENTORY_QUEUE_NAME } from './producer';
import { InternalInventory } from '../core/types';
import { getDb } from '../database';
import { acquireLock, releaseLock } from '../utils/lock';

const processInventoryUpdate = async (job: any) => {
    const inventory: InternalInventory = job.data;
    console.log(`[Worker] Processing update for ${inventory.productId} from ${inventory.source}`);

    // 1. Acquire Lock
    const lockAcquired = await acquireLock(inventory.productId);
    if (!lockAcquired) {
        console.warn(`[Worker] Could not acquire lock for ${inventory.productId}. Retrying later...`);
        // Throwing an error will cause BullMQ to retry the job with backoff
        throw new Error(`Lock not acquired for ${inventory.productId}`);
    }

    try {
        const db = await getDb();

        // 2. Critical Section: Read & Write
        // Note: SQLite is single-file based, but in a real DB (Postgres/MySQL) this lock is crucial.
        // Even with SQLite, if we had multiple worker processes, this guards against interleaving.

        // Requirement: "Prevents race conditions when multiple updates for the same product arrive simultaneously"
        // We are holding the lock, so we are the only one operating on this ProductID.

        // We can implements a "LWW" (Last Write Wins) strategy based on `updatedAt`, or just blindly overwrite.
        // The requirement implies we should handle it safely.
        // "Two updates... qty=10, qty=12...". 
        // If we process sequentially (due to lock), the final state will depend on the order of execution.
        // Ideally, we should check `inventory.updatedAt` vs DB's `updated_at`.

        const current = await db.get(
            'SELECT updated_at FROM inventory WHERE product_id = ?',
            [inventory.productId]
        );

        if (current && current.updated_at && new Date(current.updated_at) > new Date(inventory.updatedAt)) {
            console.log(`[Worker] Skipping update for ${inventory.productId} (newer data exists)`);
        } else {
            await db.run(
                `INSERT INTO inventory (product_id, quantity, updated_at, last_source)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(product_id) DO UPDATE SET
         quantity = excluded.quantity,
         updated_at = excluded.updated_at,
         last_source = excluded.last_source
        `,
                [inventory.productId, inventory.availableQty, inventory.updatedAt, inventory.source]
            );
            console.log(`[Worker] Updated DB for ${inventory.productId}: ${inventory.availableQty}`);
        }

    } catch (err: any) {
        console.error(`[Worker] Error processing job ${job.id}: ${err.message}`);
        throw err;
    } finally {
        // 3. Release Lock
        await releaseLock(inventory.productId);
    }
};

export const startWorker = () => {
    const worker = new Worker(INVENTORY_QUEUE_NAME, processInventoryUpdate, {
        connection: redisConfig,
        concurrency: 5,
    });

    worker.on('completed', (job) => {
        console.log(`[Worker] Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
        console.error(`[Worker] Job ${job?.id} failed: ${err.message}`);
    });

    console.log('[Worker] Inventory worker started');
};
