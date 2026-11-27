"use client";

import GoBack from "@/components/GoBack";
import { Label } from "@/components/ui/label";
import { useParams, useRouter } from "next/navigation";
import { Check, ChevronsUpDown, MinusCircle, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useEffect, useMemo, useState } from "react";
import { useGetVendors } from "@/features/procurement/controllers/vendorController";
import {
  useGetPurchaseRequests,
  useGetPurchaseRequest,
} from "@/features/procurement/controllers/purchaseRequestController";
import { LoadingSpinner } from "@/components/Loading";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { PurchaseOrderListSchema } from "@/features/procurement/types/procurement-validator";
import { zodResolver } from "@hookform/resolvers/zod";
import FormInput from "@/components/FormInput";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import FormButton from "@/components/FormButton";
import LongArrowRight from "@/components/icons/LongArrowRight";
import BreadcrumbCard from "@/components/Breadcrumb";
import { useGetAllDepartments } from "@/features/modules/controllers/config/departmentController";
import { 
  useUpdatePurchaseOrder, 
  useGetSinglePurchaseOrder 
} from "@/features/procurement/controllers/purchaseOrderController";
import { RouteEnum } from "@/constants/RouterConstants";
import MultiSelectFormField from "@/components/ui/multiselect";
import FormSelect from "@/components/FormSelect";
import { useGetAllItems } from "@/features/modules/controllers/config/itemController";
import { useGetAllFCONumbersQuery } from "@/features/modules/controllers";
import { toast } from "sonner";
import { InfoTip } from '@/components/ui/info-tip';
import { procurementFormHelp } from '@/content/fieldHelp/procurement';

