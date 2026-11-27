"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import FormInput from "@/components/FormInput";
import { Form } from "@/components/ui/form";
import { SubmitHandler, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/hooks/useStore";
import { closeDialog, dialogSelector } from "@/store/ui";
import {
    AssetClassificationSchema,
    IAssetClassificationData,
    TAssetClassificationFormValues,
} from "@/features/admin/types/admin/asset-classification";
import {
    useCreateAssetClassification,
    useEditAssetClassification,
} from "@/features/modules/controllers/config/assetClassificationController";
import FormTextArea from "@/components/FormTextArea";

export default function AddPreAwardQuestion() {
    const { dialogProps } = useAppSelector(dialogSelector);

    const data = dialogProps?.data as unknown as IAssetClassificationData;

    const form = useForm<TAssetClassificationFormValues>({
        resolver: zodResolver(AssetClassificationSchema),
        defaultValues: {
            name: data?.name ?? "",
            description: data?.description ?? "",
        },
    });

    const dispatch = useAppDispatch();

    const { createAssetClassification, isLoading: isAddLoading } =
        useCreateAssetClassification();

    const { editAssetClassification, isLoading: isUpdateLoading } =
        useEditAssetClassification();

    const onSubmit: SubmitHandler<TAssetClassificationFormValues> = async (
        data
    ) => {
        try {
            // This form was copied from asset classifications and saved there (creating stray asset
            // classification records). The backend has no pre-award question API yet: the questions
            // are built into the assessment, so nothing can be saved from here.
            void data;
            toast.error("Pre-award questions are built into the assessment and can't be edited here yet.");
            return;
            toast.success("Asset Classification Created");
            dispatch(closeDialog());
            form.reset();
        } catch (error: any) {
            toast.error(error.data.message || "Something went wrong");
        }
    };
    return (
        <Form {...form}>
            <form
                action=""
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col gap-y-7"
            >
                <FormInput
                    label="Name"
                    name="name"
                    placeholder="Enter Name"
                    required
                />

                <FormTextArea
                    label="Description"
                    name="description"
                    placeholder="Enter Description"
                    required
                />

                <div className="flex justify-start gap-4">
                    <FormButton loading={isAddLoading || isUpdateLoading}>
                        Save
                    </FormButton>
                </div>
            </form>
        </Form>
    );
}
