import NotificationsList from "../../../shared/components/NotificationsList";
import { LedgerPage } from "../../../shared/components/LedgerUI";
import { useAuthSession } from "../../../shared/hooks/useAuthSession";

const PAGE_CONFIG = {
  student: {
    subtitle: "Stay up to date with your applications and internships",
    emptyHint:
      "No notifications yet. You'll be alerted when your application status changes or internship updates are posted.",
  },
  company: {
    subtitle: "Updates on applications and interviews",
    emptyHint: "No notifications yet. You'll be alerted when students apply or update applications.",
  },
  internCoordinator: {
    subtitle: "Updates for your assigned students and internships",
    emptyHint: "No notifications yet. You'll be alerted about placements, assignments, and student activity.",
  },
  uniCoordinator: {
    subtitle: "University-wide internship and student updates",
    emptyHint: "No notifications yet. You'll be alerted about placements, assignments, and coordinator requests.",
  },
  admin: {
    subtitle: "Platform alerts and account updates",
    emptyHint: "No notifications yet. You'll be alerted about coordinator signups and platform changes.",
  },
};

export default function RoleNotificationsPage() {
  const { role } = useAuthSession();
  const config = PAGE_CONFIG[role] ?? PAGE_CONFIG.student;

  return (
    <LedgerPage title="Notifications" subtitle={config.subtitle}>
      <NotificationsList emptyHint={config.emptyHint} />
    </LedgerPage>
  );
}
