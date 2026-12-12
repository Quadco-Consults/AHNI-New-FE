"use client";

import { Button } from "@/components/ui/button";
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogHeader,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DialogClose } from "@radix-ui/react-dialog";
import { CalendarIcon } from 'lucide-react';
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { addMonths, differenceInCalendarDays, format } from "date-fns";
import {
  EOI_MIN_MONTHS,
  OPEN_TENDER_ADVERT_MAX_DAYS,
  OPEN_TENDER_ADVERT_MIN_DAYS,
  cleanMessage,
  extractProblems,
} from "@/features/procurement/controllers/complianceController";
import { PolicyProblems } from "@/features/procurement/components/compliance/ComplianceUi";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import logoPng from "assets/imgs/logo.png";
import { Icon } from "@iconify/react";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { RouteEnum } from "@/constants/RouterConstants";
import FormTextArea from "@/components/FormTextArea";
import FormInput from "@/components/FormInput";
import React, { useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Upload as UploadFile } from 'lucide-react';
import { useGetAllCategoriesManager } from "@/features/modules/controllers/config/categoryController";
import { Checkbox } from "@/components/ui/checkbox";
import { CategoryResultsData } from "@/features/admin/types/config/category";
import { EOISchema } from "@/features/procurement/types/procurement-validator";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loading, LoadingSpinner } from "@/components/Loading";
import {
  useGetAllEois,
  useCreateEoi,
  useUpdateEoi,
} from "@/features/procurement/controllers/eoiController";
import { toast } from "sonner";
import FormButton from "@/components/FormButton";
import { EOIResultsData } from "@/features/procurement/types/eoi";
import FormSelect from "@/components/FormSelectField";
import { SelectContent, SelectItem } from "@/components/ui/select";
import { TFinancialYearData } from "@/features/admin/types/config/financial-year";
import { useGetAllFinancialYearsManager } from "@/features/modules/controllers/config/financialYearController";
import DeleteIcon from "@/components/icons/DeleteIcon";
import { useQueryClient } from "@tanstack/react-query";
import { EOIDataTable } from "./EOIDataTable";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { InfoTip } from '@/components/ui/info-tip';
import { procurementFormHelp } from '@/content/fieldHelp/procurement';

