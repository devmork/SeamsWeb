import {
  Building2,
  Calendar,
  ClipboardCheck,
  FileUser,
  LayoutDashboard,
  ScanQrCode,
  ShieldCheck,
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
    // CEO console: manage users (school admins can be registered as new users).
    ceo: [
      { name: 'Schools', url: '/ceo/schools', icon: Building2 },
      { name: 'Users', url: '/ceo/users', icon: UserCog },
    ],
    // School admin console: handles student applications and manages students.
    school_admin: [
      { name: 'Students', url: '/school-admin/students', icon: Users },
      { name: 'Applicants', url: '/school-admin/applicants', icon: FileUser },
      { name: 'Departments', url: '/school-admin/departments', icon: Building2 },
      { name: 'Accounts', url: '/school-admin/accounts', icon: UserCog },
    ],
    // Department admin console: events + attendance reports; can add officers.
    department_admin: [
      { name: 'Events', url: '/department-admin/events', icon: Calendar },
      { name: 'Officers', url: '/department-admin/officers', icon: ShieldCheck },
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
        name: 'Scan Attendance',
        url: '/student/scan-attendance',
        icon: ScanQrCode,
      },
      {
        name: 'Attendance',
        url: '/student/attendance-history',
        icon: ClipboardCheck,
      },
    ],

  } satisfies NavItemsByRole,
};
