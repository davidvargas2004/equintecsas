import { findProjects } from "@/backend/repositories/project-repository";

export function listProjects() {
  return findProjects();
}
