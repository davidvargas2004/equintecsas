import { findActiveInventoryItems } from "@/backend/repositories/inventory-repository";

export function listActiveInventoryItems() {
  return findActiveInventoryItems();
}
