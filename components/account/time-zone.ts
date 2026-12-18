export function allTimezones(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone");
    if (list?.length) return list;
  } catch {
    /* older browsers */
  }
  return ["Africa/Lagos", "Africa/Accra", "Africa/Nairobi", "Africa/Johannesburg", "Europe/London", "America/New_York", "UTC"];
}

export function localTimeIn(tz: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(now);
  } catch {
    return "";
  }
}

export function tzLabel(tz: string): string {
  return tz.replace(/_/g, " ").replace("/", " · ");
}
