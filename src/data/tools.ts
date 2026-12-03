export type CategorySlug =
  | 'finance'
  | 'math'
  | 'health'
  | 'everyday'
  | 'developer'
  | 'image'
  | 'pdf';

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  icon: string;
}

export type ToolStatus = 'live' | 'coming-soon';

export interface Tool {
  slug: string;
  category: CategorySlug;
  name: string;
  description: string;
  status: ToolStatus;
  keywords: string[];
}

export const categories: Category[] = [
  {
    slug: 'finance',
    name: 'Finance',
    description: 'Plan loans, mortgages, savings growth, margins, salaries, and investment returns.',
    icon: '💰',
  },
  {
    slug: 'math',
    name: 'Math & Statistics',
    description: 'Solve percentages, grades, p-values, confidence intervals, and descriptive statistics.',
    icon: '📐',
  },
  {
    slug: 'health',
    name: 'Health & Fitness',
    description: 'Estimate BMI, BMR, daily calorie targets, body fat percentage, and pregnancy due dates.',
    icon: '❤️',
  },
  {
    slug: 'everyday',
    name: 'Everyday, Time & DIY',
    description: 'Calculate exact ages, date differences, room area, paint volume, tile counts, and cooking conversions.',
    icon: '🏠',
  },
  {
    slug: 'developer',
    name: 'Developer & Text',
    description: 'Format JSON, transform CSV data, generate QR codes, compare text, and convert CSS units or colours.',
    icon: '💻',
  },
  {
    slug: 'image',
    name: 'Image',
    description: 'Compress to target KB, resize, convert HEIC or WebP, and strip EXIF metadata directly in your browser.',
    icon: '🖼️',
  },
  {
    slug: 'pdf',
    name: 'PDF',
    description: 'Compress, merge, split, rotate, convert, and sign PDF documents privately in your browser.',
    icon: '📄',
  },
];

