"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import FormInput from "@/components/FormInput";
import FormTextArea from "@/components/FormTextArea";
import FormSelect from "@/components/FormSelect";
import { Form } from "@/components/ui/form";
import {
  IDisbursementPaginatedData,
  DisbursementSchema,
  TDisbursementFormData,
} from "@/features/contracts-grants/types/grants";
import { useAppDispatch, useAppSelector } from "@/hooks/useStore";
import { SubmitHandler, useForm } from "react-hook-form";
import { toast } from "sonner";
import { closeDialog } from "@/store/ui";
import {
  useCreateDisbursement,
  useUpdateDisbursement,
  useCreateSubGrantDisbursement,
  useUpdateSubGrantDisbursement
} from "../../controllers/disbursementController";
import { queryClient } from "@/constants/mainController";
import { useGetBankAccounts } from "@/features/finance/controllers/bankReconciliationController";


import { contractsGrantsFormHelp } from "@/content/fieldHelp/contractsGrants";
import SubGrantPaymentForm from "./SubGrantPaymentForm";
export default function DisbursementModal() {
  const { dialogProps } = useAppSelector((state) => state.ui.dialog);

  const disbursement =
    dialogProps?.disbursement as unknown as IDisbursementPaginatedData;

  const grantId = dialogProps?.grantId as string;
  const projectId = dialogProps?.projectId as string;
  const subGrantId = dialogProps?.subGrantId as string;
  const isSubGrant = dialogProps?.isSubGrant as boolean;

  const form = useForm<TDisbursementFormData>({
    resolver: zodResolver(DisbursementSchema),
    defaultValues: {
      amount: disbursement?.amount ?? "",
      description: disbursement?.description ?? "",
      disbursement_date: disbursement?.disbursement_date ?? "",
      disbursement_method: disbursement?.disbursement_method ?? "",
      reference_number: disbursement?.reference_number ?? "",
      project: isSubGrant ? subGrantId : (projectId ?? disbursement?.project ?? ""),
      grant: grantId ?? disbursement?.grant ?? "",
      obligation: disbursement?.obligation ?? "",
      currency: (disbursement as any)?.currency ?? "USD",
      exchange_rate: (disbursement as any)?.exchange_rate ?? "",
      bank_account: (disbursement as any)?.bank_account ?? "",
    },
  });

  // the project's bank accounts (the donor pays into the project's own account)
  const { data: bankRes } = useGetBankAccounts({ is_active: true } as any);
  const bankRows: any[] = (bankRes as any)?.data?.results ?? (Array.isArray((bankRes as any)?.data) ? (bankRes as any).data : []);
  const currency = form.watch("currency") || "USD";
  const bankOptions = bankRows
    // the project's own accounts (projectId may be the project's id or its code; grantId is its id)
    .filter((b: any) => {
      const owner = String(b.project?.id ?? b.project ?? "");
      return !(grantId || projectId) || owner === String(grantId) || owner === String(projectId);
    })
    .filter((b: any) => (b.currency || "NGN").toUpperCase() === String(currency).toUpperCase())
    .map((b: any) => ({ label: `${b.account_name} (${b.account_number}) · ${b.currency}`, value: String(b.id) }));

  const dispatch = useAppDispatch();

  // Use appropriate hooks based on context
  const { createDisbursement, isLoading: isCreateLoading } =
    useCreateDisbursement(grantId || "");

  const { createSubGrantDisbursement, isLoading: isCreateSubGrantLoading } =
    useCreateSubGrantDisbursement(subGrantId || "");

  const { updateDisbursement, isLoading: isUpdateLoading } =
    useUpdateDisbursement(grantId || "", disbursement?.id || "");

  const { updateSubGrantDisbursement, isLoading: isUpdateSubGrantLoading } =
    useUpdateSubGrantDisbursement(subGrantId || "", disbursement?.id || "");

  const disbursementMethods = [
    { label: "Bank Transfer", value: "bank_transfer" },
    { label: "Wire Transfer", value: "wire_transfer" },
    { label: "Check", value: "check" },
    { label: "Cash", value: "cash" },
    { label: "Electronic Payment", value: "electronic_payment" },
  ];

  const onSubmit: SubmitHandler<TDisbursementFormData> = async (raw) => {
    // blank optional fields are left out (the API derives the rate and the receiving account)
    const data = Object.fromEntries(
      Object.entries(raw).filter(([, v]) => v !== "" && v !== undefined && v !== null)
    ) as TDisbursementFormData;
    // Validation: Check that we have either grantId or subGrantId
    if (!grantId && !subGrantId) {
      toast.error(isSubGrant ? "Sub-Grant ID is required" : "Grant ID is required");
      return;
    }

    try {
      if (disbursement?.id) {
        // Update existing disbursement
        if (isSubGrant) {
          await updateSubGrantDisbursement(data);
        } else {
          await updateDisbursement(data);
        }
        toast.success("Disbursement Updated");
      } else {
        // Create new disbursement
        if (isSubGrant) {
          await createSubGrantDisbursement(data);
        } else {
          await createDisbursement(data);
        }
        toast.success("Disbursement Created");
      }

      // Refresh disbursements list - use appropriate query key
      if (isSubGrant) {
        queryClient.invalidateQueries({ queryKey: ["subGrantDisbursements", subGrantId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["disbursements", grantId] });
      }

      dispatch(closeDialog());
    } catch (error: any) {
      toast.error(error?.data?.message ?? error?.message ?? "Something went wrong");
    }
  };

  // paying a sub-recipient goes to Finance as a payment request (a grant disbursement is money received)
  if (isSubGrant && !disbursement?.id) {
    return (
      <SubGrantPaymentForm
        subGrantId={subGrantId}
        payeeName={dialogProps?.payeeName as string | undefined}
        onDone={() => {
          queryClient.invalidateQueries({ queryKey: ["subGrantDisbursements", subGrantId] });
          dispatch(closeDialog());
        }}
      />
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormInput
          label="Amount"
          name="amount"
          info={contractsGrantsFormHelp.disbursementAmount}
          placeholder="Enter Amount (e.g., 25000.00)"
          type="number"
          step="0.01"
          required
        />

        <FormTextArea
          label="Description"
          name="description"
          info={contractsGrantsFormHelp.disbursementDescription}
          placeholder="Enter disbursement description"
          required
        />

        <FormInput
          label="Disbursement Date"
          name="disbursement_date"
          info={contractsGrantsFormHelp.disbursementDate}
          type="date"
          required
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormSelect
            label="Currency"
            name="currency"
            placeholder="Currency the donor paid in"
            options={["USD", "NGN", "GBP", "EUR"].map((c) => ({ label: c, value: c }))}
          />
          <FormInput
            label="Exchange rate (NGN per unit)"
            name="exchange_rate"
            type="number"
            step="0.0001"
            placeholder="Blank = the rate on the date, from the rates table"
          />
        </div>

        <FormSelect
          label="Received into (project bank account)"
          name="bank_account"
          placeholder={bankOptions.length ? "Select the receiving account" : "Defaults to the project's account in this currency"}
          options={bankOptions}
        />

        <FormSelect
          label="Disbursement Method"
          name="disbursement_method"
          info={contractsGrantsFormHelp.disbursementMethod}
          placeholder="Select disbursement method"
          options={disbursementMethods}
        />

        <FormInput
          label="Reference Number"
          name="reference_number"
          info={contractsGrantsFormHelp.disbursementReference}
          placeholder="Enter reference number (optional)"
        />

        <div className="flex justify-end">
          <FormButton
            size="lg"
            loading={
              isCreateLoading ||
              isUpdateLoading ||
              isCreateSubGrantLoading ||
              isUpdateSubGrantLoading
            }
          >
            {disbursement?.id ? "Update" : "Create"} Disbursement
          </FormButton>
        </div>
      </form>
    </Form>
  );
}