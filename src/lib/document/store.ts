import { create } from "zustand";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { translateAppError } from "@/lib/errors/translate";
import {
  listObjects,
  addTextObject,
  updateObject,
  deleteObject,
  cloneObject,
  setSelection,
  undo,
  redo,
  markHistory,
  bailToMark,
} from "@/generated/commands";
import type { DocumentObject, DocumentSnapshot } from "./types";

type Status = "idle" | "loading" | "ready" | "error";

interface DocumentStoreState {
  objects: DocumentObject[];
  selectedId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  status: Status;
  errorMessage: string | null;
  load(): Promise<void>;
  addTextObject(xMm: number, yMm: number, content: string, fontFamily: string, fontSizeMm: number): Promise<void>;
  updateObject(object: DocumentObject): Promise<void>;
  deleteObject(id: string): Promise<void>;
  cloneObject(id: string): Promise<void>;
  setSelection(id: string | null): void;
  undo(): Promise<void>;
  redo(): Promise<void>;
  markHistory(): void;
  bailToMark(): Promise<void>;
}

function reconcile(set: (partial: Partial<DocumentStoreState>) => void, snapshot: DocumentSnapshot) {
  set({
    objects: snapshot.objects,
    selectedId: snapshot.selectedId ?? null,
    canUndo: snapshot.canUndo,
    canRedo: snapshot.canRedo,
  });
}

export const useDocumentStore = create<DocumentStoreState>()((set, get) => ({
  objects: [],
  selectedId: null,
  canUndo: false,
  canRedo: false,
  status: "idle",
  errorMessage: null,

  load: async () => {
    if (get().status === "loading" || get().status === "ready") return;
    set({ status: "loading" });
    try {
      const snapshot = await listObjects();
      reconcile(set, snapshot);
      set({ status: "ready" });
    } catch (error) {
      console.error("Failed to load document", error);
      set({ status: "error", errorMessage: translateAppError(i18n.t, error) });
    }
  },

  addTextObject: async (xMm, yMm, content, fontFamily, fontSizeMm) => {
    try {
      const snapshot = await addTextObject({ xMm, yMm, content, fontFamily, fontSizeMm });
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  updateObject: async (object) => {
    try {
      const snapshot = await updateObject({ object });
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  deleteObject: async (id) => {
    try {
      const snapshot = await deleteObject({ id });
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  cloneObject: async (id) => {
    try {
      const snapshot = await cloneObject({ id });
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  // Optimistic fire-and-forget: update local selectedId immediately, invoke
  // async (not awaited). Ephemeral UI state, no persistence stake, no
  // blocking. If backend rejects (unknown id), next list_objects reconciles.
  setSelection: (id) => {
    set({ selectedId: id });
    setSelection({ id }).catch((error) => {
      console.error("Failed to persist selection", error);
    });
  },

  undo: async () => {
    try {
      const snapshot = await undo();
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  redo: async () => {
    try {
      const snapshot = await redo();
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },

  // Fire-and-forget: sets undo boundary at gesture start. No IPC blocking.
  markHistory: () => {
    markHistory().catch((error) => {
      console.error("Failed to mark history", error);
    });
  },

  bailToMark: async () => {
    try {
      const snapshot = await bailToMark();
      reconcile(set, snapshot);
    } catch (error) {
      toast.error(translateAppError(i18n.t, error));
    }
  },
}));
