import {
  Calendar,
  ClipboardCheck,
  FileUser,
  LayoutDashboard,
  UserCog,
  Users,
} from 'lucide-react';
import type { UserRole } from '@/features/auth/types';

interface NavItem {
  name: string;
  url: string;
  icon: typeof Users;
}

type NavItemsByRole = {
  [role in UserRole]: NavItem[];
};

export const navigationData = {
  navByRole: {
    // CEO console: manage users (headmasters can be registered as new users).
    ceo: [
      { name: 'Users', url: '/ceo/users', icon: UserCog },
    ],
    // Headmaster console: handles student applications and manages students.
    headmaster: [
      { name: 'Students', url: '/headmaster/students', icon: Users },
      { name: 'Applicants', url: '/headmaster/applicants', icon: FileUser },
    ],
    // President console: events + attendance reports; president can add officers.
    president: [
      { name: 'Events', url: '/president/events', icon: Calendar },
      {
        name: 'Attendance Reports',
        url: '/president/attendance-reports',
        icon: ClipboardCheck,
      },
    ],
    // Officer displays the rotating session QR for students to scan.
    officer: [
      { name: 'Dashboard', url: '/officer/dashboard', icon: LayoutDashboard },
    ],
    // Student scans event attendance sessions.
    student: [
      { name: 'Dashboard', url: '/student/dashboard', icon: LayoutDashboard },
      {
        name: 'Attendance',
        url: '/student/attendance-history',
        icon: ClipboardCheck,
      },
    ],
    // Expand step: school_admin / department_admin are accepted role names but
    // have no dedicated screens yet (added in a later ticket). They surface the
    // nearest existing management console for now.
    school_admin: [{ name: 'Users', url: '/ceo/users', icon: UserCog }],
    department_admin: [{ name: 'Dashboard', url: '/officer/dashboard', icon: LayoutDashboard }],
  } satisfies NavItemsByRole,
};
