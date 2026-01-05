# 🛠️ Unified Inventory Synchronizer - Setup Guide

This guide describes the project structure and steps to set up the **Unified Inventory Synchronizer** development environment.

## 📋 Prerequisites

*   **Node.js**: v22+
*   **npm** or **yarn** or **pnpm**
*   **Docker** & **Docker Compose** (for Redis)

## 🚀 Quick Start

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Start Infrastructure (Redis)**
    ```bash
    docker-compose up -d
    ```

3.  **Configure Environment**
    Copy `.env.example` to `.env`:
    ```bash
    cp .env.example .env
    ```
    *(Adjust variables if needed, see Configuration section)*

4.  **Run in Development Mode**
    ```bash
    npm run dev
    ```

5.  **Run Mock Server (for Testing)**
    In a separate terminal:
    ```bash
    npm run mocks
    ```

## 📂 Project Structure

```
unified-inventory-synchronizer/
├── src/
│   ├── config/         # App configuration (Redis, SQLite, Env)
│   ├── core/           # Interfaces & Types (InternalInventory, etc.)
│   ├── database/       # SQLite connection & queries
│   ├── ingestion/      # Webhook handlers & Polling services
│   ├── normalization/  # Data transformation logic (Pure functions)
│   ├── queue/          # BullMQ setup (Producer & Consumer)
│   ├── worker/         # Job processing logic
│   ├── utils/          # Lock manager, Logger, Helper functions
│   └── index.ts        # Entry point
├── mocks/              # External Marketplace simulators
├── tests/              # Unit & Integration tests
├── .env.example        # Environment variable template
├── docker-compose.yml  # Redis service definition
├── package.json
├── tsconfig.json
└── setup.md            # This file
```

## ⚙️ Configuration (.env)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Server port |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `DB_PATH` | `./inventory.sqlite` | SQLite database path |
| `MOCK_MARKETPLACE_A_URL` | *(Localhost URL)* | URL for Mock Marketplace A |
| `MOCK_MARKETPLACE_B_URL` | *(Localhost URL)* | URL for Mock Marketplace B |

## 🧪 Testing

*   **Run Unit Tests**
    ```bash
    npm test
    ```

*   **Simulate Race Condition**
    *(Script to fire concurrent requests to be added in Phase 8)*
    ```bash
    npm run test:race
    ```

## 📝 Coding Standards

*   **TypeScript**: Strict mode enabled.
*   **Linting**: ESLint + Prettier.
*   **Architecture**:
    *   **Ingestion** should strictly pass data to **Normalization**.
    *   **Normalization** must be pure (no DB/API calls).
    *   **Workers** handle all DB writes.
    *   **Locks** (Redis) must be acquired before DB writes for the same Product ID.
