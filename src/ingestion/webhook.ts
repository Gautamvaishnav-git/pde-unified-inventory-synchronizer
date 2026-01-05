import { Request, Response } from 'express';
import { MarketplaceAPayload } from '../core/types';
import { normalizeMarketplaceA } from '../normalization';
import { pushToQueue } from '../queue/producer';

export const handleWebhookA = async (req: Request, res: Response) => {
    try {
        const payload: MarketplaceAPayload = req.body;

        // TODO: Add Zod validation here
        if (!payload.sku || typeof payload.qty !== 'number') {
            return res.status(400).json({ error: 'Invalid payload' });
        }

        console.log(`[WebhookA] Received update: ${payload.sku} -> ${payload.qty}`);

        const internalInventory = normalizeMarketplaceA(payload);
        await pushToQueue(internalInventory);

        res.status(200).json({ status: 'received' });
    } catch (err: any) {
        console.error('[WebhookA] Error processing webhook:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
