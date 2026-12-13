"use client";
import { rfqRoutes } from "@/features/procurement/utils/solicitationRoutes";

import { createSolicitationWithPolicy, problemsOf } from "@/features/procurement/controllers/complianceController";
import { PolicyProblems } from "@/features/procurement/components/compliance/ComplianceUi";
import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useForm, useFieldArray, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import RfqLayout from "./RfqLayout";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import FormInput from "@/components/FormInput";
import FormTextArea from "@/components/FormTextArea";
import FormSelect from "@/components/FormSelectField";
import { SelectContent, SelectItem } from "@/components/ui/select";
import FormButton from "@/components/FormButton";
import FadedButton from "@/components/FadedButton";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import { toast } from "sonner";
import { useGetPurchaseRequestById } from "@/features/procurement/controllers/purchaseRequestController";
import { useGetAllItems } from "@/features/modules/controllers";
import { useGetAllLots } from "@/features/procurement/controllers/lotsController";
import { LoadingSpinner } from "@/components/Loading";
import { procurementFormHelp } from '@/content/fieldHelp/procurement';

// Schema for RFQ Items
const RFQItemSchema = z.object({
  item: z.string().uuid().optional(),
  description: z.string().min(1, "Item description is required"),
  quantity: z.union([z.string().min(1, "Quantity is required"), z.number().positive("Quantity must be positive")]),
  unit: z.string().min(1, "Unit is required"),
  specifications: z.string().optional(),
  lot: z.string().optional(), // Optional lot field (required in multi-lot mode)
});

// Function to create schema based on lot mode
const createRFQItemsFormSchema = (lotMode: string) => {
  return z.object({
    items: z.array(RFQItemSchema).min(1, "At least one item is required"),
  }).refine(
    (data) => {
      // If lot_mode is "multiple", ensure all items have a lot assigned
      if (lotMode === "multiple") {
        return data.items.every((item) => item.lot && item.lot.trim() !== "");
      }
      return true;
    },
    {
      message: "All items must be assigned to a lot in multi-lot mode",
      path: ["items"],
    }
  );
};

const RFQItemsFormSchema = z.object({
  items: z.array(RFQItemSchema).min(1, "At least one item is required"),
});

type RFQItemsFormData = z.infer<typeof RFQItemsFormSchema>;

