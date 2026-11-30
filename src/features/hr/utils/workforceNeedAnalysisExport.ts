import { localISODate } from "@/utils/localDate";
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { AhniPdf } from '@/utils/ahniPdf';

interface WorkforceAnalysisData {
  id: string;
  position: string | { name: string };
  location: string | { name: string };
  current_staff_count: number;
  wisn_required_staff_count: number;
  shortage_excess_count: number;
  workforce_problem: string;
  wisn_ratio: string;
  workload_problem: string;
}

/**
 * Export Workforce Need Analysis data to Excel
 */
export const exportToExcel = (
  data: WorkforceAnalysisData[],
  filters?: {
    position?: string;
    location?: string;
  }
) => {
  // Transform data for Excel
  const excelData: Record<string, unknown>[] = data.map((item) => ({
    'Position': (typeof item.position === 'object' ? item.position?.name : item.position) ?? '—',
    'Location': (typeof item.location === 'object' ? item.location?.name : item.location) ?? '—',
    'Current Staff': item.current_staff_count,
    'Required Staff (WISN)': item.wisn_required_staff_count,
    'Shortage/Excess': item.shortage_excess_count,
    'Workforce Status': item.workforce_problem,
    'WISN Ratio': item.wisn_ratio,
    'Workload Pressure': item.workload_problem,
  }));

  // Calculate summary
  const totalShortage = data.reduce((sum, item) =>
    item.shortage_excess_count < 0 ? sum + Math.abs(item.shortage_excess_count) : sum, 0
  );
  const totalSurplus = data.reduce((sum, item) =>
    item.shortage_excess_count > 0 ? sum + item.shortage_excess_count : sum, 0
  );
  const optimalCount = data.filter(item => item.shortage_excess_count === 0).length;

  // Add summary rows
  excelData.push(
    {}, // Empty row
    { 'Position': 'SUMMARY', 'Location': '', 'Current Staff': '', 'Required Staff (WISN)': '',
      'Shortage/Excess': '', 'Workforce Status': '', 'WISN Ratio': '', 'Workload Pressure': '' },
    { 'Position': 'Total Positions Analyzed', 'Location': data.length, 'Current Staff': '', 'Required Staff (WISN)': '',
      'Shortage/Excess': '', 'Workforce Status': '', 'WISN Ratio': '', 'Workload Pressure': '' },
    { 'Position': 'Total Shortage', 'Location': totalShortage, 'Current Staff': '', 'Required Staff (WISN)': '',
      'Shortage/Excess': '', 'Workforce Status': '', 'WISN Ratio': '', 'Workload Pressure': '' },
    { 'Position': 'Total Surplus', 'Location': totalSurplus, 'Current Staff': '', 'Required Staff (WISN)': '',
      'Shortage/Excess': '', 'Workforce Status': '', 'WISN Ratio': '', 'Workload Pressure': '' },
    { 'Position': 'Optimal Staffing', 'Location': optimalCount, 'Current Staff': '', 'Required Staff (WISN)': '',
      'Shortage/Excess': '', 'Workforce Status': '', 'WISN Ratio': '', 'Workload Pressure': '' },
  );

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(excelData);

  // Set column widths
  ws['!cols'] = [
    { wch: 25 }, // Position
    { wch: 30 }, // Location
    { wch: 15 }, // Current Staff
    { wch: 20 }, // Required Staff
    { wch: 15 }, // Shortage/Excess
    { wch: 18 }, // Workforce Status
    { wch: 12 }, // WISN Ratio
    { wch: 18 }, // Workload Pressure
  ];

  // Add metadata sheet
  const metaData = [
    { 'Field': 'Report Title', 'Value': 'Workforce Need Analysis Report' },
    { 'Field': 'Generated Date', 'Value': new Date().toLocaleString() },
    { 'Field': 'Organization', 'Value': 'AHNi' },
    { 'Field': 'Total Records', 'Value': data.length },
  ];

  if (filters?.position) {
    metaData.push({ 'Field': 'Filtered by Position', 'Value': filters.position });
  }
  if (filters?.location) {
    metaData.push({ 'Field': 'Filtered by Location', 'Value': filters.location });
  }

  const metaWs = XLSX.utils.json_to_sheet(metaData);
  metaWs['!cols'] = [{ wch: 20 }, { wch: 40 }];

  // Add worksheets to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Workforce Analysis');
  XLSX.utils.book_append_sheet(wb, metaWs, 'Report Info');

  // Generate filename
  const date = localISODate();
  const filename = `Workforce_Need_Analysis_${date}.xlsx`;

  // Save file
  XLSX.writeFile(wb, filename);

  return filename;
};

