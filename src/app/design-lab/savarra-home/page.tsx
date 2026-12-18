import type { Metadata } from "next";
import SavarraHomePage from "../../components/savarra/SavarraHomePage";

export const metadata: Metadata = {
  title: "Design lab · Savarra homepage",
  robots: { index: false, follow: false },
};

/**
 * Test copy of the Savarra homepage: the same component the homepage renders.
 * Not linked from the site, not indexed.
 */
export default function SavarraHomeLab() {
  return <SavarraHomePage />;
}
