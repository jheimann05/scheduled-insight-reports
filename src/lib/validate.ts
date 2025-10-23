// Input validation: validates form data and returns clean config or field errors
// Used by /api/config to ensure only valid platforms, metrics, and settings are saved


// Allowed values for the form
export const PLATFORMS = ["meta", "tiktok"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const DATE_RANGE_ENUMS = ["last7", "last14", "last30"] as const;
export type DateRangeEnum = (typeof DATE_RANGE_ENUMS)[number];

export const CADENCES = ["manual", "hourly", "every12h", "daily"] as const;
export type Cadence = (typeof CADENCES)[number];


// Meta platform options
export const META_LEVELS = ["account", "campaign", "adset", "ad"] as const;
export const META_METRICS = [
  "spend", "impressions", "clicks", "ctr", "cpc", "reach", "frequency",
  "conversions", "cost_per_conversion", "conversion_rate", "actions", "cost_per_action_type",
] as const;

// TikTok platform options
export const TIKTOK_LEVELS = ["AUCTION_ADVERTISER", "AUCTION_AD", "AUCTION_CAMPAIGN"] as const;
export const TIKTOK_METRICS = [
  "spend", "impressions", "clicks", "conversions", "cost_per_conversion", "conversion_rate",
  "ctr", "cpc", "reach", "frequency", "skan_app_install", "skan_cost_per_app_install",
  "skan_purchase", "skan_cost_per_purchase",
] as const;


// Fast lookup sets for validation
const META_METRICS_SET   = new Set<string>(META_METRICS);
const META_LEVELS_SET    = new Set<string>(META_LEVELS);
const TIKTOK_METRICS_SET = new Set<string>(TIKTOK_METRICS);
const TIKTOK_LEVELS_SET  = new Set<string>(TIKTOK_LEVELS);

// Main types
export type ReportConfig = {
  platform: Platform;
  metrics: string[];
  level: string;
  dateRangeEnum: DateRangeEnum;
  cadence: Cadence;
  delivery: "link";
};

export type FieldError = { field: string; message: string };


// Helper functions
const isString = (x: unknown): x is string => typeof x === "string";
const isStringArray = (x: unknown): x is string[] => Array.isArray(x) && x.every(isString);
const unique = <T,>(arr: T[]) => Array.from(new Set(arr));


// Main validation function: check input and return clean config or errors
export function validateReportConfig(
  input: unknown
): { ok: true; data: ReportConfig } | { ok: false; errors: FieldError[] } {
  // Collect errors; we return them all at once so the UI can show everything, not just the first issue.
  const errors: FieldError[] = [];

  // 0) Basic shape check: input must be a non-null object (plain JSON object).
  if (input === null || typeof input !== "object") {
    return { ok: false, errors: [{ field: "_", message: "Body must be an object." }] };
  }
  // Cast once (we'll still validate individual fields).
  const obj = input as Record<string, unknown>;

  // 1) Required primitive fields with enum membership checks where applicable.

  // platform: must exist and be one of our supported strings.
  if (!isString(obj.platform) || !PLATFORMS.includes(obj.platform as any)) {
    errors.push({ field: "platform", message: `Platform must be one of: ${PLATFORMS.join(", ")}` });
  }

  // level: must exist as a string; platform-specific validity is checked later.
  if (!isString(obj.level)) {
    errors.push({ field: "level", message: "Level is required." });
  }

  // dateRangeEnum: must exist and be one of our allowed tokens.
  if (!isString(obj.dateRangeEnum) || !DATE_RANGE_ENUMS.includes(obj.dateRangeEnum as any)) {
    errors.push({ field: "dateRangeEnum", message: `Date range must be one of: ${DATE_RANGE_ENUMS.join(", ")}` });
  }

  // cadence: must exist and be one of our allowed tokens.
  if (!isString(obj.cadence) || !CADENCES.includes(obj.cadence as any)) {
    errors.push({ field: "cadence", message: `Cadence must be one of: ${CADENCES.join(", ")}` });
  }

  // delivery: must be "link" (only supported option)
  if (obj.delivery !== "link") {
    errors.push({ field: "delivery", message: "Delivery must be 'link'." });
  }

  // 2) Metrics must be a non-empty string array (we check platform membership later).
  if (!isStringArray(obj.metrics) || obj.metrics.length === 0) {
    errors.push({ field: "metrics", message: "Pick at least one metric." });
  }

  // 3) Early return if any basic checks failed. This prevents unsafe casts below.
  if (errors.length) return { ok: false, errors };

  // 4) From here on, we can assert "definite" types since we would have returned above otherwise.
  const platform      = obj.platform as Platform;          // "meta" | "tiktok"
  const dateRangeEnum = obj.dateRangeEnum as DateRangeEnum;// one of our DATE_RANGE_ENUMS
  const cadence       = obj.cadence as Cadence;            // one of our CADENCES
  const level         = obj.level as string;               // will be checked per-platform next
  const metrics       = obj.metrics as string[];           // will be checked per-platform next

  // 5) Platform-specific rules: ensure metrics and level are valid for the chosen platform.
  if (platform === "meta") {
    // Any metric not in the Meta set is invalid.
    const bad = metrics.filter((m) => !META_METRICS_SET.has(m));
    if (bad.length) {
      errors.push({ field: "metrics", message: `Invalid Meta metrics: ${bad.join(", ")}` });
    }
    // Level must be one of the Meta levels.
    if (!META_LEVELS_SET.has(level)) {
      errors.push({ field: "level", message: `Level must be one of: ${META_LEVELS.join(", ")}` });
    }
  } else {
    // Any metric not in the TikTok set is invalid.
    const bad = metrics.filter((m) => !TIKTOK_METRICS_SET.has(m));
    if (bad.length) {
      errors.push({ field: "metrics", message: `Invalid TikTok metrics: ${bad.join(", ")}` });
    }
    // Level must be one of the TikTok levels.
    if (!TIKTOK_LEVELS_SET.has(level)) {
      errors.push({ field: "level", message: `Level must be one of: ${TIKTOK_LEVELS.join(", ")}` });
    }
  }

  // If platform-specific checks failed, return all collected errors.
  if (errors.length) return { ok: false, errors };

  // 6) Normalize & return:
  //    - metrics: de-dup to avoid redundant series or noisy upstream requests
  return {
    ok: true,
    data: {
      platform,
      level,
      dateRangeEnum,
      cadence,
      delivery: "link",
      metrics: unique(metrics),
    },
  };
}


// Convert date range to API format (API expects lowercase as-is)
export function mapDateRangeForApi(range: DateRangeEnum): string {
  return range;
}
