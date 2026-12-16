import values from "../brand.json";

export type Brand = {
  name: string;
  shortName: string;
  description: string;
  domain: string;
  supportEmail: string;
};

// Every display of the product name comes from here.
export const brand: Readonly<Brand> = Object.freeze({ ...values });

export { injectBrand } from "./inject-brand";
export { BRAND_COLORS, BRAND_FONT } from "./colors";
