/** Which corner of the app a search box looks in. "all" is the one on Home. */
export const SCOPES = {
  all: { placeholder: "Search everything", label: "Search everything" },
  sales: { placeholder: "Search sales", label: "Search sales" },
  expenses: { placeholder: "Search expenses", label: "Search expenses" },
  mileage: { placeholder: "Search trips", label: "Search mileage" },
  equipment: { placeholder: "Search equipment", label: "Search equipment" },
  labor: { placeholder: "Search workers and payments", label: "Search labor" },
  customers: { placeholder: "Search customers", label: "Search customers" },
  prices: { placeholder: "Search prices and inventory", label: "Search prices and inventory" },
  salesTax: { placeholder: "Search sales tax", label: "Search sales tax" },
  deadlines: { placeholder: "Search deadlines", label: "Search deadlines" },
  cpa: { placeholder: "Search CPA packet", label: "Search CPA packet" },
  playbook: { placeholder: "Search the Playbook", label: "Search the Playbook" },
  settings: { placeholder: "Search settings", label: "Search settings" },
} as const;

export type Scope = keyof typeof SCOPES;

export type SearchItem = {
  href: string;
  title: string;
  lines?: string[];
  /** ISO date for the calendar leaf. */
  date?: string | null;
  amount?: string;
  pill?: { text: string; tone: "red" | "amber" | "green" | "grey" };
  /** The page only shows this after switching to this year. */
  year?: number;
};

export type SearchGroup = {
  key: string;
  title: string;
  icon: string;
  /** How many were found. `items` may hold fewer. */
  count: number;
  /** "$1,240.00 in total" */
  total?: string;
  items: SearchItem[];
};
