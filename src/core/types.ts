export type InventorySource = 'MARKETPLACE_A' | 'MARKETPLACE_B';

export interface InternalInventory {
    productId: string;
    availableQty: number;
    source: InventorySource;
    // ISO 8601
    updatedAt: string;
}

// Marketplace A (Webhook) Payload
export interface MarketplaceAPayload {
    sku: string;
    qty: number;
    // Intentionally vague timestamp to simulate different formats
    timestamp: number; // Unix timestamp
}

// Marketplace B (Polling) Payload
export interface MarketplaceBItem {
    id: string; // Product ID
    stock_level: number;
}

export interface MarketplaceBResponse {
    items: MarketplaceBItem[];
}
