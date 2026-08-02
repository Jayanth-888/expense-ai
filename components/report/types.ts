export type ReportDTO = {
  id: string;
  month: number;
  year: number;
  summary: string;
  tips: string[];
  pdfUrl?: string;
};