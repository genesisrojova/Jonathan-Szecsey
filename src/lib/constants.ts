/** The app is made for this one business, so its name is fixed and there is no field to change it. */
export const BUSINESS_NAME = "Abundant Harvest LLC";

// Lists copied from the workbook's Categories tab. Schedule F line numbers follow IRS Schedule F.

export const INCOME_CATEGORIES = [
  { name: "Restaurant sales", line: "Line 2 - Sales of products you raised" },
  { name: "Direct customer sales", line: "Line 2 - Sales of products you raised" },
  { name: "Resale product sales", line: "Line 1a - Sales of items bought for resale" },
  { name: "Other farm income", line: "Line 8 - Other income" },
] as const;

export const EXPENSE_CATEGORIES = [
  { name: "Resale product purchases", line: "Line 1b - Cost of items bought for resale" },
  { name: "Seeds and plants", line: "Line 26 - Seeds and plants" },
  { name: "Fertilizer and soil", line: "Line 17 - Fertilizers and lime" },
  { name: "Supplies and packaging", line: "Line 28 - Supplies" },
  { name: "Repairs and upkeep", line: "Line 25 - Repairs and maintenance" },
  { name: "Fuel", line: "Line 19 - Gasoline, fuel, and oil" },
  { name: "Vehicle costs (not fuel)", line: "Line 10 - Car and truck expenses" },
  { name: "Utilities", line: "Line 30 - Utilities" },
  { name: "Insurance", line: "Line 20 - Insurance (other than health)" },
  { name: "Rent - land or buildings", line: "Line 24b - Rent or lease, other" },
  { name: "Rent - equipment", line: "Line 24a - Rent or lease, vehicles and equipment" },
  { name: "Freight and shipping", line: "Line 18 - Freight and trucking" },
  { name: "Interest on farm loans", line: "Line 21 - Interest" },
  { name: "Taxes and licenses", line: "Line 29 - Taxes" },
  { name: "Marketing and catalog", line: "Line 32 - Other expenses" },
  { name: "Office, phone, software", line: "Line 32 - Other expenses" },
  { name: "Bank and card fees", line: "Line 32 - Other expenses" },
  { name: "Small tools (under $2,500)", line: "Line 28 - Supplies" },
  { name: "Other farm expense", line: "Line 32 - Other expenses" },
] as const;

export const PAID_WITH = [
  "Business card",
  "Business checking",
  "Business check",
  "Cash (receipt written)",
  "Personal card",
  "Personal account",
];
export const PERSONAL_PAID_WITH = ["Personal card", "Personal account"];

export const SALE_PAY_METHODS = ["Check", "Cash", "Card", "Bank transfer", "Zelle", "Venmo", "Cash App"];
export const CUSTOMER_TYPES = ["Restaurant", "Individual", "Church group", "Store or market"];
export const TAXABLE_OPTIONS = ["Yes - taxable", "No - resale (ST-5)", "No - other exempt"];
export const YES_NO = ["Yes", "No"];
export const DEADLINE_STATUS = ["Not started", "In progress", "Done", "Not needed"];
export const APPLIES_OPTIONS = ["Yes", "No", "Ask CPA"];
export const CHECKLIST_STATUS = ["Not yet", "Included", "Not needed"];
export const SALES_TAX_FREQUENCY = ["Monthly", "Quarterly", "Annual", "Not registered"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const EQUIPMENT_THRESHOLD = 2500;
export const PAYMENT_TERMS = ["Paid on delivery", "Net 7", "Net 14", "Net 15", "Net 30"];
export const DELIVERY_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const YES_NO_NA = ["Yes", "No", "Not needed"];
/** The choice that opens a box to type a name. */
export const OTHER = "Other";
/** Second one is the money-back kind (saved as a negative amount). "Other" counts like the first. */
export const SALE_KINDS = ["Sale", "Credit or refund to customer", OTHER];
export const EXPENSE_KINDS = ["Purchase", "Refund from seller", OTHER];

/**
 * Days to pay from a payment-terms label: "Net 15" or "10 days" -> that many, paid on delivery -> 0.
 * Terms typed in his own words that name no number of days -> null, so no due date is guessed.
 */
export function termsDays(terms: string | null | undefined) {
  if (!terms) return null;
  const m = terms.match(/net\s*(\d{1,3})\b/i) ?? terms.match(/\b(\d{1,3})\s*days?\b/i);
  if (m) return Number(m[1]);
  return /deliver|\bcod\b|\bcash\b/i.test(terms) ? 0 : null;
}

/** "Other farm income: Eggs", or just the category when it has no name of its own. */
export const withName = (category: string | null, name: string | null) => (category && name ? `${category}: ${name}` : (category ?? ""));
