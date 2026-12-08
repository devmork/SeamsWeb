import {
  Building2,
  Calendar,
  ClipboardCheck,
  FileUser,
  GraduationCap,
  Layers,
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
    // Super Admin console: handles student applications and manages students,
    // departments, programs and year levels, and accounts.
    super_admin: [
      { name: 'Applicants', url: '/super-admin/applicants', icon: FileUser },
      { name: 'Students', url: '/super-admin/students', icon: Users },
      { name: 'Departments', url: '/super-admin/departments', icon: Building2 },
      { name: 'Programs', url: '/super-admin/programs', icon: GraduationCap },
      { name: 'Year levels', url: '/super-admin/year-levels', icon: Layers },
      { name: 'Accounts', url: '/super-admin/accounts', icon: UserCog },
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
    // Department officer displays the rotating session QR for students to scan.
    department_officer: [
      { name: 'Dashboard', url: '/department-officer/dashboard', icon: LayoutDashboard },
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
