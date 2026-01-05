import express from 'express';
import { MarketplaceAPayload, MarketplaceBResponse } from '../src/core/types';

const app = express();
app.use(express.json());

const PORT = 3001;

// Mock Data
const inventory: Record<string, number> = {
    'PROD-123': 100,
    'PROD-456': 50,
};

// Marketplace A Webhook Sender Simulation
// To use: curl -X POST http://localhost:3001/trigger-webhook-a -H "Content-Type: application/json" -d '{"sku": "PROD-123", "qty": 10}'
app.post('/trigger-webhook-a', async (req, res) => {
    const { sku, qty } = req.body;
    const targetUrl = req.query.target as string || 'http://localhost:3000/webhook/marketplace-a';

    const payload: MarketplaceAPayload = {
        sku,
        qty,
        timestamp: Date.now(),
    };

    try {
        console.log(`[MockA] Sending webhook to ${targetUrl}`, payload);
        const fetch = (await import('node-fetch')).default;
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        console.log(`[MockA] Response: ${response.status}`);
        res.json({ success: true, status: response.status });
    } catch (error: any) {
        console.error(`[MockA] Failed to send webhook: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

// Marketplace B Polling Endpoint
app.get('/marketplace-b/inventory', (req, res) => {
    const response: MarketplaceBResponse = {
        items: Object.entries(inventory).map(([id, stock_level]) => ({
            id,
            stock_level,
        })),
    };
    console.log('[MockB] Served inventory', response);
    res.json(response);
});


app.listen(PORT, () => {
    console.log(`🎭 Mock Server running on http://localhost:${PORT}`);
    console.log(`   - POST /trigger-webhook-a (Simulates Webhook A)`);
    console.log(`   - GET  /marketplace-b/inventory (Simulates Polling B)`);
});
