export type WidgetAgent = {
  id: string;
  name: string;
  welcome_message: string;
  brand_color: string;
  public_enabled?: boolean;
  allowed_domains?: string[];
};

export function widgetColors(input: string) {
  const background = /^#[0-9a-f]{6}$/i.test(input) ? input : "#6750e8";
  const rgb = [1, 3, 5].map(i => parseInt(background.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return { background, color: (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff" };
}

export function parseWidgetAnswer(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const answer = (value as Record<string, unknown>).answer;
  if (typeof answer !== "string" || !answer.trim() || answer.length > 10000) return null;
  return answer.trim();
}
