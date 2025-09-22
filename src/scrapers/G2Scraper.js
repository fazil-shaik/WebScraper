/**
 * G2 platform scraper
 */
import { BaseScraper } from './BaseScraper.js';
import { Review } from '../models/Review.js';
import { standardizeDate } from '../utils/dateUtils.js';

export class G2Scraper extends BaseScraper {
  constructor(httpClient) {
    super(httpClient, {
      platform: 'g2',
      baseUrl: 'https://www.g2.com',
      searchUrl: 'https://www.g2.com/search'
    });
  }

  /**
   * Find company URL on G2
   * @param {string} companyName - Company name to search for
   * @returns {Promise<string|null>} - Company reviews URL or null
   */
  async findCompanyUrl(companyName) {
    try {
      // Try multiple approaches to find the company
      
      // Approach 1: Direct URL construction (common pattern)
      const slug = companyName.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim('-');
      
      const directUrl = `${this.config.baseUrl}/products/${slug}/reviews`;
      
      // Test if direct URL works
      try {
        const testResponse = await this.httpClient.get(directUrl);
        if (testResponse.status === 200) {
          console.log(`Found direct URL: ${directUrl}`);
          return directUrl;
        }
      } catch (directError) {
        console.log(`Direct URL failed: ${directError.message}`);
      }
      
      // Approach 2: Try search (if direct URL fails)
      try {
        const searchUrl = `${this.config.searchUrl}?query=${encodeURIComponent(companyName)}`;
        const response = await this.httpClient.get(searchUrl);
        
        const cheerio = await import('cheerio');
        const $ = cheerio.load(response.data);
        
        // Look for product links in search results
        const productLinks = [];
        $('a[href*="/products/"]').each((_, el) => {
          const href = $(el).attr('href');
          const text = $(el).text().toLowerCase();
          
          if (href && text.includes(companyName.toLowerCase())) {
            productLinks.push(href);
          }
        });
        
        if (productLinks.length > 0) {
          // Use the first matching product and append /reviews
          const productUrl = productLinks[0].startsWith('http') 
            ? productLinks[0] 
            : `${this.config.baseUrl}${productLinks[0]}`;
          
          return `${productUrl}/reviews`;
        }
      } catch (searchError) {
        console.log(`Search approach failed: ${searchError.message}`);
      }
      
      // Approach 3: Try common variations
      const variations = [
        slug,
        `${slug}-software`,
        `${slug}-app`,
        companyName.toLowerCase().replace(/\s+/g, ''),
        companyName.toLowerCase().replace(/\s+/g, '_')
      ];
      
      for (const variation of variations) {
        try {
          const variationUrl = `${this.config.baseUrl}/products/${variation}/reviews`;
          const testResponse = await this.httpClient.get(variationUrl);
          if (testResponse.status === 200) {
            console.log(`Found variation URL: ${variationUrl}`);
            return variationUrl;
          }
        } catch (variationError) {
          // Continue to next variation
        }
      }
      
      return null;
      
    } catch (error) {
      console.error('Error finding G2 company URL:', error.message);
      return null;
    }
  }

  /**
   * Scrape reviews from a G2 page
   * @param {string} url - URL to scrape
   * @returns {Promise<Review[]>} - Reviews from the page
   */
  async scrapeReviewPage(url) {
    try {
      const response = await this.httpClient.get(url);
      const cheerio = await import('cheerio');
      const $ = cheerio.load(response.data);
      
      const reviews = [];
      
      // G2 review selectors (these may need adjustment based on current G2 structure)
      $('.paper.paper--white.paper--box, .review, [data-qa*="review"]').each((_, element) => {
        try {
          const $review = $(element);
          
          // Extract review data
          const title = this.cleanText(
            $review.find('[data-qa="review-title"], .review-title, h3, h4').first().text() ||
            $review.find('strong, b').first().text()
          );
          
          const reviewText = this.cleanText(
            $review.find('[data-qa="review-content"], .review-content, .review-text, p').first().text()
          );
          
          const reviewer = this.cleanText(
            $review.find('[data-qa="reviewer-name"], .reviewer-name, .author').first().text()
          );
          
          // Extract rating
          let rating = null;
          const ratingElement = $review.find('[data-qa*="rating"], .rating, .stars');
          if (ratingElement.length > 0) {
            const ratingText = ratingElement.attr('aria-label') || ratingElement.text();
            rating = this.parseRating(ratingText);
          }
          
          // Extract date
          let date = null;
          const dateElement = $review.find('[data-qa="review-date"], .review-date, .date, time');
          if (dateElement.length > 0) {
            const dateText = dateElement.attr('datetime') || dateElement.text();
            date = standardizeDate(dateText);
          }
          
          // Only create review if we have meaningful content
          if (title || reviewText) {
            const review = new Review({
              title,
              review: reviewText,
              date,
              reviewer,
              rating,
              platform: 'g2',
              metadata: {
                source: 'g2',
                sourceUrl: url,
                scrapedAt: new Date().toISOString()
              }
            });
            
            reviews.push(review);
          }
          
        } catch (error) {
          console.error('Error parsing individual G2 review:', error.message);
        }
      });
      
      return reviews;
      
    } catch (error) {
      console.error('Error scraping G2 page:', error.message);
      return [];
    }
  }

  /**
   * Get next page URL for G2 pagination
   * @param {Object} $ - Cheerio instance
   * @param {string} currentUrl - Current page URL
   * @returns {string|null} - Next page URL or null
   */
  getNextPageUrl($, currentUrl) {
    try {
      // Look for next page link
      const nextLink = $('a[rel="next"], .next, .pagination a').filter((_, el) => {
        const text = $(el).text().toLowerCase();
        return text.includes('next') || text.includes('→') || text.includes('>');
      }).first();
      
      if (nextLink.length > 0) {
        const href = nextLink.attr('href');
        if (href) {
          return href.startsWith('http') ? href : `${this.config.baseUrl}${href}`;
        }
      }
      
      // Alternative: construct next page URL properly
      const url = new URL(currentUrl);
      const currentPage = parseInt(url.searchParams.get('page')) || 1;
      
      // Check if there are more reviews to load
      const hasMoreReviews = $('.paper.paper--white.paper--box, .review').length > 0;
      if (hasMoreReviews && currentPage < 10) { // Limit to 10 pages for safety
        const nextPage = currentPage + 1;
        url.searchParams.set('page', nextPage.toString());
        return url.toString();
      }
      
      return null;
      
    } catch (error) {
      console.error('Error getting G2 next page URL:', error.message);
      return null;
    }
  }
}