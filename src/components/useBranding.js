import { useGetBrandingQuery } from "../app/api";

const DEFAULTS = {
  name: "ELHELB GATE",
  tagline: "SMART SOLUTIONS & ELECTRONICS",
  logoUrl: "/logo.png",
  colors: null,
  defaultLocale: "ar",
};

export default function useBranding() {
  const { data } = useGetBrandingQuery();
  return data || DEFAULTS;
}
