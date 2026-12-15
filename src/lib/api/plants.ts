// frontend/src/lib/api/plants.ts
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { UserPlant } from "@/lib/api/types";

export type UserPlantDTO = UserPlant;

export async function getUserPlants(userId: number): Promise<UserPlant[]> {
  const res = await api.get<UserPlant[]>(endpoints.userPlants(userId));
  return res.data;
}
