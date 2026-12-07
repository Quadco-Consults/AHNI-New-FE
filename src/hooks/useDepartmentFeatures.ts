import { useAppSelector } from '@/store/hooks';
import { authSelector } from '@/store/auth/authSlice';
import { useMemo, useRef } from 'react';

/**
 * Hook for department-based conditional rendering and feature management
 * Provides utilities to check user department and enable department-specific features
 */
export const useDepartmentFeatures = () => {
  const { user } = useAppSelector(authSelector);
  const debugLoggedRef = useRef(false);

  // Get user department from multiple possible locations
  const getUserDepartment = (): string | null => {
    return (
      user?.employee?.department?.name ||
      user?.department?.name ||
      null
    );
  };

  const userDepartment = getUserDepartment();

  // Debug department detection in development (only log once per user change)
  const userKey = user?.id || user?.email;
  if (process.env.NODE_ENV === 'development' && userDepartment && userKey && !debugLoggedRef.current) {
    console.log('Department Features Debug:', {
      userDepartment,
      employeeDepartment: user?.employee?.department?.name,
      directDepartment: user?.department?.name,
      hasEmployeeStructure: !!user?.employee
    });
    debugLoggedRef.current = true;
  }

  // Department checks. Department names are typed in Config, so match them loosely: case, spacing, a
  // "Department" / "Dept" suffix and "&" vs "and" (live has "HUMAN RESOURCES", "Finance Department",
  // "C and G ", "Admin Dept" ... which the exact names missed, so those staff got no department menus)
  const deptKey = (userDepartment || '')
    .toUpperCase()
    .replace(/&/g, ' AND ')
    .replace(/\b(DEPARTMENT|DEPT)\b\.?/g, '')
    .replace(/[^A-Z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const isProgramsDepartment = ['PROGRAMS', 'PROGRAM', 'PROGRAMMES', 'PROGRAMME'].includes(deptKey);
  const isContractsGrantsDepartment = ['C AND G', 'C ANG G', 'CANDG', 'C G'].includes(deptKey) ||
    deptKey.includes('CONTRACT') || deptKey.includes('GRANTS');
  const isHRDepartment = ['HR', 'HUMAN RESOURCES', 'HUMAN RESOURCE'].includes(deptKey);
  const isFinanceDepartment = deptKey === 'FINANCE' || deptKey.startsWith('FINANCE ');
  const isAdminDepartment = ['ADMIN', 'ADMINISTRATION'].includes(deptKey);
  const isProcurementDepartment = deptKey === 'PROCUREMENT' || deptKey.startsWith('PROCUREMENT ');

  // Enhanced email and position-based detection for departmental officers and managers
  const userEmail = user?.email?.toLowerCase() || '';
  const isCGOfficer = userEmail.includes('cgofficer') || userEmail.includes('contract');
  const isProgramsOfficer = userEmail.includes('programs') || userEmail.includes('program');
  const isHROfficer = userEmail.includes('hr') || userEmail.includes('human') || userEmail.includes('hrmanager');
  const isFinanceOfficer = userEmail.includes('finance') || userEmail.includes('financemanager') || userEmail.includes('financeofficer');
  const isAdminOfficer = userEmail.includes('admin.officer') || userEmail.includes('adminofficer') || userEmail.includes('admin_officer') ||
                        userEmail.includes('admin.manager') || userEmail.includes('adminmanager') || userEmail.includes('admin_manager');
  const isProcurementOfficer = userEmail.includes('procurement');

  // Enhanced position-based detection for departmental roles
  const userPosition = user?.position?.name || user?.position?.title || '';
  const isFinancePosition = userPosition.toLowerCase().includes('finance');
  const isHRPosition = userPosition.toLowerCase().includes('hr') ||
                     userPosition.toLowerCase().includes('human resources') ||
                     userPosition.toLowerCase().includes('human resource');
  const isAdminPosition = userPosition.toLowerCase().includes('admin officer') ||
                         userPosition.toLowerCase().includes('admin.officer') ||
                         userPosition.toLowerCase().includes('admin_officer') ||
                         userPosition.toLowerCase().includes('adminofficer') ||
                         userPosition.toLowerCase().includes('admin manager') ||
                         userPosition.toLowerCase().includes('admin.manager') ||
                         userPosition.toLowerCase().includes('admin_manager') ||
                         userPosition.toLowerCase().includes('adminmanager');

  // Leadership (MD, directors, chiefs of party, and the Management / Operations / Compliance
  // departments) oversee every area. None of these matched a department rule, so the MD and the
  // directors saw only the Global Hub menu and an empty dashboard.
  const isLeadership = ['MANAGEMENT', 'OPERATIONS', 'COMPLIANCE', 'EXECUTIVE'].includes(deptKey) ||
    /director|managing director|^md\b|chief of party/i.test(userPosition);

  // Ad hoc staff (data clerks, testers, mentor mothers ...) work on their own items only: profile,
  // timesheet, payments, trips. Their department (e.g. Programs) gave them the whole department menu.
  const isAdhocStaff = (user as any)?.user_type === 'ADHOC_STAFF';

  // HR debug removed temporarily to fix scoping issue

  // Feature access checks - more permissive for departmental officers (memoized)
  const canAccessProgramsFeatures = useMemo(() =>
    !isAdhocStaff && (isProgramsDepartment || isProgramsOfficer || user?.is_superuser || user?.is_staff || isLeadership),
    [isProgramsDepartment, isProgramsOfficer, user?.is_superuser, user?.is_staff, isLeadership, isAdhocStaff]
  );

  const canAccessContractsGrantsFeatures = useMemo(() =>
    !isAdhocStaff && (isContractsGrantsDepartment || isCGOfficer || user?.is_superuser || user?.is_staff || isLeadership),
    [isContractsGrantsDepartment, isCGOfficer, user?.is_superuser, user?.is_staff, isLeadership, isAdhocStaff]
  );

  const canAccessHRFeatures = useMemo(() =>
    !isAdhocStaff && (isHRDepartment || isHROfficer || isHRPosition || user?.is_superuser || user?.is_staff || isLeadership),
    [isHRDepartment, isHROfficer, isHRPosition, user?.is_superuser, user?.is_staff, isLeadership, isAdhocStaff]
  );

  const canAccessFinanceFeatures = useMemo(() =>
    !isAdhocStaff && (isFinanceDepartment || isFinanceOfficer || isFinancePosition || user?.is_superuser || user?.is_staff || isLeadership),
    [isFinanceDepartment, isFinanceOfficer, isFinancePosition, user?.is_superuser, user?.is_staff, isLeadership, isAdhocStaff]
  );

  const canAccessAdminFeatures = useMemo(() => {
    const result = !isAdhocStaff && (isAdminDepartment || isAdminOfficer || isAdminPosition || user?.is_superuser || user?.is_staff || isLeadership);

    // Debug admin feature access (development only)
    if (process.env.NODE_ENV === 'development' && userEmail.includes('admin')) {
      console.log('Admin Features Debug:', {
        userEmail,
        userPosition,
        isAdminDepartment,
        isAdminOfficer,
        isAdminPosition,
        is_superuser: user?.is_superuser,
        is_staff: user?.is_staff,
        canAccessAdminFeatures: result
      });
    }

    return result;
  }, [isAdminDepartment, isAdminOfficer, isAdminPosition, user?.is_superuser, user?.is_staff, userEmail, userPosition, isLeadership, isAdhocStaff]);

  const canAccessProcurementFeatures = useMemo(() =>
    !isAdhocStaff && (isProcurementDepartment || isProcurementOfficer || user?.is_superuser || user?.is_staff || isLeadership),
    [isProcurementDepartment, isProcurementOfficer, user?.is_superuser, user?.is_staff, isLeadership, isAdhocStaff]
  );

  // Temporary HR debug for troubleshooting - placed after all feature access definitions
  if (process.env.NODE_ENV === 'development' && userEmail.includes('hr') && userKey) {
    console.log('HR Manager Debug:', {
      email: userEmail,
      isHROfficer,
      position: userPosition,
      isHRPosition,
      department: userDepartment,
      isHRDepartment,
      canAccessHRFeatures,
      hasHRPermissions: user?.permissions?.some((p: any) => p.module === 'hr') || false
    });
  }

  // Universal features (available to all departments)
  const canAccessLeaveManagement = true;
  const canAccessItemRequisition = true;
  const canAccessTravelExpense = true;

  // Department-specific feature sets
  const getDepartmentFeatures = () => {
    const features = {
      programs: canAccessProgramsFeatures,
      contractsGrants: canAccessContractsGrantsFeatures,
      hr: canAccessHRFeatures,
      finance: canAccessFinanceFeatures,
      admin: canAccessAdminFeatures,
      procurement: canAccessProcurementFeatures,
      leave: canAccessLeaveManagement,
      itemRequisition: canAccessItemRequisition,
      travelExpense: canAccessTravelExpense,
    };

    return features;
  };

  // Get department color/theme
  const getDepartmentTheme = () => {
    const themes: { [key: string]: { primary: string; secondary: string; icon: string } } = {
      'PROGRAMS': { primary: '#3B82F6', secondary: '#EFF6FF', icon: '' },
      'C ANG G': { primary: '#10B981', secondary: '#ECFDF5', icon: '' },
      'HR': { primary: '#F59E0B', secondary: '#FFFBEB', icon: '' },
      'FINANCE': { primary: '#EF4444', secondary: '#FEF2F2', icon: '' },
      'ADMIN': { primary: '#8B5CF6', secondary: '#F5F3FF', icon: '' },
      'PROCUREMENT': { primary: '#06B6D4', secondary: '#F0F9FF', icon: '' },
    };

    return userDepartment ? themes[userDepartment] : themes['ADMIN'];
  };

  // Check if user has employee profile set up
  const hasEmployeeProfile = !!(
    user?.employee?.department ||
    user?.department ||
    user?.employee_id
  );

  // Get department-specific dashboard widgets
  const getDepartmentDashboardWidgets = () => {
    const widgets = [];

    if (canAccessLeaveManagement) {
      widgets.push({ name: 'leave-dashboard', title: 'Leave Management', priority: 1 });
    }

    if (canAccessItemRequisition) {
      widgets.push({ name: 'item-requisition', title: 'Item Requisition', priority: 2 });
    }

    if (canAccessProgramsFeatures) {
      widgets.push({ name: 'programs-dashboard', title: 'Programs Dashboard', priority: 3 });
    }

    if (canAccessContractsGrantsFeatures) {
      widgets.push({ name: 'contracts-grants', title: 'Contracts & Grants', priority: 4 });
    }

    if (canAccessProcurementFeatures) {
      widgets.push({ name: 'procurement-dashboard', title: 'Procurement Dashboard', priority: 5 });
    }

    if (canAccessFinanceFeatures) {
      widgets.push({ name: 'finance-dashboard', title: 'Finance Dashboard', priority: 6 });
    }

    return widgets.sort((a, b) => a.priority - b.priority);
  };

  return {
    userDepartment,
    hasEmployeeProfile,

    // Department checks
    isProgramsDepartment,
    isContractsGrantsDepartment,
    isHRDepartment,
    isFinanceDepartment,
    isAdminDepartment,
    isProcurementDepartment,

    // Feature access
    canAccessProgramsFeatures,
    canAccessContractsGrantsFeatures,
    canAccessHRFeatures,
    canAccessFinanceFeatures,
    canAccessAdminFeatures,
    canAccessProcurementFeatures,
    canAccessLeaveManagement,
    canAccessItemRequisition,
    canAccessTravelExpense,

    // Utility functions
    getDepartmentFeatures,
    getDepartmentTheme,
    getDepartmentDashboardWidgets,
  };
};