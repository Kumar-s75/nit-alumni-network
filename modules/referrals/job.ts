export function jobHost(value: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !value.startsWith("https://") ||
      url.username ||
      url.password ||
      !url.hostname.includes(".") ||
      /[\s\\]/.test(value)
    )
      return null;
    return url.hostname;
  } catch {
    return null;
  }
}
