/**
 * Parses a date string in various formats and returns a Date object
 * Supports:
 * - ISO format: 2025-11-18, 2025-11-18T15:07:06
 * - DD.MM.YYYY: 18.11.2025
 * - DD.MM.YYYY HH:mm:ss: 18.11.2025 15:07:06
 * - Standard Date() constructor formats
 */
export function parseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  
  try {
    // Try DD.MM.YYYY HH:mm:ss format first: 18.11.2025 15:07:06
    const ddmmyyyyTimeMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
    if (ddmmyyyyTimeMatch) {
      const [, day, month, year, hour, minute, second] = ddmmyyyyTimeMatch;
      return new Date(
        parseInt(year),
        parseInt(month) - 1,
        parseInt(day),
        parseInt(hour),
        parseInt(minute),
        parseInt(second)
      );
    }
    
    // Try DD.MM.YYYY format: 18.11.2025 (check this BEFORE standard Date parsing to avoid misinterpretation)
    const ddmmyyyyMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (ddmmyyyyMatch) {
      const [, day, month, year] = ddmmyyyyMatch;
      // month is 0-indexed in Date constructor
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }
    
    // Try standard Date parsing (handles ISO and most standard formats)
    // This should handle formats like: 2025-11-18, 2025-11-18T15:07:06, etc.
    const standardDate = new Date(dateStr);
    if (!isNaN(standardDate.getTime())) {
      return standardDate;
    }
    
    // If all parsing fails, return null
    return null;
  } catch {
    return null;
  }
}

/**
 * Formats a date string to a readable format
 * Supports multiple input formats and returns: "Jan 18, 2025"
 */
export function formatDate(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  
  const date = parseDate(dateStr);
  if (!date || isNaN(date.getTime())) {
    return dateStr; // Return original string if parsing fails
  }
  
  try {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

/**
 * Gets a Date object from a date string for sorting/comparison
 * Returns null if parsing fails
 */
export function getDateForSorting(dateStr: string | null | undefined): Date | null {
  return parseDate(dateStr);
}

/**
 * Checks if a date is in the past or today (for scheduled publishing)
 * Returns true if the date is in the past or today, false if in the future
 * Returns true if date cannot be parsed (to avoid hiding content with invalid dates)
 */
export function isDateInPast(dateStr: string | null | undefined): boolean {
  if (!dateStr) return true; // No date means it's always "published"
  
  const date = parseDate(dateStr);
  if (!date || isNaN(date.getTime())) {
    return true; // Invalid date means show it (to avoid hiding content)
  }
  
  const now = new Date();
  // Set time to start of day for comparison (ignore time component for date-only formats)
  // For dates with time, compare with current time
  // For dates without time, compare with start of today
  const dateHasTime = dateStr.includes(':') || dateStr.includes('T');
  
  if (dateHasTime) {
    // Compare with current time (including hours/minutes/seconds)
    return date.getTime() <= now.getTime();
  } else {
    // Compare with start of today (ignore time component)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const publishDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return publishDate.getTime() <= today.getTime();
  }
}

