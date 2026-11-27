"use client";

import { FC, InputHTMLAttributes } from "react";

import { useFormContext } from "react-hook-form";

import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { InfoTip, type InfoContent } from "@/components/ui/info-tip";
import { useResolvedHelp } from "@/components/ui/field-help-context";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    name: string;
    label?: string;
    rows?: number;
    label2?: string;
    placeholder?: string;
    /** Optional ⓘ help shown next to the label. */
    info?: InfoContent | false;
}

const FormTextArea: FC<InputProps> = ({
    name,
    label,
    label2,
    rows,
    placeholder,
    className,
    info,
    ...rest
}) => {
    const { control } = useFormContext();
    const { required } = rest;
    const help = useResolvedHelp(name, info);

    return (
        <div className={className}>
            <FormField
                control={control}
                name={name}
                render={({ field }) => (
                    <FormItem>
                        <div className="mb-1.5 flex items-center gap-1">
                            <FormLabel info={false} className="font-semibold">
                                {label}
                                {required && (
                                    <span className="text-red-500" title="required">
                                        *
                                    </span>
                                )}
                            </FormLabel>
                            {help && label && <InfoTip content={help} label={label} />}
                        </div>
                        <div>
                            <FormLabel info={false} className="text-sm text-gray-text">
                                {label2}
                            </FormLabel>
                        </div>
                        <FormControl>
                            <Textarea
                                rows={rows}
                                placeholder={placeholder}
                                className="resize-none font-medium bg-alternate-light"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
    );
};

export default FormTextArea;
