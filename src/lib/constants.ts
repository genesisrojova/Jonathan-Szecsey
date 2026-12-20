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

export const SALE_PAY_METHODS = ["Check", "Cash", "Card", "Bank transfer", "Zelle", "Venmo", "Cash App", "Other"];
export const CUSTOMER_TYPES = ["Restaurant", "Individual", "Church group", "Store or market", "Other"];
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
export const SALE_KINDS = ["Sale", "Credit or refund to customer"];
export const EXPENSE_KINDS = ["Purchase", "Refund from seller"];

/** Days to pay from a payment-terms label: "Net 15" -> 15, anything else (paid on delivery) -> 0. */
export function termsDays(terms: string | null | undefined) {
  const m = terms?.match(/net\s*(\d+)/i);
  return m ? Number(m[1]) : 0;
}