const Items = () => {
  const router = useRouter();
  const rfqPaths = rfqRoutes(usePathname());
  const [quotationData, setQuotationData] = useState<any>(null);
  const [isPopulating, setIsPopulating] = useState(false);
  const [excludedItems, setExcludedItems] = useState<any[]>([]);
  const [lotMode, setLotMode] = useState<string>("single");
  // Use ref to track if items have been loaded to prevent duplication
  const itemsLoadedRef = React.useRef(false);
  const loadedPRIdRef = React.useRef<string | null>(null);

  const form = useForm<RFQItemsFormData>({
    resolver: zodResolver(RFQItemsFormSchema),
    defaultValues: {
      items: [
        {
          item: "",
          description: "", // Auto-populated when item is selected
          quantity: "",
          unit: "", // Auto-populated when item is selected
          specifications: "",
          lot: "",
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Get purchase request ID from quotation data
  const purchaseRequestId = quotationData?.purchase_request;

  // Fetch purchase request data if ID exists
  const { data: purchaseRequestData, isLoading: isPRLoading } = useGetPurchaseRequestById(
    purchaseRequestId as string,
    !!purchaseRequestId
  );

  // Fetch items and lots for dropdowns
  const { data: itemsData, isLoading: isItemsLoading } = useGetAllItems({ no_paginate: true });
  const { data: lotsData, isLoading: isLotsLoading } = useGetAllLots({ page: 1, size: 1000 });

  // Get the first available lot as default
  const defaultLot = (lotsData as any)?.results?.[0]?.id;

  // Load quotation data from sessionStorage
  useEffect(() => {
    const storedData = sessionStorage.getItem("rfqQuotationFormData");
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        setQuotationData(parsed);
        setLotMode(parsed.lot_mode || "single");
        console.log("Loaded quotation data from sessionStorage:", parsed);
        console.log("Selected vendors field from sessionStorage:", {
          selected_vendors: parsed.selected_vendors,
          tender_type: parsed.tender_type,
          vendorCount: parsed.selected_vendors?.length || 0,
          hasVendors: !!(parsed.selected_vendors && parsed.selected_vendors.length > 0),
          lot_mode: parsed.lot_mode,
          allKeys: Object.keys(parsed)
        });
      } catch (error) {
        console.error("Error parsing quotation data:", error);
      }
    }
  }, []);

  // Reset loaded flag when PR ID changes
  useEffect(() => {
    if (purchaseRequestId !== loadedPRIdRef.current) {
      console.log("Purchase Request ID changed, resetting loaded flag");
      itemsLoadedRef.current = false;
      loadedPRIdRef.current = purchaseRequestId;
    }
  }, [purchaseRequestId]);

  // Helper function to determine if an item requires RFQ (competitive bidding)
  const shouldIncludeInRFQ = (prItem: any, fullItemDetails: any): boolean => {
    const itemName = fullItemDetails?.name || prItem.item_detail?.name || prItem.description || "";
    const itemDescription = prItem.description || "";
    const combinedText = `${itemName} ${itemDescription}`.toLowerCase();

    // Personnel cost keywords - these should NOT be in RFQ
    const personnelKeywords = [
      'daily rate', 'hourly rate', 'monthly rate',
      'stipend', 'salary', 'allowance', 'wage', 'pay',
      'mobilizer', 'counselor', 'counsellor', 'facilitator',
      'staff', 'personnel', 'consultant fee', 'honorarium',
      'per diem', 'sitting allowance', 'transport refund'
    ];

    // Check if item matches personnel keywords
    const isPersonnelCost = personnelKeywords.some(keyword => combinedText.includes(keyword));

    if (isPersonnelCost) {
      console.log(`Excluding personnel item from RFQ: ${itemName}`);
      return false;
    }

    // Micro purchase check - items under ₦50,000 typically don't need RFQ
    const itemTotal = prItem.amount || (prItem.quantity * prItem.unit_cost) || 0;
    const MICRO_PURCHASE_THRESHOLD = 50000;

    if (itemTotal < MICRO_PURCHASE_THRESHOLD) {
      console.log(`Excluding micro purchase (₦${itemTotal}) from RFQ: ${itemName}`);
      return false;
    }

    // Include all other items (goods and services requiring competitive bidding)
    return true;
  };

  // Populate items when purchase request data is loaded
  useEffect(() => {
    // CRITICAL: Check ref first to prevent duplicate loading, even if state/props change
    if (purchaseRequestData?.data?.items && !itemsLoadedRef.current && !isPopulating) {
      console.log("Populating items from Purchase Request:", purchaseRequestData.data.items);

      // Mark as loaded FIRST to prevent race conditions
      itemsLoadedRef.current = true;
      setIsPopulating(true);

      // Clear existing items first
      form.setValue("items", []);

      // Transform PR items to RFQ items format with FILTERING
      const allTransformedItems = purchaseRequestData.data.items
        .map((prItem: any) => {
          // Find the full item details to auto-populate description
          const fullItemDetails = itemsData?.data?.results?.find((item: any) => item.id === prItem.item);

          return {
            prItem, // Keep reference for filtering
            fullItemDetails,
            item: prItem.item || "",
            description: fullItemDetails?.name || prItem.item_detail?.name || prItem.description || "",
            quantity: prItem.quantity?.toString() || "",
            unit: fullItemDetails?.uom || prItem.unit || "pieces",
            specifications: prItem.specifications || prItem.description || "",
            lot: "",
          };
        });

      // Separate included and excluded items
      const includedItems = allTransformedItems
        .filter(({ prItem, fullItemDetails }) => shouldIncludeInRFQ(prItem, fullItemDetails))
        .map(({ prItem, fullItemDetails, ...item }) => item);

      const excludedItemsList = allTransformedItems
        .filter(({ prItem, fullItemDetails }) => !shouldIncludeInRFQ(prItem, fullItemDetails))
        .map(({ description, quantity, unit, prItem }) => ({
          description,
          quantity,
          unit,
          amount: prItem.amount || (prItem.quantity * prItem.unit_cost) || 0
        }));

      // Store excluded items for display
      setExcludedItems(excludedItemsList);

      // Set the included items in the form
      form.setValue("items", includedItems);

      const totalItems = purchaseRequestData.data.items.length;
      const excludedCount = excludedItemsList.length;

      if (excludedCount > 0) {
        toast.success(
          `Loaded ${includedItems.length} items for RFQ (excluded ${excludedCount} personnel/direct payment items)`,
          { duration: 5000 }
        );
        console.log(`RFQ Items Summary: ${includedItems.length} included, ${excludedCount} excluded (personnel/micro purchases)`);
      } else {
        toast.success(`Populated ${includedItems.length} items from Purchase Request!`);
      }

      setIsPopulating(false);
    }
    // CRITICAL: Only depend on purchaseRequestData, NOT on form or isPopulating to prevent duplicate runs
  }, [purchaseRequestData, itemsData]);

  // Create solicitation hook
  const [isCreating, setIsCreating] = useState(false);
  const [policyProblems, setPolicyProblems] = useState<string[]>([]);

  const onSubmit: SubmitHandler<RFQItemsFormData> = async (data) => {
    try {
      // Transform items to match API format (SolicitationItemsSchema)
      const transformedItems = data.items
        .filter(item => item.item && item.quantity) // Only include items with required fields
        .map((item) => {
          let lotValue = item.lot;
          // Handle "no-lot" selection
          if (!lotValue || lotValue === "no-lot") {
            lotValue = null; // Send null for no lot
          }

          const transformedItem: any = {
            item: item.item, // UUID of the item
            quantity: typeof item.quantity === 'string' ? parseInt(item.quantity) : item.quantity,
            description: item.description, // Keep description for reference
            specification: item.specifications || "", // Keep specifications
          };

          // Include lot field (null if no lot selected)
          transformedItem.lot = lotValue;

          return transformedItem;
        });

      // Basic validation for required fields
      if (transformedItems.length === 0) {
        toast.error("Please add at least one item");
        return;
      }

      console.log("Items validation passed:", transformedItems);

      // Prepare final solicitation data for API
      const finalData = {
        ...quotationData,
        solicitation_items: transformedItems, // Backend expects 'solicitation_items' array format
        solicitation_evaluations: [], // Empty criteria array since we're skipping evaluation criteria
      };

      console.log("Creating RFQ with complete data:", finalData);
      console.log("Selected vendors field tracking:", {
        selectedVendorsInQuotationData: quotationData?.selected_vendors,
        selectedVendorsInFinalData: finalData.selected_vendors,
        tenderTypeInQuotationData: quotationData?.tender_type,
        tenderTypeInFinalData: finalData.tender_type,
        isSingleOrClosedSource: ["SINGLE SOURCE", "CLOSED SOURCE"].includes(finalData.tender_type),
        vendorCount: finalData.selected_vendors?.length || 0,
        allKeysInFinalData: Object.keys(finalData)
      });

      // Verify selected_vendors field is present for SINGLE SOURCE and CLOSED SOURCE
      if (["SINGLE SOURCE", "CLOSED SOURCE"].includes(finalData.tender_type)) {
        console.log("SINGLE/CLOSED SOURCE RFQ - Vendors must be present!");
        if (!finalData.selected_vendors || finalData.selected_vendors.length === 0) {
          console.error("ERROR: selected_vendors field is missing or empty for SINGLE/CLOSED SOURCE RFQ!");
        } else {
          console.log(`Selected vendors field is present with ${finalData.selected_vendors.length} vendor(s):`, finalData.selected_vendors);
        }
      }

      // Manual 4.22 fields: empty office means the purchase request's location; the closing date
      // is a date-time on the server
      const policyData: any = { ...finalData };
      if (!policyData.procuring_office) policyData.procuring_office = null;
      if (!policyData.opening_date) policyData.opening_date = null;
      if (policyData.closing_date && String(policyData.closing_date).length === 10) {
        policyData.closing_date = `${policyData.closing_date}T17:00`;
      }

      // Create RFQ directly so a refusal keeps the procurement policy problems
      setPolicyProblems([]);
      let result: any = null;
      try {
        setIsCreating(true);
        result = await createSolicitationWithPolicy(policyData);
      } catch (e) {
        setPolicyProblems(problemsOf(e));
        window.scrollTo({ top: 0, behavior: "smooth" });
        toast.error("The RFQ was not published: see the procurement policy problems at the top of the page.");
        return;
      } finally {
        setIsCreating(false);
      }

      if (result) {
        // Show success message
        toast.success("RFQ created successfully!");

        // Navigate back to RFQ listing
        router.push(rfqPaths.list);

        // Clear stored form data after successful creation
        setTimeout(() => {
          sessionStorage.removeItem("rfqQuotationFormData");
          sessionStorage.removeItem("rfqCompleteFormData");
        }, 1000);
      }

    } catch (error) {
      console.error("Error creating RFQ:", error);
      toast.error("Failed to create RFQ. Please try again.");
    }
  };

  const addNewItem = () => {
    append({
      item: "",
      description: "", // Auto-populated when item is selected
      quantity: "",
      unit: "", // Auto-populated when item is selected
      specifications: "",
      lot: "",
    });
  };

  const removeItem = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    } else {
      toast.error("At least one item is required");
    }
  };

  return (
    <RfqLayout>
      <div className="p-5">
        <div className="mb-6">
          <h4 className="font-semibold text-lg">Add Items to RFQ</h4>
          <p className="text-gray-600 text-sm mt-2">
            Add all items/services you want to request quotations for
          </p>

          <PolicyProblems
            className="mt-4"
            problems={policyProblems}
            title="The RFQ was not published: the procurement policy does not allow it yet"
            onDismiss={() => setPolicyProblems([])}
          />
          {policyProblems.length > 0 && (
            <p className="mt-2 text-xs text-gray-600">
              Go back to the first step to change the tender type, procuring office, invited suppliers or closing date.
            </p>
          )}

          {quotationData && (
            <div className="mt-4 space-y-2">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>RFQ:</strong> {quotationData.title || "Untitled RFQ"}
                </p>
              </div>

              {lotMode === "multiple" && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm text-purple-800">
                    <strong>Multi-Lot Mode:</strong> Each item must be assigned to a lot. Vendors will bid on individual lots based on their categories.
                  </p>
                </div>
              )}

              {purchaseRequestId && (
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    <strong>Purchase Request:</strong> {purchaseRequestData?.data?.ref_number || purchaseRequestId}
                  </p>
                  {isPRLoading && (
                    <p className="text-xs text-green-600 mt-1">
                      Loading purchase request items...
                    </p>
                  )}
                  {purchaseRequestData?.data?.items && (
                    <p className="text-xs text-green-600 mt-1">
                      {purchaseRequestData.data.items.length} items loaded from this purchase request
                    </p>
                  )}
                </div>
              )}

              {/* Show excluded items warning */}
              {excludedItems.length > 0 && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-yellow-800 mb-2">
                        {excludedItems.length} item{excludedItems.length > 1 ? 's' : ''} excluded from RFQ
                      </p>
                      <p className="text-xs text-yellow-700 mb-3">
                        The following items are personnel costs or micro purchases and should be processed through Payment Request → Contract Request instead:
                      </p>
                      <ul className="space-y-1">
                        {excludedItems.map((item: any, idx: number) => (
                          <li key={idx} className="text-xs text-yellow-800 flex items-start gap-2">
                            <span className="text-yellow-600">•</span>
                            <span>
                              <strong>{item.description}</strong> - Qty: {item.quantity} {item.unit}
                              {item.amount > 0 && ` (₦${item.amount.toLocaleString()})`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {(isPRLoading || isPopulating) && (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner />
            <span className="ml-2 text-gray-600">
              {isPRLoading ? "Loading purchase request..." : "Populating items..."}
            </span>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="border border-gray-200 rounded-lg p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h5 className="font-medium text-gray-900">
                    Item {index + 1}
                  </h5>
                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <DeleteIcon />
                    </Button>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Item Selection */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormSelect
                      name={`items.${index}.item`}
                      label="Select Item"
                      placeholder="Choose an item"
                      onValueChange={(value) => {
                        // Auto-populate description when item is selected
                        const selectedItem = itemsData?.data?.results?.find((item: any) => item.id === value);
                        if (selectedItem) {
                          form.setValue(`items.${index}.description`, selectedItem.name || selectedItem.description || '');
                          // Also auto-populate unit if available
                          if ((selectedItem as any).uom) {
                            form.setValue(`items.${index}.unit`, (selectedItem as any).uom);
                          }
                        }
                      }}
                    >
                      <SelectContent>
                        {isItemsLoading && <LoadingSpinner />}
                        {itemsData?.data?.results?.map((item: any) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </FormSelect>

                    <FormSelect
                      name={`items.${index}.lot`}
                      label={lotMode === "multiple" ? "Select Lot (Required)" : "Select Lot (Optional)"}
                      placeholder={lotMode === "multiple" ? "Choose a lot for this item" : "Choose a lot or leave empty"}
                      required={lotMode === "multiple"}
                    >
                      <SelectContent>
                        {isLotsLoading && <LoadingSpinner />}
                        {lotMode === "single" && <SelectItem value="no-lot">No Lot Required</SelectItem>}
                        {lotsData?.results?.map((lot: any) => (
                          <SelectItem key={lot.id} value={lot.id}>
                            {lot.name} - Packet #{lot.packet_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </FormSelect>
                  </div>

                  {/* Description and Quantity */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                      name={`items.${index}.description`}
                      label="Item Description (Auto-filled from selected item)"
                      placeholder="Auto-populated when item is selected"
                      required
                      readOnly
                      className="bg-gray-50"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <FormInput
                        name={`items.${index}.quantity`}
                        label="Quantity"
                        info={procurementFormHelp.rfqItemQuantity}
                        placeholder="e.g., 10"
                        type="number"
                        required
                      />
                      <FormInput
                        name={`items.${index}.unit`}
                        label="UOM"
                        placeholder="e.g., pieces, kg, meters"
                        required
                      />
                    </div>
                  </div>

                </div>

                <div className="grid grid-cols-1 gap-4">
                  <FormTextArea
                    name={`items.${index}.specifications`}
                    label="Specifications (Optional)"
                    placeholder="Enter detailed specifications or requirements"
                    rows={3}
                  />
                </div>
              </div>
            ))}

            <div className="flex justify-center">
              <FadedButton
                type="button"
                className="text-primary"
                onClick={addNewItem}
              >
                <AddSquareIcon />
                Add Another Item
              </FadedButton>
            </div>

            <div className="flex justify-between pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                Back
              </Button>
              <FormButton type="submit" disabled={isCreating || isPRLoading || isPopulating}>
                {isCreating ? "Creating RFQ..." : "Create RFQ"}
              </FormButton>
            </div>
          </form>
        </Form>
      </div>
    </RfqLayout>
  );
};

export default Items;
