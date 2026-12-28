import fetch from 'node-fetch';
import { writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';

export interface GoogleSheetsResponse {
  version: string;
  reqId: string;
  status: string;
  sig: string;
  table: {
    cols: Array<{ id: string; label: string; type: string }>;
    rows: Array<{
      c: Array<{ v: string | null; f?: string } | null>;
    }>;
    parsedNumHeaders: number;
  };
}

export interface ParsedRow {
  [key: string]: string | null | undefined;
}

/**
 * Fetches data from Google Sheets using the public export URL
 */
export async function fetchGoogleSheet(
  spreadsheetId: string,
  gid: string
): Promise<GoogleSheetsResponse> {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?gid=${gid}&headers=1&tqx=out:json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch sheet: ${response.statusText}`);
  }

  const text = await response.text();
  
  // Parse the Google Sheets response format
  // It's wrapped in: /*O_o*/ google.visualization.Query.setResponse({...});
  const jsonMatch = text.match(/google\.visualization\.Query\.setResponse\(({.+})\);/);
  if (!jsonMatch) {
    throw new Error('Invalid response format from Google Sheets');
  }

  const data: GoogleSheetsResponse = JSON.parse(jsonMatch[1]);
  return data;
}

/**
 * Converts Google Sheets table format to array of objects
 */
export function parseSheetData(response: GoogleSheetsResponse): ParsedRow[] {
  const { table } = response;
  
  if (table.rows.length === 0) {
    return [];
  }

  // Google Sheets provides headers in table.cols[].label when parsedNumHeaders > 0
  // Use column labels as headers if they exist and look valid
  const useColumnLabels = table.parsedNumHeaders > 0 || 
    table.cols.some(col => col.label && col.label.trim() !== '');
  
  let headers: string[];
  let dataStartIndex = 0;
  
  if (useColumnLabels) {
    // Use column labels as headers
    headers = table.cols.map((col, index) => {
      const label = col.label && col.label.trim() ? col.label.trim() : `Column${index + 1}`;
      return label;
    });
    // When using column labels, headers are in cols[].label, not in rows
    // So we don't need to skip any rows - all rows in table.rows are data rows
    dataStartIndex = 0;
  } else {
    // Fallback: use first row as headers
    headers = table.rows[0].c.map((cell, index) => {
      const value = cell?.v;
      if (typeof value === 'string') {
        const trimmed = value.trim();
        // If header looks like a slug or date value, use column label instead
        if (trimmed.includes('/') || trimmed.match(/^Date\(/)) {
          return table.cols[index]?.label || `Column${index + 1}`;
        }
        return trimmed;
      }
      // Fallback to column label if header is empty
      return table.cols[index]?.label || `Column${index + 1}`;
    });
    dataStartIndex = 1;
  }

  // Get data rows starting from the appropriate index
  const dataRows = table.rows.slice(dataStartIndex);
  
  return dataRows.map((row) => {
    const rowData: ParsedRow = {};
    headers.forEach((header, index) => {
      const cell = row.c[index];
      // Handle different value types
      if (cell === null || cell === undefined) {
        rowData[header] = null;
      } else {
        // Use formatted value (f) if available (especially for dates)
        if (cell.f !== undefined && cell.f !== null) {
          rowData[header] = String(cell.f);
        } else if (cell.v !== undefined && cell.v !== null) {
          // Handle Date objects - Google Sheets returns them as Date(year, month, day)
          if (typeof cell.v === 'string' && cell.v.startsWith('Date(')) {
            // Parse Date string: "Date(2025,0,15)" -> "2025-01-15"
            const dateMatch = cell.v.match(/Date\((\d+),(\d+),(\d+)\)/);
            if (dateMatch) {
              const year = dateMatch[1];
              const month = String(parseInt(dateMatch[2]) + 1).padStart(2, '0');
              const day = dateMatch[3].padStart(2, '0');
              rowData[header] = `${year}-${month}-${day}`;
            } else {
              rowData[header] = String(cell.v);
            }
          } else if (typeof cell.v === 'object' && cell.v !== null) {
            // For other objects, stringify
            rowData[header] = JSON.stringify(cell.v);
          } else {
            rowData[header] = String(cell.v);
          }
        } else {
          rowData[header] = null;
        }
      }
    });
    return rowData;
  });
}

/**
 * Fetches and saves sheet data to JSON file
 */
export async function fetchAndSaveSheet(
  spreadsheetId: string,
  gid: string,
  outputPath: string
): Promise<ParsedRow[]> {
  console.log(`Fetching sheet ${gid} from spreadsheet ${spreadsheetId}...`);
  
  const response = await fetchGoogleSheet(spreadsheetId, gid);
  const data = parseSheetData(response);
  
  // Ensure output directory exists
  await mkdir(dirname(outputPath), { recursive: true });
  
  // Save to JSON file
  await writeFile(outputPath, JSON.stringify(data, null, 2), 'utf-8');
  
  console.log(`Saved ${data.length} rows to ${outputPath}`);
  
  return data;
}

