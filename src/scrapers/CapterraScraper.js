/**
 * Capterra platform scraper
 */
import { BaseScraper } from './BaseScraper.js';
import { Review } from '../models/Review.js';
import { standardizeDate } from '../utils/dateUtils.js';

export class CapterraScraper extends BaseScraper {
  constructor(httpClient) {
    super(httpClient, {
      platform: 'capterra',
      baseUrl: 'https://www.capterra.com',
      searchUrl: 'https://www.capterra.com/search'
    });
  }

  /**
   * Find company URL on Capterra
   * @param {string} companyName - Company name to search for
   * @returns {Promise<string|null>} - Company reviews URL or null
   */
  async findCompanyUrl(companyName) {
    try {
      // Search for the company
      const searchUrl = `${this.config.searchUrl}?query=${encodeURIComponent(companyName)}`;
      const response = await this.httpClient.get(searchUrl);
      
      const cheerio = await import('cheerio');
      const $ = cheerio.load(response.data);
      
      // Look for product links in search results
      const productLinks = [];
      $('a[href*="/software/"]').each((_, el) => {
        const href = $(el).attr('href');
        const text = $(el).text().toLowerCase();
        
        if (href && text.includes(companyName.toLowerCase())) {
          productLinks.push(href);
        }
      });
      
      if (productLinks.length === 0) {
        return null;
      }
      
      // Use the first matching product and append /reviews
      const productUrl = productLinks[0].startsWith('http') 
        ? productLinks[0] 
        : `${this.config.baseUrl}${productLinks[0]}`;
      
      return `${productUrl}/reviews`;
      
    } catch (error) {
      console.error('Error finding Capterra company URL:', error.message);
      return null;
    }
  }

  /**
   * Scrape reviews from a Capterra page
   * @param {string} url - URL to scrape
   * @returns {Promise<Review[]>} - Reviews from the page
   */
  async scrapeReviewPage(url) {
    try {
      const response = await this.httpClient.get(url);
      const cheerio = await import('cheerio');
      const $ = cheerio.load(response.data);
      
      const reviews = [];
      
      // Capterra review selectors
      $('.review, .review-item, [data-testid*="review"], .user-review').each((_, element) => {
        try {
          const $review = $(element);
          
          // Extract review data
          const title = this.cleanText(
            $review.find('.review-title, .review-header, h3, h4, strong').first().text()
          );
          
          const reviewText = this.cleanText(
            $review.find('.review-content, .review-text, .review-body, p').first().text()
          );
          
          const reviewer = this.cleanText(
            $review.find('.reviewer-name, .author, .user-name').first().text()
          );
          
          // Extract rating
          let rating = null;
          const ratingElement = $review.find('.rating, .stars, [data-rating]');
          if (ratingElement.length > 0) {
            const ratingAttr = ratingElement.attr('data-rating') || 
                             ratingElement.attr('aria-label') || 
                             ratingElement.text();
            rating = this.parseRating(ratingAttr);
          }
          
          // Extract date
          let date = null;
          const dateElement = $review.find('.review-date, .date, time, .timestamp');
          if (dateElement.length > 0) {
            const dateText = dateElement.attr('datetime') || 
                           dateElement.attr('title') || 
                           dateElement.text();
            date = standardizeDate(dateText);
          }
          
          // Extract additional metadata
          const userRole = this.cleanText(
            $review.find('.user-role, .job-title, .role').first().text()
          );
          
          const companySize = this.cleanText(
            $review.find('.company-size, .organization-size').first().text()
          );
          
          // Only create review if we have meaningful content
          if (title || reviewText) {
            const review = new Review({
              title,
              review: reviewText,
              date,
              reviewer,
              rating,
              platform: 'capterra',
              metadata: {
                source: 'capterra',
                sourceUrl: url,
                userRole,
                companySize,
                scrapedAt: new Date().toISOString()
              }
            });
            
            reviews.push(review);
          }
          
        } catch (error) {
          console.error('Error parsing individual Capterra review:', error.message);
        }
      });
      
      return reviews;
      
    } catch (error) {
      console.error('Error scraping Capterra page:', error.message);
      return [];
    }
  }

  /**
   * Get next page URL for Capterra pagination
   * @param {Object} $ - Cheerio instance
   * @param {string} currentUrl - Current page URL
   * @returns {string|null} - Next page URL or null
   */
  getNextPageUrl($, currentUrl) {
    try {
      // Look for next page link
      const nextLink = $('a[rel="next"], .next, .pagination-next, .load-more').first();
      
      if (nextLink.length > 0) {
        const href = nextLink.attr('href');
        if (href) {
          return href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
        }
      }
      
      // Alternative: look for page numbers in pagination
      const paginationLinks = $('.pagination a, .page-link');
      let nextPageUrl = null;
      
      paginationLinks.each((_, el) => {
        const text = $(el).text().trim();
        const href = $(el).attr('href');
        
        if ((text === 'Next' || text === '>' || text === '→') && href) {
          nextPageUrl = href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
          return false; // Break the loop
        }
      });
      
      return nextPageUrl;
      
    } catch (error) {
      console.error('Error getting Capterra next page URL:', error.message);
      return null;
    }
  }
}