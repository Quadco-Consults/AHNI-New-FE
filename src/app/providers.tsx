"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/configs/theme-provider";
import { FC, ReactNode } from "react";
import { Toaster } from "sonner";
// One toast per action (dedupes the helper + screen + error-handler toasts). Must load before any toast call.
import "@/lib/single-toast";
import AppDialog from "@/components/modals/dialog/AppDialog";
import ConfirmDialogHost from "@/components/ConfirmDialogHost";
import { RouteFieldHelpProvider } from "@/components/ui/field-help-context";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30 seconds instead of 5 minutes to prevent stale user data
      refetchOnWindowFocus: false,
      refetchOnMount: true,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

type PageProps = {
  children: ReactNode;
};

const AppProviders: FC<PageProps> = ({ children }) => {
  return (
    <ThemeProvider defaultTheme='light' storageKey='vite-ui-theme'>
      <QueryClientProvider client={queryClient}>
        {/* ⓘ field help: loads the current module's help map by route.
            Wraps AppDialog too, so forms opened in global dialogs get help. */}
        <RouteFieldHelpProvider>
          <AppDialog />
          <ConfirmDialogHost />
          <Toaster richColors={true} position='top-center' />
          {/* <NotificationProvider> */}
          {children}
          {/* </NotificationProvider> */}
        </RouteFieldHelpProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default AppProviders;