/**
 * Export Workforce Need Analysis data to PDF (AHNI-branded, landscape).
 */
export const exportToPDF = async (
  data: WorkforceAnalysisData[],
  filters?: {
    position?: string;
    location?: string;
  }
) => {
  const ref =
    data.length === 1 && data[0]?.id
      ? `WNA/${String(data[0].id).slice(0, 8).toUpperCase()}`
      : `WNA/${format(new Date(), 'yyyyMMdd')}`;
  const pdf = await AhniPdf.create({ title: 'Workforce Need Analysis Report', ref, orientation: 'landscape' });

  const meta: [string, unknown][] = [['Generated', new Date().toLocaleString()]];
  if (filters?.position) meta.push(['Position filter', filters.position]);
  if (filters?.location) meta.push(['Location filter', filters.location]);
  pdf.details(meta, 3);

  // Summary statistics
  const totalShortage = data.reduce((sum, item) =>
    item.shortage_excess_count < 0 ? sum + Math.abs(item.shortage_excess_count) : sum, 0
  );
  const totalSurplus = data.reduce((sum, item) =>
    item.shortage_excess_count > 0 ? sum + item.shortage_excess_count : sum, 0
  );
  const optimalCount = data.filter(item => item.shortage_excess_count === 0).length;
  const shortageCount = data.filter(item => item.shortage_excess_count < 0).length;
  const surplusCount = data.filter(item => item.shortage_excess_count > 0).length;

  pdf.heading('Summary Statistics');
  pdf.stats([
    ['Total Positions', data.length],
    ['Shortage Positions', shortageCount],
    ['Surplus Positions', surplusCount],
    ['Total Shortage (staff needed)', totalShortage],
    ['Total Surplus (staff available)', totalSurplus],
    ['Optimal (balanced positions)', optimalCount],
  ]);

  const RED: [number, number, number] = [200, 0, 0];
  const BLUE: [number, number, number] = [0, 100, 200];
  const GREEN: [number, number, number] = [0, 150, 0];
  const statusCell = (v: string, red: boolean, blue: boolean) => ({
    content: v || '—',
    styles: { halign: 'center', fontStyle: 'bold', textColor: red ? RED : blue ? BLUE : GREEN },
  });

  pdf.heading('Workforce Analysis');
  pdf.table(
    ['Position', 'Location', 'Current Staff', 'Required (WISN)', 'Shortage/ Excess', 'Workforce Status', 'WISN Ratio', 'Workload Pressure'],
    data.map((item) => [
      (typeof item.position === 'object' ? item.position?.name : item.position) ?? '—',
      (typeof item.location === 'object' ? item.location?.name : item.location) ?? '—',
      item.current_staff_count,
      item.wisn_required_staff_count,
      statusCell(String(item.shortage_excess_count), item.shortage_excess_count < 0, item.shortage_excess_count > 0),
      statusCell(item.workforce_problem, item.workforce_problem === 'SHORTAGE', item.workforce_problem === 'SURPLUS'),
      item.wisn_ratio,
      statusCell(item.workload_problem, item.workload_problem === 'HIGH', false),
    ]),
    {
      0: { cellWidth: 50 },
      1: { cellWidth: 55 },
      2: { halign: 'center' },
      3: { halign: 'center' },
      6: { halign: 'center' },
    },
    8
  );

  const filename = `Workforce_Need_Analysis_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  pdf.save(filename);
  return filename;
};
