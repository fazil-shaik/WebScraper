/**
 * Base scraper class with common functionality
 */
import { Review } from '../models/Review.js';
import { isDateInRange, standardizeDate } from '../utils/dateUtils.js';

export class BaseScraper {
  constructor(httpClient, config = {}) {
    this.httpClient = httpClient;
    this.config = config;
    this.platform = config.platform || 'unknown';
  }

  /**
   * Main scraping method - template method pattern
   * @param {string} companyName - Company to scrape reviews for
   * @param {Date} startDate - Start date for filtering
   * @param {Date} endDate - End date for filtering
   * @returns {Promise<Review[]>} - Array of reviews
   */
  async scrapeReviews(companyName, startDate, endDate) {
    try {
      console.log(`Starting ${this.platform} scraping for: ${companyName}`);
      
      // Find company URL
      const companyUrl = await this.findCompanyUrl(companyName);
      if (!companyUrl) {
        console.log(`Company not found on ${this.platform}: ${companyName}`);
        return [];
      }
      
      console.log(`Found company URL: ${companyUrl}`);
      
      // Scrape all pages
      const allReviews = await this.scrapeAllPages(companyUrl);
      
      // Filter by date range
      const filteredReviews = this.filterByDateRange(allReviews, startDate, endDate);
      
      console.log(`Found ${filteredReviews.length} reviews for ${companyName} on ${this.platform}`);
      return filteredReviews;
      
    } catch (error) {
      console.error(`Error scraping ${this.platform} for ${companyName}:`, error.message);
      return [];
    }
  }

  /**
   * Find company URL - must be implemented by subclasses
   * @param {string} companyName - Company name to search for
   * @returns {Promise<string|null>} - Company URL or null if not found
   */
  async findCompanyUrl(companyName) {
    throw new Error('findCompanyUrl must be implemented by subclass');
  }

  /**
   * Scrape reviews from a single page - must be implemented by subclasses
   * @param {string} url - URL to scrape
   * @returns {Promise<Review[]>} - Reviews from the page
   */
  async scrapeReviewPage(url) {
    throw new Error('scrapeReviewPage must be implemented by subclass');
  }

  /**
   * Get next page URL - must be implemented by subclasses
   * @param {Object} $ - Cheerio instance
   * @param {string} currentUrl - Current page URL
   * @returns {string|null} - Next page URL or null if no more pages
   */
  getNextPageUrl($, currentUrl) {
    return null; // Default: no pagination
  }

  /**
   * Scrape all pages with pagination support
   * @param {string} startUrl - Starting URL
   * @returns {Promise<Review[]>} - All reviews from all pages
   */
  async scrapeAllPages(startUrl) {
    const allReviews = [];
    let currentUrl = startUrl;
    let pageCount = 0;
    const maxPages = 5; // Limit to 5 pages for reasonable performance
    
    while (currentUrl && pageCount < maxPages) {
      try {
        console.log(`Scraping page ${pageCount + 1}: ${currentUrl}`);
        
        const pageReviews = await this.scrapeReviewPage(currentUrl);
        allReviews.push(...pageReviews);
        
        // If no reviews found, we might have reached the end
        if (pageReviews.length === 0) {
          console.log('No reviews found on this page, stopping pagination');
          break;
        }
        
        // Get next page URL
        const response = await this.httpClient.get(currentUrl);
        const $ = await import('cheerio').then(cheerio => cheerio.load(response.data));
        currentUrl = this.getNextPageUrl($, currentUrl);
        
        pageCount++;
        
        // Add delay between pages
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`Error scraping page ${currentUrl}:`, error.message);
        break;
      }
    }
    
    console.log(`Scraped ${pageCount} pages, found ${allReviews.length} total reviews`);
    return allReviews;
  }

  /**
   * Filter reviews by date range
   * @param {Review[]} reviews - Reviews to filter
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Review[]} - Filtered reviews
   */
  filterByDateRange(reviews, startDate, endDate) {
    return reviews.filter(review => {
      if (!review.date) return true; // Include reviews without dates
      
      const reviewDate = new Date(review.date);
      if (isNaN(reviewDate.getTime())) return true; // Include reviews with invalid dates
      
      return isDateInRange(reviewDate, startDate, endDate);
    });
  }

  /**
   * Clean text content
   * @param {string} text - Text to clean
   * @returns {string} - Cleaned text
   */
  cleanText(text) {
    if (!text) return '';
    return text.trim().replace(/\s+/g, ' ').replace(/\n+/g, ' ');
  }

  /**
   * Parse rating from text or number
   * @param {string|number} ratingText - Rating to parse
   * @returns {number|null} - Parsed rating or null
   */
  parseRating(ratingText) {
    if (typeof ratingText === 'number') return ratingText;
    if (!ratingText) return null;
    
    // Extract number from text like "4.5 out of 5" or "4.5/5"
    const match = ratingText.toString().match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : null;
  }
}