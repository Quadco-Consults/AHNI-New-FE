"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ColumnDef } from "@tanstack/react-table";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import { usePaged } from "@/hooks/usePaged";
import { Loading } from "@/components/Loading";
import { Laptop, UserPlus } from "lucide-react";
import {
  AwaitingAccount,
  apiErrorMessage,
  useAwaitingAccounts,
  useCreateStaffAccount,
} from "@/features/hr/controllers/offerPipelineController";

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** IT: recruited staff whose onboarding HR approved. Create the work e-mail, then the ERP account on it. */
const NewStaffAccountsPage = () => {
  const { data: people = [], isLoading, error } = useAwaitingAccounts();
  const create = useCreateStaffAccount();
  const [selected, setSelected] = useState<AwaitingAccount | null>(null);
  const [email, setEmail] = useState("");
  const { pageRows, pagination } = usePaged<AwaitingAccount>(people);

  const columns: ColumnDef<AwaitingAccount>[] = [
    {
      header: "Name",
      id: "name",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-black dark:text-white">{row.original.name}</p>
          {row.original.needs_laptop && (
            <Badge className="mt-1 p-1 rounded-lg bg-yellow-50 text-yellow-500">
              <Laptop className="mr-1 h-3 w-3" /> Needs an AHNi computer
            </Badge>
          )}
        </div>
      ),
    },
    { header: "Position", id: "position", cell: ({ row }) => <p>{row.original.position}</p> },
    {
      header: "Department / location",
      id: "department",
      cell: ({ row }) => (
        <div className="text-sm">
          <p>{row.original.department}</p>
          <p className="text-muted-foreground">{row.original.location}</p>
        </div>
      ),
    },
    {
      header: "Resumes",
      id: "date_of_hire",
      cell: ({ row }) => <p className="whitespace-nowrap">{fmt(row.original.date_of_hire)}</p>,
    },
    {
      header: "Personal e-mail",
      id: "personal_email",
      cell: ({ row }) => (
        <div className="text-sm">
          <p>{row.original.personal_email}</p>
          <p className="text-muted-foreground">{row.original.phone}</p>
        </div>
      ),
    },
    {
      header: "Action",
      id: "action",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setSelected(row.original)}>
            <UserPlus className="mr-1 h-4 w-4" /> Create account
          </Button>
        </div>
      ),
    },
  ];

  const close = () => {
    setSelected(null);
    setEmail("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">New Staff Accounts</h1>
        <p className="mt-1 text-muted-foreground">
          Recruited staff whose onboarding HR has approved. Create each person&apos;s AHNi work e-mail first, then
          select them here and enter it. Their ERP account is created on the work e-mail and the login details are
          sent to that address.
        </p>
      </div>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-lg border p-6 text-center">
          <p>{apiErrorMessage(error, "This list couldn't be loaded.")}</p>
        </div>
      ) : people.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed p-10 text-center">
          <UserPlus className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <p className="font-medium">Nobody is waiting for an account</p>
          <p className="text-sm text-muted-foreground">
            People appear here when HR approves their onboarding form (advert → Offer &amp; Onboarding).
          </p>
        </div>
      ) : (
        <Card>
          <DataTable data={pageRows} columns={columns} pagination={pagination} />
        </Card>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create ERP account: {selected?.name}</DialogTitle>
            <DialogDescription>
              {selected?.position} · {selected?.department} · {selected?.location}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!selected) return;
              try {
                await create.mutateAsync({ employeeId: selected.employee_id, workEmail: email.trim() });
                close();
              } catch {
                /* toast shown */
              }
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="work-email">AHNi work e-mail (already created by IT)</Label>
              <Input
                id="work-email"
                type="email"
                autoFocus
                placeholder="firstname.lastname@ahnigeria.org.ng"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                This becomes their ERP login. The login details are e-mailed to this address, not to their personal
                e-mail ({selected?.personal_email}).
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={!email.includes("@") || create.isPending}>
                {create.isPending ? "Creating…" : "Create account"}
              </Button>
            </div>
          </form>
          {selected?.advertisement && (
            <Link
              href={`/dashboard/hr/advertisement/${selected.advertisement}?tab=offer_onboarding`}
              className="text-xs text-primary hover:underline"
            >
              View their recruitment record
            </Link>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewStaffAccountsPage;
