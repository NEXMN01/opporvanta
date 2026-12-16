import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bookmark } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { db } from "@/integrations/firebase/client";
import { get, ref, remove, serverTimestamp, set } from "firebase/database";
import { savedItemPath } from "@/lib/rtdb-paths";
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
      const itemRef = ref(db, savedItemPath(session.user.uid, opportunityId));
      const snapshot = await get(itemRef);
      if (snapshot.exists()) {
        await remove(itemRef);
        setMsg("Removed from saved items.");
      } else {
        await set(itemRef, {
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
