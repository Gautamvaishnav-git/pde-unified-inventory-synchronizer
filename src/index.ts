import dotenv from 'dotenv';
import express from 'express';
import { PollingServiceB } from './ingestion/polling';
import { handleWebhookA } from './ingestion/webhook';
import { startWorker } from './queue/worker';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MOCK_B_URL = process.env.MOCK_MARKETPLACE_B_URL || 'http://localhost:3001/marketplace-b/inventory';

// Marketplace A Webhook
app.post('/webhook/marketplace-a', handleWebhookA);

// Marketplace B Polling Service
// Polling every 60s for demo (instead of 5 mins)
const pollingService = new PollingServiceB(MOCK_B_URL, 60000);

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.listen(PORT, () => {
    console.log(`🚀 Inventory Synchronizer running on port ${PORT}`);

    // Start Queue Worker
    startWorker();

    // Start Polling Service
    pollingService.start();
});
