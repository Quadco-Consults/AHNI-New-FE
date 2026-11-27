"use client";

import { useEffect, useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import FormMultiSelect from "@/components/FormMultiSelect";
import FormSelect from "@/components/FormSelectField";
import { SelectContent, SelectItem } from "@/components/ui/select";
import { LoadingSpinner } from "@/components/Loading";

type ProjectOption = { id: string | number; title?: string; project_id?: string };

/**
 * The projects a staff member works on, and which one is their main project.
 * Form fields: `assigned_projects` (string[]) and `project` (main, string).
 * The main project is always one of the chosen projects.
 */
const ProjectAssignmentFields = ({ projects, loading }: { projects: ProjectOption[]; loading?: boolean }) => {
  const { control, setValue } = useFormContext();
  const assigned: string[] = useWatch({ control, name: "assigned_projects" }) || [];
  const main: string = useWatch({ control, name: "project" }) || "";

  const options = useMemo(
    () =>
      projects.map((p) => ({
        value: String(p.id),
        label: p.project_id ? `${p.title} (${p.project_id})` : p.title || "Untitled project",
      })),
    [projects]
  );

  // An existing main project (older records) is added to the list...
  useEffect(() => {
    if (main && !assigned.includes(main)) setValue("assigned_projects", [...assigned, main]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [main]);

  // ...and removing the main project from the list moves "main" to the first one left.
  useEffect(() => {
    if (main && assigned.length && !assigned.includes(main)) {
      setValue("project", assigned[0], { shouldValidate: true });
    } else if (!main && assigned.length) {
      setValue("project", assigned[0], { shouldValidate: true });
    } else if (main && !assigned.length) {
      setValue("project", "", { shouldValidate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assigned.join(",")]);

  return (
    <>
      <FormMultiSelect
        name='assigned_projects'
        label='Projects'
        placeholder={loading ? "Loading projects..." : "Add a project"}
        required
        options={options}
        info={false}
      />
      <FormSelect name='project' label='Main Project' placeholder='Choose from the projects above' required>
        <SelectContent>
          {loading && <LoadingSpinner />}
          {options
            .filter((o) => assigned.includes(o.value))
            .map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
        </SelectContent>
      </FormSelect>
    </>
  );
};

export default ProjectAssignmentFields;

/** Append the chosen projects to the form data (the main project is always included). */
export const appendProjects = (formData: FormData, assigned: string[] | undefined, main: string) => {
  const ids = Array.from(new Set([...(assigned || []), ...(main ? [main] : [])]));
  ids.forEach((id) => formData.append("assigned_projects", id));
};

/** IDs of a staff record's projects, from the API response. */
export const projectIdsFrom = (employee: any): { assigned: string[]; main: string } => {
  const main = employee?.project?.id ?? employee?.project ?? "";
  const assigned = (employee?.assigned_projects || []).map((p: any) => String(p?.id ?? p));
  return { assigned, main: main ? String(main) : "" };
};
