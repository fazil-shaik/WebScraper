/**
 * Review data model
 */
export class Review {
  constructor({
    title = '',
    review = '',
    date = null,
    reviewer = '',
    rating = null,
    platform = '',
    metadata = {}
  }) {
    this.title = title;
    this.review = review;
    this.date = date;
    this.reviewer = reviewer;
    this.rating = rating;
    this.platform = platform;
    this.metadata = metadata;
  }

  /**
   * Validates the review data
   * @returns {Object} - Validation result
   */
  validate() {
    const errors = [];
    
    if (!this.title && !this.review) {
      errors.push('Review must have either a title or review content');
    }
    
    if (this.rating !== null && (typeof this.rating !== 'number' || this.rating < 0 || this.rating > 5)) {
      errors.push('Rating must be a number between 0 and 5');
    }
    
    if (!this.platform) {
      errors.push('Platform is required');
    }
    
    return {
      success: errors.length === 0,
      errors
    };
  }

  /**
   * Converts review to JSON format
   * @returns {Object} - JSON representation
   */
  toJSON() {
    const result = {
      title: this.title,
      review: this.review,
      date: this.date,
      reviewer: this.reviewer,
      rating: this.rating
    };

    // Add any other relevant metadata as separate fields
    if (this.metadata && Object.keys(this.metadata).length > 0) {
      Object.assign(result, this.metadata);
    }

    return result;
  }
}