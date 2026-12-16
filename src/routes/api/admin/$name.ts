import { createFileRoute } from "@tanstack/react-router";
import {
  requireAdminActor,
  requireRole,
  writeAuditLog,
  safeString,
  optionalString,
} from "@/server/admin-auth";
import { adminAuth, adminRtdb } from "@/server/firebase-admin";
import {
  adminDb,
  type AdminDocumentSnapshot,
  type AdminQuerySnapshot,
} from "@/server/rtdb-adapter";
import { ref, remove, set } from "firebase-admin/database";
import { canAssignRole, type AdminRole } from "@/lib/admin/roles";
import { PUBLIC_OPPORTUNITIES_PATH, rtdbKey } from "@/lib/rtdb-paths";

type Json = Record<string, unknown>;
function ok(result: unknown) {
  return Response.json({ ok: true, result });
}
function bad(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}
async function readBody(request: Request): Promise<Json> {
  const body = (await request.json().catch(() => ({}))) as { data?: Json };
  return (body?.data && typeof body.data === "object" ? body.data : {}) as Json;
}
function ts(v: unknown): Date | null {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v === "string" || typeof v === "number") {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (
    typeof v === "object" &&
    v &&
    "toDate" in v &&
    typeof (v as { toDate: () => Date }).toDate === "function"
  )
    return (v as { toDate: () => Date }).toDate();
  return null;
}
function docData(doc: AdminDocumentSnapshot) {
  const data = doc.data() || {};
  const out: Record<string, unknown> = { id: doc.id };
  for (const [k, v] of Object.entries(data)) {
    if (
      v &&
      typeof v === "object" &&
      "toDate" in (v as object) &&
      typeof (v as { toDate: () => Date }).toDate === "function"
    )
      out[k] = (v as { toDate: () => Date }).toDate().toISOString();
    else if (v instanceof Date) out[k] = v.toISOString();
    else out[k] = v;
  }
  return out;
}

const PUBLIC_OPPORTUNITY_FIELDS = [
  "id",
  "title",
  "slug",
  "organizationName",
  "category",
  "country",
  "shortDescription",
  "description",
  "deadline",
  "openingDate",
  "workArrangement",
  "verificationStatus",
  "latestVerificationId",
  "featured",
  "officialApplicationUrl",
  "sourceUrl",
  "eligibility",
  "benefits",
  "requirements",
  "educationRequirements",
  "experienceRequirements",
  "requiredDocuments",
  "compensation",
  "publishedAt",
  "lastVerifiedAt",
  "geographicCoverage",
  "publicationStatus",
  "visibility",
  "updatedAt",
];

async function syncPublicOpportunity(id: string) {
  const snapshot = await adminDb().collection("opportunities").doc(id).get();
  if (!snapshot.exists) {
    await remove(ref(adminRtdb(), `${PUBLIC_OPPORTUNITIES_PATH}/${rtdbKey(id)}`));
    return;
  }
  const data = docData(snapshot);
  if (data["publicationStatus"] !== "published" || data["visibility"] !== "public") {
    await remove(ref(adminRtdb(), `${PUBLIC_OPPORTUNITIES_PATH}/${rtdbKey(id)}`));
    return;
  }
  const publicRecord: Record<string, unknown> = {};
  for (const key of PUBLIC_OPPORTUNITY_FIELDS) {
    if (key in data) publicRecord[key] = data[key];
  }
  await set(ref(adminRtdb(), `${PUBLIC_OPPORTUNITIES_PATH}/${rtdbKey(id)}`), publicRecord);
}

