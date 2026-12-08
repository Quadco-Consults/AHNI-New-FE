"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import FormInput from "@/components/FormInput";
import FormSelect from "@/components/FormSelect";
import FormTextArea from "@/components/FormTextArea";
import Card from "@/components/Card";
import GoBack from "@/components/GoBack";
import { Form } from "@/components/ui/form";
import { AdminRoutes } from "@/constants/RouterConstants";
import {
  AssetRequestSchema,
  TAssetRequestFormValues,
} from "@/features/admin/types/inventory-management/asset-request";
import { useEffect, useMemo } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  useCreateAssetRequestMutation,
  useEditAssetRequestMutation,
  useGetSingleAssetRequestQuery,
} from "@/features/admin/controllers/assetRequestController";
import { useGetAllUsersQuery } from "@/features/auth/controllers/userController";
import { toast } from "sonner";
import AssetRequestLayout from "./Layout";
import { useGetAHNIOfficeLocations } from "@/features/modules/controllers/config/locationController";
import { useGetAllItemsQuery } from "@/features/modules/controllers";
import { CATEGORY_IDS } from "@/constants/categories";

import { adminFormHelp } from "@/content/fieldHelp/admin";
import { useApprovalPeople, withSavedApprovalOptions } from "@/features/auth/controllers/useApprovalPeople";