export const tools: Tool[] = [
  // Finance (6)
  {
    slug: 'emi-calculator',
    category: 'finance',
    name: 'EMI Calculator',
    description: 'Calculate monthly loan EMI, total interest, total payment, and a yearly amortization schedule.',
    status: 'live',
    keywords: ['emi', 'loan', 'monthly installment', 'amortization', 'interest'],
  },
  {
    slug: 'mortgage-calculator',
    category: 'finance',
    name: 'Mortgage Calculator',
    description: 'Estimate home loan payments with down payment, interest rate, term, and amortization table.',
    status: 'live',
    keywords: ['mortgage', 'home loan', 'down payment', 'property', 'amortization'],
  },
  {
    slug: 'compound-interest-calculator',
    category: 'finance',
    name: 'Compound Interest Calculator',
    description: 'Project investment growth with compounding frequency, monthly contributions, and a yearly breakdown.',
    status: 'live',
    keywords: ['compound interest', 'savings', 'investment', 'growth', 'ci'],
  },
  {
    slug: 'salary-to-hourly',
    category: 'finance',
    name: 'Salary to Hourly Converter',
    description: 'Convert pay across annual, monthly, weekly, daily, and hourly rates using your work schedule.',
    status: 'live',
    keywords: ['salary', 'hourly', 'wage', 'paycheck', 'income', 'annual'],
  },
  {
    slug: 'margin-markup-calculator',
    category: 'finance',
    name: 'Margin & Markup Calculator',
    description: 'Find profit margin, markup percentage, cost, or selling price from any two known values.',
    status: 'live',
    keywords: ['margin', 'markup', 'profit', 'cost', 'pricing'],
  },
  {
    slug: 'roi-calculator',
    category: 'finance',
    name: 'ROI Calculator',
    description: 'Compute total return on investment percentage and annualized ROI from invested and returned amounts.',
    status: 'live',
    keywords: ['roi', 'return on investment', 'annualized', 'profit', 'investment'],
  },

  // Math & Statistics (6)
  {
    slug: 'percentage-calculator',
    category: 'math',
    name: 'Percentage Calculator',
    description: 'Calculate X% of Y, what percentage X is of Y, and percentage change between two values.',
    status: 'live',
    keywords: ['percentage', 'percent', 'ratio', 'percent change', 'increase', 'decrease'],
  },
  {
    slug: 'grade-calculator',
    category: 'math',
    name: 'Grade Calculator',
    description: 'Calculate test percentage scores and find the final exam grade needed to reach your target.',
    status: 'live',
    keywords: ['grade', 'score', 'exam', 'final grade', 'marks', 'school'],
  },
  {
    slug: 'p-value-calculator',
    category: 'math',
    name: 'P-Value Calculator',
    description: 'Compute one-tailed or two-tailed p-values from a z-score or t-score with degrees of freedom.',
    status: 'live',
    keywords: ['p-value', 'z-score', 't-score', 'statistics', 'hypothesis test'],
  },
  {
    slug: 'confidence-interval-calculator',
    category: 'math',
    name: 'Confidence Interval Calculator',
    description: 'Calculate the confidence interval for a sample mean at 90%, 95%, or 99% confidence levels.',
    status: 'live',
    keywords: ['confidence interval', 'ci', 'mean', 'margin of error', 'statistics'],
  },
  {
    slug: 'sig-fig-calculator',
    category: 'math',
    name: 'Significant Figures Calculator',
    description: 'Count significant figures in any number and round values accurately to N significant digits.',
    status: 'live',
    keywords: ['sig fig', 'significant figures', 'rounding', 'precision', 'science'],
  },
  {
    slug: 'standard-deviation-calculator',
    category: 'math',
    name: 'Standard Deviation Calculator',
    description: 'Compute count, mean, median, variance, and sample or population standard deviation from a dataset.',
    status: 'live',
    keywords: ['standard deviation', 'variance', 'mean', 'median', 'statistics'],
  },

  // Health & Fitness (5)
  {
    slug: 'bmi-calculator',
    category: 'health',
    name: 'BMI Calculator',
    description: 'Calculate your Body Mass Index in metric or imperial units along with its weight category.',
    status: 'live',
    keywords: ['bmi', 'body mass index', 'weight', 'height', 'fitness'],
  },
  {
    slug: 'bmr-calculator',
    category: 'health',
    name: 'BMR Calculator',
    description: 'Estimate your Basal Metabolic Rate using the Mifflin-St Jeor equation.',
    status: 'live',
    keywords: ['bmr', 'basal metabolic rate', 'metabolism', 'calories'],
  },
  {
    slug: 'calorie-calculator',
    category: 'health',
    name: 'Calorie Calculator',
    description: 'Estimate daily TDEE from activity level and view calorie targets for mild, normal, and fast weight loss.',
    status: 'live',
    keywords: ['calorie', 'tdee', 'weight loss', 'diet', 'maintenance'],
  },
  {
    slug: 'body-fat-calculator',
    category: 'health',
    name: 'Body Fat Calculator',
    description: 'Estimate body fat percentage using body measurements and the US Navy method.',
    status: 'live',
    keywords: ['body fat', 'us navy', 'fitness', 'waist', 'composition'],
  },
  {
    slug: 'due-date-calculator',
    category: 'health',
    name: 'Due Date Calculator',
    description: "Estimate pregnancy due date and current gestational week from your last period using Naegele's rule.",
    status: 'live',
    keywords: ['due date', 'pregnancy', 'gestational age', 'naegele', 'week'],
  },

  // Everyday, Time & DIY (6)
  {
    slug: 'age-calculator',
    category: 'everyday',
    name: 'Age Calculator',
    description: 'Find exact age in years, months, and days from a birth date to today or any chosen date.',
    status: 'live',
    keywords: ['age', 'birthday', 'birth date', 'years', 'months', 'days'],
  },
  {
    slug: 'date-difference-calculator',
    category: 'everyday',
    name: 'Date Difference Calculator',
    description: 'Count days, weeks, months, or Monday-to-Friday working days between two dates.',
    status: 'live',
    keywords: ['date difference', 'days between', 'working days', 'business days', 'calendar'],
  },
  {
    slug: 'square-footage-calculator',
    category: 'everyday',
    name: 'Square Footage Calculator',
    description: 'Calculate the area of rectangles, circles, and triangles in square feet and square metres.',
    status: 'live',
    keywords: ['square footage', 'area', 'sq ft', 'sq m', 'room', 'dimensions'],
  },
  {
    slug: 'paint-calculator',
    category: 'everyday',
    name: 'Paint Calculator',
    description: 'Estimate litres or gallons of paint needed based on wall dimensions, doors, windows, and coats.',
    status: 'live',
    keywords: ['paint', 'wall', 'litres', 'gallons', 'diy', 'home'],
  },
  {
    slug: 'tile-calculator',
    category: 'everyday',
    name: 'Tile Calculator',
    description: 'Determine how many tiles you need from floor area, tile dimensions, and wastage percentage.',
    status: 'live',
    keywords: ['tile', 'flooring', 'wastage', 'diy', 'renovation'],
  },
  {
    slug: 'cooking-converter',
    category: 'everyday',
    name: 'Cooking Converter',
    description: 'Convert cups, tbsp, and tsp to grams and back for flour, sugar, butter, rice, milk, water, oil, honey, oats, and cocoa.',
    status: 'coming-soon',
    keywords: ['cooking', 'baking', 'cups', 'tbsp', 'tsp', 'grams', 'flour', 'sugar', 'butter'],
  },

  // Developer & Text (9)
  {
    slug: 'json-formatter',
    category: 'developer',
    name: 'JSON Formatter & Validator',
    description: 'Format, minify, and validate JSON with clear error messages and line numbers.',
    status: 'coming-soon',
    keywords: ['json', 'format', 'beautify', 'minify', 'validate', 'lint'],
  },
  {
    slug: 'csv-to-json',
    category: 'developer',
    name: 'CSV to JSON Converter',
    description: 'Convert CSV data to JSON and JSON arrays back to CSV directly in your browser.',
    status: 'coming-soon',
    keywords: ['csv', 'json', 'spreadsheet', 'data', 'parse'],
  },
  {
    slug: 'qr-code-generator',
    category: 'developer',
    name: 'QR Code Generator',
    description: 'Generate custom QR codes for text, URLs, Wi-Fi networks, or contacts in PNG or SVG.',
    status: 'coming-soon',
    keywords: ['qr', 'qr code', 'url', 'wifi', 'wi-fi', 'contact', 'vcard', 'png', 'svg'],
  },
  {
    slug: 'word-counter',
    category: 'developer',
    name: 'Word Counter',
    description: 'Count words, characters with and without spaces, sentences, paragraphs, and estimated reading time.',
    status: 'coming-soon',
    keywords: ['word count', 'character count', 'reading time', 'sentences', 'text'],
  },
  {
    slug: 'text-diff-checker',
    category: 'developer',
    name: 'Text Diff Checker',
    description: 'Compare two blocks of text side by side or inline with highlighted additions and deletions.',
    status: 'coming-soon',
    keywords: ['diff', 'compare', 'text diff', 'changes', 'side by side'],
  },
  {
    slug: 'password-generator',
    category: 'developer',
    name: 'Password Generator',
    description: 'Generate cryptographically random passwords with configurable length and character sets.',
    status: 'coming-soon',
    keywords: ['password', 'random', 'security', 'crypto', 'generator'],
  },
  {
    slug: 'base64-encoder-decoder',
    category: 'developer',
    name: 'Base64 Encoder & Decoder',
    description: 'Encode and decode Unicode text or files to and from Base64 locally.',
    status: 'coming-soon',
    keywords: ['base64', 'encode', 'decode', 'utf-8', 'unicode', 'file'],
  },
  {
    slug: 'color-converter',
    category: 'developer',
    name: 'Color Converter',
    description: 'Convert colours between HEX, RGB, HSL, and OKLCH formats with a live colour swatch.',
    status: 'coming-soon',
    keywords: ['color', 'colour', 'hex', 'rgb', 'hsl', 'oklch', 'css'],
  },
  {
    slug: 'px-to-rem-converter',
    category: 'developer',
    name: 'PX to REM Converter',
    description: 'Convert pixels to rem and vw units with customizable root font size and viewport width.',
    status: 'coming-soon',
    keywords: ['px', 'rem', 'vw', 'css', 'responsive', 'font size'],
  },

  // Image (5)
  {
    slug: 'image-compressor',
    category: 'image',
    name: 'Image Compressor',
    description: 'Compress images to a target size (20, 50, 100, 200, 500 KB, or custom) by adjusting quality and scale.',
    status: 'coming-soon',
    keywords: ['compress', 'image size', 'kb', '50kb', '20kb', 'reduce', 'optimize'],
  },
  {
    slug: 'image-resizer',
    category: 'image',
    name: 'Image Resizer',
    description: 'Resize images by pixels, percentage, or passport and exam photo presets with optional max KB.',
    status: 'coming-soon',
    keywords: ['resize', 'dimensions', 'passport photo', 'signature', 'exam form'],
  },
  {
    slug: 'heic-to-jpg',
    category: 'image',
    name: 'HEIC to JPG Converter',
    description: 'Convert Apple HEIC and HEIF photos to JPG or PNG without uploading anything.',
    status: 'coming-soon',
    keywords: ['heic', 'heif', 'jpg', 'png', 'iphone', 'photo'],
  },
  {
    slug: 'image-converter',
    category: 'image',
    name: 'Image Converter',
    description: 'Convert JPG, PNG, WebP, AVIF, GIF, and BMP images to JPG, PNG, or WebP.',
    status: 'coming-soon',
    keywords: ['image converter', 'jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'format'],
  },
  {
    slug: 'exif-remover',
    category: 'image',
    name: 'EXIF & GPS Metadata Remover',
    description: 'Inspect camera, date, and GPS metadata in photos and remove it cleanly.',
    status: 'coming-soon',
    keywords: ['exif', 'gps', 'metadata', 'privacy', 'strip', 'photo'],
  },

  // PDF (7)
  {
    slug: 'compress-pdf',
    category: 'pdf',
    name: 'Compress PDF',
    description: 'Reduce PDF file size directly in your browser without uploading your document.',
    status: 'coming-soon',
    keywords: ['pdf', 'compress', 'reduce size', 'optimize', 'shrink'],
  },
  {
    slug: 'merge-pdf',
    category: 'pdf',
    name: 'Merge PDF',
    description: 'Combine multiple PDF documents into one file and drag to reorder them.',
    status: 'coming-soon',
    keywords: ['pdf', 'merge', 'combine', 'join', 'documents'],
  },
  {
    slug: 'jpg-to-pdf',
    category: 'pdf',
    name: 'JPG to PDF',
    description: 'Convert images into a PDF document with A4, Letter, or fit-to-image page sizing.',
    status: 'coming-soon',
    keywords: ['jpg', 'png', 'pdf', 'images to pdf', 'a4', 'letter'],
  },
  {
    slug: 'pdf-to-jpg',
    category: 'pdf',
    name: 'PDF to JPG / PNG',
    description: 'Render each PDF page to JPG or PNG images at your chosen DPI and download single or ZIP.',
    status: 'coming-soon',
    keywords: ['pdf', 'jpg', 'png', 'render', 'export', 'pages'],
  },
  {
    slug: 'split-pdf',
    category: 'pdf',
    name: 'Split PDF',
    description: 'Extract specific PDF page ranges into one combined file or separate PDFs.',
    status: 'coming-soon',
    keywords: ['pdf', 'split', 'extract', 'pages', 'range'],
  },
  {
    slug: 'rotate-pdf',
    category: 'pdf',
    name: 'Rotate PDF',
    description: 'Rotate all or selected PDF pages by 90, 180, or 270 degrees with page thumbnails.',
    status: 'coming-soon',
    keywords: ['pdf', 'rotate', 'orientation', 'pages'],
  },
  {
    slug: 'sign-pdf',
    category: 'pdf',
    name: 'Sign PDF',
    description: 'Draw, type, or upload a signature and place it onto any page of a PDF document.',
    status: 'coming-soon',
    keywords: ['pdf', 'sign', 'signature', 'document'],
  },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((cat) => cat.slug === slug);
}

export function getToolsByCategory(slug: string): Tool[] {
  return tools.filter((tool) => tool.category === slug);
}

export function getTool(category: string, slug: string): Tool | undefined {
  return tools.find((tool) => tool.category === category && tool.slug === slug);
}
