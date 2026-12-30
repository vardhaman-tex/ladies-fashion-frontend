import { api } from "@/lib/api";
import type { ApiResponse } from "@/types/api";

const BASE = "/api/v1/admin/two-factor";

export interface TwoFactorSetup {
  secret: string;
  otpauthUri: string;
}

export async function getTwoFactorEnabled(): Promise<boolean> {
  const { data } = await api.get<ApiResponse<{ enabled: boolean }>>(BASE);
  return data.data.enabled;
}

export async function beginTwoFactor(password: string): Promise<TwoFactorSetup> {
  const { data } = await api.post<ApiResponse<TwoFactorSetup>>(`${BASE}/setup`, { password });
  return data.data;
}

/** Returns the recovery codes. The server never shows them again. */
export async function enableTwoFactor(code: string): Promise<string[]> {
  const { data } = await api.post<ApiResponse<{ recoveryCodes: string[] }>>(`${BASE}/enable`, { code });
  return data.data.recoveryCodes;
}

export async function disableTwoFactor(password: string, code: string): Promise<void> {
  await api.post(`${BASE}/disable`, { password, code });
}
