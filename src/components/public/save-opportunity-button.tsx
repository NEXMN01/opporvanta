import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bookmark } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { db } from "@/integrations/firebase/client";
import {
  addDoc,
  collection,
  deleteDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { COLLECTIONS } from "@/integrations/firebase/collections";
import { Link } from "@tanstack/react-router";

export function SaveOpportunityButton({ opportunityId }: { opportunityId: string }) {
  const { session } = useAuth();
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function toggle() {
    if (!session?.user || !db) return;
    setSaving(true);
    setMsg("");
    try {
      const q = query(
        collection(db, COLLECTIONS.savedItems),
        where("userId", "==", session.user.uid),
        where("itemId", "==", opportunityId),
        where("itemType", "==", "opportunity"),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        setMsg("Removed from saved items.");
      } else {
        await addDoc(collection(db, COLLECTIONS.savedItems), {
          userId: session.user.uid,
          itemType: "opportunity",
          itemId: opportunityId,
          createdAt: serverTimestamp(),
        });
        setMsg("Saved.");
      }
    } catch {
      setMsg("Could not update saved items.");
    } finally {
      setSaving(false);
    }
  }

  if (!session?.user)
    return (
      <Link
        to="/sign-in"
        className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent"
      >
        <Bookmark className="size-4" /> Sign in to save
      </Link>
    );
  return (
    <div>
      <Button variant="outline" className="w-full" onClick={toggle} disabled={saving}>
        <Bookmark className="size-4" /> {saving ? "Saving…" : "Save / Unsave"}
      </Button>
      {msg && <p className="mt-1 text-xs text-muted-foreground">{msg}</p>}
    </div>
  );
}
