export function printReport(title: string) {
  const printContent = document.getElementById('report-print-content');
  if (!printContent) return;

  const originalTitle = document.title;
  document.title = title;

  window.print();

  document.title = originalTitle;
}
