"use client";

/**
 * Set up your AHNi portal account (new ad hoc staff). Opened from the one-time link e-mailed when the
 * contract is accepted (HR can also share it). The person sets their own password and adds the bank
 * account their payments go to; nobody at AHNi handles either.
 */
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import Axios from "@/constants/api_management/MyHttpHelper";
import { Button } from "@/components/ui/button";
import { PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";

type Info = { name: string; email: string; has_bank_details: boolean; expires_at: string };
type Form = {
  password: string;
  password_confirm: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  sort_code: string;
  tax_identification_number: string;
};

const EMPTY: Form = {
  password: "",
  password_confirm: "",
  bank_name: "",
  account_name: "",
  account_number: "",
  sort_code: "",
  tax_identification_number: "",
};

const unwrap = (d: any) => {
  while (d && d.data !== undefined && !d.name && !d.email) d = d.data;
  return d;
};

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium text-gray-800">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-gray-500">{hint}</p>
      )}
    </div>
  );
}

const inputCls =
  "h-10 w-full rounded-md border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export default function PortalSetupPage() {
  const token = useParams<{ token: string }>()?.token;
  const [info, setInfo] = useState<Info | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "gone" | "done">("loading");
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (!token) return;
    Axios.get(`public/portal-setup/${token}/`)
      .then((r) => {
        setInfo(unwrap(r.data));
        setState("ready");
      })
      .catch(() => setState("gone"));
  }, [token]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = k === "account_number" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.password.length < 8) er.password = "Use at least 8 characters.";
    if (form.password !== form.password_confirm) er.password_confirm = "The two passwords do not match.";
    if (!form.bank_name.trim()) er.bank_name = "Enter your bank.";
    if (!form.account_name.trim()) er.account_name = "Enter the name on the account.";
    if (!/^\d{10}$/.test(form.account_number)) er.account_number = "A Nigerian account number has 10 digits.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setMessage("");
    try {
      await Axios.post(`public/portal-setup/${token}/`, form);
      setState("done");
    } catch (err: any) {
      const d = err?.response?.data;
      if (err?.response?.status === 410) setState("gone");
      setErrors(d?.data?.errors || {});
      setMessage(d?.message || "Your details could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (state === "loading") return <PublicShell width="max-w-2xl"><PublicLoading /></PublicShell>;
  if (state === "gone")
    return (
      <PublicShell width="max-w-2xl">
        <PublicMessage
          title="This link is no longer valid"
          message="It has been used, replaced by a newer link, or has expired. Ask AHNi HR to send you a new one."
          action={{ label: "Go to the portal sign-in", href: "/consultant-portal/login" }}
        />
      </PublicShell>
    );
  if (state === "done")
    return (
      <PublicShell width="max-w-2xl">
        <PublicMessage
          tone="success"
          title="Your account is ready"
          message="Your password and bank details are saved. Sign in to the AHNi portal with your e-mail address and new password."
          action={{ label: "Sign in to the portal", href: "/consultant-portal/login" }}
        />
      </PublicShell>
    );

  return (
    <PublicShell width="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Set up your AHNi portal account</h1>
      <p className="mt-1 text-gray-600">
        Welcome{info?.name ? `, ${info.name}` : ""}. This is for {info?.email}. You will use the portal for timesheets,
        reports, travel and payment requests.
      </p>

      <PublicCard className="mt-6">
        <form onSubmit={submit} className="space-y-8" noValidate>
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-gray-900">1. Choose a password</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="password" label="Password *" hint="At least 8 characters; not only numbers." error={errors.password}>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    className={`${inputCls} pr-10`}
                    value={form.password}
                    onChange={set("password")}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-gray-500"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <Field id="password_confirm" label="Type it again *" error={errors.password_confirm}>
                <input
                  id="password_confirm"
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  className={inputCls}
                  value={form.password_confirm}
                  onChange={set("password_confirm")}
                />
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-semibold text-gray-900">2. Where should your payments go?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="bank_name" label="Bank *" error={errors.bank_name}>
                <input id="bank_name" className={inputCls} value={form.bank_name} onChange={set("bank_name")} />
              </Field>
              <Field id="account_name" label="Account name *" hint="Exactly as on your bank account." error={errors.account_name}>
                <input id="account_name" className={inputCls} value={form.account_name} onChange={set("account_name")} />
              </Field>
              <Field id="account_number" label="Account number (NUBAN) *" hint="10 digits." error={errors.account_number}>
                <input
                  id="account_number"
                  inputMode="numeric"
                  autoComplete="off"
                  className={`${inputCls} font-mono tracking-wider`}
                  value={form.account_number}
                  onChange={set("account_number")}
                />
              </Field>
              <Field id="sort_code" label="Sort code (optional)" error={errors.sort_code}>
                <input id="sort_code" className={inputCls} value={form.sort_code} onChange={set("sort_code")} />
              </Field>
              <Field id="tax_identification_number" label="Tax ID / TIN (optional)" error={errors.tax_identification_number}>
                <input
                  id="tax_identification_number"
                  className={inputCls}
                  value={form.tax_identification_number}
                  onChange={set("tax_identification_number")}
                />
              </Field>
            </div>
          </section>

          {message && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
              {message}
            </p>
          )}

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save and finish"}
            </Button>
          </div>
        </form>
      </PublicCard>
    </PublicShell>
  );
}
