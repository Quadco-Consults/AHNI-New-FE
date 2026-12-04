import { z } from "zod";
import { TAssetSingleData } from "../inventory-management/asset";
import { IUser } from "@/features/auth/types/user";
import { TLocationData } from "definitions/modules/config/location";
import { TFCONumberData } from "definitions/modules/finance/fco-number";

export const FuelRequestSchema = z.object({
    asset: z.string().min(1, "Please select asset"),
    assigned_driver: z.string().min(1, "Please select assigned driver"),
    location: z.string().min(1, "Please select location"),
    vendor: z.string().min(1, "Please select vendor"),
    // Numeric fields - accept numbers from form inputs
    odometer: z.coerce.number().positive("Please enter a valid odometer reading"),
    quantity: z.coerce.number().positive("Please enter a valid quantity"),
    // Date field
    date: z.string().min(1, "Please select date"),
    // String fields for currency values
    price_per_litre: z.coerce.string().min(1, "Please enter price per litre"),
    amount: z.coerce.string().min(1, "Please enter amount"),
    // Other fields
    fco: z.string().min(1, "Please select fco"),
    fuel_coupon: z.string().min(1, "Please enter fuel coupon"),
});

export type TFuelRequestFormValues = z.infer<typeof FuelRequestSchema>;

export interface IFuelRequestPaginatedData {
    id: string;
    asset: string;
    assigned_driver: string;
    location: string;
    vendor: {
        id: string;
        name: string;
    };
    fco: string;
    fuel_coupon: string;
    created_datetime: string;
    updated_datetime: string;
    odometer: number;
    date: string;
    distance_covered: number;
    price_per_litre: string;
    quantity: number;
    amount: string;
    status: string;
    approved_datetime: null;
    rejected_datetime: null;
    created_by: null;
    updated_by: null;
}

export interface IFuelRequestSingleData {
    id: string;
    asset: TAssetSingleData;
    assigned_driver: IUser;
    approved_by: null;
    rejected_by: null;
    location: TLocationData;
    vendor: {
        id: string;
    };
    fco: TFCONumberData;
    fuel_coupon: string;
    created_datetime: string;
    updated_datetime: string;
    odometer: number;
    date: string;
    distance_covered: number;
    price_per_litre: string;
    quantity: number;
    amount: string;
    status: string;
    approved_datetime: null;
    rejected_datetime: null;
    created_by: string | null;
    updated_by: string | null;
    // fuel control: the request and coupon the fill-up was made on, and the checks raised
    fuel_request?: string | null;
    coupon?: string | null;
    project?: string | null;
    flags?: string[];
}
