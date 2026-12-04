export interface ToolGuide {
  howToUse: string;
  formulaUsed?: string;
  goodToKnow?: string[];
}

export const toolGuides: Record<string, ToolGuide> = {
  'emi-calculator': {
    howToUse:
      'Choose your currency, enter the loan principal, annual interest rate, and loan tenure in either years or months. Results update live as you type, showing your monthly EMI, total interest, principal-versus-interest split, and a yearly repayment table you can download as CSV.',
    formulaUsed:
      'Monthly rate r equals annual rate divided by 12 and 100, and n is the total months. EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), or P / n when the interest rate is 0%.',
  },
  'mortgage-calculator': {
    howToUse:
      'Select your currency, enter the home price, choose whether your down payment is a percentage or a fixed amount, and enter the interest rate and loan term in years. The calculator updates your monthly payment, loan amount, total cost, and yearly amortization table live.',
    formulaUsed:
      'Loan amount equals home price minus down payment. Monthly mortgage payment uses the standard fixed-rate loan formula: Loan x r x (1 + r)^n / ((1 + r)^n - 1), where r is the monthly rate and n is term years times 12.',
  },
  'compound-interest-calculator': {
    howToUse:
      'Enter your starting principal, annual interest rate, investment duration in years, compounding frequency, and any optional monthly contribution. Review your projected final balance, total contributions, interest earned, and the year-by-year table.',
    formulaUsed:
      'The nominal annual rate with k compounding periods per year is converted to an effective monthly rate i = (1 + rate / 100 / k)^(k / 12) - 1. Each month, the balance grows by (1 + i) and adds the monthly contribution at the end of the month.',
  },
  'salary-to-hourly': {
    howToUse:
      'Select your currency, type your pay amount, choose the matching pay period, and adjust your hours per week, days per week, and weeks per year. All five equivalent pay figures update immediately with one-click Copy buttons.',
    formulaUsed:
      'Your input is first converted to an annual salary based on your work schedule, then divided to find weekly pay (yearly / weeks), daily pay (weekly / days), hourly pay (yearly / (hours x weeks)), and monthly pay (yearly / 12).',
  },
  'margin-markup-calculator': {
    howToUse:
      'Pick which two values you already know from the dropdown (such as Cost + Selling Price or Cost + Margin %), then enter those numbers. The calculator solves for the remaining cost, selling price, gross profit, margin percentage, and markup percentage.',
    formulaUsed:
      'Profit = Selling Price - Cost. Profit Margin % = (Profit / Selling Price) x 100, while Markup % = (Profit / Cost) x 100.',
  },
  'roi-calculator': {
    howToUse:
      'Choose your currency, enter the initial amount invested, the total amount returned, and the holding period in years or months. You immediately see your total ROI percentage, net gain or loss, and annualized return.',
    formulaUsed:
      'ROI % = ((Amount Returned - Amount Invested) / Amount Invested) x 100. Annualized ROI % = ((Amount Returned / Amount Invested)^(1 / years) - 1) x 100.',
  },
  'percentage-calculator': {
    howToUse:
      'Use any of the three cards on this page depending on the question you want to answer: finding X% of a number, finding what percentage X is of Y, or measuring percentage increase or decrease between two values. Results and Copy buttons update live.',
    formulaUsed:
      'X% of Y = (X / 100) x Y; X as a % of Y = (X / Y) x 100; Percentage change = ((Final - Initial) / |Initial|) x 100.',
  },
  'grade-calculator': {
    howToUse:
      'Switch between "Test grade" to score a completed assignment and "What do I need on my final?" to plan an upcoming exam. Enter your points or percentages and the calculator displays your grade and whether your target score is reachable.',
    formulaUsed:
      'Test grade % = (Points Earned / Total Points) x 100 with standard 90/80/70/60 letter cutoffs. Required final score = (Target - Current x (1 - w)) / w, where w is final exam weight divided by 100.',
  },
  'p-value-calculator': {
    howToUse:
      'Choose whether your test statistic is a z-score (normal distribution) or a t-score (Student t-distribution), enter the score and degrees of freedom if applicable, and select left-tailed, right-tailed, or two-tailed. The p-value and 0.05 significance check update automatically.',
    formulaUsed:
      'p-values are computed from the cumulative distribution function (CDF): left-tailed = CDF(score), right-tailed = 1 - CDF(score), and two-tailed = 2 x min(CDF(score), 1 - CDF(score)), using Cody rational approximation for the normal CDF and the regularized incomplete beta function for Student t.',
  },
  'confidence-interval-calculator': {
    howToUse:
      'Enter your sample mean, sample standard deviation, and sample size (at least 2), then pick a 90%, 95%, or 99% confidence level. The lower and upper interval bounds, margin of error, and critical t* value appear immediately.',
    formulaUsed:
      'Confidence Interval = Mean +/- t* x (s / sqrt(n)), where t* is the inverse Student t quantile at 1 - (1 - confidence) / 2 with n - 1 degrees of freedom.',
  },
  'sig-fig-calculator': {
    howToUse:
      'Select "Count sig figs" to inspect a typed number (including trailing decimals or scientific notation like 1.200e3) or "Round to N sig figs" to round any value to a chosen precision. Results update as you type.',
    formulaUsed:
      'Counting follows standard significant figure rules on the text digits (leading zeros never count; trailing zeros count only when a decimal point is present; scientific notation counts only the coefficient). Rounding shifts the number to N significant digits half away from zero.',
  },
  'standard-deviation-calculator': {
    howToUse:
      'Paste or type numbers separated by commas, spaces, or new lines into the text box. The calculator shows how many numbers were parsed, lists any ignored text tokens, and computes count, sum, mean, median, min, max, range, standard deviation, and variance.',
    formulaUsed:
      'Mean is the sum divided by n. Population variance divides the sum of squared deviations from the mean by n, while sample variance divides by n - 1; standard deviation is the square root of variance.',
  },
  'bmi-calculator': {
    howToUse:
      'Switch between Metric (kg, cm) and Imperial (lb, ft/in), then enter your weight and height. Optionally check "Use Asian cut-offs" to compare against the lower Asian BMI thresholds. Your BMI, category, and healthy weight range update live.',
    formulaUsed:
      'BMI = weight (kg) / height (m)^2. Healthy weight range multiplies 18.5 to 24.9 (or 18.5 to 22.9 with Asian cut-offs) by height in metres squared.',
  },
  'bmr-calculator': {
    howToUse:
      'Select Metric or Imperial units, choose male or female, and enter your age, weight, and height. The calculator estimates the calories your body burns each day at complete rest.',
    formulaUsed:
      'Uses the Mifflin-St Jeor equation: BMR = 10 x weight (kg) + 6.25 x height (cm) - 5 x age + 5 for males, or - 161 for females.',
  },
  'calorie-calculator': {
    howToUse:
      'Choose your unit system, sex, age, weight, height, and weekly activity level. You immediately see your daily maintenance calories (TDEE) alongside calorie targets for mild, normal, and fast weight loss or weight gain.',
    formulaUsed:
      'Total Daily Energy Expenditure (TDEE) multiplies your Mifflin-St Jeor BMR by an activity factor (1.2 to 1.9), then subtracts or adds 250, 500, or 1000 kcal per day for weight goals.',
  },
  'body-fat-calculator': {
    howToUse:
      'Pick Metric or Imperial units, select male or female, and enter your height, neck, waist, and (for females) hip circumferences. Optionally add your body weight to see estimated fat mass and lean body mass.',
    formulaUsed:
      'Uses the US Navy circumference method with base-10 logarithms of height and waist-to-neck (or waist plus hip minus neck for females) measurements, then maps the percentage to ACE fitness categories.',
  },
  'due-date-calculator': {
    howToUse:
      'Enter the first day of your last menstrual period and your average menstrual cycle length (typically 28 days). Your estimated due date, current gestational week and day, trimester, and days remaining appear immediately.',
    formulaUsed:
      'Based on Naegele\'s rule adjusted for cycle length: Due Date = Last Period Date + 280 days + (cycle length - 28) days.',
  },
  'age-calculator': {
    howToUse:
      'Enter your date of birth and optionally change the "Age on date" (defaults to today). The calculator shows your exact age in years, months, and days, plus total months, weeks, days, and your next birthday countdown.',
    formulaUsed:
      'Counts whole calendar years, then whole calendar months, then remaining days. When a monthly anniversary day does not exist in a shorter month (such as 29 February in a non-leap year), it clamps to the last day of that month.',
  },
  'date-difference-calculator': {
    howToUse:
      'Pick a start date and an end date, and toggle whether to include the end date or count Monday-to-Friday working days only. If the end date comes before the start date, the dates are swapped automatically.',
    formulaUsed:
      'Computes exact UTC calendar day difference between the two dates, breaks the span into years, months, days, and weeks, and counts weekdays (Monday through Friday) when working-days mode is enabled.',
  },
  'square-footage-calculator': {
    howToUse:
      'Select a shape (rectangle, circle, or triangle), pick feet or metres, and enter its dimensions. Click "+ Add another area" to combine up to 10 separate sections into one total in both sq ft and sq m.',
    formulaUsed:
      'Rectangle area = length x width; Circle area = pi x radius^2; Triangle area = 0.5 x base x height. Converts between sq ft and sq m using 1 sq ft = 0.09290304 sq m.',
  },
  'paint-calculator': {
    howToUse:
      'Select Metric or Imperial units, enter your room length, width, and wall height, plus the number of doors, windows, coats, and paint coverage. Both exact paint needed and whole containers to buy update live.',
    formulaUsed:
      'Paintable wall area = 2 x (length + width) x height minus doors (1.9 m^2 or 21 sq ft each) and windows (1.5 m^2 or 15 sq ft each). Paint needed = wall area x coats / coverage.',
  },
  'tile-calculator': {
    howToUse:
      'Pick Metric or Imperial units, enter the floor dimensions and individual tile size, set a wastage percentage (10% by default), and optionally enter tiles per box. You see exact tiles needed rounded up plus box count.',
    formulaUsed:
      'Converts floor and tile dimensions to the same unit, divides floor area by tile area, multiplies by (1 + wastage % / 100), and rounds up to the next whole tile (and whole box when tiles per box is provided).',
  },
  'image-compressor': {
    howToUse:
      'Choose a target file size preset (such as 20 KB or 50 KB) or enter a custom KB limit, pick JPG or WebP output, and drop, paste, or select up to 20 images. Each file is compressed locally in a background worker and ready to download individually or as a ZIP.',
    goodToKnow: [
      'Everything runs on your device in a Web Worker — your photos are never uploaded.',
      'Targets use 1 KB = 1,000 bytes so compressed files pass portals checking either 1,000-byte or 1,024-byte limits.',
      'Quality is binary-searched first; if even the lowest quality exceeds your target, dimensions are scaled down gently.',
      'Files already under the target in the chosen format are returned unchanged.',
    ],
  },
  'image-resizer': {
    howToUse:
      'Choose Pixels, Percentage, or Presets (including passport, exam form photo, and signature sizes), select Crop to fill or Fit inside when the aspect ratio changes, and optionally set a max KB limit. Drop, paste, or pick up to 20 images to resize.',
    goodToKnow: [
      'Everything runs on your device — photos are processed locally and never leave your browser.',
      'Crop to fill trims edges from the centre without stretching; Fit inside pads extra space with white.',
      'Always verify your exam or passport portal’s exact pixel and KB rules before uploading.',
    ],
  },
  'heic-to-jpg': {
    howToUse:
      'Select JPG (with your preferred quality) or lossless PNG output, then drop or choose up to 20 .heic or .heif photos from your iPhone or iPad. Download converted images one by one or together in a ZIP.',
    goodToKnow: [
      'Everything runs on your device — the HEIC decoder loads locally only when you add a file.',
      'JPG output is smaller and widely accepted; PNG output is lossless.',
      'Non-HEIC files are detected and rejected cleanly with an error message.',
    ],
  },
  'image-converter': {
    howToUse:
      'Pick your desired output format (WebP, JPG, or PNG) and quality slider, then drop, paste, or select up to 20 images in JPG, PNG, WebP, AVIF, GIF, or BMP format. Download converted files individually or as a ZIP.',
    goodToKnow: [
      'Everything runs on your device in a background worker.',
      'Animated GIF inputs convert only the first frame.',
      'Converting transparent PNG or WebP images to JPG fills transparent areas with white.',
    ],
  },
  'exif-remover': {
    howToUse:
      'Drop, paste, or select JPEG, PNG, or WebP photos to inspect hidden camera, date, software, and GPS location tags. The tool automatically strips metadata and re-checks the output to confirm no metadata remains.',
    goodToKnow: [
      'Everything runs on your device — your photos and location coordinates never leave your browser.',
      'JPEG (orientation 1) and PNG files are stripped losslessly at the byte level without re-encoding pixels.',
      'JPEGs rotated via EXIF orientation are re-encoded upright so they stay oriented correctly after EXIF removal.',
    ],
  },
  'merge-pdf': {
    howToUse:
      'Add two or more PDF files (up to 50 files), drag cards or use the Up and Down buttons to set the exact order, then click Merge PDFs and download toolshark-merged.pdf.',
    goodToKnow: [
      'Bookmarks and fillable form fields from the original files may not be kept.',
      'All processing runs locally in a background Web Worker in your browser; nothing is uploaded.',
      'Password-protected PDFs must have their password removed before merging.',
    ],
  },
  'jpg-to-pdf': {
    howToUse:
      'Add JPG, PNG, or WebP images (up to 100), reorder them by drag-and-drop or Up/Down buttons, choose page size, orientation, and margins, then click Create PDF to download toolshark-images.pdf.',
    goodToKnow: [
      'Portrait phone photos with EXIF rotation tags are automatically oriented upright while stripping camera and GPS metadata.',
      'Normal orientation JPEGs and PNGs have metadata stripped without re-encoding pixels.',
      'With Auto orientation, wide images use landscape pages and tall images use portrait pages.',
    ],
  },
  'pdf-to-jpg': {
    howToUse:
      'Drop one PDF file, select JPG or PNG output, pick 72, 150, or 300 DPI, and optionally enter specific page numbers or ranges (like 1-3, 5, 8-). Click Convert to images and download single pages or a ZIP.',
    goodToKnow: [
      'Transparent PDF backgrounds are filled with solid white so JPG exports never turn black.',
      'Very large pages that exceed 16 million pixels at high DPI are automatically scaled to fit safely on phones.',
      'Pages render one at a time locally in your browser without sending files over the network.',
    ],
  },
  'split-pdf': {
    howToUse:
      'Upload a PDF to view page thumbnails, then choose whether to extract selected pages into one PDF, split by comma-separated ranges, split every N pages, or export every page as its own file.',
    goodToKnow: [
      'In extract mode, clicking thumbnails stays synchronized with the range input box (supports ranges like 1-3, 5, 8-, all, odd, even).',
      'Large PDFs render thumbnails lazily as you scroll so memory stays low.',
      'Author, Subject, and Keywords metadata are stripped from output PDFs while keeping single-file titles.',
    ],
  },
  'rotate-pdf': {
    howToUse:
      'Upload a PDF, rotate individual pages with their Rotate left / Rotate right buttons, or click thumbnails to select pages and rotate them in bulk. Click Apply & save PDF to download the rotated file.',
    goodToKnow: [
      'Page rotations add to existing page orientation losslessly using PDF page rotation metadata — page content is never re-rendered.',
      'Thumbnails update immediately to preview the rotated orientation before saving.',
      'Everything happens locally in your browser; up to 200 MB per PDF.',
    ],
  },
  'compress-pdf': {
    howToUse:
      'Choose a compression level (Light, Recommended, or Strong) or switch to Target size (such as under 200 KB), drop one PDF, and click Compress PDF. When finished, download the compressed PDF (its name ends in -compressed.pdf).',
    goodToKnow: [
      'Works best on scanned PDFs and PDFs containing photos; text-only or vector PDFs shrink very little.',
      'Re-compressed images become JPEG, so very aggressive settings can soften tiny text in scans.',
      'CMYK, indexed-color, JBIG2/CCITT/JPX images, soft masks, and tiny images under 10 KB are preserved untouched for color and crispness.',
    ],
  },
  'sign-pdf': {
    howToUse:
      'Draw, type, or upload your signature above, add your PDF, click Place signature (or Add date), drag and resize it cleanly onto any page, then click Save signed PDF.',
    goodToKnow: [
      'This adds a visual signature (an image of your signature), not a certified cryptographic DSC or Aadhaar eSign.',
      'Your signature, fonts, and PDF never leave your device — optional device saving uses only your browser localStorage.',
      'Signatures automatically rotate and align cleanly even on landscape or rotated PDF pages.',
    ],
  },
  'cooking-converter': {
    howToUse:
      'Pick an ingredient, enter an amount, choose its unit (cups, tbsp, tsp, mL, grams, or ounces), and switch between US cups (236.588 mL) and Metric cups (250 mL). All equivalent weights and volumes update live.',
    formulaUsed:
      'Weight (g) = Volume (mL) × ingredient density (grams per US cup ÷ 236.588); 1 tbsp = 1/16 cup, 1 tsp = 1/48 cup, 1 oz = 28.3495 g.',
    goodToKnow: [
      'Typical weights come from the King Arthur Baking ingredient weight chart.',
      'Real cup weights change depending on whether an ingredient is sifted, spooned, or scooped; weighing with a scale gives the most repeatable baking results.',
    ],
  },
  'json-formatter': {
    howToUse:
      'Paste JSON text or upload a .json file (up to 10 MB), choose Format (2 spaces, 4 spaces, or tab) or Minify, and optionally enable Sort keys A to Z.',
    goodToKnow: [
      'Uses an in-house JSON parser instead of JSON.parse so huge integers (over 53 bits), trailing decimal zeros, and duplicate keys are preserved without rounding or data loss.',
      'Syntax errors point to the exact line and column of the first invalid character.',
    ],
  },
  'csv-to-json': {
    howToUse:
      'Choose CSV to JSON or JSON to CSV, paste data or upload a file (up to 10 MB), adjust options like delimiter or formula protection, and copy or download the converted file.',
    goodToKnow: [
      'In CSV to JSON mode, safe numbers and true/false values can be converted while leading-zero IDs, phone numbers (like 09876543210), and integers larger than 53 bits remain strings.',
      'In JSON to CSV mode, formula protection prefixes string cells starting with =, +, -, @, tab, or carriage return with an apostrophe so spreadsheets do not execute formulas.',
      'Enable "Add BOM for Excel" when exporting non-English text such as Devanagari so Microsoft Excel detects UTF-8 automatically.',
    ],
  },
  'qr-code-generator': {
    howToUse:
      'Choose Text / URL, Wi-Fi, Contact, or UPI payment, fill in the details, adjust size, error correction, margin, or colours, then download a crisp PNG or SVG.',
    goodToKnow: [
      'Wi-Fi and Contact QR codes work offline on standard smartphone camera apps.',
      'For UPI payment codes, ToolShark builds the standard upi://pay QR offline only — it does not process or see any payment, so always test-scan before printing.',
      'If foreground and background colours have contrast below 4:1 (or light ink on dark paper), an automatic scan-reliability warning appears.',
    ],
  },
  'word-counter': {
    howToUse:
      'Type or paste text (up to 10 MB) to see live counts for words, grapheme characters, characters without spaces, sentences, paragraphs, reading time, and speaking time.',
    goodToKnow: [
      'Powered by browser Intl.Segmenter rules so accented characters, skin-tone emojis, and non-Latin scripts like Devanagari count accurately.',
      'Reading time assumes 238 words per minute; speaking time assumes 130 words per minute.',
    ],
  },
  'text-diff-checker': {
    howToUse:
      'Paste the original and changed text into the two boxes, choose Lines, Words, or Characters comparison, and inspect added/removed highlights side by side or inline.',
    goodToKnow: [
      'Optional toggles ignore case or whitespace differences cleanly.',
      'A 5-second timeout guard stops pathological inputs from freezing your browser tab.',
    ],
  },
  'password-generator': {
    howToUse:
      'Select password length (4–128), character sets, whether to exclude look-alikes (I, l, 1, O, 0, o), and count (1–50), then copy any generated password or download the list.',
    goodToKnow: [
      'Uses only window.crypto.getRandomValues with unbiased 32-bit rejection sampling and places at least one character from every selected set at a random position.',
      'Passwords are never logged or written to browser storage.',
    ],
  },
  'base64-encoder-decoder': {
    howToUse:
      'Switch between Text and File modes and Encode or Decode. Text handles full Unicode (UTF-8) plus optional URL-safe encoding; File converts uploads (up to 10 MB) or restores Base64 payloads back to downloadable files.',
    goodToKnow: [
      'Decoding automatically accepts standard, URL-safe, unpadded, whitespace-wrapped Base64, and data: URLs.',
      'When decoding binary data back to a file, ToolShark inspects magic bytes (PNG, JPG, PDF, GIF, ZIP) to suggest the matching extension.',
    ],
  },
  'color-converter': {
    howToUse:
      'Enter any HEX, rgb(), hsl(), or oklch() CSS colour or use the picker to see converted values, WCAG contrast ratios against white and black, and copyable CSS output.',
    formulaUsed:
      'Linear sRGB ⇄ OKLab ⇄ OKLCH transformations follow Björn Ottosson’s matrices; contrast follows WCAG 2.x relative luminance (L + 0.05) ratios.',
    goodToKnow: [
      'Wide-gamut OKLCH colours outside sRGB are clipped into the sRGB gamut for display and hex export, with a clear notice shown.',
    ],
  },
  'px-to-rem-converter': {
    howToUse:
      'Set your root base font size (default 16 px) and viewport width (default 1440 px), then edit pixels, rem, or vw directly or copy values from the common CSS scale table.',
    formulaUsed: 'rem = px ÷ baseFontSize; vw = (px ÷ viewportWidth) × 100.',
    goodToKnow: [
      'Output values round up to 4 decimal places with trailing zeros trimmed (for example 1.5rem instead of 1.5000rem).',
    ],
  },
  'video-compressor': {
    howToUse:
      'Drop an MP4, MOV, MKV, WebM, AVI, or M4V video, pick a quick target (Discord 10 MB, WhatsApp 16 MB, Email 25 MB, or a custom MB limit) or Quality preset, then click Compress video.',
    goodToKnow: [
      'Everything runs on your device using your browser’s hardware encoders (WebCodecs); your video is never uploaded.',
      '1 MB equals 1,000,000 bytes so compressed files match Discord, WhatsApp, and email attachment limits.',
      'If your video is already under the chosen target size, ToolShark leaves it untouched instead of re-encoding it.',
    ],
  },
  'video-to-mp3': {
    howToUse:
      'Choose a video file, select MP3 quality (128, 192, or 320 kbps) — or M4A lossless copy when the source audio is AAC — and click Extract.',
    goodToKnow: [
      'Everything runs on your device; your video is never uploaded.',
      'When your file already uses AAC sound, M4A extraction copies the audio track directly with zero quality loss.',
    ],
  },
  'video-converter': {
    howToUse:
      'Drop a video, pick MP4 or WebM output, and choose Fast (keep quality) or Most compatible, then convert locally.',
    goodToKnow: [
      'Everything runs on your device; your video is never uploaded.',
      'Fast mode remuxes compatible streams (such as H.264 MOV into MP4) without re-encoding, so quality stays identical.',
      'Most compatible converts video to H.264 for MP4 or VP9 + Opus for WebM so clips play smoothly across devices.',
    ],
  },
  'video-trimmer': {
    howToUse:
      'Load a video or audio file, preview it in the player, type Start and End timestamps (or click Set start here / Set end here), choose Fast or Exact mode, and trim.',
    goodToKnow: [
      'Everything runs on your device; your file is never uploaded.',
      'Fast mode copies existing compressed data with zero quality loss, cutting cleanly on the nearest keyframe.',
      'Exact mode re-encodes the clip so the cut matches your exact frame and timestamp.',
    ],
  },
  'video-to-gif': {
    howToUse:
      'Drop a video, set the start time, length (up to 15 seconds), frame rate (5, 10, or 15 fps), and output width (240, 320, or 480 px), then create an animated looping GIF.',
    goodToKnow: [
      'Everything runs on your device; your video is never uploaded.',
      'GIF files are uncompressed compared to modern MP4 video — keeping length short and width at 320 px keeps file sizes small.',
    ],
  },
  'audio-converter': {
    howToUse:
      'Drop an audio file (WAV, FLAC, M4A, AAC, MP3, OGG) or video, choose MP3, WAV, OGG, or M4A plus bitrate, and convert locally.',
    goodToKnow: [
      'Everything runs on your device; your audio is never uploaded.',
      'WAV exports uncompressed 16-bit PCM audio; MP3 and OGG compress audio at your chosen bitrate.',
      'M4A output uses your browser’s AAC encoder and is automatically disabled on browsers without AAC encoding support.',
    ],
  },
};
