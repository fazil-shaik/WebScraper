# SaaS Review Scraper

A Node.js script to scrape SaaS product reviews from multiple platforms including G2, Capterra, and Trustpilot. The script exports structured review data to JSON format with support for date filtering, pagination, and comprehensive error handling.

## Features

- 🌐 **Multi-platform support**: G2, Capterra, and Trustpilot
- 📅 **Date range filtering**: Filter reviews by specific time periods
- 📄 **Pagination support**: Automatically fetches all available reviews
- 🔍 **Input validation**: Validates company names, dates, and platform sources
- 🛡️ **Error handling**: Graceful handling of network issues and missing data
- 📊 **Structured output**: Clean JSON format with consistent schema
- ⚡ **Rate limiting**: Respects platform rate limits to avoid blocking

## Requirements

- Node.js >= 16.0.0
- npm or yarn package manager

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

3. Make the script executable (optional):

```bash
chmod +x src/index.js
```

## Usage

### Basic Command Structure

```bash
node src/index.js -c "Company Name" -s "YYYY-MM-DD" -e "YYYY-MM-DD" -p "platform"
```

### Command Line Options

| Option | Alias | Description | Required | Choices |
|--------|-------|-------------|----------|---------|
| `--company` | `-c` | Company/product name to scrape | Yes | Any string |
| `--start-date` | `-s` | Start date (YYYY-MM-DD format) | Yes | Valid date |
| `--end-date` | `-e` | End date (YYYY-MM-DD format) | Yes | Valid date |
| `--source` | `-p` | Review platform source | Yes | `g2`, `capterra`, `trustpilot` |

### Examples

#### Scrape Slack reviews from G2 for 2024
```bash
node src/index.js -c "Slack" -s "2024-01-01" -e "2024-12-31" -p "g2"
```

#### Scrape Zoom reviews from Capterra for the last 6 months
```bash
node src/index.js --company "Zoom" --start-date "2024-06-01" --end-date "2024-12-31" --source "capterra"
```

#### Scrape Shopify reviews from Trustpilot
```bash
node src/index.js -c "Shopify" -s "2024-01-01" -e "2024-12-31" -p "trustpilot"
```

## Output Format

Reviews are saved to the `output/` directory in JSON format. The filename follows this pattern:
```
{company-name}-{platform}-reviews-{start-date}-to-{end-date}-{timestamp}.json
```

### JSON Structure

Each review object contains the following fields:

```json
{
  "title": "Review title or headline",
  "review": "Main review content/description",
  "date": "2024-01-15",
  "reviewer": "Reviewer's name (if available)",
  "rating": 4.5,
  "source": "g2",
  "sourceUrl": "https://...",
  "verifiedReviewer": true,
  "companySize": "1-50 employees",
  "userRole": "IT Manager",
  "scrapedAt": "2024-01-20T10:30:00.000Z"
}
```

### Field Descriptions

- **title**: Review headline or title
- **review**: Main review text content
- **date**: Review posting date in YYYY-MM-DD format
- **reviewer**: Name of the person who wrote the review
- **rating**: Numerical rating (typically 1-5 scale)
- **Additional metadata fields**: Platform-specific information like source, sourceUrl, verifiedReviewer, companySize, userRole, etc.

## Platform-Specific Notes

### G2
- Searches for products by company name
- Extracts verified reviewer status and company information
- Handles G2's pagination system
- May include additional metadata like "helpful votes"

### Capterra
- Searches software listings by company name
- Extracts user roles and company size information
- Supports both page-based and infinite scroll pagination
- Includes industry-specific categorization

### Trustpilot
- Searches business profiles by company name
- Identifies verified purchases and company responses
- Handles Trustpilot's review pagination
- May include trust score and verification badges

## Error Handling

The script includes comprehensive error handling for common scenarios:

### Network Issues
- Automatic retry with exponential backoff
- Rate limiting to avoid being blocked
- Timeout handling for slow responses

### Input Validation
- Date format validation (YYYY-MM-DD)
- Company name validation
- Platform source validation

### Data Issues
- Graceful handling when companies are not found
- Continues processing when individual reviews fail to parse
- Provides helpful error messages and suggestions

### Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid date format" | Wrong date format | Use YYYY-MM-DD format |
| "Company not found" | Company doesn't exist on platform | Check spelling or try different platform |
| "Network timeout" | Slow connection | Check internet connection, try again |
| "Rate limited" | Too many requests | Wait and try again, script handles this automatically |

## Troubleshooting

### No Reviews Found
- Verify the company name spelling
- Try expanding the date range
- Check if the company exists on the selected platform
- Try a different platform

### Network Issues
- Check your internet connection
- Some platforms may block automated requests
- Try running the script at different times
- Consider using a VPN if consistently blocked

### Performance Tips
- Use specific date ranges to reduce processing time
- Run during off-peak hours to avoid rate limiting
- Process one platform at a time for large datasets

## Sample Output

See `sample-output.json` for an example of the expected output structure.

## Development

### Project Structure
```
src/
├── index.js              # Main CLI interface
├── models/
│   └── Review.js         # Review data model
├── scrapers/
│   ├── BaseScraper.js    # Base scraper class
│   ├── G2Scraper.js      # G2 platform scraper
│   ├── CapterraScraper.js # Capterra platform scraper
│   └── TrustpilotScraper.js # Trustpilot platform scraper
└── utils/
    ├── dateUtils.js      # Date utilities
    ├── httpClient.js     # HTTP client with retry logic
    └── validation.js     # Input validation
```

### Adding New Platforms

To add support for a new review platform:

1. Create a new scraper class extending `BaseScraper`
2. Implement the required methods:
   - `findCompanyUrl(companyName)`
   - `scrapeReviewPage(url)`
   - `getNextPageUrl($, currentUrl)`
3. Add the platform to the CLI choices in `index.js`
4. Update the documentation

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Disclaimer

This tool is for educational and research purposes. Please respect the terms of service of the platforms you're scraping and use responsibly. Consider rate limiting and don't overload the servers.

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify your Node.js version (>= 16.0.0)
3. Ensure all dependencies are installed
4. Check the platform's website structure hasn't changed

For persistent issues, please provide:
- Command used
- Error message
- Node.js version
- Platform being scraped