const EditPurchaseOrder = () => {
  const [open, setOpen] = useState(false);
  const [opens, setOpens] = useState(false);
  const [opensPurchase, setOpensPurchase] = useState(false);
  const [vendorValue, setVendorValue] = useState("");
  const [requestValue, setRequestValue] = useState("");
  const [purchaseValue, setPurchaseValue] = useState("");

  const params = useParams();
  const router = useRouter();
  const purchaseOrderId = params.id as string;

  // Fetch existing purchase order data
  const { data: existingPO, isLoading: loadingPO } = useGetSinglePurchaseOrder(purchaseOrderId);

  const { data: vendors, isLoading: vendorsIsLoading } = useGetVendors({
    page: 1,
    size: 2000000,
  });
  const { data: requests, isLoading: requestsIsLoading } =
    useGetPurchaseRequests({ page: 1, size: 2000000 });
  const { data: requestsDetails } = useGetPurchaseRequest(
    purchaseValue as string,
    !!purchaseValue
  );

  const fco = useGetAllFCONumbersQuery({
    page: 1,
    size: 2000000,
  });

  const { data: item } = useGetAllItems({
    page: 1,
    size: 2000000,
  });

  const itemOptions = useMemo(
    () =>
      item?.data.results.map(({ name, id }) => ({
        label: name,
        value: id,
      })) || [],
    [item]
  );

  const { data: departments, isLoading: departmentsIsLoading } =
    useGetAllDepartments({ page: 1, size: 2000000, search: "" });

  const {
    updatePurchaseOrder: updatePurchaseOrderMutation,
    isLoading: updatingOrder,
  } = useUpdatePurchaseOrder(purchaseOrderId);

  const form = useForm<z.infer<typeof PurchaseOrderListSchema>>({
    resolver: zodResolver(PurchaseOrderListSchema),
    defaultValues: {
      vendor: "",
      purchase_request: "",
      payment_terms: "",
      delivery_lead_time: "",
      items: []
    },
  });

  const { setValue, control, handleSubmit, reset } = form;

  // Populate form with existing data
  useEffect(() => {
    if (existingPO?.data) {
      const poData = existingPO.data;
      reset({
        vendor: poData.vendor || "",
        purchase_request: poData.purchase_request || "",
        payment_terms: poData.payment_terms || "",
        delivery_lead_time: poData.delivery_lead_time || "",
        items: poData.purchase_order_items?.map((item: any) => ({
          item_id: item.item || "",
          fco: item.fco_number || "",
          quantity: item.quantity || 0,
          unit_cost: item.unit_price || 0,
          description: item.description || "",
          uom: item.uom || "",
          total: item.total_price || 0,
          name: item.description || "",
          fco_number: item.fco_number ? [item.fco_number] : [],
        })) || []
      });
      
      setVendorValue(poData.vendor || "");
      setPurchaseValue(poData.purchase_request || "");
    }
  }, [existingPO, reset]);

  const { fields, remove, append } = useFieldArray({
    control,
    name: "items",
  });

  const onSubmit = async (data: z.infer<typeof PurchaseOrderListSchema>) => {
    const formData = {
      purchase_request: data?.purchase_request,
      vendor: vendorValue,
      purchase_order_items: data?.items.map((item) => {
        const total_price = Number(item?.unit_cost) * Number(item?.quantity);

        return {
          item: item?.description,
          quantity: item?.quantity,
          unit_price: item?.unit_cost,
          fco_number: item?.fco_number?.[0] || "",
          total_price: total_price,
        };
      }),
      delivery_lead_time: data?.delivery_lead_time,
      payment_terms: data?.payment_terms,
    };

    try {
      await updatePurchaseOrderMutation(formData);
      toast.success("Purchase Order updated successfully");
      router.push(`/dashboard/procurement/purchase-order/${purchaseOrderId}`);
    } catch (error) {
      console.log(error);
      toast.error("Failed to update Purchase Order");
    }
  };

  const breadcrumbs = [
    { name: "Procurement", icon: true },
    { name: "Purchase Order", icon: true },
    { name: "Edit", icon: false },
  ];

  if (loadingPO) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-5">
      <BreadcrumbCard list={breadcrumbs} />

      <GoBack />

      <p className="text-[24px] font-semibold">Edit Purchase Order</p>

      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-2 pt-5 gap-5">
            <div>
              <Label className="font-semibold">
                Vendor <span className="text-red-500">*</span>
              </Label>
              <div>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={open}
                      className="w-full justify-between"
                    >
                      {vendorValue
                        ? vendors?.data?.results?.find(
                            (vendor) => vendor?.id === vendorValue
                          )?.company_name
                        : "Select vendor..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Command>
                      <CommandInput placeholder="Search vendor..." />
                      <CommandEmpty>No Vendor found.</CommandEmpty>
                      <CommandGroup>
                        {vendorsIsLoading && <LoadingSpinner />}
                        {vendors?.data?.results?.map((vendor) => (
                          <CommandItem
                            key={vendor?.id}
                            value={vendor?.id}
                            onSelect={(currentValue) => {
                              setVendorValue(currentValue);
                              setOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                vendorValue === vendor?.id
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {vendor?.company_name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <div>
              <Label className="font-semibold">
                Purchase Request
                <span className="text-red-500">*</span>
              </Label>
              <div>
                <Popover open={opensPurchase} onOpenChange={setOpensPurchase}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={opensPurchase}
                      className="w-full justify-between"
                    >
                      {purchaseValue
                        ? requests?.data?.results?.find(
                            (request) => request?.id === purchaseValue
                          )?.ref_number
                        : "Select purchase request..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Command>
                      <CommandInput placeholder="Search request..." />
                      <CommandEmpty>No Request found.</CommandEmpty>
                      <CommandGroup>
                        {requestsIsLoading && <LoadingSpinner />}
                        {requests?.data?.results?.map((request) => {
                          return (
                            <CommandItem
                              key={request?.id}
                              value={request?.id}
                              onSelect={(currentValue) => {
                                setPurchaseValue(currentValue);
                                setOpensPurchase(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  purchaseValue === request?.id
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              {request?.ref_number}
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 pt-5 gap-5">
            <FormInput name="payment_terms" label="Payment Terms" />
            <FormInput name="delivery_lead_time" label="Delivery" />
          </div>

          <div className="mt-10">
            <div>
              <p className="font-semibold">Items Quotation</p>
              <p className="text-xs font-light ">
                Please provide your quotation for the following Items
              </p>
            </div>
          </div>
          <table className="w-full border mt-10">
            <thead>
              <tr className="text-amber-500 whitespace-nowrap border-b-2 text-xs font-semibold">
                <th className="px-2 py-5">S/N</th>
                <th className="px-2 py-5">
                  DESCRIPTION OF GOODS, WORKS OR SERVICES
                </th>
                <th className="px-2 py-5">Qty</th>
                <th className="px-2 py-5"><span className="inline-flex items-center gap-1">UOM<InfoTip label="UOM" content={procurementFormHelp.itemUom} /></span></th>
                <th className="px-2 py-5"><span className="inline-flex items-center gap-1">FCO/BL<InfoTip label="FCO/BL" content={procurementFormHelp.itemFco} /></span></th>
                <th className="px-2 py-5"><span className="inline-flex items-center gap-1"> Unit price<InfoTip label="Unit price" content={procurementFormHelp.itemUnitCost} /></span></th>
                <th className="px-2 py-5">Total</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => {
                return (
                  <tr key={field.id} className="w-full">
                    <td className="w-fit p-2 text-center ">
                      <span className="p-2 px-4 text-xs bg-black text-white rounded">
                        {index + 1}.
                      </span>
                    </td>
                    <td className="w-fit p-2 text-center">
                      <FormInput name={`items.${index}.description`} />
                    </td>
                    <td className="w-fit p-2 text-center">
                      <FormInput
                        label=""
                        name={`items.${index}.quantity`}
                        type="number"
                        className="w-24"
                      />
                    </td>
                    <td className="w-fit p-2 text-center">
                      <FormInput
                        label=""
                        name={`items.${index}.uom`}
                        className="w-24"
                      />
                    </td>
                    <td className="w-fit p-2 text-center ">
                      <FormField
                        control={form.control}
                        name={`items.${index}.fco_number`}
                        render={({ field }) => (
                          <FormItem className=" mt-2">
                            <FormControl>
                              <MultiSelectFormField
                                options={(fco?.data?.results || []).map((item: any) => ({
                                  id: item.id,
                                  name: item.display || item.number || item.name || item.id
                                }))}
                                onValueChange={field.onChange}
                                placeholder="Select"
                                variant="inverted"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </td>
                    <td className="w-fit p-2 text-center">
                      <FormInput
                        label=""
                        type="number"
                        name={`items.${index}.unit_cost`}
                        className="w-24"
                      />
                    </td>
                    <td className="w-fit p-2 text-center">
                      <FormInput label="" name={`items.${index}.total`} />
                    </td>
                    <td className="flex items-center justify-center py-5">
                      <Button variant="ghost" size="icon">
                        <MinusCircle
                          onClick={() => remove(index)}
                          className="cursor-pointer text-primary"
                        />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {/* Add More Button */}
          <div className="flex justify-end mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                append({
                  description: "",
                  fco: "",
                  item_id: "",
                  quantity: "",
                  total: "",
                  unit_cost: "",
                  uom: "",
                  name: "",
                  fco_number: [],
                })
              }
              className="bg-alternate border border-primary text-primary"
            >
              <PlusCircle className="mr-1" />
              Add More
            </Button>
          </div>
          <div className="flex items-center justify-end">
            <FormButton
              loading={updatingOrder}
              disabled={updatingOrder}
              type="submit"
              className="flex items-center justify-center gap-2"
            >
              Update Purchase Order
              <LongArrowRight />
            </FormButton>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default EditPurchaseOrder;