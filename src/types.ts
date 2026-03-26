export type ProductVariant = {
  id: number;
  title: string;
  option1: string | null;
  option2: string | null;
  option3: string | null;
  sku: string;
  requires_shipping: boolean;
  taxable: boolean;
  featured_image: string | null;
  available: boolean;
  price: string;
  grams: number;
  compare_at_price: string | null;
  position: number;
  product_id: number;
  created_at: string;
  updated_at: string;
};

export type ProductImage = {
  id: number;
  created_at: string;
  position: number;
  updated_at: string;
  product_id: number;
  variant_ids: number[];
  src: string;
  width: number;
  height: number;
};

export type ProductOption = {
  name: string;
  position: number;
  values: string[];
};

export type Product = {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  published_at: string;
  created_at: string;
  updated_at: string;
  vendor: string;
  product_type: string;
  tags: string[];
  variants: ProductVariant[];
  images: ProductImage[];
  options: ProductOption[];
};

export type ProductsResponse = {
  products: Product[];
};

export type CartItem = {
  id: number;
  quantity: number;
  variant_id: number;
  key: string;
  title: string;
  price: number;
  original_price: number;
  discounted_price: number;
  line_price: number;
  original_line_price: number;
  total_discount: number;
  sku: string;
  grams: number;
  vendor: string;
  taxable: boolean;
  product_id: number;
  product_has_only_default_variant: boolean;
  gift_card: boolean;
  final_price: number;
  final_line_price: number;
  url: string;
  featured_image: {
    url: string;
    aspect_ratio: number;
    alt: string;
  };
  image: string;
  handle: string;
  requires_shipping: boolean;
  product_type: string;
  product_title: string;
  product_description: string;
  variant_title: string | null;
  variant_options: string[];
  options_with_values: Array<{ name: string; value: string }>;
  properties: Record<string, string>;
};

export type Cart = {
  token: string;
  note: string | null;
  attributes: Record<string, string>;
  original_total_price: number;
  total_price: number;
  total_discount: number;
  total_weight: number;
  item_count: number;
  items: CartItem[];
  requires_shipping: boolean;
  currency: string;
  items_subtotal_price: number;
};

export type AddToCartResponse = {
  id: number;
  title: string;
  price: number;
  quantity: number;
  product_id: number;
  variant_id: number;
};

export type CookieStore = {
  cookies: string;
  domain: string;
  updated_at: string;
};

export type ProductTag = "New" | "Best Seller" | "Best Sellers" | "Vegetarian" | "Microwavable";

export type NutritionData = {
  energyKj: number;
  calories: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  sodiumMg: number;
  servingSizeG: number;
};

export type NutritionCache = Record<string, NutritionData | null>;

export type Preferences = {
  exclude: string[];
  prefer: string[];
  maxBudget: number | null;
};

export type OrderItem = {
  title: string;
  quantity: number;
  price: string;
};

export type Order = {
  id: number;
  name: string;
  created_at: string;
  total_price: string;
  financial_status: string;
  fulfillment_status: string | null;
  line_items: OrderItem[];
};
