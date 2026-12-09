"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FilePlus,
  FolderPlus,
  Mic,
  Upload,
  WandSparkles,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCreateDocument, useCreateFolder } from "@/hooks/use-mutations";
import { useImport } from "@/hooks/use-import";
import { useLecture } from "@/hooks/use-lecture";

interface AddButtonProps {
  button: React.ReactNode;
}

export const AddButton = ({ button }: AddButtonProps) => {
  const router = useRouter();
  const createDocument = useCreateDocument();
  const createFolder = useCreateFolder();
  const openImport = useImport((store) => store.onOpen);
  const openLecture = useLecture((store) => store.onOpen);

  const handleCreateDocument = () => {
    createDocument();
  };

  const handleCreateFolder = () => {
    createFolder();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="right"
        className="w-52"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={handleCreateFolder}
          >
            <FolderPlus className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>New folder</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={handleCreateDocument}
          >
            <FilePlus className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Blank document</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => router.push("/flashcards/create")}
          >
            <Zap className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>New flashcards</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => router.push("/quiz/create")}
          >
            <WandSparkles className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>New quiz</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer"
          onClick={() => openImport()}
        >
          <Upload className="mr-2 h-4 w-4 text-muted-foreground" />
          <span>Import</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onClick={() => openLecture()}
        >
          <Mic className="mr-2 h-4 w-4 text-muted-foreground" />
          <span>Record lecture</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
