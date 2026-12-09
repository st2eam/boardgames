import NotFound from "./not-found";
import { SiteDocument } from "./site-document";

export default function GlobalNotFound() {
  return <SiteDocument locale="en"><NotFound /></SiteDocument>;
}
