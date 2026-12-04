"use client";

/**
 * Stale cheques (manual md 565): unpresented cheques over two months old and what to do next:
 * review (over 60 days), investigate with the payee (over 90 days), or reverse (over 6 months).
 */
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-pill";
import { apiMessage, listRows, naira, shortDate } from "@/features/finance/utils/financeApi";

const ACTIONS: Record<string, { label: string; tone: "amber" | "orange" | "red"; hint: string }> = {
  review: { label: "Review", tone: "amber", hint: "Over 60 days: confirm the payee still expects it." },
  investigate: { label: "Investigate", tone: "orange", hint: "Over 90 days: follow up with the payee and the bank." },
  reverse: { label: "Reverse", tone: "red", hint: "Over 6 months: void the cheque and reverse the payment entry." },
};

export default function StaleChequesCard({ bankAccountId, accountName }: { bankAccountId?: string; accountName?: string }) {
  const { data: rows = [], isLoading, error } = useQuery<any[]>({
    queryKey: ["stale-cheques", bankAccountId || "all"],
    queryFn: async () => {
      try {
        const r = await AxiosWithToken.get("finance/outstanding-checks/stale/", { params: { bank_account_id: bankAccountId || undefined } });
        return listRows(r.data);
      } catch (e) {
        throw new Error(apiMessage(e, "Stale cheques could not be loaded."));
      }
    },
    refetchOnWindowFocus: false,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Stale cheques{accountName ? ` - ${accountName}` : ""}</CardTitle>
        <p className="text-xs text-muted-foreground">
          Unpresented cheques over two months old. {Object.values(ACTIONS).map((a) => a.hint).join(" ")}
        </p>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-sm text-red-700">{(error as Error).message}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cheque no.</TableHead>
                <TableHead>Payee</TableHead>
                <TableHead>Cheque date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Days outstanding</TableHead>
                <TableHead>Next step</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {isLoading ? "Loading..." : "No stale cheques"}
                  </TableCell>
                </TableRow>
              ) : rows.map((c: any) => {
                const a = ACTIONS[c.action] || { label: c.action, tone: "amber" as const, hint: "" };
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono">{c.check_number}</TableCell>
                    <TableCell>{c.payee}</TableCell>
                    <TableCell>{shortDate(c.check_date)}</TableCell>
                    <TableCell className="text-right font-mono">{naira(c.amount)}</TableCell>
                    <TableCell className="text-right">{c.days_outstanding}</TableCell>
                    <TableCell title={a.hint}><StatusPill label={a.label} tone={a.tone} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
