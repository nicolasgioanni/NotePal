"use client";

import { ChartNoAxesColumn, Waypoints } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarSection } from "./sidebar-section";

const links = [
  { href: "/stats", label: "Study stats", icon: ChartNoAxesColumn },
  { href: "/graph", label: "Graph", icon: Waypoints },
];

/** The pages that show what's in the workspace: study stats and the graph. */
export function InsightsSection() {
  const pathname = usePathname();

  return (
    <SidebarSection
      id="insights"
      label="Insights"
      className="mb-3"
    >
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="nav-row"
          data-active={pathname === href}
        >
          <Icon />
          <span className="truncate">{label}</span>
        </Link>
      ))}
    </SidebarSection>
  );
}
