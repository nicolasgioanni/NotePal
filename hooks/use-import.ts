import { create } from "zustand";

type ImportState = {
  isOpen: boolean;
  /** Folder to import into when opened from a folder's menu. */
  folderId: string | null;
  onOpen: (folderId?: string | null) => void;
  onClose: () => void;
};

/** Opens the import dialog from anywhere (sidebar menus, search). */
export const useImport = create<ImportState>((set) => ({
  isOpen: false,
  folderId: null,
  onOpen: (folderId) => set({ isOpen: true, folderId: folderId ?? null }),
  onClose: () => set({ isOpen: false }),
}));
