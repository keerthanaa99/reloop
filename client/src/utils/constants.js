export const CATEGORIES = [
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'APPLIANCE', label: 'Appliance' },
  { value: 'FURNITURE', label: 'Furniture' },
  { value: 'APPAREL', label: 'Apparel' },
  { value: 'OTHER', label: 'Other' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((item) => [item.value, item.label])
);

export const RETURN_STATUSES = [
  { value: 'RECEIVED', label: 'Received' },
  { value: 'INSPECTED', label: 'Inspected' },
  { value: 'DECIDED', label: 'Decided' },
  { value: 'IN_REPAIR', label: 'In Repair' },
  { value: 'REPAIRED', label: 'Repaired' },
  { value: 'SOLD', label: 'Sold' },
  { value: 'RECYCLED', label: 'Recycled' },
  { value: 'DISPOSED', label: 'Disposed' },
];

export const FUNCTIONAL_STATUSES = [
  { value: 'WORKING', label: 'Working' },
  { value: 'FAULTY', label: 'Faulty' },
  { value: 'NOT_REPAIRABLE', label: 'Not Repairable' },
];

export const FUNCTIONAL_STATUS_LABELS = Object.fromEntries(
  FUNCTIONAL_STATUSES.map((item) => [item.value, item.label])
);

export const COSMETIC_GRADES = [
  { value: 'A', label: 'Grade A (Like New)' },
  { value: 'B', label: 'Grade B (Light Wear)' },
  { value: 'C', label: 'Grade C (Visible Wear)' },
  { value: 'D', label: 'Grade D (Heavy Wear)' },
];

export const ACTION_LABELS = {
  RESELL: 'Resell',
  REPAIR: 'Repair & Resell',
  RECYCLE: 'Recycle',
  DISPOSE: 'Dispose',
};

export const DECISION_TO_TRANSITION = {
  REPAIR: { to: 'IN_REPAIR', label: 'Start Repair' },
  RESELL: { to: 'SOLD', label: 'Mark as Sold' },
  RECYCLE: { to: 'RECYCLED', label: 'Mark as Recycled' },
  DISPOSE: { to: 'DISPOSED', label: 'Mark as Disposed' },
};

export const ASSESSABLE_STATUSES = ['RECEIVED', 'INSPECTED', 'DECIDED', 'IN_REPAIR'];
export const FINAL_STATUSES = ['SOLD', 'RECYCLED', 'DISPOSED'];

export const STATUS_META = {
  RECEIVED: {
    label: 'Received',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  INSPECTED: {
    label: 'Inspected',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  DECIDED: {
    label: 'Decided',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  IN_REPAIR: {
    label: 'In Repair',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  REPAIRED: {
    label: 'Repaired',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  SOLD: {
    label: 'Sold',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  RECYCLED: {
    label: 'Recycled',
    badgeClass: 'bg-lime-100 text-lime-800 border-lime-200',
  },
  DISPOSED: {
    label: 'Disposed',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};
