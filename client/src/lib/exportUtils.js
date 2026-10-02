import { jsPDF } from 'jspdf';

/**
 * Downloads a string content as a Markdown (.md) file
 */
export function exportToMarkdown(content, filename = 'techtonix-export.md') {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.md') ? filename : `${filename}.md`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads formatted text / report as a clean, styled PDF
 */
export function exportToPDF({
  title = 'Techtonix Report',
  subtitle = '',
  content = '',
  filename = 'techtonix-report.pdf',
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const margin = 20;
  const pageWidth = 210;
  const maxLineWidth = pageWidth - margin * 2;
  let yPos = 25;

  // Header Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(30, 41, 59);
  doc.text('TECHTONIX', margin, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`,
    margin,
    yPos + 6
  );

  yPos += 16;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 10;

  // Title
  if (title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(title, maxLineWidth);
    doc.text(titleLines, margin, yPos);
    yPos += titleLines.length * 7 + 2;
  }

  // Subtitle
  if (subtitle) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    const subtitleLines = doc.splitTextToSize(subtitle, maxLineWidth);
    doc.text(subtitleLines, margin, yPos);
    yPos += subtitleLines.length * 6 + 4;
  }

  // Body Content
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);

  const cleanContent = content.replace(/[#*`_]/g, '');
  const lines = doc.splitTextToSize(cleanContent, maxLineWidth);

  for (let i = 0; i < lines.length; i++) {
    if (yPos > 275) {
      doc.addPage();
      yPos = 20;
    }
    doc.text(lines[i], margin, yPos);
    yPos += 5.8;
  }

  // Footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Techtonix • Page ${i} of ${pageCount}`, margin, 287);
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
