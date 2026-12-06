/** Mirrors `SeamsApp.DTOs.Officer.OfficerResponse` (camelCase on the wire). */
export interface ManagedOfficer {
  userId: number;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  suffix: string | null;
  schoolStudentId: string | null;
  email: string | null;
  yearLevel: string | null;
  course: string | null;
  photoUrl: string | null;
}

export function officerName(officer: ManagedOfficer): string {
  const name = [officer.firstName, officer.middleName, officer.lastName, officer.suffix]
    .filter(Boolean)
    .join(' ');
  return name || officer.email || `Officer ${officer.userId}`;
}

export function officerInitials(officer: ManagedOfficer): string {
  return officerName(officer)
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
