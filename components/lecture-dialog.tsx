"use client";

import { useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  Folder as FolderIcon,
  Loader2,
  Mic,
  Upload,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { folderPath } from "@/components/import-dialog";
import { useLecture } from "@/hooks/use-lecture";
import { useAllDocuments, useAllFolders } from "@/hooks/use-live-data";
import {
  AUDIO_ACCEPT,
  MAX_AUDIO_FILE_LABEL,
  MAX_LECTURE_MINUTES,
} from "@/lib/lecture/limits";
import { recordingSupported } from "@/lib/lecture/recorder";
import {
  discardLecture,
  finishLectureWithPartial,
  retryLecture,
  startLectureRecording,
  uploadLecture,
} from "@/lib/lecture/session";
import { cn } from "@/lib/utils";

/** One line of the progress list. */
const Step = ({
  state,
  label,
  detail,
}: {
  state: "waiting" | "active" | "done";
  label: string;
  detail?: string;
}) => {
  const Icon = state === "done" ? CircleCheck : state === "active" ? Loader2 : Circle;
  return (
    <li className="flex items-center gap-x-2.5 text-sm">
      <Icon
        className={cn(
          "h-4 w-4 shrink-0 text-muted-foreground",
          state === "done" && "text-brand",
          state === "active" && "animate-spin motion-reduce:animate-none",
          state === "waiting" && "opacity-40"
        )}
      />
      <span className={cn(state === "waiting" && "text-muted-foreground")}>
        {label}
      </span>
      {detail && (
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {detail}
        </span>
      )}
    </li>
  );
};

const LectureBody = ({ onClose }: { onClose: () => void }) => {
  const params = useParams();
  const requestedFolderId = useLecture((store) => store.folderId);
  const phase = useLecture((store) => store.phase);
  const parts = useLecture((store) => store.parts);
  const writing = useLecture((store) => store.writing);
  const error = useLecture((store) => store.error);
  const retryable = useLecture((store) => store.retryable);
  const { folders } = useAllFolders();
  const { documents } = useAllDocuments();

  // Default destination: the folder the dialog was opened from, else the
  // folder of the note that's open, else the top level.
  const openNote = documents.find((note) => note.id === params.documentId);
  const [chosenFolderId, setChosenFolderId] = useState<string | null>();
  const wantedFolderId =
    chosenFolderId !== undefined
      ? chosenFolderId
      : (requestedFolderId ?? openNote?.parentFolderId ?? null);
  const folder = folders.find((f) => f.id === wantedFolderId);
  const folderId = folder?.id ?? null;

  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = (file?: File) => {
    if (file) void uploadLecture(file, folderId);
  };

  // Once recording, the bar at the top has the controls, so the dialog gets
  // out of the way. It stays if the microphone couldn't be opened.
  const startRecording = async () => {
    await startLectureRecording(folderId);
    if (useLecture.getState().phase === "recording") onClose();
  };

  /** Throws the lecture away and closes the dialog. */
  const discard = () => {
    discardLecture();
    onClose();
  };

  const uploaded = parts.filter(
    (status) => status === "transcribing" || status === "done"
  ).length;
  const transcribed = parts.filter((status) => status === "done").length;
  const failedParts = parts.filter((status) => status === "error").length;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Record lecture</DialogTitle>
        <DialogDescription>
          Record audio or upload a recording. It is transcribed and written up
          as a note, with the transcript underneath.
        </DialogDescription>
      </DialogHeader>

      {error && (
        <p
          className="flex items-start gap-x-2 text-sm text-destructive"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {phase === "idle" && (
        <>
          <div className="flex flex-col gap-y-2.5">
            <Button
              onClick={startRecording}
              disabled={!recordingSupported()}
              className="h-11"
            >
              <Mic className="mr-2 h-4 w-4" />
              Start recording
            </Button>
            {!recordingSupported() && (
              <p className="text-xs text-muted-foreground">
                This browser can&apos;t record audio. You can still upload a
                file.
              </p>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                uploadFile(e.dataTransfer.files[0]);
              }}
              className={cn(
                "flex w-full flex-col items-center gap-y-1.5 rounded-lg border border-dashed border-input px-4 py-5 text-center outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:border-ring focus-visible:bg-foreground/[0.03]",
                dragging && "border-brand bg-brand/[0.06] hover:bg-brand/[0.06]"
              )}
            >
              <Upload className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm">
                Upload audio: drop a file here or{" "}
                <span className="font-medium text-brand">choose one</span>
              </span>
              <span className="text-xs text-muted-foreground">
                MP3, M4A, WAV, WebM, Ogg or FLAC, up to {MAX_AUDIO_FILE_LABEL}.
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={AUDIO_ACCEPT}
              className="hidden"
              onChange={(e) => {
                uploadFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-x-3 text-sm">
            <span className="text-muted-foreground">Add to</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex h-7 min-w-0 items-center gap-x-1.5 rounded-md px-2 outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]">
                  <FolderIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">
                    {folder ? folderPath(folder, folders) : "Documents"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="max-h-64 w-60 overflow-y-auto"
              >
                {[null, ...folders].map((option) => (
                  <DropdownMenuItem
                    key={option?.id ?? "root"}
                    className="cursor-pointer"
                    onClick={() => setChosenFolderId(option?.id ?? null)}
                  >
                    <span className="truncate">
                      {option ? folderPath(option, folders) : "Documents (top level)"}
                    </span>
                    {(option?.id ?? null) === folderId && (
                      <Check className="ml-auto h-4 w-4 shrink-0 pl-0.5 text-muted-foreground" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Lectures can be up to {MAX_LECTURE_MINUTES} minutes long. The audio
            is sent to OpenAI to be transcribed and isn&apos;t saved in NotePal.
          </p>
        </>
      )}

      {(phase === "preparing" || phase === "working") && (
        <>
          <ul
            className="flex flex-col gap-y-2.5 rounded-lg border px-4 py-4"
            aria-live="polite"
          >
            {phase === "preparing" ? (
              <Step
                state="active"
                label="Preparing audio"
              />
            ) : (
              <>
                <Step
                  state={uploaded === parts.length ? "done" : "active"}
                  label="Uploading audio"
                  detail={
                    parts.length > 1 ? `${uploaded} of ${parts.length}` : undefined
                  }
                />
                <Step
                  state={
                    transcribed === parts.length
                      ? "done"
                      : uploaded > 0
                        ? "active"
                        : "waiting"
                  }
                  label="Transcribing"
                  detail={
                    parts.length > 1
                      ? `${transcribed} of ${parts.length}`
                      : undefined
                  }
                />
                <Step
                  state={writing ? "active" : "waiting"}
                  label="Writing note"
                />
              </>
            )}
          </ul>
          <div className="flex items-center justify-between gap-x-3">
            <span className="text-xs text-muted-foreground">
              A long lecture can take a minute or two. You can close this
              window meanwhile.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={discard}
            >
              Cancel
            </Button>
          </div>
        </>
      )}

      {phase === "failed" && (
        <div className="flex items-center justify-end gap-x-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={discard}
          >
            Discard
          </Button>
          {failedParts > 0 && transcribed > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void finishLectureWithPartial()}
            >
              Use what was transcribed
            </Button>
          )}
          {retryable && (
            <Button
              size="sm"
              onClick={() => void retryLecture()}
            >
              Try again
            </Button>
          )}
        </div>
      )}

    </>
  );
};

/**
 * The lecture dialog. Mounted once in the app layout; opened with useLecture.
 * Closing it doesn't end a lecture in progress: that carries on in
 * lib/lecture/session.ts and shows in the bar at the top (LectureBanner).
 */
export const LectureDialog = () => {
  const isOpen = useLecture((store) => store.isOpen);
  const onClose = useLecture((store) => store.onClose);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="gap-5 sm:max-w-md">
        <LectureBody onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};
