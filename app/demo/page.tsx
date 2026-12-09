import type { Metadata } from "next";
import { DemoSetup } from "./_components/demo-setup";
import "./demo.css";

export const metadata: Metadata = {
  title: "Setting up your demo · NotePal",
  robots: { index: false, follow: false },
};

/**
 * "Try the demo" opens this page straight away, so the click gets an
 * immediate response while the demo account is created in the background.
 */
export default function DemoPage() {
  return <DemoSetup />;
}
