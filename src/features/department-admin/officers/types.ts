/** Mirrors `SeamsApp.DTOs.Officer.OfficerResponse` (camelCase on the wire). */
export interface ManagedOfficer {
  userId: number;
  email: string | null;
}

export function officerName(officer: ManagedOfficer): string {
  return officer.email?.trim() || `Officer ${officer.userId}`;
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
