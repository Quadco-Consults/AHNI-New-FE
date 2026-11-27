"use client";

import React from "react";
import FormInput from "@/components/FormInput";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MinusCircle } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { useGetAllItems } from "@/features/modules/controllers/config/itemController";
import { InfoTip } from '@/components/ui/info-tip';
import { procurementFormHelp } from '@/content/fieldHelp/procurement';

export type SheetLine = {
  id: string;
  description: string;
  units: string;
  days: string;
  frequency: string;
  rate_ngn: string;
  total_cost_ngn: string;
  remaining_ngn: string;
};

const naira = (v: any) => `₦${(Number(v) || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

const ExpensesForm = ({
  fields,
  watch,
  remove,
  setValue,
  costSheetLines,
}: {
  fields: any;
  remove: any;
  watch: any;
  setValue: any;
  // The chosen activity's cost sheet. When present, every line is one of these: what the cost sheet
  // says the activity needs is what is bought (procurement item) or done directly (activity item).
  costSheetLines?: SheetLine[];
}) => {
  const { control } = useFormContext();
  const fromSheet = !!costSheetLines && costSheetLines.length > 0;

  // Copy a cost sheet line's figures into the expense so its total matches the sheet
  // (units x days x frequency x rate): per-unit types multiply out into the quantity.
  const fillFromSheet = (index: number, line: SheetLine, type: string) => {
    const units = Number(line.units) || 1;
    const days = Number(line.days) || 1;
    const frequency = Number(line.frequency) || 1;
    setValue(`expenses.${index}.cost_sheet_line`, line.id);
    setValue(`expenses.${index}.description`, line.description);
    setValue(`expenses.${index}.unit_cost`, Number(line.rate_ngn) || 0);
    if (type === "SERVICE") {
      setValue(`expenses.${index}.is_service`, true);
      setValue(`expenses.${index}.quantity`, units);
      setValue(`expenses.${index}.duration`, days);
      setValue(`expenses.${index}.duration_unit`, "day");
      setValue(`expenses.${index}.num_of_facility`, 1);
      setValue(`expenses.${index}.frequency`, frequency);
    } else {
      setValue(`expenses.${index}.is_service`, false);
      setValue(`expenses.${index}.quantity`, units * days * frequency);
      setValue(`expenses.${index}.duration`, 1);
      setValue(`expenses.${index}.num_of_facility`, 1);
      setValue(`expenses.${index}.frequency`, 1);
    }
  };

  // Fetch service items (category__job_category = "SERVICE")
  const { data: serviceItems, isLoading: servicesLoading, error: servicesError } = useGetAllItems({
    page: 1,
    size: 2000000,
    category__job_category: "SERVICE",
  });

  // Fetch work items (category__job_category = "WORK")
  const { data: workItems, isLoading: workLoading, error: workError } = useGetAllItems({
    page: 1,
    size: 2000000,
    category__job_category: "WORK",
  });

  // Fetch regular items (GOODS items)
  const { data: regularItems, isLoading: regularItemsLoading, error: regularItemsError } = useGetAllItems({
    page: 1,
    size: 2000000,
    category__job_category: "GOODS",
  });

  // Map service items to options
  const serviceItemsOptions = serviceItems?.data?.results?.map(({ name, id, uom }) => ({
    label: name,
    value: id,
    uom: uom,
  })) || serviceItems?.results?.map(({ name, id, uom }) => ({
    label: name,
    value: id,
    uom: uom,
  })) || [];

  // Map work items to options
  const workItemsOptions = workItems?.data?.results?.map(({ name, id, uom }) => ({
    label: name,
    value: id,
    uom: uom,
  })) || workItems?.results?.map(({ name, id, uom }) => ({
    label: name,
    value: id,
    uom: uom,
  })) || [];

  // Map regular items (GOODS) to options
  const regularItemsResults = regularItems?.data?.results || regularItems?.results || [];
  const regularItemsOptions = regularItemsResults.map(({ name, id, uom }: any) => ({
    label: name,
    value: id,
    uom: uom,
  }));

  // Create a combined lookup map for item details (service, work, and regular items)
  const allItemsResults = [
    ...(serviceItems?.data?.results || serviceItems?.results || []),
    ...(workItems?.data?.results || workItems?.results || []),
    ...(regularItems?.data?.results || regularItems?.results || [])
  ];
  const itemsLookup = allItemsResults.reduce((acc: any, item: any) => {
    acc[item.id] = item;
    return acc;
  }, {});
  // Watch all expenses for calculation
  const watchedExpenses = watch('expenses') || [];

  // Update total costs when values change
  React.useEffect(() => {
    watchedExpenses.forEach((expense: any, index: number) => {
      const isService = expense?.is_service || false;
      let totalCost = 0;

      if (isService) {
        // For services: Total = Quantity × Days × # of Facilities × Frequency × Unit Cost
        const quantity = parseFloat(expense?.quantity || 0);
        const duration = parseFloat(expense?.duration || 1);
        const numOfFacility = parseFloat(expense?.num_of_facility || 1);
        const frequency = parseFloat(expense?.frequency || 1);
        const unitCost = parseFloat(expense?.unit_cost || 0);
        totalCost = quantity * duration * numOfFacility * frequency * unitCost;
      } else {
        // For regular items: Total = Quantity × Unit Cost
        const quantity = parseFloat(expense?.quantity || 0);
        const unitCost = parseFloat(expense?.unit_cost || 0);
        totalCost = quantity * unitCost;
      }

      // Only update if the total cost has changed to avoid infinite loops
      if (expense?.total_cost !== totalCost) {
        setValue(`expenses.${index}.total_cost`, totalCost || 0);
      }
    });
    // watch() hands back the same array object as fields change, so key the effect on its contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(watchedExpenses), setValue]);

  // optimization for number spliting is required use: .toLocaleString()
  return (
    <div>
      {/* @ts-ignore */}
      {fields.map((field, index) => {
        // Watch expense type (GOODS, SERVICE, or WORK)
        const expenseTypeValue = watch(`expenses.${index}.expense_type`);
        const isServiceLegacy = watch(`expenses.${index}.is_service`);
        const expenseType: 'GOODS' | 'SERVICE' | 'WORK' = expenseTypeValue || (isServiceLegacy ? 'SERVICE' : 'GOODS');
        const isService = expenseType === 'SERVICE';
        const isProcurement = watch(`expenses.${index}.is_procurement`) !== false;
        const sheetLineId = watch(`expenses.${index}.cost_sheet_line`);
        const sheetLine = costSheetLines?.find((l) => l.id === sheetLineId);

        return (
          <div key={`expense-${field.id}-${index}`} className='border rounded-lg p-4 mt-5 bg-gray-50'>
            <div className='grid grid-cols-2 gap-5'>
              {fromSheet && (
                <>
                  <div className='flex flex-col gap-1.5 mb-1.5'>
                    <span className='text-sm font-medium'>
                      Cost sheet line<span className='text-red-500' title='required'>*</span>
                    </span>
                    <Select
                      value={sheetLineId || undefined}
                      onValueChange={(id) => {
                        const line = costSheetLines!.find((l) => l.id === id);
                        if (line) fillFromSheet(index, line, isProcurement ? expenseType : "SERVICE");
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pick from the activity's cost sheet" />
                      </SelectTrigger>
                      <SelectContent>
                        {costSheetLines!.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.description} ({naira(l.remaining_ngn)} left of {naira(l.total_cost_ngn)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='flex flex-col gap-1.5 mb-1.5'>
                    <span className='text-sm font-medium'>How is it fulfilled?</span>
                    <Select
                      value={isProcurement ? "PROCUREMENT" : "ACTIVITY"}
                      onValueChange={(v) => {
                        const procure = v === "PROCUREMENT";
                        setValue(`expenses.${index}.is_procurement`, procure);
                        if (!procure) {
                          setValue(`expenses.${index}.item`, "");
                          setValue(`expenses.${index}.uom`, "");
                          setValue(`expenses.${index}.expense_type`, "SERVICE");
                        }
                        if (sheetLine) fillFromSheet(index, sheetLine, procure ? expenseType : "SERVICE");
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PROCUREMENT">Procurement item (bought; goes on the purchase request)</SelectItem>
                        <SelectItem value="ACTIVITY">Activity item (done/paid directly)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {isProcurement && (<>
              {/* Expense Type - First field for better UX */}
              <FormField
                control={control}
                name={`expenses.${index}.expense_type`}
                render={({ field }) => (
                  <FormItem className='flex flex-col gap-0 mb-1.5'>
                    <div className='flex items-center gap-1'>
                      <FormLabel info={false}>Expense Type</FormLabel>
                      <InfoTip label='Expense Type' content={procurementFormHelp.expenseType} />
                    </div>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Also update is_service for backward compatibility
                        setValue(`expenses.${index}.is_service`, value === 'SERVICE');
                        if (sheetLine) fillFromSheet(index, sheetLine, value);

                        // Clear selected item when expense type changes
                        setValue(`expenses.${index}.item`, '');
                        setValue(`expenses.${index}.uom`, '');
                      }}
                      value={field.value || expenseType}
                      defaultValue={expenseType}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="GOODS">Regular Item (Goods)</SelectItem>
                        <SelectItem value="SERVICE">Service/Personnel</SelectItem>
                        <SelectItem value="WORK">Work</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description/Item Name - Second field, filtered by expense type */}
              {watch(`expenses.${index}.description`) && (
                <p className="col-span-full text-xs font-medium text-gray-700">
                  {watch(`expenses.${index}.description`)}
                  {watch(`expenses.${index}.cost_sheet_line`) && <span className="ml-1 text-gray-500">(cost sheet line)</span>}
                </p>
              )}
              <FormField
                control={control}
                name={`expenses.${index}.item`}
                render={({ field }) => {
                  const { value, onChange } = field;

                  // Determine which items to show based on expense type
                  let currentItemsOptions, currentItemsLoading, currentItemsError, itemTypeLabel, itemTypeName;

                  if (expenseType === 'SERVICE') {
                    currentItemsOptions = serviceItemsOptions;
                    currentItemsLoading = servicesLoading;
                    currentItemsError = servicesError;
                    itemTypeLabel = "service items";
                    itemTypeName = "service";
                  } else if (expenseType === 'WORK') {
                    currentItemsOptions = workItemsOptions;
                    currentItemsLoading = workLoading;
                    currentItemsError = workError;
                    itemTypeLabel = "work items";
                    itemTypeName = "work item";
                  } else {
                    currentItemsOptions = regularItemsOptions;
                    currentItemsLoading = regularItemsLoading;
                    currentItemsError = regularItemsError;
                    itemTypeLabel = "regular items";
                    itemTypeName = "item";
                  }

                  return (
                    <FormItem className='flex flex-col gap-0 mb-1.5'>
                      <FormLabel>
                        Description/Item Name
                        <span className='text-red-500 ' title='required'>
                          *
                        </span>
                      </FormLabel>
                      <Select
                        onValueChange={(selectedValue) => {
                          onChange(selectedValue);
                          // Auto-populate UOM when item is selected
                          const selectedItem = itemsLookup[selectedValue];
                          if (selectedItem && selectedItem.uom) {
                            setValue(`expenses.${index}.uom`, selectedItem.uom);
                          }
                        }}
                        value={value}
                        defaultValue={value}
                        disabled={currentItemsLoading}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={
                              currentItemsLoading ? `Loading ${itemTypeLabel}...` :
                              currentItemsError ? `Error loading ${itemTypeLabel}` :
                              currentItemsOptions.length === 0 ? `No ${itemTypeLabel} available` :
                              `Select a ${itemTypeName}`
                            } />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currentItemsOptions.length > 0 ? (
                            currentItemsOptions.map((item) => (
                              <SelectItem
                                value={item.value as string}
                                key={item.value as string}
                              >
                                {item.label}
                              </SelectItem>
                            ))
                          ) : !currentItemsLoading ? (
                            <SelectItem value="no-items" disabled>
                              No {itemTypeLabel} available
                            </SelectItem>
                          ) : null}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                      {currentItemsError && (
                        <p className="text-red-500 text-xs mt-1">
                          Error loading {itemTypeLabel}: {currentItemsError.message || 'Unknown error'}
                        </p>
                      )}
                      {expenseType === 'SERVICE' && serviceItemsOptions.length === 0 && !servicesLoading && (
                        <p className="text-amber-600 text-xs mt-1">
                          💡 Create service items in Config → Items with Item Type = "SERVICE"
                        </p>
                      )}
                      {expenseType === 'WORK' && workItemsOptions.length === 0 && !workLoading && (
                        <p className="text-amber-600 text-xs mt-1">
                          💡 Create work items in Config → Items with Item Type = "WORK"
                        </p>
                      )}
                    </FormItem>
                  );
                }}
              />

              </>)}

              {/* Common Fields */}
              <FormInput
                label={isService ? '# of Persons' : 'Quantity'}
                name={`expenses.${index}.quantity`}
                type='number'
                required
              />

              <FormInput
                label='Unit Cost'
                name={`expenses.${index}.unit_cost`}
                type='number'
                step="0.01"
                required
              />

              {/* Conditional Fields Based on Type */}
              {isService && (
                <>
                  <FormInput
                    label='Duration'
                    name={`expenses.${index}.duration`}
                    type='number'
                    placeholder='e.g., 1, 3, 6, 12'
                  />

                  <FormField
                    control={control}
                    name={`expenses.${index}.duration_unit`}
                    render={({ field }) => (
                      <FormItem className='flex flex-col gap-0 mb-1.5'>
                        <FormLabel>Duration Unit</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || 'month'}
                          defaultValue='month'
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="day">Day(s)</SelectItem>
                            <SelectItem value="week">Week(s)</SelectItem>
                            <SelectItem value="month">Month(s)</SelectItem>
                            <SelectItem value="year">Year(s)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormInput
                    label='# of Facilities'
                    name={`expenses.${index}.num_of_facility`}
                    type='number'
                    placeholder='Default: 1'
                  />

                  <FormInput
                    label='# Frequency'
                    name={`expenses.${index}.frequency`}
                    type='number'
                    placeholder='How many times (default: 1)'
                  />
                </>
              )}

              <FormInput
                label='UOM (Unit of Measure)'
                name={`expenses.${index}.uom`}
                type='text'
                placeholder='Auto-populated from item'
                disabled
              />

              <div className='flex-col flex gap-5'>
                <FormInput
                  label='Total Cost'
                  name={`expenses.${index}.total_cost`}
                  type='number'
                  className='col-span-2 font-bold text-lg'
                  disabled
                />
                <Button
                  type='button'
                  variant='destructive'
                  className='w-fit'
                  onClick={() => remove(index)}
                >
                  <MinusCircle className='mr-2' />
                  Remove
                </Button>
              </div>
            </div>

            {/* Calculation Info */}
            <div className='mt-2 text-xs text-gray-600 italic'>
              {expenseType === 'SERVICE'
                ? '💡 Calculation: Quantity × # of days × # of Facilities × # Frequency × Unit Cost'
                : '💡 Calculation: Quantity × Unit Cost'}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ExpensesForm;
