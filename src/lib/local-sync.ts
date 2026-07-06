export function isLocalSyncEnabled(): boolean {
  const value = process.env.ALLOW_LOCAL_SYNC?.trim().toLowerCase();
  return value === "true" || value === "1" || value === "yes";
}
