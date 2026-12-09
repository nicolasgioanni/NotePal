import { Plus } from "lucide-react";
import { DocumentsList } from "../documents-list";
import { AddButton } from "../add-button";
import { FavoritesSection } from "./favorites-section";
import { InsightsSection } from "./insights-section";
import { SidebarSection } from "./sidebar-section";

export function SidebarContent() {
  return (
    <div className="flex flex-col gap-y-[3px]">
      <FavoritesSection />
      <InsightsSection />
      {/* The guided tour's "Your pages" step points at this. */}
      <div data-gs="tree">
        <SidebarSection
          id="documents"
          label="Documents"
          action={
            <AddButton
              button={
                <button
                  className="nav-row-action"
                  aria-label="Add to documents"
                >
                  <Plus className="h-4 w-4" />
                </button>
              }
            />
          }
        >
          <DocumentsList />
        </SidebarSection>
      </div>
    </div>
  );
}