export default function CreateAssetRequestDetails() {
  const { data: asset } = useGetAllItemsQuery({
    page: 1,
    size: 2000,
    search: "",
    // every registered asset (it asked for one database's vehicle category id: a 400 elsewhere, and
    // only vehicles could be moved or disposed of)
    is_asset: true,
    expand: "category,assignee,asset_type,project,donor,asset_condition,location,classification,implementer",
  });

  const { data: user } = useGetAllUsersQuery({
    page: 1,
    size: 2000000,
  });

  const assetOptions = useMemo(
    () => {
      console.log('Asset Request - Vehicle Data:', {
        hasAsset: !!asset,
        assetData: asset?.data,
        results: asset?.data?.results,
        resultCount: asset?.data?.results?.length
      });

      return asset?.data?.results?.map(({ name, id }) => ({
        label: name,
        value: id,
      })) || [];
    },
    [asset]
  );

  const userOptions = useMemo(
    () =>
      // @ts-ignore
      user?.data.results.map(({ first_name, last_name, id }) => ({
        label: `${first_name} ${last_name}`,
        value: id,
      })),
    [user]
  );

  const router = useRouter();
  const pathname = usePathname();

  const form = useForm<TAssetRequestFormValues>({
    resolver: zodResolver(AssetRequestSchema),
    defaultValues: {
      asset: "",
      reviewer: "",
      authorizer: "",
      approver: "",
      type: "",
      recommendation: "",
      description: "",
    },
  });

  // Approval pickers: only users holding the matching approval authority
  // (backend users/reviewers|authorizers|approvers/). A saved value is kept
  // selectable so edit screens still display it.
  const approvalPeople = useApprovalPeople();
  const reviewerOptions = withSavedApprovalOptions(approvalPeople.reviewerOptions, [form.watch("reviewer")], userOptions || []);
  const authorizerOptions = withSavedApprovalOptions(approvalPeople.authorizerOptions, [form.watch("authorizer")], userOptions || []);
  const approverOptions = withSavedApprovalOptions(approvalPeople.approverOptions, [form.watch("approver")], userOptions || []);

  const searchParams = useSearchParams();
  // @ts-ignore
  const id = searchParams.get("id");

  const { data: assetRequest } = useGetSingleAssetRequestQuery(id || "", !!id);

  const { data: location } = useGetAHNIOfficeLocations({
    page: 1,
    size: 2000000,
  });

  const locationOptions = useMemo(
    () =>
      // @ts-ignore
      location?.data.results.map(({ name, id }) => ({
        label: name,
        value: id,
      })),
    [location]
  );

  const { editAssetRequest, isLoading: isEditLoading } =
    useEditAssetRequestMutation(id!);

  const { createAssetRequest, isLoading: isCreateLoading } =
    useCreateAssetRequestMutation();

  const onSubmit: SubmitHandler<TAssetRequestFormValues> = async (data) => {
    let newAssetRequestId;

    try {
      if (id) {
        await editAssetRequest(data);
        toast.success("Asset Request Updated");
      } else {
        let response = await createAssetRequest(data);

        // @ts-ignore
        newAssetRequestId = response.data.id;
        toast.success("Asset Request Created");
      }

      // Always redirect to uploads page after creating/updating asset request
      let path = pathname;
      // @ts-ignore
      path = path.substring(0, path.lastIndexOf("/"));

      path += `/create/uploads?id=${id ?? newAssetRequestId}`;

      router.push(path);
    } catch (error: any) {
      toast.error(error.response?.data?.message ?? error.message ?? "Something went wrong");
    }
  };

  useEffect(() => {
    if (assetRequest) {
      form.reset({
        asset: assetRequest?.data.asset.id,
        type: assetRequest?.data.type,
        recommendation: assetRequest?.data.recommendation,
        description: assetRequest?.data.description,
        disposal_justification: assetRequest?.data.disposal_justification,
        from_location: assetRequest?.data.from_location?.id || "",
        to_location: assetRequest?.data.to_location?.id || "",
      });
    }
  }, [assetRequest, form]);

  const requestType = form.watch("type");

  return (
    <AssetRequestLayout>
      <div className='space-y-6'>
        <div className='flex items-center gap-x-5'>
          <GoBack />
          <h4 className='text-xl font-bold'>Asset Request</h4>
        </div>
        <Card>
          <Form {...form}>
            <form className='space-y-6' onSubmit={form.handleSubmit(onSubmit)}>
              <div className='grid grid-cols-2 gap-10'>
                <FormSelect
                  label='Asset'
                  name='asset' info={adminFormHelp.assetRequestAsset}
                  required
                  placeholder='Select Asset'
                  options={assetOptions}
                />

                <FormSelect
                  label='Request Type'
                  name='type' info={adminFormHelp.assetRequestType}
                  placeholder='Select Request Type'
                  required
                  options={[
                    {
                      label: "Movement",
                      value: "MOVEMENT",
                    },
                    {
                      label: "Disposal",
                      value: "DISPOSAL",
                    },
                  ]}
                />
              </div>

              {requestType === "MOVEMENT" && (
                <div className='grid grid-cols-2 gap-10'>
                  <FormSelect
                    label='From'
                    name='from_location'
                    id='from_location'
                    placeholder='Select Location'
                    required
                    options={locationOptions}
                  />

                  <FormSelect
                    label='To'
                    name='to_location'
                    id='to_location'
                    placeholder='Select Location'
                    required
                    options={locationOptions}
                  />
                </div>
              )}

              <FormInput
                label='Recommendation'
                name='recommendation' info={adminFormHelp.assetRecommendation}
                placeholder='Enter Recommendation'
                required
              />

              <FormTextArea
                label='Description'
                name='description' info={adminFormHelp.assetRequestDescription}
                placeholder='Enter Description'
                required
              />

              <div className='grid grid-cols-2 gap-10'>
                <FormInput
                  label='Justification'
                  name='disposal_justification'
                  placeholder='Enter Justification'
                  required
                />

                <FormSelect
                  label='Reviewer'
                  name='reviewer'
                  required
                  placeholder='Select Reviewer'
                  options={reviewerOptions}
                />

                <FormSelect
                  label='Authorizer'
                  name='authorizer'
                  required
                  placeholder='Select Authorizer'
                  options={authorizerOptions}
                />

                <FormSelect
                  label='Approver'
                  name='approver'
                  required
                  placeholder='Select Approver'
                  options={approverOptions}
                />
              </div>

              <div className='flex justify-end'>
                <FormButton
                  type='submit'
                  size='lg'
                  loading={isCreateLoading || isEditLoading}
                >
                  Submit
                </FormButton>
              </div>
            </form>
          </Form>
        </Card>
      </div>
    </AssetRequestLayout>
  );
}
