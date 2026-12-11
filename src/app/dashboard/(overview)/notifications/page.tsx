import { Bell, CheckCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getAdminNotifications, getUnreadAdminNotificationCount } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { markAllAdminNotificationsRead, openAdminNotification } from "./actions";
import "./notifications.css";

export default async function AdminNotificationsPage() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const [notifications, unreadCount] = await Promise.all([
    getAdminNotifications(supabase, user.id),
    getUnreadAdminNotificationCount(supabase, user.id),
  ]);
  const hasUnread = unreadCount === null
    ? notifications.some((notification) => notification.read_at === null)
    : unreadCount > 0;

  return (
    <div className="page-content admin-notifications">
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h1>Notifications</h1>
          <p className="page-description">Operational updates and items that need staff attention.</p>
        </div>
      </div>

      <section aria-label="Notifications" className="panel admin-notification-panel">
        <div className="admin-notification-heading">
          <div>
            <h2>Recent notifications</h2>
            <p>Showing up to 50 newest updates for your account.</p>
          </div>
          {hasUnread ? (
            <form action={markAllAdminNotificationsRead}>
              <button className="admin-notification-mark-all" type="submit">
                <CheckCheck aria-hidden="true" size={16} />
                Mark all as read
              </button>
            </form>
          ) : null}
        </div>

        {notifications.length ? (
          <ol className="admin-notification-list">
            {notifications.map((notification) => (
              <li
                className={`admin-notification-item${notification.read_at === null ? " is-unread" : ""}`}
                key={notification.id}
              >
                <span aria-hidden="true" className="admin-notification-icon"><Bell size={17} /></span>
                <form action={openAdminNotification} className="admin-notification-form">
                  <input name="notificationId" type="hidden" value={notification.id} />
                  <button className="admin-notification-open" type="submit">
                    <span className="admin-notification-title">
                      <strong>{notification.title}</strong>
                      {notification.read_at === null ? <span className="admin-notification-dot" /> : null}
                    </span>
                    <span className="admin-notification-body">{notification.body}</span>
                    <time dateTime={notification.created_at}>
                      {new Intl.DateTimeFormat("en", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "UTC",
                      }).format(new Date(notification.created_at))}
                    </time>
                  </button>
                </form>
              </li>
            ))}
          </ol>
        ) : (
          <div className="admin-notification-empty">
            <Bell aria-hidden="true" size={24} />
            <h2>No notifications yet</h2>
            <p>Operational updates for your role will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
