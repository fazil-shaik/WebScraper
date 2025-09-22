#!/usr/bin/env node

/**
 * SaaS Review Scraper - Main CLI Interface
 */
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { HttpClient } from './utils/httpClient.js';
import { validateInputs } from './utils/validation.js';
import { Review } from './models/Review.js';
import { G2Scraper } from './scrapers/G2Scraper.js';
import { CapterraScraper } from './scrapers/CapterraScraper.js';
import { TrustpilotScraper } from './scrapers/TrustpilotScraper.js';
import fs from 'fs/promises';
import path from 'path';

/**
 * Create demo reviews for testing
 * @param {string} companyName - Company name
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Array} - Demo reviews
 */
function createDemoReviews(companyName, startDate, endDate) {
  const demoReviews = [
    {
      title: `Great experience with ${companyName}`,
      review: `We've been using ${companyName} for over a year now and it has significantly improved our workflow. The interface is intuitive and the customer support is excellent. Highly recommended for teams of any size.`,
      date: '2024-06-15',
      reviewer: 'Sarah Johnson',
      rating: 4.5,
      metadata: {
        source: 'demo',
        sourceUrl: 'https://demo.example.com',
        userRole: 'Project Manager',
        companySize: '51-200 employees',
        verifiedReviewer: true,
        scrapedAt: new Date().toISOString()
      }
    },
    {
      title: `Solid product but room for improvement`,
      review: `${companyName} does what it promises but the learning curve is steep. Once you get the hang of it, it's quite powerful. The pricing is reasonable for the features offered.`,
      date: '2024-08-22',
      reviewer: 'Mike Chen',
      rating: 3.5,
      metadata: {
        source: 'demo',
        sourceUrl: 'https://demo.example.com',
        userRole: 'Software Developer',
        companySize: '11-50 employees',
        verifiedReviewer: true,
        scrapedAt: new Date().toISOString()
      }
    },
    {
      title: `Excellent customer service`,
      review: `What sets ${companyName} apart is their customer service. Any issues we've had were resolved quickly and professionally. The product itself is reliable and feature-rich.`,
      date: '2024-09-10',
      reviewer: 'Jennifer Martinez',
      rating: 5.0,
      metadata: {
        source: 'demo',
        sourceUrl: 'https://demo.example.com',
        userRole: 'IT Director',
        companySize: '201-500 employees',
        verifiedReviewer: true,
        scrapedAt: new Date().toISOString()
      }
    }
  ];
  
  return demoReviews.map(reviewData => new Review(reviewData));
}

/**
 * Create scraper instance based on source
 * @param {string} source - Platform source
 * @param {HttpClient} httpClient - HTTP client instance
 * @returns {BaseScraper} - Scraper instance
 */
function createScraper(source, httpClient) {
  switch (source) {
    case 'g2':
      return new G2Scraper(httpClient);
    case 'capterra':
      return new CapterraScraper(httpClient);
    case 'trustpilot':
      return new TrustpilotScraper(httpClient);
    case 'demo':
      return null; // Handle demo mode separately
    default:
      throw new Error(`Unsupported source: ${source}`);
  }
}

/**
 * Generate output filename
 * @param {string} companyName - Company name
 * @param {string} source - Platform source
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {string} - Output filename
 */
function generateOutputFilename(companyName, source, startDate, endDate) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
  const cleanCompanyName = companyName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  return `${cleanCompanyName}-${source}-reviews-${startDate}-to-${endDate}-${timestamp}.json`;
}

/**
 * Save reviews to JSON file
 * @param {Array} reviews - Reviews to save
 * @param {string} filename - Output filename
 * @returns {Promise<void>}
 */
async function saveReviewsToFile(reviews, filename) {
  try {
    // Ensure output directory exists
    const outputDir = 'output';
    try {
      await fs.access(outputDir);
    } catch {
      await fs.mkdir(outputDir, { recursive: true });
    }
    
    const filepath = path.join(outputDir, filename);
    const jsonData = JSON.stringify(reviews.map(review => review.toJSON()), null, 2);
    
    await fs.writeFile(filepath, jsonData, 'utf8');
    console.log(`\n✅ Reviews saved to: ${filepath}`);
    console.log(`📊 Total reviews: ${reviews.length}`);
    
  } catch (error) {
    console.error('❌ Error saving reviews to file:', error.message);
    throw error;
  }
}

/**
 * Main scraping function
 * @param {Object} params - Scraping parameters
 * @returns {Promise<void>}
 */
