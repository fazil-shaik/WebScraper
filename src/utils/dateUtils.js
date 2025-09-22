/**
 * Date utility functions for parsing and validating dates
 */

/**
 * Validates if a date string is in YYYY-MM-DD format
 * @param {string} dateString - Date string to validate
 * @returns {boolean} - True if valid format
 */
export function isValidDateFormat(dateString) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  return dateRegex.test(dateString);
}

/**
 * Parses a date string and returns a Date object
 * @param {string} dateString - Date string in YYYY-MM-DD format
 * @returns {Date|null} - Date object or null if invalid
 */
export function parseDate(dateString) {
  if (!isValidDateFormat(dateString)) {
    return null;
  }
  
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Checks if a date is within a specified range
 * @param {Date} date - Date to check
 * @param {Date} startDate - Start of range
 * @param {Date} endDate - End of range
 * @returns {boolean} - True if date is within range
 */
export function isDateInRange(date, startDate, endDate) {
  return date >= startDate && date <= endDate;
}

/**
 * Converts various date formats to YYYY-MM-DD
 * @param {string} dateString - Date string in various formats
 * @returns {string|null} - Standardized date string or null
 */
export function standardizeDate(dateString) {
  if (!dateString) return null;
  
  // Try parsing the date
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;
  
  // Return in YYYY-MM-DD format
  return date.toISOString().split('T')[0];
}

/**
 * Validates date range inputs
 * @param {string} startDateStr - Start date string
 * @param {string} endDateStr - End date string
 * @returns {Object} - Validation result with success flag and parsed dates
 */
export function validateDateRange(startDateStr, endDateStr) {
  const result = {
    success: false,
    startDate: null,
    endDate: null,
    error: null
  };
  
  // Validate format
  if (!isValidDateFormat(startDateStr)) {
    result.error = `Invalid start date format. Expected YYYY-MM-DD, got: ${startDateStr}`;
    return result;
  }
  
  if (!isValidDateFormat(endDateStr)) {
    result.error = `Invalid end date format. Expected YYYY-MM-DD, got: ${endDateStr}`;
    return result;
  }
  
  // Parse dates
  const startDate = parseDate(startDateStr);
  const endDate = parseDate(endDateStr);
  
  if (!startDate) {
    result.error = `Invalid start date: ${startDateStr}`;
    return result;
  }
  
  if (!endDate) {
    result.error = `Invalid end date: ${endDateStr}`;
    return result;
  }
  
  // Check if start date is before end date
  if (startDate > endDate) {
    result.error = 'Start date must be before or equal to end date';
    return result;
  }
  
  result.success = true;
  result.startDate = startDate;
  result.endDate = endDate;
  return result;
}