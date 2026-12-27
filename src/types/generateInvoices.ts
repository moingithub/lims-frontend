export interface WorkOrder {
  id: number;
  work_order_number: string;
  company_id: number; // ✅ Changed from customer (string) to company_id (number)
  company_name?: string; // <-- Optional, from API, for fallback display
  area?: string | null;
  contact_name?: string | null;
  date: string;
  cylinders: number;
  amount: number;
  status:
    | "Pending"
    | "Price Verified"
    | "In Progress"
    | "Completed"
    | "Invoiced";
  items: OrderItem[];
  mileage_fee: number; // ✅ Added additional fees
  miscellaneous_charges: number; // ✅ Added additional fees
  hourly_fee: number; // ✅ Added additional fees
  billing_reference_type: string; // ✅ Added billing reference
  billing_reference_number: string; // ✅ Added billing reference
  location?: string;
  miles?: number;
  rate_per_mile?: number;
  created_by: number;
}

export interface OrderItem {
  id: number;
  sample_checkin_id?: number;
  cylinder_number: string; // ✅ Changed from bottle_number
  analysis_number: string;
  analysis_type: string;
  analysis_method?: string;
  meter_number: string;
  well_name: string;
  rushed: boolean;
  area?: string | null;
  contact_name?: string | null;
  price: number; // ✅ Changed from rate/tax/total to simple price
  applied_rate?: number;
  sample_fee?: number;
  h2_pop_fee?: number;
  created_by: number;
}

export interface Customer {
  id: number;
  code: string;
  name: string;
}

export interface InvoiceFilters {
  company_id: number | null; // ✅ Changed from customer (string) to company_id (number)
  date_from: string;
  date_to: string;
}

export interface InvoiceTotals {
  subtotal: number;
  total: number;
  additionalFees?: number;
  mileageFee?: number;
  miscellaneousCharges?: number;
  hourlyFee?: number;
}
