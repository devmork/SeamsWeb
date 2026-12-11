import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  buildProvenanceLines,
  formatCountedSession,
  type AbsenceReportExportSnapshot,
} from '../absence-report-export';

interface AbsenceReportPreviewDialogProps {
  snapshot: AbsenceReportExportSnapshot | null;
  onClose: () => void;
}

function ProvenanceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="shrink-0 font-medium text-muted-foreground sm:w-36">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

/**
 * Preview of the exact report that Download writes to PDF. Everything
 * rendered here comes from the snapshot frozen when Export was clicked,
 * so the preview and the PDF cannot drift apart.
 */
export default function AbsenceReportPreviewDialog({
  snapshot,
  onClose,
}: AbsenceReportPreviewDialogProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownload = async () => {
    if (!snapshot || downloading) return;
    setDownloadError(null);
    setDownloading(true);
    try {
      // Lazy-load the PDF libraries only when the admin actually downloads.
      const { downloadAbsenceReportPdf } = await import('../absence-report-pdf');
      downloadAbsenceReportPdf(snapshot);
    } catch {
      setDownloadError('Unable to generate the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleClose = () => {
    setDownloadError(null);
    onClose();
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) handleClose();
  };

  const provenanceLines = snapshot ? buildProvenanceLines(snapshot) : [];
  const sessionsCountedLine = provenanceLines[provenanceLines.length - 1];

  return (
    <Dialog open={snapshot != null} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl lg:max-w-4xl">
        <DialogHeader className="border-b border-border px-4 py-4 pr-12 sm:px-6">
          <DialogTitle>Export absence report</DialogTitle>
          <DialogDescription>
            Review the report exactly as it will appear in the downloaded PDF.
          </DialogDescription>
        </DialogHeader>

        {snapshot && (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
                {provenanceLines.slice(0, -1).map((line) => (
                  <ProvenanceRow key={line.label} label={line.label} value={line.value} />
                ))}
                <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                  <dt className="shrink-0 font-medium text-muted-foreground sm:w-36">
                    {sessionsCountedLine.label}: {sessionsCountedLine.value}
                  </dt>
                  <dd className="min-w-0">
                    {snapshot.countedSessions.length > 0 ? (
                      <ul className="list-disc ps-5">
                        {snapshot.countedSessions.map((session) => (
                          <li key={session.attendanceId} className="break-words">
                            {formatCountedSession(session)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span>None (no ended Sessions)</span>
                    )}
                  </dd>
                </div>
              </dl>

              {snapshot.groups.map((program) => (
                <section key={program.key} aria-label={program.programName}>
                  <h3 className="text-sm font-semibold text-foreground">
                    {program.programName}
                  </h3>
                  {program.yearLevels.map((yearGroup) => (
                    <div key={yearGroup.key} className="mt-3">
                      <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {yearGroup.yearLevelName}
                      </h4>
                      <div className="mt-1.5 overflow-x-auto rounded-lg border border-border">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-border bg-muted/50 text-left">
                              <th scope="col" className="px-3 py-2 font-medium">
                                Student ID Number
                              </th>
                              <th scope="col" className="px-3 py-2 font-medium">
                                Full Name
                              </th>
                              <th
                                scope="col"
                                className="px-3 py-2 text-right font-medium"
                              >
                                Total Absences
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {yearGroup.rows.map((row) => (
                              <tr
                                key={row.schoolStudentId}
                                className="border-b border-border/60 last:border-0"
                              >
                                <td className="px-3 py-2">{row.schoolStudentId}</td>
                                <td className="px-3 py-2 font-medium text-foreground">
                                  {row.fullName}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                  {row.totalAbsences}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="border-t border-border px-4 py-4 sm:px-6">
          {downloadError && (
            <span className="mr-auto text-sm text-destructive" role="alert">
              {downloadError}
            </span>
          )}
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleDownload}
            disabled={!snapshot || downloading}
          >
            <Download />
            {downloading ? 'Generating…' : 'Download PDF'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