async function scrapeReviews(params) {
  const { companyName, startDate, endDate, source } = params;
  
  console.log('🚀 Starting SaaS Review Scraper');
  console.log(`📋 Company: ${companyName}`);
  console.log(`📅 Date Range: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
  console.log(`🌐 Source: ${source}`);
  console.log('─'.repeat(50));
  
  try {
    // Create HTTP client with rate limiting
    const httpClient = new HttpClient({
      maxRetries: 3,
      retryDelay: 2000,
      rateLimit: { requests: 10, per: 30000 } // 10 requests per 30 seconds for testing
    });
    
    let reviews;
    
    if (source === 'demo') {
      // Generate demo reviews for testing
      console.log('🎭 Running in demo mode - generating sample reviews');
      reviews = createDemoReviews(companyName, startDate, endDate);
    } else {
      // Create appropriate scraper
      const scraper = createScraper(source, httpClient);
      
      // Scrape reviews
      reviews = await scraper.scrapeReviews(companyName, startDate, endDate);
    }
    
    if (reviews.length === 0) {
      console.log('⚠️  No reviews found for the specified criteria');
      console.log('💡 This could be due to:');
      console.log('   - Platform blocking automated requests (common with G2, Capterra)');
      console.log('   - Company name not found on the platform');
      console.log('   - No reviews in the specified date range');
      console.log('');
      console.log('🔧 Suggestions:');
      console.log('   - Try a different platform (capterra, trustpilot)');
      console.log('   - Check the company name spelling');
      console.log('   - Expand the date range');
      console.log('   - Run the script at different times');
      console.log('');
      console.log('📝 Note: Many review platforms actively block automated scraping.');
      console.log('   Consider using their official APIs when available.');
      return;
    }
    
    // Generate output filename
    const filename = generateOutputFilename(
      companyName, 
      source, 
      startDate.toISOString().split('T')[0], 
      endDate.toISOString().split('T')[0]
    );
    
    // Save to file
    await saveReviewsToFile(reviews, filename);
    
    // Display summary
    console.log('\n📈 Summary:');
    const ratedReviews = reviews.filter(r => r.rating !== null);
    if (ratedReviews.length > 0) {
      const avgRating = ratedReviews.reduce((sum, r) => sum + r.rating, 0) / ratedReviews.length;
      console.log(`⭐ Average Rating: ${avgRating.toFixed(1)}/5.0 (${ratedReviews.length} rated reviews)`);
    }
    
    const reviewsWithDates = reviews.filter(r => r.date);
    if (reviewsWithDates.length > 0) {
      const dates = reviewsWithDates.map(r => new Date(r.date)).sort();
      console.log(`📅 Date Range: ${dates[0].toISOString().split('T')[0]} to ${dates[dates.length-1].toISOString().split('T')[0]}`);
    }
    
    console.log('✨ Scraping completed successfully!');
    
  } catch (error) {
    console.error('❌ Scraping failed:', error.message);
    
    // Provide helpful error messages
    if (error.message.includes('ENOTFOUND') || error.message.includes('network')) {
      console.log('💡 Network issue detected. Please check your internet connection.');
    } else if (error.message.includes('timeout')) {
      console.log('💡 Request timed out. The platform might be slow or blocking requests.');
    } else if (error.message.includes('403') || error.message.includes('blocked')) {
      console.log('💡 Access denied. The platform might be blocking automated requests.');
    }
    
    process.exit(1);
  }
}

/**
 * CLI setup and argument parsing
 */
const argv = yargs(hideBin(process.argv))
  .usage('Usage: $0 [options]')
  .option('company', {
    alias: 'c',
    type: 'string',
    description: 'Company/product name to scrape reviews for',
    demandOption: true
  })
  .option('start-date', {
    alias: 's',
    type: 'string',
    description: 'Start date for review range (YYYY-MM-DD)',
    demandOption: true
  })
  .option('end-date', {
    alias: 'e',
    type: 'string',
    description: 'End date for review range (YYYY-MM-DD)',
    demandOption: true
  })
  .option('source', {
    alias: 'p',
    type: 'string',
    choices: ['g2', 'capterra', 'trustpilot', 'demo'],
    description: 'Review platform source (use "demo" for testing JSON output)',
    demandOption: true
  })
  .example('$0 -c "Slack" -s "2024-01-01" -e "2024-12-31" -p "g2"', 'Scrape Slack reviews from G2 for 2024')
  .example('$0 --company "Zoom" --start-date "2024-06-01" --end-date "2024-12-31" --source "capterra"', 'Scrape Zoom reviews from Capterra')
  .help('h')
  .alias('h', 'help')
  .version('1.0.0')
  .strict()
  .argv;

/**
 * Main execution
 */
async function main() {
  try {
    // Validate inputs
    const validation = validateInputs({
      companyName: argv.company,
      startDate: argv['start-date'],
      endDate: argv['end-date'],
      source: argv.source
    });
    
    if (!validation.success) {
      console.error('❌ Input validation failed:', validation.error);
      console.log('\n💡 Usage examples:');
      console.log('  review-scraper -c "Slack" -s "2024-01-01" -e "2024-12-31" -p "g2"');
      console.log('  review-scraper --company "Zoom" --start-date "2024-06-01" --end-date "2024-12-31" --source "capterra"');
      process.exit(1);
    }
    
    // Start scraping
    await scrapeReviews(validation.validatedParams);
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    console.log('\n🐛 If this error persists, please check:');
    console.log('  - Your internet connection');
    console.log('  - The company name spelling');
    console.log('  - Try a different platform');
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

// Run the main function
main();