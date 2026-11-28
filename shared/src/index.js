export const REPORT_CATEGORIES = [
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

export const REPORT_CATEGORY_LABELS = {
  broken_road: 'Broken road',
  damaged_footpath: 'Damaged footpath',
  open_drain: 'Open drain',
  waterlogging: 'Waterlogging',
  stairs_without_ramp: 'Stairs without ramp',
  blocked_path: 'Blocked pedestrian path',
  construction: 'Construction work',
  unsafe_crossing: 'Unsafe crossing',
  other: 'Other accessibility barrier'
};

export const REPORT_STATUSES = ['pending', 'verified', 'resolved'];

export const REPORT_STATUS_LABELS = {
  pending: 'Pending',
  verified: 'Verified',
  resolved: 'Resolved'
};

export const DEFAULT_PREFERENCES = {
  wheelchairAccessible: false,
  avoidStairs: false,
  avoidBrokenFootpaths: false,
  preferAccessibleCrossings: false,
  pedestrianFriendly: true,
  language: 'en'
};

export const WHEELCHAIR_CATEGORIES = [
  'manual',
  'powered',
  'folding',
  'standing',
  'all_terrain',
  'sports',
  'specialized'
];

export const WHEELCHAIR_CATEGORY_LABELS = {
  manual: 'Manual',
  powered: 'Electric / Powered',
  folding: 'Folding',
  standing: 'Standing',
  all_terrain: 'All-terrain',
  sports: 'Sports',
  specialized: 'Specialized'
};

export function isReportCategory(value) {
  return REPORT_CATEGORIES.includes(value);
}

export function isReportStatus(value) {
  return REPORT_STATUSES.includes(value);
}
