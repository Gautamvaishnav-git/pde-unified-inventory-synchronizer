# 📦 Unified Inventory Synchronizer – Implementation Plan

## 1. Objective

Build a Node.js + TypeScript service that:

* Ingests inventory updates from:

  * **Marketplace A** (Webhook-based)
  * **Marketplace B** (Polling every 5 minutes)
* Normalizes different payload formats into a **single internal contract**
* Uses **BullMQ (Redis Queue)** to buffer updates when the database is slow
* Prevents **race conditions** when multiple updates for the same product arrive simultaneously

---

## 2. High-Level Architecture

```
Marketplace A (Webhook) ─┐
                          ├── Ingestion Layer
Marketplace B (Polling) ──┘
                                ↓
                        Normalization Layer
                                ↓
                        BullMQ (Redis Queue)
                                ↓
                        Inventory Worker
                                ↓
                            Database
```

**Key Principle:**
All external formats are converted into a single internal structure before touching queues or databases.

---

## 3. Internal Data Contract (Canonical Model)

All inventory updates are standardized into the following structure:

```ts
InternalInventory {
  productId: string
  availableQty: number
  source: 'MARKETPLACE_A' | 'MARKETPLACE_B'
  updatedAt: string
}
```

**Why this matters:**

* Single source of truth
* Easy to extend for future marketplaces
* Keeps downstream logic clean and predictable

---

## 4. System Components & Responsibilities

### 4.1 Ingestion Layer

#### A. Marketplace A – Webhook Receiver

**Responsibilities:**

* Accept incoming HTTP webhook requests
* Validate request payload
* Pass raw data to the normalization layer
* Quickly acknowledge the request (200 OK)

**Design Decisions:**

* No database writes in webhook
* No heavy business logic
* Fail fast on invalid payloads

---

#### B. Marketplace B – Polling Service

**Responsibilities:**

* Poll Marketplace B every 5 minutes
* Fetch stock updates
* Emit raw update events internally

**Design Decisions:**

* Scheduled polling using cron or interval
* Handles duplicate data safely (idempotent behavior)

---

### 4.2 Normalization Layer

**Responsibilities:**

* Convert Marketplace-specific payloads into `InternalInventory`
* Pure functions (no side effects)

**Benefits:**

* Easy to test
* Easy to add Marketplace C later
* Decouples external APIs from internal logic

---

### 4.3 Queue Layer (BullMQ + Redis)

**Responsibilities:**

* Buffer inventory updates
* Handle database slowness
* Ensure no updates are lost

**Design Decisions:**

* One job per inventory update
* Payload = `InternalInventory`
* Retry-enabled jobs
* Optional dead-letter queue for failed jobs

---

### 4.4 Inventory Worker

**Responsibilities:**

* Consume inventory jobs from BullMQ
* Apply updates to the database
* Ensure idempotency and concurrency safety

---

## 5. Race Condition Handling Strategy

### Problem

Two updates for the same product arrive at the same time:

```
Update A → qty = 10
Update B → qty = 12
```

If processed concurrently, this may cause incorrect stock values.

---

### Solution Approach

#### Option 1 (Primary): Redis-Based Distributed Lock

* Acquire a lock using key: `lock:product:{productId}`
* Only one worker can update a product at a time
* Release lock after update

**Why chosen:**

* Simple
* Scales across multiple workers
* Works well with BullMQ + Redis

---

#### Option 2 (Alternative): Queue-Level Serialization

* Use `productId` as the BullMQ `jobId`
* Ensures sequential processing per product

---

#### Option 3 (Fallback): Database-Level Protection

* Optimistic locking using `version` or `updatedAt`
* Atomic update queries

---

## 6. Atomic Task Breakdown (Quick to Execute)

### Phase 1 – Project Setup

* Initialize Node.js + TypeScript project
* Setup ESLint & Prettier
* Configure environment variables
* Setup Redis connection

---

### Phase 2 – Core Models

* Define `InternalInventory` interface
* Define Marketplace A payload type
* Define Marketplace B payload type

---

### Phase 3 – Ingestion

* Create webhook endpoint for Marketplace A
* Add payload validation
* Create polling service for Marketplace B
* Schedule polling every 5 minutes

---

### Phase 4 – Normalization

* Implement `normalizeMarketplaceA(payload)`
* Implement `normalizeMarketplaceB(payload)`
* Unit test normalization functions

---

### Phase 5 – Queue Integration

* Setup BullMQ queue (`inventory-updates`)
* Create queue producer
* Push normalized inventory updates to queue
* Configure retry strategy

---

### Phase 6 – Worker Processing

* Create BullMQ worker
* Consume inventory jobs
* Simulate database write
* Add idempotency checks

---

### Phase 7 – Race Condition Protection

* Implement Redis lock per `productId`
* Wrap DB update with lock acquire/release
* Add timeout/fallback handling

---

### Phase 8 – Observability & Safety

* Add structured logging
* Handle retries and failures gracefully
* Add basic health check endpoint

---

## 7. Testing Strategy (High-Level)

* Simulate concurrent updates for the same product
* Simulate database slowness
* Kill worker mid-job and verify retry behavior
* Validate idempotent updates

---

## 8. Future Enhancements (Out of Scope but Noted)

* Dead-letter queue monitoring
* Metrics (queue depth, processing time)
* Support for additional marketplaces
* Schema validation using Zod or Joi

---

## 9. Summary

This system is designed as an **event-driven inventory pipeline** that:

* Normalizes heterogeneous data early
* Uses queues for reliability and backpressure
* Protects against race conditions
* Is modular, testable, and scalable