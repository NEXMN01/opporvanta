import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery, useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LogOut, Save, Trash2, ShieldCheck } from "lucide-react";
import { signOut } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { FormNotice } from "@/components/auth/auth-card";
import { deleteAccount, getAccount, requireFirebase, saveProfile } from "@/lib/firebase-account";
import { firebaseErrorMessage } from "@/lib/firebase-account";
import { ROLE_LABELS, validateName } from "@/lib/auth-rules";
import { pageHead } from "@/lib/public-pages";

const accountOptions = queryOptions({ queryKey: ["my-account"], queryFn: getAccount });
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("dashboard"),
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions),
  component: AccountPage,
});

function AccountPage() {
  const { data } = useSuspenseQuery(accountOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(data.profile.full_name ?? "");
  const [country, setCountry] = useState(data.profile.country ?? "");
  const [bio, setBio] = useState(data.profile.bio ?? "");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const saving = useMutation({
    mutationFn: saveProfile,
    onSuccess: async () => {
      setNotice("Your profile has been saved.");
      await queryClient.invalidateQueries({ queryKey: ["my-account"] });
    },
    onError: (e) =>
      setError(firebaseErrorMessage(e, "Your profile could not be saved. Please try again.")),
  });
  const removing = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      await signOutUser();
    },
    onError: (e) =>
      setDeleteError(
        firebaseErrorMessage(e, "Your account could not be deleted. Please try again."),
      ),
  });

  async function signOutUser() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut(requireFirebase().auth);
    await navigate({ to: "/sign-in", replace: true });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const problem = validateName(name);
    if (problem) return setError(problem);
    saving.mutate({ full_name: name, country, bio });
  }

  return (
    <section className="site-container py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div className="min-w-0">
            <span className="eyebrow">YOUR OPPORVANTA ACCOUNT</span>
            <h1 className="mt-2 text-3xl font-bold">My account</h1>
            <p className="mt-2 break-all text-sm text-muted-foreground">{data.email}</p>
          </div>
          <Button variant="outline" onClick={signOutUser} disabled={signingOut}>
            <LogOut /> Sign out
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 py-5 text-sm">
          <ShieldCheck className="size-4 text-primary" />
          <span className="font-medium">Account permissions:</span>
          {data.roles.length ? (
            data.roles.map((role) => (
              <span key={role} className="text-muted-foreground">
                {ROLE_LABELS[role] ?? role}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">Registered user</span>
          )}
        </div>
        {error && <FormNotice tone="error">{error}</FormNotice>}
        {notice && <FormNotice tone="success">{notice}</FormNotice>}
        <form onSubmit={submit} className="space-y-5 border-t border-border py-6">
          <h2 className="text-xl font-semibold">Profile</h2>
          <div>
            <Label htmlFor="full-name">Full name</Label>
            <Input
              id="full-name"
              autoComplete="name"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="country">Country (optional)</Label>
            <Input
              id="country"
              autoComplete="country-name"
              value={country}
              maxLength={100}
              onChange={(e) => setCountry(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="bio">Bio (optional)</Label>
            <Textarea
              id="bio"
              value={bio}
              maxLength={2000}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={saving.isPending}>
            <Save />
            {saving.isPending ? "Saving…" : "Save profile"}
          </Button>
        </form>
        <div className="border-t border-border py-6">
          <h2 className="text-xl font-semibold">Delete account</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Permanently remove your account, profile and personal workspace. This cannot be undone.
            Published content and security audit records may be retained.
          </p>
          <Button
            variant="destructive"
            onClick={() => {
              setDeleting(true);
              setDeleteError("");
            }}
          >
            <Trash2 /> Delete my account
          </Button>
        </div>
        <AlertDialog
          open={deleting}
          onOpenChange={(open) => {
            if (!removing.isPending) {
              setDeleting(open);
              if (!open) {
                setPassword("");
                setConfirm("");
              }
            }
          }}
        >
          <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Your account and personal data will be permanently removed. Enter your current
                password and type DELETE to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {deleteError && <FormNotice tone="error">{deleteError}</FormNotice>}
            <div>
              <Label htmlFor="delete-password">Current password</Label>
              <Input
                id="delete-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="delete-confirm">Type DELETE</Label>
              <Input
                id="delete-confirm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={removing.isPending}>Keep account</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={confirm !== "DELETE" || !password || removing.isPending}
                onClick={() => removing.mutate({ confirm: "DELETE", password })}
              >
                {removing.isPending ? "Deleting…" : "Permanently delete account"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}
