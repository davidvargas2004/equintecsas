import { findRecentActivities } from "@/backend/repositories/activity-repository";

const RECENT_ACTIVITY_LIMIT = 50;

export function listRecentActivities() {
  return findRecentActivities(RECENT_ACTIVITY_LIMIT);
}
