import {
    InternalInventory,
    MarketplaceAPayload,
    MarketplaceBItem,
} from '../core/types';

export const normalizeMarketplaceA = (payload: MarketplaceAPayload): InternalInventory => {
    return {
        productId: payload.sku,
        availableQty: payload.qty,
        source: 'MARKETPLACE_A',
        updatedAt: new Date(payload.timestamp).toISOString(),
    };
};

export const normalizeMarketplaceB = (item: MarketplaceBItem): InternalInventory => {
    return {
        productId: item.id,
        availableQty: item.stock_level,
        source: 'MARKETPLACE_B',
        updatedAt: new Date().toISOString(), // Polling doesn't provide timestamp, so we use current time
    };
};
