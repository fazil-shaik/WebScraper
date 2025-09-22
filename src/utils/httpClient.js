/**
 * HTTP client with retry logic and rate limiting
 */
import axios from 'axios';

export class HttpClient {
  constructor(options = {}) {
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 2000;
    this.timeout = options.timeout || 30000;
    this.rateLimit = options.rateLimit || { requests: 5, per: 60000 }; // 5 requests per minute (more conservative)
    
    // Track requests for rate limiting
    this.requestTimes = [];
    
    // Rotate user agents to appear more human-like
    this.userAgents = [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0'
    ];
    
    // Create axios instance with default config
    this.client = axios.create({
      timeout: this.timeout,
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'max-age=0'
      }
    });
  }

  /**
   * Implements rate limiting by checking request frequency
   */
  async enforceRateLimit() {
    const now = Date.now();
    const { requests, per } = this.rateLimit;
    
    // Remove old requests outside the time window
    this.requestTimes = this.requestTimes.filter(time => now - time < per);
    
    // If we've hit the rate limit, wait
    if (this.requestTimes.length >= requests) {
      const oldestRequest = Math.min(...this.requestTimes);
      const waitTime = per - (now - oldestRequest);
      
      if (waitTime > 0) {
        console.log(`Rate limit reached. Waiting ${waitTime}ms...`);
        await this.sleep(waitTime);
      }
    }
    
    // Record this request
    this.requestTimes.push(now);
  }

  /**
   * Sleep utility for delays
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get random user agent
   */
  getRandomUserAgent() {
    return this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
  }

  /**
   * Makes HTTP request with retry logic
   * @param {string} url - URL to request
   * @param {Object} options - Request options
   * @returns {Promise<Object>} - Response data
   */
  async request(url, options = {}) {
    await this.enforceRateLimit();
    
    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Requesting: ${url} (attempt ${attempt}/${this.maxRetries})`);
        
        // Use random user agent for each request
        const headers = {
          'User-Agent': this.getRandomUserAgent(),
          ...options.headers
        };
        
        const response = await this.client({
          url,
          method: 'GET',
          headers,
          ...options
        });
        
        return response;
        
      } catch (error) {
        lastError = error;
        
        // Log the error for debugging
        if (error.response) {
          console.log(`HTTP ${error.response.status}: ${error.response.statusText}`);
        } else {
          console.log(`Network error: ${error.message}`);
        }
        
        // Don't retry on 4xx errors (except 429 - rate limited and 403 - might be temporary)
        if (error.response && error.response.status >= 400 && error.response.status < 500 && 
            error.response.status !== 429 && error.response.status !== 403) {
          throw error;
        }
        
        // If this isn't the last attempt, wait before retrying
        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          console.log(`Request failed, retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }
    
    throw lastError;
  }

  /**
   * GET request wrapper
   * @param {string} url - URL to request
   * @param {Object} options - Request options
   * @returns {Promise<Object>} - Response data
   */
  async get(url, options = {}) {
    return this.request(url, { ...options, method: 'GET' });
  }
}