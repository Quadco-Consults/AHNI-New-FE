"use client";

/** /fuel-request/fill-up: record a new fill-up against a fuel request, or (?id=) edit a pending one. */
import { useSearchParams } from "next/navigation";
import EditFuelConsumption from "../create";
import FillUpRecord from "./FillUpRecord";

export default function FillUpPage() {
  const id = useSearchParams()?.get("id");
  return id ? <EditFuelConsumption /> : <FillUpRecord />;
}
