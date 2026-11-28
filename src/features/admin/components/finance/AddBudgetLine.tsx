"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import FormInput from "@/components/FormInput";
import { CardContent } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { SubmitHandler, useForm } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "@/hooks/useStore";
import { closeDialog, dialogSelector } from "@/store/ui";
import { toast } from "sonner";
import {
  BudgetLineSchema,
  TBudgetLineData,
  TBudgetLineFormValues,
} from "@/features/admin/types/finance/budget-line";
import {
  useAddBudgetLineMutation,
  useUpdateBudgetLineMutation,
} from "@/features/modules/controllers/finance/budgetLineController";
import FormTextArea from "@/components/FormTextArea";
import FormMultiSelect from "@/components/FormMultiSelect";
import { useGetAllModules } from "@/features/modules/controllers/project/moduleController";
import { useGetAllInterventionAreas } from "@/features/modules/controllers/program/interventionAreaController";

const rowsOf = (res: any): any[] => res?.data?.results ?? res?.results ?? res?.data ?? [];
const toOptions = (rows: any[]) =>
  rows.map((r: any) => ({ label: r.code && r.code !== r.name ? `${r.code} - ${r.name}` : r.name, value: String(r.id) }));

const AddBudgetLine = () => {
  const { dialogProps } = useAppSelector(dialogSelector);

  const data = dialogProps?.data as unknown as TBudgetLineData;
  const form = useForm<TBudgetLineFormValues>({
    resolver: zodResolver(BudgetLineSchema),
    defaultValues: {
      name: data?.name ?? "",
      description: data?.description ?? "",
      code: data?.code ?? "",
      modules: (data?.modules ?? []).map(String),
      intervention_areas: (data?.intervention_areas ?? []).map(String),
    },
  });

  const { data: moduleRes } = useGetAllModules({ page: 1, size: 500 });
  const { data: iaRes } = useGetAllInterventionAreas({ page: 1, size: 500 });
  const moduleOptions = toOptions(rowsOf(moduleRes));
  const iaOptions = toOptions(rowsOf(iaRes));

  const [addBudgetLine, { isLoading }] = useAddBudgetLineMutation();

  const [updateBudgetLine, { isLoading: isUpdateLoading }] =
    useUpdateBudgetLineMutation();

  const dispatch = useAppDispatch();
  const onSubmit: SubmitHandler<TBudgetLineFormValues> = async (data) => {
    try {
      dialogProps?.type === "update"
        ? await updateBudgetLine({
            //@ts-ignore
            id: String(dialogProps?.data?.id),
            body: data,
          })
        : await addBudgetLine(data);
      toast.success(dialogProps?.type === "update" ? "Budget line updated" : "Budget line added");
      dispatch(closeDialog());
      form.reset();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ?? error.message ?? "Something went wrong"
      );
    }
  };
  return (
    <CardContent>
      <Form {...form}>
        <form
          action=''
          onSubmit={form.handleSubmit(onSubmit)}
          className='flex flex-col gap-y-7'
        >
          <FormInput
            label='Title'
            name='name'
            placeholder='Enter Name'
            required
          />

          <FormTextArea
            label='Description'
            placeholder='Enter Description'
            name='description'
          />

          <FormInput
            label='Code'
            name='code'
            placeholder='Enter Code'
            required
          />

          <FormMultiSelect
            label='Modules'
            name='modules'
            placeholder='Select the modules this budget line funds'
            options={moduleOptions}
          />

          <FormMultiSelect
            label='Intervention Areas'
            name='intervention_areas'
            placeholder='Select the intervention areas under this budget line'
            options={iaOptions}
          />

          <div className='flex justify-start gap-4'>
            <FormButton loading={isLoading || isUpdateLoading}>Save</FormButton>
          </div>
        </form>
      </Form>
    </CardContent>
  );
};

export default AddBudgetLine;
