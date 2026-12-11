import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Bounded batches prevent a large folder exhausting a server request; fail without deleting the account if cleanup is incomplete.
export async function removePrivateDocuments(userId: string) {
  const folders = [userId];
  let batches = 0;
  while (folders.length) {
    const prefix = folders.pop();
    if (!prefix) continue;
    let offset = 0;
    while (true) {
      if (++batches > 100)
        throw new Error(
          "There are too many documents to delete at once. Remove some documents and retry.",
        );
      const bucket = supabaseAdmin.storage.from("private-documents");
      const { data: items, error } = await bucket.list(prefix, {
        limit: 100,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error || !items)
        throw new Error("Your documents could not be removed. Your account has not been deleted.");
      const files = items.filter((item) => item.id).map((item) => `${prefix}/${item.name}`);
      for (const item of items) if (!item.id) folders.push(`${prefix}/${item.name}`);
      if (files.length) {
        const removed = await bucket.remove(files);
        if (removed.error)
          throw new Error(
            "Your documents could not be removed. Your account has not been deleted.",
          );
      }
      offset += items.length - files.length;
      if (items.length < 100) break;
    }
  }
}
