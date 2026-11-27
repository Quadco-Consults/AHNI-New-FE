import VerticalDotsIcon from "@/components/icons/VerticalDotsIcon";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TNotification, NotificationPriority, NotificationCategory } from "@/features/notifications/controllers/notificationController";
import { useMarkNotificationAsRead, useMarkNotificationAsUnread, useDeleteNotification } from "@/features/notifications/controllers/notificationController";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle } from 'lucide-react';
import { Icon } from "@iconify/react";

type PropsType = {
    notification: TNotification;
    active?: boolean;
    onSetActiveNotification: (notification: TNotification) => void;
};

export default function NotificationItem({
    notification,
    active,
    onSetActiveNotification,
}: PropsType) {
    const { 
        id, 
        title, 
        message, 
        status, 
        is_read, 
        module_type, 
        created_datetime,
        priority: rawPriority,
        category: rawCategory,
        expires_at
    } = notification;
    const { mutate: markAsRead, isPending: isMarkingRead } = useMarkNotificationAsRead();
    const { mutate: markAsUnread, isPending: isMarkingUnread } = useMarkNotificationAsUnread();
    const { mutate: deleteNotification, isPending: isDeleting } = useDeleteNotification();

    // The server doesn't send priority/category yet; only show badges when it does.
    const priority: NotificationPriority = rawPriority || 'medium';
    const category: NotificationCategory = rawCategory || 'info';

    const isUnread = !is_read || status === "Pending";
    const isExpired = expires_at ? new Date(expires_at) < new Date() : false;

    // Priority configurations with standardized Badge variants
    const getPriorityConfig = (priority: NotificationPriority) => {
        const configs = {
            urgent: { variant: 'urgent' as const, color: 'bg-destructive', icon: 'mdi:alert-circle', textColor: 'text-destructive' },
            high: { variant: 'high' as const, color: 'bg-orange-500', icon: 'mdi:alert', textColor: 'text-orange-600' },
            medium: { variant: 'medium' as const, color: 'bg-amber-500', icon: 'mdi:information', textColor: 'text-amber-600' },
            low: { variant: 'low' as const, color: 'bg-blue-500', icon: 'mdi:minus-circle', textColor: 'text-gray-text' }
        };
        return configs[priority];
    };

    // Category configurations with standardized Badge variants
    const getCategoryConfig = (category: NotificationCategory) => {
        const configs = {
            error: { variant: 'error' as const, icon: 'mdi:alert-circle' },
            warning: { variant: 'warning' as const, icon: 'mdi:alert' },
            success: { variant: 'success' as const, icon: 'mdi:check-circle' },
            info: { variant: 'info' as const, icon: 'mdi:information' },
            system: { variant: 'system' as const, icon: 'mdi:cog' }
        };
        return configs[category];
    };

    const priorityConfig = getPriorityConfig(priority);
    const categoryConfig = getCategoryConfig(category);


    const handleDeleteNotification = (e: React.MouseEvent) => {
        e.stopPropagation();
        deleteNotification(id);
    };

    const handleMarkAsRead = (e: React.MouseEvent) => {
        e.stopPropagation();
        markAsRead(id);
    };

    const handleMarkAsUnread = (e: React.MouseEvent) => {
        e.stopPropagation();
        markAsUnread(id);
    };

    return (
        <li
            className={`flex items-start gap-3 justify-between ${
                active ? "bg-alternate" : isUnread ? "bg-background" : "bg-muted"
            } border-gray-200 border-solid border-[1px] px-4 py-3 rounded-lg border-l-8 ${
                priority === 'urgent' ? "border-l-red-500" :
                priority === 'high' ? "border-l-orange-500" :
                priority === 'medium' ? "border-l-blue-500" : "border-l-gray-400"
            } cursor-pointer hover:bg-gray-50 transition-colors ${
                isDeleting ? "opacity-50 pointer-events-none" : ""
            } ${isExpired ? "opacity-75" : ""}`}
            onClick={() => {
                // Open the details panel; the "Go to" button there links to the module.
                onSetActiveNotification({ ...notification, is_read: true });
                if (isUnread) {
                    markAsRead(id);
                }
            }}
        >
            <div className="flex items-start gap-3 flex-1">
                <div className="flex flex-col items-center gap-1 mt-1">
                    {isUnread && (
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${priorityConfig.color}`}></div>
                    )}
                    <Icon 
                        icon={categoryConfig.icon} 
                        className={`w-4 h-4 ${priorityConfig.textColor}`}
                    />
                </div>
                
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                        <h3 className={`font-semibold line-clamp-2 ${
                            isUnread ? "text-black" : "text-gray-600"
                        } ${isExpired ? "line-through" : ""}`}>
                            {title}
                        </h3>
                        
                        <div className="flex flex-col gap-1 ml-2 flex-shrink-0">
                            {rawCategory && <Badge variant={categoryConfig.variant} className="text-xs">
                                {category.toUpperCase()}
                            </Badge>}
                            {rawPriority && <Badge variant={priorityConfig.variant} className="text-xs">
                                {priority.toUpperCase()}
                            </Badge>}
                        </div>
                    </div>
                    
                    <p className={`${
                        isUnread ? "text-foreground font-medium" : "text-muted-foreground"
                    } text-sm line-clamp-2 mb-2`}>
                        {message}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{module_type} • {new Date(created_datetime).toLocaleDateString("en-US")}</span>
                        {expires_at && (
                            <span className={isExpired ? "text-red-500 font-medium" : ""}>
                                {isExpired ? "Expired" : `Expires ${new Date(expires_at).toLocaleDateString("en-US")}`}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button className="bg-transparent p-0 w-[24px] h-[24px]" onClick={(e) => e.stopPropagation()} aria-label="Notification actions">
                        <VerticalDotsIcon />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem 
                        onClick={handleDeleteNotification}
                        disabled={isDeleting}
                    >
                        {isDeleting ? "Deleting..." : "Delete Notification"}
                    </DropdownMenuItem>
                    {isUnread ? (
                        <DropdownMenuItem 
                            onClick={handleMarkAsRead}
                            disabled={isMarkingRead}
                        >
                            {isMarkingRead ? "Marking..." : "Mark as read"}
                        </DropdownMenuItem>
                    ) : (
                        <DropdownMenuItem 
                            onClick={handleMarkAsUnread}
                            disabled={isMarkingUnread}
                        >
                            {isMarkingUnread ? "Marking..." : "Mark as unread"}
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </li>
    );
}