import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  absenceReportFilename,
  buildProvenanceLines,
  formatCountedSession,
  type AbsenceReportExportSnapshot,
} from './absence-report-export';

/**
 * Renders the previewed snapshot to a PDF entirely in the browser and
 * downloads it. Imported lazily (dynamic `import()` on Download) so the
 * PDF libraries stay out of the initial bundle.
 *
 * Layout: same provenance header and counted-Sessions list as the preview,
 * then one table per Year Level group under its Program heading, showing
 * only Student ID Number / Full Name / Total Absences, in the grouped
 * order from #107. Tables break across pages with the column header
 * repeated on every page (`showHead: 'everyPage'`).
 */
export function downloadAbsenceReportPdf(snapshot: AbsenceReportExportSnapshot): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const writeWrapped = (text: string, fontSize: number, lineHeight: number) => {
    doc.setFontSize(fontSize);
    for (const line of doc.splitTextToSize(text, contentWidth) as string[]) {
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  // Provenance header — identical fields to the preview dialog.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Absence Report', margin, y);
  y += 26;

  doc.setFont('helvetica', 'normal');
  const headerLines = buildProvenanceLines(snapshot);
  for (const { label, value } of headerLines) {
    ensureSpace(18);
    writeWrapped(`${label}: ${value}`, 10, 15);
  }
  y += 4;

  if (snapshot.countedSessions.length > 0) {
    for (const session of snapshot.countedSessions) {
      ensureSpace(15);
      writeWrapped(`- ${formatCountedSession(session)}`, 10, 15);
    }
  } else {
    ensureSpace(15);
    writeWrapped('- None (no ended Sessions)', 10, 15);
  }
  y += 10;

  // Grouped tables. Headings are kept with the start of their table so a
  // Program/Year heading is never orphaned at the bottom of a page.
  for (const program of snapshot.groups) {
    ensureSpace(72);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(program.programName, margin, y);
    y += 20;

    for (const yearGroup of program.yearLevels) {
      ensureSpace(64);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(yearGroup.yearLevelName, margin, y);
      y += 16;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, top: margin, bottom: margin },
        head: [['Student ID Number', 'Full Name', 'Total Absences']],
        body: yearGroup.rows.map((row) => [
          row.schoolStudentId,
          row.fullName,
          String(row.totalAbsences),
        ]),
        showHead: 'everyPage',
        styles: { fontSize: 9, cellPadding: { top: 4, bottom: 4, left: 6, right: 6 } },
        headStyles: { fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 120 },
          2: { cellWidth: 110, halign: 'right' },
        },
      });

      const finalY = (
        doc as unknown as {
          lastAutoTable?: { finalY?: number } | false;
        }
      ).lastAutoTable;
      y = (typeof finalY === 'object' && finalY?.finalY) || y + 40;
      y += 14;
    }
    y += 6;
  }

  // Page numbers, added after the fact so table hooks stay simple.
  const pageCount = doc.getNumberOfPages();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 24,
      { align: 'right' },
    );
  }

  doc.save(absenceReportFilename(snapshot));
}
