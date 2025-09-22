/**
 * Trustpilot platform scraper (bonus third source)
 */
import { BaseScraper } from './BaseScraper.js';
import { Review } from '../models/Review.js';
import { standardizeDate } from '../utils/dateUtils.js';

export class TrustpilotScraper extends BaseScraper {
  constructor(httpClient) {
    super(httpClient, {
      platform: 'trustpilot',
      baseUrl: 'https://www.trustpilot.com',
      searchUrl: 'https://www.trustpilot.com/search'
    });
  }

  /**
   * Find company URL on Trustpilot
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
      
      // Look for business profile links
      const businessLinks = [];
      $('a[href*="/review/"]').each((_, el) => {
        const href = $(el).attr('href');
        const text = $(el).text().toLowerCase();
        
        if (href && text.includes(companyName.toLowerCase())) {
          businessLinks.push(href);
        }
      });
      
      if (businessLinks.length === 0) {
        // Try alternative approach - construct URL from company name
        const slug = companyName.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .trim('-');
        
        return `${this.config.baseUrl}/review/${slug}`;
      }
      
      // Use the first matching business profile
      const businessUrl = businessLinks[0].startsWith('http') 
        ? businessLinks[0] 
        : `${this.config.baseUrl}${businessLinks[0]}`;
      
      return businessUrl;
      
    } catch (error) {
      console.error('Error finding Trustpilot company URL:', error.message);
      return null;
    }
  }

  /**
   * Scrape reviews from a Trustpilot page
   * @param {string} url - URL to scrape
   * @returns {Promise<Review[]>} - Reviews from the page
   */
  async scrapeReviewPage(url) {
    try {
      const response = await this.httpClient.get(url);
      const cheerio = await import('cheerio');
      const $ = cheerio.load(response.data);
      
      const reviews = [];
      
      // Trustpilot review selectors
      $('[data-service-review-card-paper], .review, .review-card, [data-testid*="review"]').each((_, element) => {
        try {
          const $review = $(element);
          
          // Extract review data
          const title = this.cleanText(
            $review.find('[data-service-review-title-typography], .review-title, h3, h4').first().text()
          );
          
          const reviewText = this.cleanText(
            $review.find('[data-service-review-text], .review-content, .review-text, p').first().text()
          );
          
          const reviewer = this.cleanText(
            $review.find('[data-consumer-name-typography], .consumer-name, .reviewer-name').first().text()
          );
          
          // Extract rating from stars
          let rating = null;
          const starsElement = $review.find('[data-service-review-rating] img, .star-rating, .rating');
          if (starsElement.length > 0) {
            const altText = starsElement.attr('alt') || starsElement.attr('aria-label');
            if (altText) {
              const match = altText.match(/(\d+(?:\.\d+)?)/);
              rating = match ? parseFloat(match[1]) : null;
            }
          }
          
          // Extract date
          let date = null;
          const dateElement = $review.find('[data-service-review-date-time-ago], time, .review-date');
          if (dateElement.length > 0) {
            const dateText = dateElement.attr('datetime') || 
                           dateElement.attr('title') || 
                           dateElement.text();
            date = standardizeDate(dateText);
          }
          
          // Extract additional metadata
          const verifiedPurchase = $review.find('[data-verified-badge], .verified').length > 0;
          const companyResponse = $review.find('.company-reply, .business-reply').length > 0;
          
          // Only create review if we have meaningful content
          if (title || reviewText) {
            const review = new Review({
              title,
              review: reviewText,
              date,
              reviewer,
              rating,
              platform: 'trustpilot',
              metadata: {
                source: 'trustpilot',
                sourceUrl: url,
                verifiedPurchase,
                companyResponse,
                scrapedAt: new Date().toISOString()
              }
            });
            
            reviews.push(review);
          }
          
        } catch (error) {
          console.error('Error parsing individual Trustpilot review:', error.message);
        }
      });
      
      return reviews;
      
    } catch (error) {
      console.error('Error scraping Trustpilot page:', error.message);
      return [];
    }
  }

  /**
   * Get next page URL for Trustpilot pagination
   * @param {Object} $ - Cheerio instance
   * @param {string} currentUrl - Current page URL
   * @returns {string|null} - Next page URL or null
   */
  getNextPageUrl($, currentUrl) {
    try {
      // Look for next page link
      const nextLink = $('a[name="pagination-button-next"], .next-page, .pagination-next').first();
      
      if (nextLink.length > 0) {
        const href = nextLink.attr('href');
        if (href) {
          return href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
        }
      }
      
      // Alternative: construct next page URL properly
      const url = new URL(currentUrl);
      const currentPage = parseInt(url.searchParams.get('page')) || 1;
      
      // Check if there are reviews on this page (indicating more might exist)
      const hasReviews = $('[data-service-review-card-paper], .review').length > 0;
      if (hasReviews && currentPage < 10) { // Limit to 10 pages for safety
        const nextPage = currentPage + 1;
        url.searchParams.set('page', nextPage.toString());
        return url.toString();
      }
      
      return null;
      
    } catch (error) {
      console.error('Error getting Trustpilot next page URL:', error.message);
      return null;
    }
  }
}