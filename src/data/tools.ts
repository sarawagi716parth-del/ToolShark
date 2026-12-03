export type CategorySlug =
  | 'finance'
  | 'math'
  | 'health'
  | 'everyday'
  | 'converters'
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
    description: 'Calculate exact ages, date differences, room area, paint volume, and tile counts.',
    icon: '🏠',
  },
  {
    slug: 'converters',
    name: 'Unit & Technical Converters',
    description: 'Convert length, weight, temperature, data storage, CSS units, colours, DPI, and cooking amounts.',
    icon: '🔄',
  },
  {
    slug: 'developer',
    name: 'Developer & Text',
    description: 'Format JSON, transform CSV or Excel data, generate codes, compare text, and convert Markdown.',
    icon: '💻',
  },
  {
    slug: 'image',
    name: 'Image',
    description: 'Convert, resize, compress, and strip EXIF metadata from images directly in your browser.',
    icon: '🖼️',
  },
  {
    slug: 'pdf',
    name: 'PDF',
    description: 'Merge, split, rotate, reorder, watermark, sign, convert, and compress PDF documents privately.',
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
    status: 'coming-soon',
    keywords: ['emi', 'loan', 'monthly installment', 'amortization', 'interest'],
  },
  {
    slug: 'mortgage-calculator',
    category: 'finance',
    name: 'Mortgage Calculator',
    description: 'Estimate home loan payments with down payment, interest rate, term, and amortization table.',
    status: 'coming-soon',
    keywords: ['mortgage', 'home loan', 'down payment', 'property', 'amortization'],
  },
  {
    slug: 'compound-interest-calculator',
    category: 'finance',
    name: 'Compound Interest Calculator',
    description: 'Project investment growth with compounding frequency, monthly contributions, and a yearly breakdown.',
    status: 'coming-soon',
    keywords: ['compound interest', 'savings', 'investment', 'growth', 'ci'],
  },
  {
    slug: 'salary-to-hourly',
    category: 'finance',
    name: 'Salary to Hourly Converter',
    description: 'Convert pay across annual, monthly, weekly, daily, and hourly rates using your work schedule.',
    status: 'coming-soon',
    keywords: ['salary', 'hourly', 'wage', 'paycheck', 'income', 'annual'],
  },
  {
    slug: 'margin-markup-calculator',
    category: 'finance',
    name: 'Margin & Markup Calculator',
    description: 'Find profit margin, markup percentage, cost, or selling price from any two known values.',
    status: 'coming-soon',
    keywords: ['margin', 'markup', 'profit', 'cost', 'pricing'],
  },
  {
    slug: 'roi-calculator',
    category: 'finance',
    name: 'ROI Calculator',
    description: 'Compute total return on investment percentage and annualized ROI from invested and returned amounts.',
    status: 'coming-soon',
    keywords: ['roi', 'return on investment', 'annualized', 'profit', 'investment'],
  },

  // Math & Statistics (6)
  {
    slug: 'percentage-calculator',
    category: 'math',
    name: 'Percentage Calculator',
    description: 'Calculate X% of Y, what percentage X is of Y, and percentage change between two values.',
    status: 'coming-soon',
    keywords: ['percentage', 'percent', 'ratio', 'percent change', 'increase', 'decrease'],
  },
  {
    slug: 'grade-calculator',
    category: 'math',
    name: 'Grade Calculator',
    description: 'Calculate test percentage scores and find the final exam grade needed to reach your target.',
    status: 'coming-soon',
    keywords: ['grade', 'score', 'exam', 'final grade', 'marks', 'school'],
  },
  {
    slug: 'p-value-calculator',
    category: 'math',
    name: 'P-Value Calculator',
    description: 'Compute one-tailed or two-tailed p-values from a z-score or t-score with degrees of freedom.',
    status: 'coming-soon',
    keywords: ['p-value', 'z-score', 't-score', 'statistics', 'hypothesis test'],
  },
  {
    slug: 'confidence-interval-calculator',
    category: 'math',
    name: 'Confidence Interval Calculator',
    description: 'Calculate the confidence interval for a sample mean at 90%, 95%, or 99% confidence levels.',
    status: 'coming-soon',
    keywords: ['confidence interval', 'ci', 'mean', 'margin of error', 'statistics'],
  },
  {
    slug: 'sig-fig-calculator',
    category: 'math',
    name: 'Significant Figures Calculator',
    description: 'Count significant figures in any number and round values accurately to N significant digits.',
    status: 'coming-soon',
    keywords: ['sig fig', 'significant figures', 'rounding', 'precision', 'science'],
  },
  {
    slug: 'standard-deviation-calculator',
    category: 'math',
    name: 'Standard Deviation Calculator',
    description: 'Compute count, mean, median, variance, and sample or population standard deviation from a dataset.',
    status: 'coming-soon',
    keywords: ['standard deviation', 'variance', 'mean', 'median', 'statistics'],
  },

  // Health & Fitness (5)
  {
    slug: 'bmi-calculator',
    category: 'health',
    name: 'BMI Calculator',
    description: 'Calculate your Body Mass Index in metric or imperial units along with its weight category.',
    status: 'coming-soon',
    keywords: ['bmi', 'body mass index', 'weight', 'height', 'fitness'],
  },
  {
    slug: 'bmr-calculator',
    category: 'health',
    name: 'BMR Calculator',
    description: 'Estimate your Basal Metabolic Rate using the Mifflin-St Jeor equation.',
    status: 'coming-soon',
    keywords: ['bmr', 'basal metabolic rate', 'metabolism', 'calories'],
  },
  {
    slug: 'calorie-calculator',
    category: 'health',
    name: 'Calorie Calculator',
    description: 'Estimate daily TDEE from activity level and view calorie targets for mild, normal, and fast weight loss.',
    status: 'coming-soon',
    keywords: ['calorie', 'tdee', 'weight loss', 'diet', 'maintenance'],
  },
  {
    slug: 'body-fat-calculator',
    category: 'health',
    name: 'Body Fat Calculator',
    description: 'Estimate body fat percentage using body measurements and the US Navy method.',
    status: 'coming-soon',
    keywords: ['body fat', 'us navy', 'fitness', 'waist', 'composition'],
  },
  {
    slug: 'due-date-calculator',
    category: 'health',
    name: 'Due Date Calculator',
    description: "Estimate pregnancy due date and current gestational week from your last period using Naegele's rule.",
    status: 'coming-soon',
    keywords: ['due date', 'pregnancy', 'gestational age', 'naegele', 'week'],
  },

  // Everyday, Time & DIY (5)
  {
    slug: 'age-calculator',
    category: 'everyday',
    name: 'Age Calculator',
    description: 'Find exact age in years, months, and days from a birth date to today or any chosen date.',
    status: 'coming-soon',
    keywords: ['age', 'birthday', 'birth date', 'years', 'months', 'days'],
  },
  {
    slug: 'date-difference-calculator',
    category: 'everyday',
    name: 'Date Difference Calculator',
    description: 'Count days, weeks, months, or Monday-to-Friday working days between two dates.',
    status: 'coming-soon',
    keywords: ['date difference', 'days between', 'working days', 'business days', 'calendar'],
  },
  {
    slug: 'square-footage-calculator',
    category: 'everyday',
    name: 'Square Footage Calculator',
    description: 'Calculate the area of rectangles, circles, and triangles in square feet and square metres.',
    status: 'coming-soon',
    keywords: ['square footage', 'area', 'sq ft', 'sq m', 'room', 'dimensions'],
  },
  {
    slug: 'paint-calculator',
    category: 'everyday',
    name: 'Paint Calculator',
    description: 'Estimate litres or gallons of paint needed based on wall dimensions, doors, windows, and coats.',
    status: 'coming-soon',
    keywords: ['paint', 'wall', 'litres', 'gallons', 'diy', 'home'],
  },
  {
    slug: 'tile-calculator',
    category: 'everyday',
    name: 'Tile Calculator',
    description: 'Determine how many tiles you need from floor area, tile dimensions, and wastage percentage.',
    status: 'coming-soon',
    keywords: ['tile', 'flooring', 'wastage', 'diy', 'renovation'],
  },

  // Unit & Technical Converters (9)
  {
    slug: 'length-converter',
    category: 'converters',
    name: 'Length Converter',
    description: 'Convert seamlessly between millimetres, centimetres, metres, kilometres, inches, feet, yards, and miles.',
    status: 'coming-soon',
    keywords: ['length', 'distance', 'mm', 'cm', 'meters', 'inches', 'feet', 'miles'],
  },
  {
    slug: 'weight-converter',
    category: 'converters',
    name: 'Weight Converter',
    description: 'Convert between milligrams, grams, kilograms, metric tonnes, ounces, pounds, and stones.',
    status: 'coming-soon',
    keywords: ['weight', 'mass', 'kg', 'grams', 'pounds', 'ounces', 'stone'],
  },
  {
    slug: 'temperature-converter',
    category: 'converters',
    name: 'Temperature Converter',
    description: 'Convert temperatures accurately between Celsius, Fahrenheit, and Kelvin.',
    status: 'coming-soon',
    keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'weather'],
  },
  {
    slug: 'data-storage-converter',
    category: 'converters',
    name: 'Data Storage Converter',
    description: 'Convert from bits up to terabytes in both decimal SI and binary IEC units.',
    status: 'coming-soon',
    keywords: ['data storage', 'bytes', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'bits'],
  },
  {
    slug: 'color-converter',
    category: 'converters',
    name: 'Color Converter',
    description: 'Convert colours between HEX, RGB, HSL, and OKLCH formats with a live colour swatch.',
    status: 'coming-soon',
    keywords: ['color', 'colour', 'hex', 'rgb', 'hsl', 'oklch', 'css'],
  },
  {
    slug: 'px-to-rem-converter',
    category: 'converters',
    name: 'PX to REM Converter',
    description: 'Convert pixels to rem and vw units with customizable root font size and viewport width.',
    status: 'coming-soon',
    keywords: ['px', 'rem', 'vw', 'css', 'responsive', 'font size'],
  },
  {
    slug: 'dpi-print-size-calculator',
    category: 'converters',
    name: 'DPI Print Size Calculator',
    description: 'Convert between pixel dimensions, DPI resolution, and physical print sizes in inches or centimetres.',
    status: 'coming-soon',
    keywords: ['dpi', 'ppi', 'print size', 'pixels', 'resolution', 'photo'],
  },
  {
    slug: 'cooking-converter',
    category: 'converters',
    name: 'Cooking Converter',
    description: 'Convert cups, tablespoons, and teaspoons to grams for common baking and cooking ingredients.',
    status: 'coming-soon',
    keywords: ['cooking', 'baking', 'cups', 'tbsp', 'tsp', 'grams', 'flour', 'sugar'],
  },
  {
    slug: 'unit-converter',
    category: 'converters',
    name: 'Unit Converter',
    description: 'Quickly convert common length, weight, temperature, and data storage units from one page.',
    status: 'coming-soon',
    keywords: ['unit converter', 'convert', 'metric', 'imperial', 'quick converter'],
  },

  // Developer & Text (10)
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
    slug: 'excel-to-json',
    category: 'developer',
    name: 'Excel to JSON Converter',
    description: 'Parse XLSX and XLS workbooks into JSON output organized by worksheet.',
    status: 'coming-soon',
    keywords: ['excel', 'xlsx', 'xls', 'json', 'spreadsheet'],
  },
  {
    slug: 'qr-code-generator',
    category: 'developer',
    name: 'QR Code Generator',
    description: 'Create custom QR codes from text or URLs with size and colour options in PNG or SVG.',
    status: 'coming-soon',
    keywords: ['qr', 'qr code', 'url', 'png', 'svg', 'barcode'],
  },
  {
    slug: 'barcode-generator',
    category: 'developer',
    name: 'Barcode Generator',
    description: 'Generate CODE128, EAN-13, and UPC barcodes and download them as PNG or SVG.',
    status: 'coming-soon',
    keywords: ['barcode', 'code128', 'ean-13', 'upc', 'svg', 'png'],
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
    slug: 'markdown-to-html',
    category: 'developer',
    name: 'Markdown to HTML Converter',
    description: 'Preview Markdown live and copy clean, sanitized HTML output.',
    status: 'coming-soon',
    keywords: ['markdown', 'html', 'preview', 'sanitize', 'md'],
  },

  // Image (7)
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
    description: 'Convert JPG, PNG, WebP, and AVIF images to JPG, PNG, or WebP in batches.',
    status: 'coming-soon',
    keywords: ['image converter', 'jpg', 'png', 'webp', 'avif', 'format'],
  },
  {
    slug: 'svg-to-png',
    category: 'image',
    name: 'SVG to PNG Converter',
    description: 'Rasterize SVG vector graphics into crisp PNG images at any scale or pixel width.',
    status: 'coming-soon',
    keywords: ['svg', 'png', 'vector', 'raster', 'export'],
  },
  {
    slug: 'image-to-ico',
    category: 'image',
    name: 'Image to ICO Converter',
    description: 'Convert PNG or JPG images into multi-size .ico favicon files from 16px to 256px.',
    status: 'coming-soon',
    keywords: ['ico', 'favicon', 'icon', 'png', 'jpg'],
  },
  {
    slug: 'exif-remover',
    category: 'image',
    name: 'EXIF & GPS Metadata Remover',
    description: 'Inspect embedded EXIF and GPS location metadata in photos and strip it cleanly.',
    status: 'coming-soon',
    keywords: ['exif', 'gps', 'metadata', 'privacy', 'strip', 'photo'],
  },
  {
    slug: 'image-compressor',
    category: 'image',
    name: 'Image Compressor',
    description: 'Compress images to a specific target file size like 20 KB, 50 KB, 100 KB, or 200 KB.',
    status: 'coming-soon',
    keywords: ['compress', 'image size', 'kb', 'reduce', 'optimize'],
  },
  {
    slug: 'image-resizer',
    category: 'image',
    name: 'Image Resizer',
    description: 'Resize images by pixels, percentage, or passport photo and exam signature presets.',
    status: 'coming-soon',
    keywords: ['resize', 'dimensions', 'passport photo', 'signature', 'exam form'],
  },

  // PDF (9)
  {
    slug: 'merge-pdf',
    category: 'pdf',
    name: 'Merge PDF',
    description: 'Combine multiple PDF documents into one file and drag to reorder them.',
    status: 'coming-soon',
    keywords: ['pdf', 'merge', 'combine', 'join', 'documents'],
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
    description: 'Rotate all or selected PDF pages by 90, 180, or 270 degrees with page previews.',
    status: 'coming-soon',
    keywords: ['pdf', 'rotate', 'orientation', 'pages'],
  },
  {
    slug: 'reorder-pdf',
    category: 'pdf',
    name: 'Reorder & Delete PDF Pages',
    description: 'Drag PDF page thumbnails to rearrange their order or remove unwanted pages.',
    status: 'coming-soon',
    keywords: ['pdf', 'reorder', 'rearrange', 'delete pages', 'organize'],
  },
  {
    slug: 'pdf-to-jpg',
    category: 'pdf',
    name: 'PDF to JPG / PNG',
    description: 'Render each PDF page to JPG or PNG images at your chosen DPI and quality.',
    status: 'coming-soon',
    keywords: ['pdf', 'jpg', 'png', 'render', 'export', 'pages'],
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
    slug: 'watermark-pdf',
    category: 'pdf',
    name: 'Watermark PDF',
    description: 'Add customizable text watermarks with adjustable size, opacity, rotation, and position.',
    status: 'coming-soon',
    keywords: ['pdf', 'watermark', 'stamp', 'text', 'opacity'],
  },
  {
    slug: 'sign-pdf',
    category: 'pdf',
    name: 'Sign PDF',
    description: 'Draw or type a signature and place it onto any page of a PDF document.',
    status: 'coming-soon',
    keywords: ['pdf', 'sign', 'signature', 'document'],
  },
  {
    slug: 'compress-pdf',
    category: 'pdf',
    name: 'Compress PDF',
    description: 'Reduce PDF file size directly in your browser without uploading your document.',
    status: 'coming-soon',
    keywords: ['pdf', 'compress', 'reduce size', 'optimize', 'shrink'],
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
