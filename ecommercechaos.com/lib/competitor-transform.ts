import type { ContentItem } from './content-processor';

// Mapping of feature fields to their section names (based on devActivity data structure)
const FEATURE_SECTIONS: Record<string, string> = {
  'Trial': 'General',
  'Pricing Plan': 'General',
  'Require Source Code Access': 'General',
  'Data Retention Period': 'General',
  'Users/Teams': 'General',
  'Repositories': 'General',
  'Contribution Score': 'Activity Metrics',
  'Number of Commits': 'Activity Metrics',
  'Number of Pull Requests': 'Activity Metrics',
  'Number of Code Reviews': 'Activity Metrics',
  'Number of Issues': 'Activity Metrics',
  'Cycle Time': 'Quality Metrics',
  'Coding Time': 'Quality Metrics',
  'Pickup Time': 'Quality Metrics',
  'Review Time': 'Quality Metrics',
  'Deployment Frequency': 'Quality Metrics',
  'Change Lead Time': 'Quality Metrics',
  'Change Failure Rate': 'Quality Metrics',
  'Other Additional Metrics': 'Quality Metrics',
  'Alerts': 'Other',
  'Benchmarking': 'Other',
  'Individual Performance Review': 'Other',
  'XP for Contributions, Levels': 'Gamification',
  'Challenges and Achievements': 'Gamification',
  'Appreciation Badges': 'Gamification',
  'Email Reports': 'Common Features',
  'Data Export': 'Common Features',
  'API': 'Common Features',
  'Support': 'Support & Consulting',
  'Account Manager': 'Support & Consulting',
  'Individual Training/Consulting': 'Support & Consulting',
  'GitHub': 'Integrations',
  'GitLab': 'Integrations',
  'BitBucket': 'Integrations',
  'Slack': 'Integrations',
  'Jira': 'Integrations',
  'Other': 'Integrations',
};

/**
 * Converts a value string to boolean or text
 */
function parseValue(value: string | null | undefined): { textValue: string | null; booleanValue: boolean | null } {
  if (!value || value === '') {
    return { textValue: null, booleanValue: null };
  }
  
  const lowerValue = value.toLowerCase().trim();
  
  // Check for boolean values
  if (lowerValue === 'yes' || lowerValue === 'true') {
    return { textValue: null, booleanValue: true };
  }
  if (lowerValue === 'no' || lowerValue === 'false') {
    return { textValue: null, booleanValue: false };
  }
  
  // Otherwise it's a text value
  return { textValue: value, booleanValue: null };
}

/**
 * Extracts competitor name from PageTitle
 * e.g., "Haystack Alternative" -> "Haystack"
 */
function extractCompetitorName(pageTitle: string | null | undefined): string {
  if (!pageTitle) return 'Competitor';
  return pageTitle.replace(/\s+Alternative$/, '').trim();
}

/**
 * Transforms a flat competitor page data into the Strapi-like structure
 * expected by CompetitorsLayout
 */
export function transformCompetitorPage(page: ContentItem): ContentItem & { competitor: any; children?: ContentItem[] } {
  const competitorName = extractCompetitorName(page.PageTitle);
  
  // Extract pricing from "Pricing Plan" field or set default
  // Note: Competitor data doesn't have a direct price field, so we use "Pricing Plan" as a placeholder
  // The actual price would need to be added to the competitor data if available
  const pricingPlan = page['Pricing Plan'] || 'Contact for pricing';
  const priceMonthly = pricingPlan;
  
  // Build Item array from all feature fields
  const items: Array<{
    id: number;
    title: string;
    sectionName: string;
    textValue: string | null;
    booleanValue: boolean | null;
    valueHint: string | null;
    titleHint: string | null;
  }> = [];
  
  let itemId = 1;
  for (const [fieldName, sectionName] of Object.entries(FEATURE_SECTIONS)) {
    const value = page[fieldName];
    if (value !== null && value !== undefined && value !== '') {
      const { textValue, booleanValue } = parseValue(value as string);
      items.push({
        id: itemId++,
        title: fieldName,
        sectionName,
        textValue,
        booleanValue,
        valueHint: null,
        titleHint: null,
      });
    }
  }
  
  // Create the competitor object in Strapi format
  const competitor = {
    attributes: {
      Name: competitorName,
      priceMonthly: priceMonthly,
      Item: items,
    },
  };
  
  // Preserve all page properties including children if they exist
  return {
    ...page,
    competitor,
  } as ContentItem & { competitor: any; children?: ContentItem[] };
}

