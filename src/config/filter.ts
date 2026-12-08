export interface ApplicantFilters {
  program: string;
  yearLevel: string;
  status: string;
}

export const statusOptions = [
  { value: '1', label: 'Pending' },
  { value: '2', label: 'Approved' },
  { value: '3', label: 'Rejected' },
] as const;
