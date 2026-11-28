export const REPORT_CATEGORIES: readonly [
  'broken_road',
  'damaged_footpath',
  'open_drain',
  'waterlogging',
  'stairs_without_ramp',
  'blocked_path',
  'construction',
  'unsafe_crossing',
  'other'
];
export const REPORT_CATEGORY_LABELS: Record<string, string>;
export const REPORT_STATUSES: readonly ['pending', 'verified', 'resolved'];
export const REPORT_STATUS_LABELS: Record<string, string>;
export const DEFAULT_PREFERENCES: {
  wheelchairAccessible: boolean;
  avoidStairs: boolean;
  avoidBrokenFootpaths: boolean;
  preferAccessibleCrossings: boolean;
  pedestrianFriendly: boolean;
  language: 'en' | 'bn';
};
export const WHEELCHAIR_CATEGORIES: readonly [
  'manual',
  'powered',
  'folding',
  'standing',
  'all_terrain',
  'sports',
  'specialized'
];
export const WHEELCHAIR_CATEGORY_LABELS: Record<string, string>;
export function isReportCategory(value: unknown): boolean;
export function isReportStatus(value: unknown): boolean;
