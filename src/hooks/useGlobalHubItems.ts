import { useMemo } from "react";
import { useAppSelector } from "@/store/hooks";
import { useUnifiedPermissions } from "@/hooks/useUnifiedPermissions";
import { useDepartmentFeatures } from "@/hooks/useDepartmentFeatures";
import { globalHubLinks, GlobalHubItem, HubDepartment } from "@/utils/sidebarItems";

// Position titles that mark someone who supervises staff (raises staff requisitions, clears leavers ...)
const MANAGER_TITLE = /\b(manager|director|head|lead|coordinator|supervisor|chief|team lead)\b/i;

/**
 * The Global Hub entries the signed-in user may see.
 *
 * An entry with no `permissions` and no `access` is self-service: every signed-in staff member sees it
 * (most staff hold almost no permission codenames, so self-service entries must not depend on them).
 * An entry with rules is shown when ANY rule matches: one of its permission codenames, one of its
 * departments, being a manager, or being a consultant. Superusers see everything.
 */
export function useGlobalHubItems(): GlobalHubItem[] {
  const authState = useAppSelector((state) => state.auth);
  const { hasPermissionByCodename, user } = useUnifiedPermissions();
  const {
    canAccessHRFeatures,
    canAccessFinanceFeatures,
    canAccessAdminFeatures,
    canAccessProcurementFeatures,
    canAccessProgramsFeatures,
    canAccessContractsGrantsFeatures,
  } = useDepartmentFeatures();

  return useMemo(() => {
    if (!authState.isAuthenticated || !user) return [];

    const u: any = user;
    const isSuperuser = !!u?.is_superuser;
    const departments: Record<HubDepartment, boolean> = {
      hr: !!canAccessHRFeatures,
      finance: !!canAccessFinanceFeatures,
      admin: !!canAccessAdminFeatures,
      procurement: !!canAccessProcurementFeatures,
      programs: !!canAccessProgramsFeatures,
      cg: !!canAccessContractsGrantsFeatures,
    };
    const positionTitle: string = u?.position?.title || u?.position?.name || u?.employee?.position?.title || "";
    // Someone with staff reporting to them (the profile lists direct reports). The position title is only a
    // fallback while the profile loads: "Programme Manager" can be a post with nobody reporting to it.
    const supervisesStaff = Array.isArray(u?.direct_reports)
      ? u.direct_reports.length > 0
      : MANAGER_TITLE.test(positionTitle);
    const isManager =
      isSuperuser || !!u?.position?.can_approve || !!u?.position?.can_authorize || supervisesStaff;
    const isConsultant = (u?.user_type || "").toUpperCase() === "CONSULTANT";

    return globalHubLinks.filter((item) => {
      const hasRules = (item.permissions && item.permissions.length > 0) || !!item.access;
      if (!hasRules) return true;
      if (isSuperuser) return true;

      if (
        item.permissions?.some((p) =>
          p.requireAll
            ? p.codenames.every((c) => hasPermissionByCodename(p.module, c))
            : p.codenames.some((c) => hasPermissionByCodename(p.module, c))
        )
      ) {
        return true;
      }
      const access = item.access;
      if (!access) return false;
      if (access.departments?.some((d) => departments[d])) return true;
      if (access.managers && isManager) return true;
      if (access.consultants && isConsultant) return true;
      return false;
    });
  }, [
    authState.isAuthenticated,
    user,
    hasPermissionByCodename,
    canAccessHRFeatures,
    canAccessFinanceFeatures,
    canAccessAdminFeatures,
    canAccessProcurementFeatures,
    canAccessProgramsFeatures,
    canAccessContractsGrantsFeatures,
  ]);
}
