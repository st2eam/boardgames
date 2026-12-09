import type { ReactNode } from "react";
import { SiteDocument } from "../site-document";

export { metadata, viewport } from "../site-document";

export default function EntryLayout({ children }: { children: ReactNode }) {
  return <SiteDocument locale="en">{children}</SiteDocument>;
}
