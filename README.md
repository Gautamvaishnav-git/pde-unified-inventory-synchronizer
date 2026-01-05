# Unified Inventory Synchronizer - Setup & Instructions

This document provides step-by-step instructions to set up, configure, and run the Unified Inventory Synchronizer service.

## Prerequisites

Ensure you have the following installed on your machine:
*   **Node.js** (v18 or higher recommended)
*   **npm** (usually comes with Node.js)
*   **Docker** and **Docker Compose** (for running Redis)

## Installation

1.  **Install Dependencies**
    Run the following command in the project root to install the required Node.js packages:
    ```bash
    npm install
    ```

2.  **Environment Configuration**
    Create a `.env` file in the root directory (if it doesn't already exist). You can use the following default configuration:

    ```env
    # Server Configuration
    PORT=3000

    # Redis Configuration
    REDIS_HOST=localhost
    REDIS_PORT=6379

    # Mock Services
    MOCK_MARKETPLACE_B_URL=http://localhost:3001/marketplace-b/inventory
    ```

## Running the Infrastructure

The project uses Redis for message queuing (BullMQ). Start the Redis instance using Docker Compose:

```bash
docker-compose up -d
```
*   This will start Redis on port `6379`.

## Running the Application

You will need to run two separate processes: the **Mock Server** (to simulate marketplaces) and the **Main Application**.

### 1. Start the Mock Server
Open a terminal and run:
```bash
npm run mocks
```
*   Runs on: `http://localhost:3001`
*   Simulates Marketplace A (webhooks) and Marketplace B (polling API).

### 2. Start the Main Service
Open a second terminal window and run:
```bash
npm run dev
```
*   Runs on: `http://localhost:3000`
*   Starts the Express API, Webhook Listener, Polling Service, and Queue Worker.

## Usage & Verification

Once both services are running, you can test the synchronization flow.

### Simulate a Webhook Event (Marketplace A)
To simulate an inventory update coming from Marketplace A via webhook, run the following `curl` command (or use Postman):

```bash
curl -X POST http://localhost:3001/trigger-webhook-a \
  -H "Content-Type: application/json" \
  -d '{"sku": "PROD-123", "qty": 10}'
```

**Expected Behavior:**
1.  **Mock Server** sends a webhook POST request to the Main Service (`/webhook/marketplace-a`).
2.  **Main Service** receives the webhook and pushes a job to the Redis queue.
3.  **Worker** picks up the job, logs the processing, and updates the SQLite database.
4.  You should see logs in the Main Service terminal indicating the update was processed.

### Polling Service (Marketplace B)
The application is configured to poll Marketplace B every 60 seconds (demonstration mode).
*   Watch the Main Service logs.
*   Every minute, you will see a log entry indicating that data was fetched from Marketplace B and the inventory was updated.

## Helper Commands

*   `npm run build`: Compile TypeScript to JavaScript (in `dist/`).
*   `npm start`: Run the compiled JavaScript code.
*   `npm run lint`: Run ESLint checks.
*   `npm run format`: Format code with Prettier.
