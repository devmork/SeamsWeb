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
    // School admin console: handles student applications and manages students.
    school_admin: [
      { name: 'Students', url: '/school-admin/students', icon: Users },
      { name: 'Applicants', url: '/school-admin/applicants', icon: FileUser },
    ],
    // Department admin console: events + attendance reports; can add officers.
    department_admin: [
      { name: 'Events', url: '/department-admin/events', icon: Calendar },
      {
        name: 'Attendance Reports',
        url: '/department-admin/attendance-reports',
        icon: ClipboardCheck,
      },
    ],
    // Legacy names kept until the contract step (#36); they land on the same screens.
    headmaster: [
      { name: 'Students', url: '/school-admin/students', icon: Users },
      { name: 'Applicants', url: '/school-admin/applicants', icon: FileUser },
    ],
    president: [
      { name: 'Events', url: '/department-admin/events', icon: Calendar },
      {
        name: 'Attendance Reports',
        url: '/department-admin/attendance-reports',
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

  } satisfies NavItemsByRole,
};