async function handle(name: string, request: Request) {
  const data = await readBody(request);
  const db = adminDb();

  if (name === "me") {
    const actor = await requireAdminActor(request);
    return ok(actor);
  }

  if (name === "overview") {
    const actor = await requireAdminActor(request);
    const [opps, reports, audits] = await Promise.all([
      db.collection("opportunities").get(),
      db.collection("opportunityReports").get(),
      db
        .collection("auditLogs")
        .orderBy("createdAt", "desc")
        .limit(8)
        .get()
        .catch(async () => ({ docs: [] }) as unknown as AdminQuerySnapshot),
    ]);
    const byStatus: Record<string, number> = {};
    let pendingReviews = 0;
    const now = new Date();
    let expired = 0;
    for (const d of opps.docs) {
      const s = String(d.data()["publicationStatus"] || "draft");
      byStatus[s] = (byStatus[s] || 0) + 1;
      if (s === "pending_review") pendingReviews++;
      const deadline = ts(d.data()["deadline"]);
      if (deadline && deadline < now && s === "published") expired++;
    }
    let openReports = 0;
    for (const d of reports.docs) {
      if (String(d.data()["status"] || "open") === "open") openReports++;
    }
    return ok({
      totalOpportunities: opps.size,
      byStatus,
      pendingReviews,
      openReports,
      expiredPublished: expired,
      recentAudit: audits.docs.map(docData),
      actorRole: actor.role,
    });
  }

  if (name === "list") {
    const actor = await requireAdminActor(request);
    const collection = safeString(data["collection"], 60);
    const allowed = new Set([
      "opportunities",
      "opportunityCategories",
      "organizations",
      "resources",
      "resourceCategories",
      "learningPlatforms",
      "courses",
      "educationalVideos",
      "roadmaps",
      "roadmapStages",
      "careerGuides",
      "careerTemplates",
      "careerArticles",
      "opportunityReports",
      "opportunityVerifications",
      "siteSettings",
    ]);
    if (!allowed.has(collection)) return bad("Unknown collection.");
    if (
      collection === "opportunityReports" &&
      !["super_admin", "administrator", "opportunity_reviewer"].includes(actor.role)
    )
      return bad("Access denied.", 403);
    const snap = await db.collection(collection).limit(300).get();
    let items = snap.docs.map(docData);
    const q = safeString(data["q"], 120).toLowerCase();
    if (q) items = items.filter((it) => JSON.stringify(it).toLowerCase().includes(q));
    const status = safeString(data["status"], 40);
    if (status)
      items = items.filter(
        (it) =>
          String(it["publicationStatus"] || it["status"] || it["verificationStatus"] || "") ===
          status,
      );
    items.sort((a, b) =>
      String(b["createdAt"] || b["updatedAt"] || "").localeCompare(
        String(a["createdAt"] || a["updatedAt"] || ""),
      ),
    );
    const page = Math.max(1, Number(data["page"] || 1));
    const pageSize = Math.min(50, Math.max(5, Number(data["pageSize"] || 20)));
    const total = items.length;
    const start = (page - 1) * pageSize;
    return ok({ items: items.slice(start, start + pageSize), total, page, pageSize });
  }

  if (name === "get") {
    await requireAdminActor(request);
    const collection = safeString(data["collection"], 60);
    const id = safeString(data["id"], 120);
    const allowed = new Set([
      "opportunities",
      "opportunityCategories",
      "organizations",
      "resources",
      "resourceCategories",
      "learningPlatforms",
      "courses",
      "educationalVideos",
      "roadmaps",
      "roadmapStages",
      "careerGuides",
      "careerTemplates",
      "careerArticles",
      "opportunityReports",
      "opportunityVerifications",
      "siteSettings",
    ]);
    if (!allowed.has(collection) || !id) return bad("Invalid request.");
    const snap = await db.collection(collection).doc(id).get();
    if (!snap.exists) return bad("Not found.", 404);
    return ok(docData(snap));
  }

  if (name === "save") {
    const actor = await requireRole(request, [
      "super_admin",
      "administrator",
      "editor",
      "opportunity_reviewer",
    ]);
    const collection = safeString(data["collection"], 60);
    const id = optionalString(data["id"], 120);
    const values = (
      data["values"] && typeof data["values"] === "object" ? data["values"] : {}
    ) as Record<string, unknown>;
    const allowed = new Set([
      "opportunities",
      "opportunityCategories",
      "organizations",
      "resources",
      "resourceCategories",
      "learningPlatforms",
      "courses",
      "educationalVideos",
      "roadmaps",
      "roadmapStages",
      "careerGuides",
      "careerTemplates",
      "careerArticles",
      "siteSettings",
    ]);
    if (!allowed.has(collection)) return bad("Unknown collection.");
    if (collection === "organizations" && !["super_admin", "administrator"].includes(actor.role))
      return bad("Access denied.", 403);
    if (collection === "siteSettings" && !["super_admin", "administrator"].includes(actor.role))
      return bad("Access denied.", 403);
    if (actor.role === "opportunity_reviewer" && values["publicationStatus"] === "published")
      return bad("Reviewers cannot publish.", 403);
    const now = new Date();
    const payload: Record<string, unknown> = {};
    const common = [
      "name",
      "title",
      "slug",
      "description",
      "shortDescription",
      "category",
      "country",
      "organizationName",
      "organizationId",
      "website",
      "officialWebsite",
      "careersUrl",
      "scholarshipsUrl",
      "officialApplicationUrl",
      "sourceUrl",
      "coverage",
      "geographicCoverage",
      "workArrangement",
      "responsibilities",
      "eligibility",
      "educationRequirements",
      "experienceRequirements",
      "requiredDocuments",
      "benefits",
      "compensation",
      "publicationStatus",
      "visibility",
      "verificationStatus",
      "featured",
      "status",
      "url",
      "provider",
      "level",
      "duration",
      "format",
      "cost",
      "language",
      "summary",
      "content",
      "body",
      "value",
      "contactEmail",
      "contactPhone",
      "address",
      "headline",
      "link",
      "imageUrl",
      "order",
      "roadmapId",
      "stageId",
      "resourceType",
      "notes",
    ];
    for (const k of common) if (k in values) payload[k] = values[k];
    for (const dateKey of [
      "deadline",
      "openingDate",
      "publishedAt",
      "lastVerifiedAt",
      "dateChecked",
    ]) {
      if (dateKey in values) payload[dateKey] = ts(values[dateKey]);
    }
    if ("featured" in payload) payload["featured"] = Boolean(payload["featured"]);
    if (collection === "opportunities") {
      const title = safeString(payload["title"], 200);
      const org = safeString(payload["organizationName"], 200);
      const sourceUrl = safeString(payload["sourceUrl"], 500);
      const applyUrl = safeString(payload["officialApplicationUrl"], 500);
      if (!title || !org) return bad("Title and organization name are required.");
      if (
        (payload["publicationStatus"] === "published" ||
          payload["publicationStatus"] === "pending_review") &&
        (!sourceUrl || !applyUrl)
      )
        return bad(
          "Source URL and official application URL are required before review or publishing.",
        );
      if (payload["publicationStatus"] === "published") {
        const verificationId = safeString(values["latestVerificationId"], 120);
        if (!verificationId)
          return bad("A recorded verification review is required before publishing.");
        const ver = await db.collection("opportunityVerifications").doc(verificationId).get();
        if (!ver.exists) return bad("Verification record not found.");
        payload["latestVerificationId"] = verificationId;
        payload["verificationStatus"] = ver.data()?.["status"] || "verified";
        payload["lastVerifiedAt"] = ver.data()?.["dateChecked"] || now;
        payload["publishedAt"] = payload["publishedAt"] || now;
      }
      payload["slug"] =
        safeString(payload["slug"], 200) ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
          .slice(0, 80);
      if (!payload["workArrangement"]) payload["workArrangement"] = "not_specified";
      if (!payload["visibility"]) payload["visibility"] = "public";
    }
    if (collection === "opportunityCategories" || collection === "resourceCategories") {
      if (!safeString(payload["name"], 120)) return bad("Name is required.");
      payload["slug"] =
        safeString(payload["slug"], 120) ||
        safeString(payload["name"], 120)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
    }
    if (collection === "organizations") {
      if (!safeString(payload["name"], 200)) return bad("Organization name is required.");
    }
    if (
      [
        "resources",
        "learningPlatforms",
        "courses",
        "educationalVideos",
        "roadmaps",
        "careerGuides",
        "careerTemplates",
        "careerArticles",
        "roadmapStages",
      ].includes(collection)
    ) {
      const label = safeString(payload["title"], 200) || safeString(payload["name"], 200);
      if (!label) return bad("A title or name is required.");
    }
    payload["updatedAt"] = now;
    payload["updatedBy"] = actor.uid;
    if (!id) {
      payload["createdAt"] = now;
      payload["createdBy"] = actor.uid;
      const ref = await db.collection(collection).add(payload);
      await writeAuditLog({
        actor,
        action: "create",
        targetType: collection,
        targetId: ref.id,
        summary: `Created ${collection} ${ref.id}`,
        after: payload,
      });
      return ok({ id: ref.id });
    }
    const ref = db.collection(collection).doc(id);
    const beforeSnap = await ref.get();
    if (!beforeSnap.exists) return bad("Not found.", 404);
    await ref.set(payload, { merge: true });
    await writeAuditLog({
      actor,
      action: "update",
      targetType: collection,
      targetId: id,
      summary: `Updated ${collection} ${id}`,
      before: docData(beforeSnap),
      after: payload,
    });
    return ok({ id });
  }

  if (name === "delete") {
    const actor = await requireRole(request, ["super_admin", "administrator", "editor"]);
    const collection = safeString(data["collection"], 60);
    const id = safeString(data["id"], 120);
    const allowed = new Set([
      "opportunities",
      "opportunityCategories",
      "organizations",
      "resources",
      "resourceCategories",
      "learningPlatforms",
      "courses",
      "educationalVideos",
      "roadmaps",
      "roadmapStages",
      "careerGuides",
      "careerTemplates",
      "careerArticles",
      "siteSettings",
      "opportunityVerifications",
    ]);
    if (!allowed.has(collection) || !id) return bad("Invalid request.");
    const ref = db.collection(collection).doc(id);
    const before = await ref.get();
    if (!before.exists) return bad("Not found.", 404);
    if (collection === "opportunities" || collection === "organizations") {
      await ref.set(
        {
          publicationStatus: "archived",
          archivedAt: new Date(),
          archivedBy: actor.uid,
          updatedAt: new Date(),
        },
        { merge: true },
      );
      await writeAuditLog({
        actor,
        action: "archive",
        targetType: collection,
        targetId: id,
        summary: `Archived ${collection} ${id}`,
        before: docData(before),
      });
      return ok({ archived: true });
    }
    if (
      !["super_admin", "administrator"].includes(actor.role) &&
      collection !== "opportunityCategories"
    )
      return bad("Access denied.", 403);
    await ref.delete();
    await writeAuditLog({
      actor,
      action: "delete",
      targetType: collection,
      targetId: id,
      summary: `Deleted ${collection} ${id}`,
      before: docData(before),
    });
    return ok({ deleted: true });
  }

  if (name === "review-queue") {
    const actor = await requireRole(request, [
      "super_admin",
      "administrator",
      "editor",
      "opportunity_reviewer",
    ]);
    const all = await db.collection("opportunities").get();
    const pending = all.docs
      .map(docData)
      .filter((d) => d["publicationStatus"] === "pending_review");
    const reports = await db.collection("opportunityReports").get();
    const openReports = reports.docs
      .map(docData)
      .filter((r) => String(r["status"] || "open") === "open");
    return ok({ pending, openReports, actorRole: actor.role });
  }

  if (name === "verify-opportunity") {
    const actor = await requireRole(request, [
      "super_admin",
      "administrator",
      "opportunity_reviewer",
    ]);
    const opportunityId = safeString(data["opportunityId"], 120);
    const status = safeString(data["status"], 40) || "verified";
    if (!opportunityId) return bad("Opportunity is required.");
    if (!["verified", "unverified", "under_review", "reported"].includes(status))
      return bad("Invalid status.");
    const oppRef = db.collection("opportunities").doc(opportunityId);
    const opp = await oppRef.get();
    if (!opp.exists) return bad("Opportunity not found.", 404);
    const verification = {
      opportunityId,
      sourceOrganization:
        safeString(data["sourceOrganization"], 200) ||
        String(opp.data()?.["organizationName"] || ""),
      originalUrl: safeString(data["originalUrl"], 500) || String(opp.data()?.["sourceUrl"] || ""),
      dateChecked: ts(data["dateChecked"]) || new Date(),
      notes: safeString(data["notes"], 2000),
      status,
      reviewerUid: actor.uid,
      reviewerEmail: actor.email,
      createdAt: new Date(),
    };
    const verRef = await db.collection("opportunityVerifications").add(verification);
    await oppRef.set(
      {
        verificationStatus: status,
        lastVerifiedAt: verification.dateChecked,
        latestVerificationId: verRef.id,
        updatedAt: new Date(),
        updatedBy: actor.uid,
      },
      { merge: true },
    );
    await writeAuditLog({
      actor,
      action: "verify",
      targetType: "opportunities",
      targetId: opportunityId,
      summary: `Recorded verification ${status} for opportunity ${opportunityId}`,
      after: verification,
    });
    return ok({ id: verRef.id });
  }

  if (name === "resolve-report") {
    const actor = await requireRole(request, [
      "super_admin",
      "administrator",
      "opportunity_reviewer",
    ]);
    const reportId = safeString(data["reportId"], 120);
    const decision = safeString(data["decision"], 40);
    const note = safeString(data["note"], 2000);
    if (!reportId || !decision) return bad("Report and decision are required.");
    const ref = db.collection("opportunityReports").doc(reportId);
    const snap = await ref.get();
    if (!snap.exists) return bad("Report not found.", 404);
    const before = docData(snap);
    await ref.set(
      {
        status: "resolved",
        decision,
        resolutionNote: note,
        resolvedBy: actor.uid,
        resolvedByEmail: actor.email,
        resolvedAt: new Date(),
        updatedAt: new Date(),
      },
      { merge: true },
    );
    await writeAuditLog({
      actor,
      action: "resolve_report",
      targetType: "opportunityReports",
      targetId: reportId,
      summary: `Resolved report ${reportId}: ${decision}`,
      before,
      after: { decision, note },
    });
    return ok({ id: reportId });
  }

  if (name === "users") {
    const actor = await requireRole(request, ["super_admin"]);
    const q = safeString(data["q"], 120).toLowerCase();
    const roleFilter = safeString(data["role"], 40);
    const result = await adminAuth().listUsers(1000);
    let users = result.users.map((u) => {
      const role =
        typeof u.customClaims?.["role"] === "string"
          ? (u.customClaims["role"] as string)
          : "registered_user";
      return {
        uid: u.uid,
        email: u.email || "",
        displayName: u.displayName || "",
        disabled: u.disabled,
        role,
        createdAt: u.metadata.creationTime,
        lastSignIn: u.metadata.lastSignInTime || null,
      };
    });
    if (q)
      users = users.filter((u) =>
        (u.email + " " + u.displayName + " " + u.uid).toLowerCase().includes(q),
      );
    if (roleFilter) users = users.filter((u) => u.role === roleFilter);
    users.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    const page = Math.max(1, Number(data["page"] || 1));
    const pageSize = Math.min(50, Math.max(5, Number(data["pageSize"] || 20)));
    const total = users.length;
    const start = (page - 1) * pageSize;
    return ok({
      items: users.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      actorRole: actor.role,
    });
  }

  if (name === "set-role") {
    const actor = await requireRole(request, ["super_admin"]);
    const uid = safeString(data["uid"], 128);
    const role = safeString(data["role"], 40);
    if (!uid) return bad("User is required.");
    const allowedRoles = [
      "registered_user",
      "organization",
      "opportunity_reviewer",
      "editor",
      "administrator",
      "super_admin",
    ];
    if (!allowedRoles.includes(role)) return bad("Invalid role.");
    if (uid === actor.uid) return bad("You cannot change your own role.");
    if (actor.role !== "super_admin") return bad("Only a super admin can change roles.", 403);
    const target = await adminAuth().getUser(uid);
    const beforeRole =
      typeof target.customClaims?.["role"] === "string"
        ? target.customClaims["role"]
        : "registered_user";
    const existingClaims = (target.customClaims || {}) as Record<string, unknown>;
    const nextClaims = { ...existingClaims };
    if (role === "registered_user") delete nextClaims["role"];
    else nextClaims["role"] = role;
    await adminAuth().setCustomUserClaims(uid, nextClaims);
    await writeAuditLog({
      actor,
      action: "role_change",
      targetType: "users",
      targetId: uid,
      summary: `Changed role for ${target.email || uid} from ${String(beforeRole)} to ${role}`,
      before: { role: beforeRole },
      after: { role },
    });
    return ok({ uid, role });
  }

  if (name === "audit-logs") {
    await requireRole(request, ["super_admin"]);
    const q = safeString(data["q"], 120).toLowerCase();
    const action = safeString(data["action"], 60);
    const targetType = safeString(data["targetType"], 60);
    const snap = await db
      .collection("auditLogs")
      .orderBy("createdAt", "desc")
      .limit(300)
      .get()
      .catch(async () => {
        const all = await db.collection("auditLogs").get();
        return all;
      });
    let items = snap.docs.map(docData);
    items.sort((a, b) => String(b["createdAt"] || "").localeCompare(String(a["createdAt"] || "")));
    if (q) items = items.filter((i) => JSON.stringify(i).toLowerCase().includes(q));
    if (action) items = items.filter((i) => i["action"] === action);
    if (targetType) items = items.filter((i) => i["targetType"] === targetType);
    const page = Math.max(1, Number(data["page"] || 1));
    const pageSize = Math.min(50, Math.max(5, Number(data["pageSize"] || 20)));
    const total = items.length;
    const start = (page - 1) * pageSize;
    return ok({ items: items.slice(start, start + pageSize), total, page, pageSize });
  }

  if (name === "public-opportunities") {
    const q = safeString(data["q"], 120).toLowerCase();
    const category = safeString(data["category"], 60).toLowerCase();
    const country = safeString(data["country"], 60).toLowerCase();
    const arrangement = safeString(data["workArrangement"], 40);
    const sort = safeString(data["sort"], 30) || "newest";
    const now = new Date();
    const snap = await db.collection(PUBLIC_OPPORTUNITIES_PATH).get();
    let items = snap.docs
      .map(docData)
      .filter((it) => it["publicationStatus"] === "published" && it["visibility"] === "public");
    items = items.map((it) => {
      const deadline = it["deadline"] ? new Date(String(it["deadline"])) : null;
      let displayStatus = "Open";
      if (deadline && !Number.isNaN(deadline.getTime())) {
        if (deadline < now) displayStatus = "Closed";
        else if (deadline.getTime() - now.getTime() < 7 * 24 * 3600 * 1000)
          displayStatus = "Closing Soon";
      }
      return { ...it, displayStatus };
    });
    if (q)
      items = items.filter((it) =>
        `${it["title"] || ""} ${it["organizationName"] || ""} ${it["shortDescription"] || ""} ${it["description"] || ""} ${it["country"] || ""}`
          .toLowerCase()
          .includes(q),
      );
    if (category)
      items = items.filter(
        (it) =>
          String(it["category"] || "").toLowerCase() === category ||
          (category === "other" &&
            !["jobs", "scholarships", "internships", "fellowships", "grants"].includes(
              String(it["category"] || "").toLowerCase(),
            )),
      );
    if (country)
      items = items.filter((it) =>
        String(it["country"] || "")
          .toLowerCase()
          .includes(country),
      );
    if (arrangement)
      items = items.filter((it) => String(it["workArrangement"] || "") === arrangement);
    if (sort === "deadline")
      items.sort((a, b) =>
        String(a["deadline"] || "9999").localeCompare(String(b["deadline"] || "9999")),
      );
    else
      items.sort((a, b) =>
        String(b["publishedAt"] || b["createdAt"] || "").localeCompare(
          String(a["publishedAt"] || a["createdAt"] || ""),
        ),
      );
    const page = Math.max(1, Number(data["page"] || 1));
    const pageSize = Math.min(24, Math.max(6, Number(data["pageSize"] || 12)));
    const total = items.length;
    const start = (page - 1) * pageSize;
    return ok({ items: items.slice(start, start + pageSize), total, page, pageSize });
  }

  if (name === "public-opportunity") {
    const id = safeString(data["id"], 120);
    const slug = safeString(data["slug"], 200);
    let doc = id ? await db.collection(PUBLIC_OPPORTUNITIES_PATH).doc(id).get() : null;
    if (!doc?.exists && slug) {
      const s = await db
        .collection(PUBLIC_OPPORTUNITIES_PATH)
        .where("slug", "==", slug)
        .limit(1)
        .get();
      doc = s.docs[0] || null;
    }
    if (!doc || !doc.exists) return bad("Not found.", 404);
    const item = docData(doc);
    if (item["publicationStatus"] !== "published" || item["visibility"] !== "public")
      return bad("Not found.", 404);
    let verification = null;
    const verId = String(item["latestVerificationId"] || "");
    if (verId) {
      const v = await db.collection("opportunityVerifications").doc(verId).get();
      if (v.exists) verification = docData(v);
    }
    return ok({ ...item, verification });
  }

  if (name === "public-insights") {
    const [opps, reports] = await Promise.all([
      db.collection("opportunities").get(),
      db.collection("opportunityReports").get(),
    ]);
    const now = new Date();
    const soon = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
    const published = opps.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((d) => d["publicationStatus"] === "published" && d["visibility"] === "public");
    const open = published.filter((d) => {
      const dl = ts(d["deadline"]);
      return !dl || dl >= now;
    });
    const closingSoon = open.filter((d) => {
      const dl = ts(d["deadline"]);
      return dl && dl >= now && dl <= soon;
    });
    const byCategory: Record<string, number> = {};
    for (const d of open) {
      const c = String(d["category"] || "Other");
      byCategory[c] = (byCategory[c] || 0) + 1;
    }
    const verifiedCount = published.filter((d) => d["latestVerificationId"]).length;
    const reportsReceived = reports.size;
    const reportsResolved = reports.docs.filter((d) => String(d["status"]) === "resolved").length;
    let lastUpdate: string | null = null;
    for (const d of opps.docs) {
      const u = ts(d.data()["updatedAt"]) || ts(d.data()["publishedAt"]);
      if (u && (!lastUpdate || u.toISOString() > lastUpdate)) lastUpdate = u.toISOString();
    }
    return ok({
      openCount: open.length,
      closingSoonCount: closingSoon.length,
      byCategory,
      verifiedCount,
      publishedCount: published.length,
      verificationRate: published.length ? Math.round((verifiedCount / published.length) * 100) : 0,
      reportsReceived,
      reportsResolved,
      lastUpdate,
    });
  }

  if (name === "submit-report") {
    const token = (request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return bad("Sign in to report an issue.", 401);
    const decoded = await adminAuth().verifyIdToken(token, true);
    const opportunityId = safeString(data["opportunityId"], 120);
    const reason = safeString(data["reason"], 60);
    const details = safeString(data["details"], 2000);
    const email = safeString(data["email"], 200);
    const allowedReasons = new Set([
      "fake",
      "payment",
      "impersonation",
      "broken_link",
      "expired",
      "incorrect",
      "misleading",
      "other",
    ]);
    if (!opportunityId || !allowedReasons.has(reason) || details.length < 10)
      return bad("Please provide the opportunity, a reason, and details (at least 10 characters).");
    const since = new Date(Date.now() - 3600 * 1000);
    const recent = await db
      .collection("opportunityReports")
      .where("reporterId", "==", decoded.uid)
      .get();
    const recentCount = recent.docs.filter((d) => {
      const c = ts(d.data()["createdAt"]);
      return c && c >= since;
    }).length;
    if (recentCount >= 5)
      return bad("Too many reports submitted recently. Please try again later.", 429);
    const ref = await db.collection("opportunityReports").add({
      opportunityId,
      reason,
      details,
      email: email || decoded.email || null,
      reporterId: decoded.uid,
      status: "open",
      createdAt: new Date(),
    });
    return ok({ id: ref.id });
  }

  return bad("Unknown action.", 404);
}

export const Route = createFileRoute("/api/admin/$name")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          return await handle(params.name, request);
        } catch (e) {
          const message = e instanceof Error ? e.message : "The request could not be completed.";
          const status = /denied/i.test(message) ? 403 : /sign-in/i.test(message) ? 401 : 400;
          return bad(message, status);
        }
      },
    },
  },
});
