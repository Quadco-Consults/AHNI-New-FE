"use client";

import { Suspense } from "react";
import Notifications from "@/features/notifications/components/notifications/index";

export default function NotificationsPage() {
    return (
        <Suspense>
            <Notifications />
        </Suspense>
    );
}