const EOI = () => {
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [eoiServerProblems, setEoiServerProblems] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [categorySearchParams, setCategorySearchParams] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingEoi, setEditingEoi] = useState<EOIResultsData | null>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log("File change event triggered");
    console.log("Files:", event.target.files);
    if (event.target.files && event.target.files.length > 0) {
      const selectedFile = event.target.files[0];
      console.log("File selected:", selectedFile);
      console.log("File name:", selectedFile.name);
      console.log("File size:", selectedFile.size);
      setFile(selectedFile);
    }
  };
  const { data, isLoading, refetch } = useGetAllEois({});

  const {
    createEoi,
    isLoading: createEoiLoading,
  } = useCreateEoi();

  const {
    updateEoi,
    isLoading: updateEoiLoading,
  } = useUpdateEoi(editingEoi?.id || "");

  const { data: financialYear, isLoading: financialYearLoading } =
    useGetAllFinancialYearsManager({});

  const categoryQueryResult = useGetAllCategoriesManager({
    search: categorySearchParams,
  });

  // @ts-ignore
  const categories = categoryQueryResult?.data?.data?.results;

  const form = useForm<z.infer<typeof EOISchema>>({
    resolver: zodResolver(EOISchema),
    defaultValues: {
      name: "",
      description: "",
      eoi_number: "",
      // status: "",
      type: "",
      categories: [],
      solicitation: "",
      lot_mode: "single",
    },
  });

  const matchedCategories =
    categories?.filter((category: CategoryResultsData) =>
      form.watch("categories").includes(category?.id)
    ) || [];

  // Handle opening create dialog
  const handleCreateNew = () => {
    setIsEditMode(false);
    setEditingEoi(null);
    form.reset({
      name: "",
      description: "",
      eoi_number: "",
      type: "",
      categories: [],
      solicitation: "",
      financial_year: "",
      lot_mode: "single",
    });
    setStartDate(undefined);
    setEndDate(undefined);
    setFile(null);
    setOpen(true);
  };

  // Handle opening edit dialog
  const handleEdit = (eoi: EOIResultsData) => {
    setIsEditMode(true);
    setEditingEoi(eoi);

    // Populate form with existing data
    form.reset({
      name: eoi.name || "",
      description: eoi.description || "",
      eoi_number: eoi.eoi_number || "",
      type: eoi.type || "",
      categories: eoi.categories || [],
      solicitation: eoi.solicitation || "",
      financial_year: typeof eoi.financial_year === 'string' ? eoi.financial_year : eoi.financial_year?.year || "",
      // @ts-ignore - lot_mode may not exist in old EOI records
      lot_mode: eoi.lot_mode || "single",
    });

    // Parse and set dates
    if (eoi.opening_date) {
      setStartDate(new Date(eoi.opening_date));
    }
    if (eoi.closing_date) {
      setEndDate(new Date(eoi.closing_date));
    }

    setFile(null); // Reset file as we don't store it in edit mode
    setOpen(true);
  };

  // Handle Select All Categories
  const handleSelectAllCategories = () => {
    const allCategoryIds = categories?.map((category: CategoryResultsData) => category.id) || [];
    form.setValue("categories", allCategoryIds);
  };

  // Handle Deselect All Categories
  const handleDeselectAllCategories = () => {
    form.setValue("categories", []);
  };

  // Check if all categories are selected
  const areAllCategoriesSelected = () => {
    if (!categories || categories.length === 0) return false;
    const selectedCategories = form.watch("categories");
    return categories.every((category: CategoryResultsData) =>
      selectedCategories.includes(category.id)
    );
  };

  const onSubmit = async (data: z.infer<typeof EOISchema>) => {
    console.log("onSubmit called with data:", data);
    console.log("File state:", file);
    console.log("Is edit mode:", isEditMode);

    // For create mode, file is required
    if (!isEditMode && !file) {
      console.log("No file selected for create mode, returning early");
      toast.error("No file selected");
      return;
    }

    setEoiServerProblems([]);
    if (eoiDateProblem && tender === "NEW_VENDOR") {
      toast.error(eoiDateProblem);
      return;
    }

    const opening_date = startDate ? format(startDate, "yyy-MM-dd") : "";
    const closing_date = endDate ? format(endDate, "yyy-MM-dd") : "";

    try {
      if (isEditMode && editingEoi) {
        // Update mode - use JSON format for updating
        const updateData = {
          name: data.name,
          description: data.description,
          financial_year: data.financial_year,
          status: "OPEN",
          opening_date,
          closing_date,
          ...(data.eoi_number ? { eoi_number: data.eoi_number } : {}),
          type: data.type,
          categories: data.categories,
          ...(data.type === "OPEN_TENDER" && { solicitation: data.solicitation }),
        };

        console.log("Updating EOI with data:", updateData);
        const result = await updateEoi(updateData);

        if (result) {
          toast.success("EOI updated successfully!");

          console.log("Invalidating eois cache after update...");
          // Invalidate all queries that start with "eois" to force a refresh
          await queryClient.invalidateQueries({
            queryKey: ["eois"],
            exact: false,
            refetchType: "active",
          });

          console.log("Refetching EOI list after update...");
          await refetch();

          // Give time for the UI to update
          await new Promise(resolve => setTimeout(resolve, 500));

          setOpen(false);
          // Reset state
          setIsEditMode(false);
          setEditingEoi(null);
        }
      } else {
        // Create mode - use FormData for file upload
        console.log("File selected:", file);
        console.log("File name:", file?.name);
        console.log("File size:", file?.size);
        console.log("File type:", file?.type);

        const formData = new FormData();
        formData.append("name", data.name);
        formData.append("description", data.description);
        formData.append("financial_year", data.financial_year);
        formData.append("status", "OPEN");
        formData.append("opening_date", opening_date);
        formData.append("closing_date", closing_date);
        if (file) formData.append("document", file);
        if (data.eoi_number) formData.append("eoi_number", data.eoi_number);
        formData.append("type", data.type);
        if (data.type === "OPEN_TENDER") {
          formData.append("solicitation", data?.solicitation!);
        }

        data.categories.forEach((item) => formData.append("categories", item));

        console.log("FormData entries:");
        for (let [key, value] of formData.entries()) {
          console.log(key, value);
        }

        console.log("Calling createEoi...");
        const result = await createEoi(formData);
        console.log("createEoi result:", result);

        if (result) {
          const newEoiId = result.data?.id;
          console.log("New EOI ID:", newEoiId);

          toast.success("EOI created successfully!");

          console.log("Invalidating eois cache...");
          // Invalidate all queries that start with "eois" to force a refresh
          await queryClient.invalidateQueries({
            queryKey: ["eois"],
            exact: false,
            refetchType: "active", // Only refetch active queries
          });

          console.log("Refetching EOI list...");
          // Force a refetch of the current query - try multiple times if needed
          let refetchResult = await refetch();
          console.log("First refetch result:", refetchResult);

          // Check if the newly created EOI is in the results
          let newEoiFound = refetchResult.data?.data?.results?.some(
            (eoi: EOIResultsData) => eoi.id === newEoiId
          );
          console.log("New EOI found in first refetch?", newEoiFound);

          // If not found, try refetching a few more times with delays
          // (Sometimes the backend needs a moment to index the new record)
          if (!newEoiFound && newEoiId) {
            console.log("New EOI not found, trying additional refetches...");
            for (let i = 0; i < 3; i++) {
              await new Promise(resolve => setTimeout(resolve, 800));
              refetchResult = await refetch();
              newEoiFound = refetchResult.data?.data?.results?.some(
                (eoi: EOIResultsData) => eoi.id === newEoiId
              );
              console.log(`Refetch attempt ${i + 2}, found?`, newEoiFound);
              if (newEoiFound) break;
            }
          }

          if (!newEoiFound && newEoiId) {
            console.warn(
              "New EOI created but not appearing in list. It might be on another page due to pagination/ordering."
            );
            toast.info(
              "EOI created successfully! It may appear on another page.",
              { duration: 5000 }
            );
          }

          setOpen(false);
          // Reset state
          setIsEditMode(false);
          setEditingEoi(null);

          // If it's an OPEN_TENDER, navigate to RFQ creation after ensuring data is visible
          if (data?.type === "OPEN_TENDER") {
            // Give the UI more time to show the new EOI before navigation
            setTimeout(() => {
              const urlParams = new URLSearchParams({
                type: data.type,
                eoi_name: data.name,
                eoi_description: data.description,
                eoi_number: data.eoi_number,
                solicitation_type: data.solicitation || "R_F_Q",
                // Pass categories as comma-separated string
                eoi_categories: data.categories.join(","),
                // Pass lot_mode to RFQ creation
                lot_mode: data.lot_mode || "single"
              });

              router.push(
                `/dashboard/procurement/solicitation-management/rfq/create/quotation?${urlParams.toString()}`
              );
            }, 2000); // Even longer delay to ensure the EOI is visible before navigation
          }
        }
      }
    } catch (error: any) {
      console.log("Error details:", error);
      const errorMessage = error?.message || "Something went wrong";
      // keep the reason (e.g. the one-month minimum, Manual 4.19) next to the dates
      setEoiServerProblems(error?.response ? extractProblems(error) : [cleanMessage(errorMessage)]);
      toast.error(cleanMessage(errorMessage));
    }
  };

  const deleteEOIHandler = async () => {
    try {
      // TODO: Implement proper delete functionality
      // For now, just show success message
      toast.success("Successfully Deleted.");
      setOpen(false);
    } catch (error) {
      console.log(error);
      toast.error("Something went wrong");
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  const tenderOptions = [
    { label: "New Vendor", value: "NEW_VENDOR" },
    { label: "Open Tender", value: "OPEN_TENDER" },
  ].map(({ label, value }) => ({
    label: label,
    value: value,
  }));

  const solOptions = [
    { label: "RFQ", value: "R_F_Q" },
    { label: "RFP", value: "R_F_P" },
  ].map(({ label, value }) => ({
    label: label,
    value: value,
  }));

  const tender = form.watch("type");

  // Manual 4.19: an Expression of Interest for new suppliers stays open at least one month; an
  // open tender advert runs 14 to 30 days (4.5.1, 4.22). The backend refuses shorter periods.
  const eoiEarliestClose = startDate ? addMonths(startDate, EOI_MIN_MONTHS) : null;
  const eoiDateRule =
    tender === "NEW_VENDOR"
      ? `Suppliers get at least one month to express interest (Manual 4.19)${eoiEarliestClose ? `: from ${format(startDate as Date, "dd MMM yyyy")} close on ${format(eoiEarliestClose, "dd MMM yyyy")} or later` : ""}.`
      : tender === "OPEN_TENDER"
      ? `A national open tender advert runs ${OPEN_TENDER_ADVERT_MIN_DAYS} to ${OPEN_TENDER_ADVERT_MAX_DAYS} days (Manual 4.5.1, 4.22).`
      : null;
  const eoiDateProblem =
    tender === "NEW_VENDOR" && startDate && endDate && eoiEarliestClose && endDate < eoiEarliestClose
      ? `This EOI would close on ${format(endDate, "dd MMM yyyy")}, less than one month after it opens. An Expression of Interest must stay open for at least one month: from ${format(startDate, "dd MMM yyyy")} it can close on ${format(eoiEarliestClose, "dd MMM yyyy")} at the earliest (Manual 4.19).`
      : tender === "OPEN_TENDER" && startDate && endDate && (differenceInCalendarDays(endDate, startDate) < OPEN_TENDER_ADVERT_MIN_DAYS || differenceInCalendarDays(endDate, startDate) > OPEN_TENDER_ADVERT_MAX_DAYS)
      ? `The open tender advert would run ${differenceInCalendarDays(endDate, startDate)} days; it must run ${OPEN_TENDER_ADVERT_MIN_DAYS} to ${OPEN_TENDER_ADVERT_MAX_DAYS} days (Manual 4.5.1, 4.22).`
      : null;

  console.log({ tender });

  return (
    <div className="space-y-10">
      <div>
        <h4 className="text-lg font-bold">EOI</h4>
        <h6>
          Procurement -{" "}
          <span className="font-medium text-black dark:text-grey-dark">
            Expression of Interests
          </span>
        </h6>
      </div>

      <div className="space-y-10 p-10 bg-white shadow-sm rounded-2xl dark:bg-[hsl(15,13%,6%)]">
        <div className="flex items-center justify-end">
          <div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleCreateNew}>
                  <Plus size={15} />
                  Create New
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[650px]">
                <div className="pb-5 space-y-5">
                  <DialogTitle className="py-5 ">
                    {isEditMode ? "Edit Expression of Interest" : "Initiate New Expression of Interest"}
                  </DialogTitle>

                  <hr />
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit, (errors) => {
                        // the form refused silently: say which fields need attention
                        const labels: Record<string, string> = { name: "Title", description: "Background", financial_year: "Financial Year", type: "Tender", categories: "Category" };
                        const which = Object.keys(errors).map((k) => labels[k] || k).join(", ");
                        toast.error(`Please complete: ${which}`);
                      })}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-5 items-center md:grid-cols-2">
                        <FormInput name="name" label="Title" />
                        <FormInput name="eoi_number" label="EOI Number" placeholder="Leave blank to number automatically" />
                      </div>
                      <FormTextArea
                        name="description"
                        label="Background"
                        rows={8}
                      />
                      <div className="grid grid-cols-1 gap-5 items-center md:grid-cols-3">
                        <div>
                          <Label>Start Date</Label>{" "}
                          <InfoTip label="Start Date" content={procurementFormHelp.eoiStartDate} />
                          <br />
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-[280px] justify-start text-left font-normal",
                                  !startDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {startDate ? (
                                  format(startDate, "yyy-MM-dd")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={startDate}
                                onSelect={(date) => {
                                  setStartDate(date);
                                  // Clear end date if it's before the new start date
                                  if (date && endDate && endDate < date) {
                                    setEndDate(undefined);
                                  }
                                }}
                                disabled={(date) => {
                                  // Disable past dates (before today)
                                  const today = new Date();
                                  today.setHours(0, 0, 0, 0);
                                  return date < today;
                                }}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div>
                          <Label>End Date</Label>{" "}
                          <InfoTip label="End Date" content={procurementFormHelp.eoiEndDate} />
                          <br />
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-[280px] justify-start text-left font-normal",
                                  !endDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {endDate ? (
                                  format(endDate, "yyy-MM-dd")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={endDate}
                                onSelect={setEndDate}
                                disabled={(date) => {
                                  // Disable dates before start date
                                  if (startDate) {
                                    const start = new Date(startDate);
                                    start.setHours(0, 0, 0, 0);
                                    return date < start;
                                  }
                                  // If no start date, disable past dates
                                  const today = new Date();
                                  today.setHours(0, 0, 0, 0);
                                  return date < today;
                                }}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          {eoiDateRule && <p className="mt-1 max-w-[280px] text-xs leading-5 text-gray-500">{eoiDateRule}</p>}
                          {eoiDateProblem && <p className="mt-1 max-w-[320px] text-xs leading-5 text-red-600">{eoiDateProblem}</p>}
                          {eoiServerProblems.length > 0 && (
                            <PolicyProblems className="mt-2 max-w-md" problems={eoiServerProblems} title="The EOI was not saved" onDismiss={() => setEoiServerProblems([])} />
                          )}
                        </div>
                        <div>
                          <FormSelect
                            name="financial_year"
                            label="Financial Year"
                            placeholder="Select year"
                            required
                          >
                            <SelectContent>
                              {financialYearLoading ? (
                                <LoadingSpinner />
                              ) : (
                                // @ts-ignore
                                financialYear?.data?.results?.map(
                                  (value: TFinancialYearData) => (
                                    <SelectItem
                                      key={value?.id}
                                      value={value?.id}
                                    >
                                      {value?.year}
                                    </SelectItem>
                                  )
                                )
                              )}
                            </SelectContent>
                          </FormSelect>
                        </div>
                        <div className="">
                          <FormSelect
                            name="type"
                            label="Tender"
                            info={procurementFormHelp.eoiType}
                            placeholder="Select Tender Type"
                            required
                            options={tenderOptions}
                          />
                        </div>
                        {tender === "OPEN_TENDER" && (
                          <div className="">
                            <FormSelect
                              name="solicitation"
                              label="Solicitation"
                              info={procurementFormHelp.eoiSolicitation}
                              placeholder="Select Solicitation Type"
                              required
                              options={solOptions}
                            />
                          </div>
                        )}
                      </div>

                      {/* Lot Mode Selection - Only for OPEN_TENDER */}
                      {tender === "OPEN_TENDER" && (
                        <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <FormField
                            control={form.control}
                            name="lot_mode"
                            render={({ field }) => (
                              <FormItem className="space-y-3">
                                <div>
                                  <h4 className="font-medium text-sm">Lot Configuration</h4>
                                  <p className="text-xs text-gray-500 mt-1">
                                    Choose how to structure this tender
                                  </p>
                                </div>
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    className="flex flex-col space-y-2"
                                  >
                                    <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-100 cursor-pointer">
                                      <RadioGroupItem value="single" id="single" />
                                      <Label htmlFor="single" className="flex-1 cursor-pointer">
                                        <div className="font-medium text-sm">Single Lot (Traditional)</div>
                                        <div className="text-xs text-gray-500">
                                          All items in one package - vendors bid on everything together
                                        </div>
                                      </Label>
                                    </div>
                                    <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-100 cursor-pointer">
                                      <RadioGroupItem value="multiple" id="multiple" />
                                      <Label htmlFor="multiple" className="flex-1 cursor-pointer">
                                        <div className="font-medium text-sm">Multiple Lots (Category-Based)</div>
                                        <div className="text-xs text-gray-500">
                                          Divide into separate lots by category - vendors bid on their specialties
                                        </div>
                                      </Label>
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage />
                                {field.value === "multiple" && matchedCategories.length > 0 && (
                                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                    <p className="text-xs font-medium text-blue-900 mb-2">
                                      Preview: {matchedCategories.length} lot(s) will be created:
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {matchedCategories.slice(0, 5).map((category: CategoryResultsData) => (
                                        <Badge key={category.id} variant="outline" className="text-xs bg-white">
                                          {category.name}
                                        </Badge>
                                      ))}
                                      {matchedCategories.length > 5 && (
                                        <Badge variant="outline" className="text-xs bg-white">
                                          +{matchedCategories.length - 5} more
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      <div className="space-y-2">
                        <h4 className="font-medium ">Category</h4>
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            {matchedCategories?.map(
                              (category: CategoryResultsData) => (
                                <Badge
                                  key={category?.id}
                                  className="py-2 rounded-lg bg-[#EBE8E1] text-black"
                                >
                                  {category?.name}
                                </Badge>
                              )
                            )}
                          </div>
                          <div>
                            <Dialog>
                              <DialogTrigger>
                                <div className="text-yellow-darker font-medium border shadow-sm py-2 px-5 rounded-lg text-sm">
                                  Click to select categories that applies
                                </div>
                              </DialogTrigger>
                              <DialogContent className="max-w-6xl max-h-[700px] overflow-auto">
                                <DialogHeader className="mt-10 space-y-5 text-center">
                                  <img
                                    src={logoPng.src}
                                    alt="logo"
                                    className="mx-auto"
                                    width={150}
                                  />
                                  <DialogTitle className="text-2xl text-center">
                                    Select your Category
                                  </DialogTitle>
                                  <DialogDescription className="text-center">
                                    Select all categories that applies to you,
                                    you can also check other tabs for more
                                    categories
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="flex justify-center">
                                  <div className="flex items-center w-1/2 px-4 py-2 border rounded-lg">
                                    <Input
                                      placeholder="Search Category"
                                      value={categorySearchParams}
                                      onChange={(e) =>
                                        setCategorySearchParams(e.target.value)
                                      }
                                      type="search"
                                      className="h-6 border-none bg-none"
                                    />
                                    <Icon
                                      icon="iconamoon:search-light"
                                      fontSize={25}
                                    />
                                  </div>
                                </div>

                                {/* Select All / Deselect All buttons */}
                                <div className="flex justify-between items-center px-5">
                                  <div className="flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={handleSelectAllCategories}
                                      disabled={areAllCategoriesSelected()}
                                    >
                                      Select All
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={handleDeselectAllCategories}
                                      disabled={form.watch("categories").length === 0}
                                    >
                                      Deselect All
                                    </Button>
                                  </div>
                                  <div className="text-sm text-gray-600">
                                    {form.watch("categories").length} of {categories?.length || 0} selected
                                  </div>
                                </div>

                                <div className="space-y-5 ">
                                  {categoryQueryResult?.isLoading ? (
                                    <LoadingSpinner />
                                  ) : (
                                    <FormField
                                      control={form.control}
                                      name="categories"
                                      render={() => (
                                        <FormItem className="grid grid-cols-2 gap-5 bg-gray-100 mt-10 p-5 rounded-lg shadow-inner md:grid-cols-4">
                                          {categories?.map(
                                            (category: CategoryResultsData) => (
                                              <FormField
                                                key={category?.id}
                                                control={form.control}
                                                name="categories"
                                                render={({ field }) => {
                                                  return (
                                                    <FormItem
                                                      key={category.id}
                                                      className="space-y-3 bg-white rounded-lg text-xs p-5"
                                                    >
                                                      <FormControl>
                                                        <Checkbox
                                                          checked={field.value?.includes(
                                                            category?.id
                                                          )}
                                                          onCheckedChange={(
                                                            checked
                                                          ) => {
                                                            return checked
                                                              ? field.onChange([
                                                                  ...field.value,
                                                                  category?.id,
                                                                ])
                                                              : field.onChange(
                                                                  field.value?.filter(
                                                                    (value) =>
                                                                      value !==
                                                                      category?.id
                                                                  )
                                                                );
                                                          }}
                                                        />
                                                      </FormControl>
                                                      <h6>{category?.code}</h6>
                                                      <h2 className="text-sm font-medium">
                                                        {category.name}
                                                      </h2>
                                                      <h6>
                                                        {category.description}
                                                      </h6>
                                                    </FormItem>
                                                  );
                                                }}
                                              />
                                            )
                                          )}
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  )}

                                  <div className="flex justify-end">
                                    <div className="flex gap-4 items-center">
                                      <h6 className="text-primary">
                                        {form.watch("categories").length}{" "}
                                        categories Selected
                                      </h6>
                                      <DialogClose>
                                        <div className="flex items-center bg-primary text-primary-foreground rounded-md text-sm font-medium h-11 px-4 py-3 hover:bg-primary/90">
                                          Save & Continue
                                        </div>
                                      </DialogClose>
                                    </div>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </div>

                      {/* the advert is required: creating without it failed with only "No file selected" */}
                      <label className="text-sm font-medium">
                        Advertisement document <span className="text-red-500">*</span>
                        <span className="ml-1 text-xs font-normal text-gray-500">(the EOI advert as published, PDF or Word)</span>
                      </label>
                      <div className="w-full relative gap-x-3 h-[52px] rounded-[16.2px] border flex justify-center items-center">
                        <UploadFile size={20} />
                        <div>
                          <Input
                            type="file"
                            onChange={handleFileChange}
                            className="bg-inherit border-none cursor-pointer "
                          />
                        </div>
                        {isEditMode && (
                          <p className="absolute -bottom-6 left-0 text-xs text-gray-500">
                            Leave empty to keep existing document
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end gap-5">
                        <DialogClose asChild>
                          <Button variant="ghost">Cancel</Button>
                        </DialogClose>

                        <FormButton
                          loading={isEditMode ? updateEoiLoading : createEoiLoading}
                          disabled={isEditMode ? updateEoiLoading : createEoiLoading}
                          type="submit"
                        >
                          {isEditMode ? "Update" : "Create"}
                        </FormButton>
                      </div>
                    </form>
                  </Form>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        {/*  @ts-ignore */}
        <EOIDataTable
          data={data?.data?.results || []}
          onEdit={handleEdit}
          onView={(id) => router.push(`/dashboard/procurement/vendor-management/eoi/${id}`)}
          onDelete={deleteEOIHandler}
        />
      </div>
    </div>
  );
};

export default EOI;
