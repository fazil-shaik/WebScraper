/**
 * Input validation utilities
 */
import { validateDateRange } from './dateUtils.js';

/**
 * Validates company name input
 * @param {string} companyName - Company name to validate
 * @returns {Object} - Validation result
 */
export function validateCompanyName(companyName) {
  const result = { success: false, error: null };
  
  if (!companyName || typeof companyName !== 'string') {
    result.error = 'Company name is required and must be a string';
    return result;
  }
  
  const trimmed = companyName.trim();
  if (trimmed.length === 0) {
    result.error = 'Company name cannot be empty';
    return result;
  }
  
  if (trimmed.length < 2) {
    result.error = 'Company name must be at least 2 characters long';
    return result;
  }
  
  result.success = true;
  return result;
}

/**
 * Validates source platform input
 * @param {string} source - Source platform to validate
 * @returns {Object} - Validation result
 */
export function validateSource(source) {
  const result = { success: false, error: null };
  const validSources = ['g2', 'capterra', 'trustpilot', 'demo'];
  
  if (!source || typeof source !== 'string') {
    result.error = `Source is required. Valid options: ${validSources.join(', ')}`;
    return result;
  }
  
  const normalizedSource = source.toLowerCase().trim();
  if (!validSources.includes(normalizedSource)) {
    result.error = `Invalid source: ${source}. Valid options: ${validSources.join(', ')}`;
    return result;
  }
  
  result.success = true;
  result.normalizedSource = normalizedSource;
  return result;
}

/**
 * Validates all input parameters
 * @param {Object} params - Input parameters
 * @returns {Object} - Validation result
 */
export function validateInputs(params) {
  const { companyName, startDate, endDate, source } = params;
  
  // Validate company name
  const companyValidation = validateCompanyName(companyName);
  if (!companyValidation.success) {
    return companyValidation;
  }
  
  // Validate source
  const sourceValidation = validateSource(source);
  if (!sourceValidation.success) {
    return sourceValidation;
  }
  
  // Validate date range
  const dateValidation = validateDateRange(startDate, endDate);
  if (!dateValidation.success) {
    return dateValidation;
  }
  
  return {
    success: true,
    validatedParams: {
      companyName: companyName.trim(),
      startDate: dateValidation.startDate,
      endDate: dateValidation.endDate,
      source: sourceValidation.normalizedSource
    }
  };
}