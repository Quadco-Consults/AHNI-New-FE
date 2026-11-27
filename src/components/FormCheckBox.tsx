"use client";
import { InfoTip, type InfoContent } from "@/components/ui/info-tip";
import { useResolvedHelp } from "@/components/ui/field-help-context";

import { Checkbox } from "@/components/ui/checkbox";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
} from "@/components/ui/form";
import { FC, InputHTMLAttributes } from "react";
import { useFormContext } from "react-hook-form";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    name: string;
    label?: string;
    reverse?: boolean;
    labelClassName?: string;
    checkboxClassName?: string;
    labelStyle?: object;
    /** Optional ⓘ help (false = none); defaults to the route's help for `name`. */
    info?: InfoContent | false;
}

const FormCheckBox: FC<InputProps> = ({
    name,
    label,
    className = "flex items-center space-x-3 space-y-0",
    reverse = false,
    labelClassName = "space-y-1 leading-none",
    checkboxClassName = "app-checkbox",
    labelStyle,
    info,
}) => {
    const { control } = useFormContext();
    const help = useResolvedHelp(name, info);

    return (
        <FormField
            control={control}
            name={name}
            render={({ field, fieldState: { error } }) => (
                <FormItem className={className}>
                    {!reverse ? (
                        <>
                            <FormControl>
                                <Checkbox
                                    className={checkboxClassName}
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                            {label && (
                                <div
                                    className={labelClassName}
                                    style={labelStyle}
                                >
                                    <FormLabel info={false}>{label}</FormLabel>
                                    {help && <InfoTip content={help} label={label} className="ml-1 align-middle" />}
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            {label && (
                                <div
                                    className={labelClassName}
                                    style={labelStyle}
                                >
                                    <FormLabel info={false}>{label}</FormLabel>
                                    {help && <InfoTip content={help} label={label} className="ml-1 align-middle" />}
                                </div>
                            )}
                            <FormControl>
                                <Checkbox
                                    className={checkboxClassName}
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                        </>
                    )}
                </FormItem>
            )}
        />
    );
};

export default FormCheckBox;
