export type CategoryId =
  | 'all'
  | 'wellness'
  | 'personal-care'
  | 'home-care'
  | 'agro-care'
  | 'animal-care'
  | 'kitchen-care'
  | 'baby-care'
  | 'lifestyle'
  | 'promotional-tools';

export type OfferType = '1+1' | '1+2' | 'Single';

export interface Category {
  id: Exclude<CategoryId, 'all' | 'promotional-tools'>;
  name: string;
  image: string;
  imageAlt: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  mrp?: number;
}

export interface Product {
  id: string;
  slNo: number;
  sku: string;
  slug: string;
  name: string;
  categoryId: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  subCategory: string;
  offer: OfferType;
  bv: number;
  featured: boolean;
  origin: string;
  badge?: string;
  shortDescription: string;
  details: string;
  highlights: string[];
  image: string;
  images?: string[];
  imageAlt: string;
  inStock: boolean;
  stockQuantity?: number;
  discountPrice?: number;
  isActive?: boolean;
  createdAt?: string;
  variants: ProductVariant[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'wellness',
    name: 'Health & Wellness',
    image: '/src/assets/images/apothecary_herbal_wellness_1797419627918.jpg',
    imageAlt: 'Amber glass apothecary jar and stone mortar with ashwagandha, turmeric, and tulsi',
  },
  {
    id: 'personal-care',
    name: 'Personal Care',
    image: '/src/assets/images/apothecary_personal_care_1797419629337.jpg',
    imageAlt: 'Botanical serum dropper bottle, moisturizer jar, and chamomile blossoms on limestone',
  },
  {
    id: 'home-care',
    name: 'Home Care',
    image: '/src/assets/images/apothecary_home_care_1797419628426.jpg',
    imageAlt: 'Amber botanical home cleaner bottle, beechwood scrub brush, and eucalyptus',
  },
  {
    id: 'agro-care',
    name: 'Agro Care',
    image: '/src/assets/images/apothecary_agro_care_1797419627049.jpg',
    imageAlt: 'Fresh green herb seedling growing in dark organic soil in a stoneware bowl',
  },
  {
    id: 'animal-care',
    name: 'Animal Care',
    image: '/src/assets/images/prod_organic_millets_grain_1797413988377.jpg',
    imageAlt: 'Natural mineral and grain nutrition supplement for livestock and pets',
  },
  {
    id: 'kitchen-care',
    name: 'Kitchen Care',
    image: '/src/assets/images/prod_cold_pressed_oils_1797413988757.jpg',
    imageAlt: 'Cold-pressed culinary oils, forest honey, and pure spices for daily cooking',
  },
  {
    id: 'baby-care',
    name: 'Baby Care',
    image: '/src/assets/images/apothecary_baby_care_1797419630492.jpg',
    imageAlt: 'Organic cotton gauze wrap, gentle baby massage oil, and chamomile buds',
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle Products',
    image: '/src/assets/images/apothecary_lifestyle_1797419639784.jpg',
    imageAlt: 'Woven organic jute tote bag, matte forest flask, and brass wellness tumbler',
  },
];

const CATEGORY_LABELS: Record<Exclude<CategoryId, 'all'>, string> = {
  wellness: 'Health & Wellness',
  'personal-care': 'Personal Care',
  'home-care': 'Home Care',
  'agro-care': 'Agro Care',
  'animal-care': 'Animal Care',
  'kitchen-care': 'Kitchen Care',
  'baby-care': 'Baby Care',
  lifestyle: 'Lifestyle Products',
  'promotional-tools': 'Business Promotional Tools',
};

const CATEGORY_IMAGES: Record<Exclude<CategoryId, 'all'>, { src: string; alt: string }> = {
  wellness: {
    src: '/src/assets/images/apothecary_herbal_wellness_1797419627918.jpg',
    alt: 'Saarvasri Herbs Ayurvedic & Wellness formulation with natural herbs',
  },
  'personal-care': {
    src: '/src/assets/images/apothecary_personal_care_1797419629337.jpg',
    alt: 'Saarvasri Herbs botanical personal care formulation',
  },
  'home-care': {
    src: '/src/assets/images/apothecary_home_care_1797419628426.jpg',
    alt: 'Spangle eco-friendly home care cleaning solution',
  },
  'agro-care': {
    src: '/src/assets/images/apothecary_agro_care_1797419627049.jpg',
    alt: 'Saarva botanical agro care soil and crop nutrition',
  },
  'animal-care': {
    src: '/src/assets/images/prod_organic_millets_grain_1797413988377.jpg',
    alt: 'Calsri veterinary and animal nutrition formula',
  },
  'kitchen-care': {
    src: '/src/assets/images/prod_cold_pressed_oils_1797413988757.jpg',
    alt: 'Saarvasri natural kitchen spices, tea, honey, and cooking oil',
  },
  'baby-care': {
    src: '/src/assets/images/apothecary_baby_care_1797419630492.jpg',
    alt: 'Gentle baby care bath, oil, and skincare formulation',
  },
  lifestyle: {
    src: '/src/assets/images/apothecary_lifestyle_1797419639784.jpg',
    alt: 'SHPL lifestyle accessory and wellness hardware',
  },
  'promotional-tools': {
    src: '/src/assets/images/apothecary_lifestyle_1797419639784.jpg',
    alt: 'SHPL business promotional literature and store bags',
  },
};

type RawShplRow = [
  slNo: number,
  sku: string,
  name: string,
  categoryId: Exclude<CategoryId, 'all'>,
  subCategory: string,
  packSize: string,
  offer: OfferType,
  rate: number,
  bv: number,
];

const SHPL_ROWS: RawShplRow[] = [
  // HEALTH & WELLNESS - CAPSULES (Page 1)
  [1, 'SKURP-N265', 'Astha Care Capsule', 'wellness', 'Capsules', '30 Capsule', '1+1', 328, 140],
  [2, 'SKURP-N216', 'BLD Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [3, 'SKURP-N162', 'Complete-O Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [4, 'SKURP-N196', 'Diabo Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [5, 'SKURP-N238', 'Fatolin Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [6, 'SKURP-N185', 'HRT Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [7, 'SKURP-N197', 'KDN Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [8, 'SKURP-N195', 'Livam Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [9, 'SKURP-N198', 'Musli Plus Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [10, 'SKURP-N163', 'Memo Plus Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [11, 'SKURP-N664', 'Prosto Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [12, 'SKURP-N170', 'Pilo Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [13, 'SKURP-N155', 'She Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [14, 'SKURP-N168', 'Stress Reliever Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [15, 'SKURP-N169', 'Thyro Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 311, 140],
  [16, 'SKURP-N223', 'Wheatgrass Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [17, 'SKURP-N182', 'Womy - Care Capsules', 'wellness', 'Capsules', '30 Capsules', '1+1', 328, 140],
  [18, 'SKURP-N304', 'Aloevera Capsule', 'wellness', 'Capsules', '90 Capsules', '1+1', 609, 325],
  [19, 'SKURP-N300', 'Ganoderma Capsules', 'wellness', 'Capsules', '90 Capsules', '1+1', 578, 260],
  [20, 'SKURP-N303', 'Moringa Capsules', 'wellness', 'Capsules', '90 Capsules', '1+1', 609, 325],
  [21, 'SKURP-N302', 'Noni Capsules', 'wellness', 'Capsules', '90 Capsules', '1+1', 609, 325],
  [22, 'SKURP-N301', 'Spirulina Capsules', 'wellness', 'Capsules', '90 Capsules', '1+1', 578, 260],

  // HEALTH & WELLNESS - SOFTGELS (Page 1)
  [23, 'SKURP-1156', 'Flax Seed Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 600, 240],
  [24, 'SKURP-N632', 'Garlic Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 534, 240],
  [25, 'SKURP-1167', 'Melatonin Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 850, 340],
  [26, 'SKURP-1149', 'Eye Support Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 850, 425],
  [27, 'SKURP-1154', 'Krill Oil Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 1000, 400],
  [28, 'SKURP-1162', 'Fish oil Omega-3 Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 1500, 750],
  [29, 'SKURP-1145', 'Coenzyme Q-10 Softgel', 'wellness', 'Softgels', '60 Softgels', '1+1', 1650, 660],

  // HEALTH & WELLNESS - GUMMIES (Page 1)
  [30, 'SKURP-1139', 'Kids Multivitamin Gummies', 'wellness', 'Gummies', '30 Gummies', '1+1', 750, 300],
  [31, 'SKURP-1138', 'Biotin Gummies', 'wellness', 'Gummies', '30 Gummies', '1+1', 750, 300],

  // HEALTH & WELLNESS - TABLETS (Pages 1-2)
  [32, 'SKURP-N050', 'Activ Duo Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [33, 'SKURP-N061', 'Cow Cholostrum Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [34, 'SKURP-N410', 'Neem-Tulsi Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [35, 'SKURP-N032', 'Sarcal Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [36, 'SKURP-N020', 'Saarvavit-H Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [37, 'SKURP-N060', 'Tox Plus Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [38, 'SKURP-N062', 'Uri-AC Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [39, 'SKURP-N108', 'Weight Gain Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 178, 80],
  [40, 'SKURP-1152', 'Bone Active', 'wellness', 'Tablets', '100 Tablets', '1+1', 600, 240],
  [41, 'SKURP-1151', 'Well Digestive Tablets', 'wellness', 'Tablets', '90 Tablets', '1+1', 650, 325],
  [42, 'SKURP-1158', 'Calcium & D3 Chewable Tablets', 'wellness', 'Tablets', '100 Tablets', '1+1', 650, 260],
  [43, 'SKURP-1115', 'Active Moringa Effervescent Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 550, 220],
  [44, 'SKURP-N139', 'Apple Cider Vinegar', 'wellness', 'Tablets', '90 Tablets', '1+1', 1250, 625],
  [45, 'SKURP-N502', 'Healthy Sliming', 'wellness', 'Tablets', '90 Tablets', '1+1', 1250, 625],
  [46, 'SKURP-N476', 'Insta Power', 'wellness', 'Tablets', '90 Tablets', '1+1', 1250, 625],
  [47, 'SKURP-1099', 'Life Plus', 'wellness', 'Tablets', '90 Tablets', '1+1', 1250, 625],
  [48, 'SKURP-1116', 'Active Glutathione Effervescent Tablets', 'wellness', 'Tablets', '15 Tablets', '1+1', 1499, 750],
  [49, 'SKURP-N175', 'Curcumin Super Advance Tablets', 'wellness', 'Tablets', '60 Tablets', '1+1', 1875, 1000],

  // HEALTH & WELLNESS - TRADITIONAL AYURVEDA HERBS (Page 2)
  [50, 'SKURP-0509', 'Amla Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [51, 'SKURP-0456', 'Ashwagandha Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [52, 'SKURP-0531', 'Brahmi Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [53, 'SKURP-0533', 'Ginseng Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [54, 'SKURP-0535', 'Jamun Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [55, 'SKURP-0537', 'Karela Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [56, 'SKURP-0474', 'Neem Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [57, 'SKURP-0534', 'Punarnava Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [58, 'SKURP-0536', 'Shatavari Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [59, 'SKURP-0438', 'Shallaki Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [60, 'SKURP-0439', 'Shilajit Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [61, 'SKURP-0514', 'Tulsi Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [62, 'SKURP-0513', 'Triphala Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],
  [63, 'SKURP-0532', 'Yastimadhu Tablet', 'wellness', 'Traditional Ayurveda Herbs', '60 Tablets', '1+1', 350, 140],

  // HEALTH & WELLNESS - WELLNESS JUICES (Page 2)
  [64, 'SKURP-N324', 'Amla Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [65, 'SKURP-1153', 'Diab-O Care Concentrated Drink', 'wellness', 'Wellness Juices', '650mL', '1+1', 749, 300],
  [66, 'SKURP-1208', 'Giloy Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 749, 300],
  [67, 'SKURP-N267', 'Noni Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [68, 'SKURP-N356', 'Super Kids -Energy Drink', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [69, 'SKURP-N454', 'Triphala Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [70, 'SKURP-N329', 'Wheat Grass Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [71, 'SKURP-N436', 'Well Digest Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 609, 260],
  [72, 'SKURP-N257', 'Slim Care Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 703, 300],
  [73, 'SKURP-N619', 'Saarvalaki Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 703, 300],
  [74, 'SKURP-1142', 'Herfit Concentrated Drink', 'wellness', 'Wellness Juices', '650mL', '1+1', 749, 300],
  [75, 'SKURP-1225', '16 Berries Miracle Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 750, 300],
  [76, 'SKURP-1161', 'Red Aloevera', 'wellness', 'Wellness Juices', '1L', '1+1', 799, 320],
  [77, 'SKURP-N550', 'Sea Buckthorn Juice', 'wellness', 'Wellness Juices', '650mL', '1+1', 797, 340],
  [78, 'SKURP-N248', 'Saarva Boost', 'wellness', 'Wellness Juices', '1L', '1+1', 1406, 750],
  [79, 'SKURP-1107', 'Tox Flush Juice', 'wellness', 'Wellness Juices', '1L', '1+1', 2150, 1075],
  [80, 'SKURP-1159', 'S-Pulse Advance', 'wellness', 'Wellness Juices', '1L', '1+1', 2500, 1500],
  [81, 'SKURP-1160', 'Sea Bukthorn with Curcumin Juice', 'wellness', 'Wellness Juices', '1 L', '1+1', 2500, 1500],
  [82, 'SKURP-N626', 'Chlorophyll Juice', 'wellness', 'Wellness Juices', '750mL', '1+1', 2344, 1250],

  // HEALTH & WELLNESS - HERBAL SYRUPS (Page 2)
  [83, 'SKURP-N508', 'Liv-Zyme Syrup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 100],
  [84, 'SKURP-N064', 'Sribion Syrup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 178, 80],
  [85, 'SKURP-N569', 'Saarvazyme', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 100],
  [86, 'SKURP-N056', 'Stone Clear', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 80],
  [87, 'SKURP-N505', 'Saarvavita Syrup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 178, 80],
  [88, 'SKURP-N577', 'Honey Ras Cough Surup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 100],
  [89, 'SKURP-N068', 'Tulsi Cough Care Kesorex Syrup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 100],
  [90, 'SKURP-N083', 'Womycare-F Syrup', 'wellness', 'Herbal Syrups', '200mL', '1+1', 188, 80],

  // HEALTH & WELLNESS - DETOX (Page 3)
  [91, 'SKURP-1185', 'Foot Patch', 'wellness', 'Detox', '5 pair', '1+1', 850, 340],

  // HEALTH & WELLNESS - WELLNESS DROPS (Page 3)
  [92, 'SKURP-1182', 'Ear Care Drop', 'wellness', 'Wellness Drops', '10mL', '1+1', 75, 15],
  [93, 'SKURP-1181', 'Eye Care Drop', 'wellness', 'Wellness Drops', '10mL', '1+1', 75, 15],
  [94, 'SKURP-N564', 'Panch Tulsi Gold Drops', 'wellness', 'Wellness Drops', '10mL', '1+1', 70, 30],
  [95, 'SKURP-1226', 'Panch Tulsi Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 250, 100],
  [96, 'SKURP-N283', 'Mouth Protect Spray', 'wellness', 'Wellness Drops', '50mL', '1+1', 328, 140],
  [97, 'SKURP-N035', 'Tulsi Curcumin Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 328, 140],
  [99, 'SKURP-N008', 'Acidity Care Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 469, 200],
  [100, 'SKURP-N427', 'Anti-Addiction Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 469, 200],
  [101, 'SKURP-N421', 'Asthma Care Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 469, 200],
  [102, 'SKURP-1224', 'Piles Care Drops', 'wellness', 'Wellness Drops', '30mL', '1+1', 500, 200],
  [103, 'SKURP-1111', 'CMD Plus', 'wellness', 'Wellness Drops', '60mL', '1+1', 750, 375],
  [104, 'SKURP-N384', 'Vitamin D3 Drops', 'wellness', 'Wellness Drops', '50mL', '1+1', 534, 240],
  [105, 'SKURP-N501', 'Nine Power', 'wellness', 'Wellness Drops', '30mL', '1+1', 938, 600],

  // HEALTH & WELLNESS - HEALTH OILS & BALMS (Page 3)
  [106, 'SKURP-1196', 'Saarvasri Pain Balm', 'wellness', 'Health Oils & Balms', '20g', '1+1', 85, 15],
  [107, 'SKURP-1219', 'Antiseptic Cream', 'wellness', 'Health Oils & Balms', '30g', '1+1', 165, 66],
  [108, 'SKURP-1195', 'Ringfee Ointment', 'wellness', 'Health Oils & Balms', '25g', '1+1', 165, 66],
  [109, 'SKURP-N698', 'Muscle & Joint Gel', 'wellness', 'Health Oils & Balms', '30g', '1+1', 155, 66],
  [110, 'SKURP-N605', 'Pilo Care Ointment', 'wellness', 'Health Oils & Balms', '30g', '1+1', 234, 100],
  [111, 'SKURP-N344', '2x Pain Relief Roll On', 'wellness', 'Health Oils & Balms', '75mL', '1+1', 328, 140],
  [112, 'SKURP-N038', 'Happy Feeling Oil', 'wellness', 'Health Oils & Balms', '30mL', '1+1', 328, 120],
  [113, 'SKURP-N515', 'Happy Enjoy Oil', 'wellness', 'Health Oils & Balms', '30mL', '1+1', 328, 120],
  [114, 'SKURP-N668', 'Pain Go Oil', 'wellness', 'Health Oils & Balms', '170mL', '1+1', 374, 160],

  // HEALTH & WELLNESS - HERBAL TEA (Page 3)
  [115, 'SKURP-N003', 'Anti Diabetic Tea', 'wellness', 'Herbal Tea', '250 g', '1+1', 563, 240],
  [116, 'SKURP-0016', 'Green Tea Tablets', 'wellness', 'Herbal Tea', '60 Tablets', '1+1', 600, 240],
  [117, 'SKURP-0591', 'Saarvafresh Slim Tea', 'wellness', 'Herbal Tea', '200 g', '1+1', 1250, 625],

  // HEALTH & WELLNESS - WELLNESS POWDER (Pages 3-4)
  [118, 'SKURP-N706', 'Happy Morning', 'wellness', 'Wellness Powder', '125g', '1+1', 234, 100],
  [119, 'SKURP-N506', 'Women Care Protein Powder', 'wellness', 'Wellness Powder', '200g', '1+1', 489, 220],
  [120, 'SKURP-N460', 'Whey Protein Powder', 'wellness', 'Wellness Powder', '200g', '1+1', 489, 220],
  [121, 'SKURP-1204', 'Saarva Fresh Energy Drink Mix', 'wellness', 'Wellness Powder', '50g', '1+1', 650, 260],
  [122, 'SKURP-N459', 'Plant Protein Powder', 'wellness', 'Wellness Powder', '200g', '1+1', 712, 320],
  [123, 'SKURP-1168', 'Kids Care Protein Powder', 'wellness', 'Wellness Powder', '200g', '1+1', 550, 220],
  [124, 'SKURP-1140', 'Collagen Glow Powder Pineapple', 'wellness', 'Wellness Powder', '200g', '1+1', 875, 350],
  [125, 'SKURP-N675', 'Collagen Glow Powder Orange', 'wellness', 'Wellness Powder', '200g', '1+1', 875, 350],
  [126, 'SKURP-1095', 'Probiotic Powder', 'wellness', 'Wellness Powder', '60g', '1+1', 999, 500],
  [127, 'SKURP-1155', 'Kids Care Protein Powder', 'wellness', 'Wellness Powder', '500g', '1+1', 1250, 500],
  [128, 'SKURP-1223', 'Women Care Protein Powder', 'wellness', 'Wellness Powder', '500g', '1+1', 1250, 500],
  [129, 'SKURP-1202', 'Whey Protein Powder', 'wellness', 'Wellness Powder', '500g', '1+1', 1250, 500],
  [130, 'SKURP-N554', 'Saarvafit Nutritional Shake Mix- Chocolate', 'wellness', 'Wellness Powder', '500g', '1+1', 1468, 660],
  [131, 'SKURP-N553', 'Saarvafit Nutritional Shake Mix- Vanila', 'wellness', 'Wellness Powder', '500g', '1+1', 1468, 660],
  [132, 'SKURP-N552', 'Saarvafit Nutritional Shake Mix- Kulfi', 'wellness', 'Wellness Powder', '500g', '1+1', 1468, 660],
  [133, 'SKURP-N606', 'Saarvafit Nutritional Shake Mix- Mango', 'wellness', 'Wellness Powder', '500g', '1+1', 1468, 660],
  [134, 'SKURP-1090', 'Beet Root Powder', 'wellness', 'Wellness Powder', '200g', '1+1', 1499, 600],
  [135, 'SKURP-1082', 'Saarvafit Fiber powder', 'wellness', 'Wellness Powder', '200g', '1+1', 1650, 825],
  [136, 'SKURP-1183', 'Apple Stem', 'wellness', 'Wellness Powder', '2.5 g x 30 Sachets', '1+1', 2499, 1250],
  [137, 'SKURP-1094', 'Nitetime LRG9 Powder', 'wellness', 'Wellness Powder', '250g', '1+1', 2500, 1250],

  // HEALTH & WELLNESS - WELLNESS CANDY (Page 4)
  [138, 'SKURP-N585', 'Anar Dana', 'wellness', 'Wellness Candy', '150g', 'Single', 68, 18],
  [139, 'SKURP-N593', 'Imly Candy', 'wellness', 'Wellness Candy', '200g', 'Single', 113, 30],
  [140, 'SKURP-0578', 'Amla Candy', 'wellness', 'Wellness Candy', '250g', 'Single', 140, 35],

  // PERSONAL CARE - HAIR CARE (Page 4)
  [141, 'SKURP-N551', 'Saarvasri Hair Kit', 'personal-care', 'Hair Care', '400mL', '1+1', 1913, 860],
  [142, 'SKURP-1228', 'Amla & Coconut Hair Oil', 'personal-care', 'Hair Care', '200mL', '1+1', 350, 112],
  [143, 'SKURP-1207', 'Aloepecs Oil', 'personal-care', 'Hair Care', '100mL', '1+1', 399, 120],
  [144, 'SKURP-N306', 'Natural Hair Oil', 'personal-care', 'Hair Care', '200mL', '1+1', 311, 140],
  [145, 'SKURP-1184', 'Cool Cool Hair Oil', 'personal-care', 'Hair Care', '200mL', '1+1', 350, 100],
  [146, 'SKURP-N154', '9 in 1 Hair Therapy Oil', 'personal-care', 'Hair Care', '200mL', '1+1', 445, 200],
  [147, 'SKURP-N171', 'Red Onion Black Seed Hair Oil', 'personal-care', 'Hair Care', '200mL', '1+1', 578, 260],
  [148, 'SKURP-N611', 'Saarvasri Shampoo', 'personal-care', 'Hair Care', '12X10mL', 'Single', 52, 14],
  [149, 'SKURP-0184', 'Noni Black Hair Magic Shampoo', 'personal-care', 'Hair Care', '30mL', '1+1', 100, 20],
  [150, 'SKURP-1197', 'Green Apple Shampoo', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [151, 'SKURP-1165', 'Ginger Shampoo', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [152, 'SKURP-1166', 'Neem & Aloevera Shampoo', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [153, 'SKURP-1157', 'Noni Black Shampoo', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [154, 'SKURP-1220', 'Saarvasri Ultra Silky Strong Shampoo', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [155, 'SKURP-1201', 'Rice Water & Keratin Conditioning Shampoo', 'personal-care', 'Hair Care', '250mL', '1+1', 750, 300],
  [156, 'SKURP-0078', 'Hair Conditioner', 'personal-care', 'Hair Care', '200mL', '1+1', 300, 120],
  [157, 'SKURP-1117', 'Argan Oil Hair Serum', 'personal-care', 'Hair Care', '50mL', '1+1', 499, 200],
  [158, 'SKURP-1110', 'Hair Gel (Extra Hold)', 'personal-care', 'Hair Care', '50mL', '1+1', 300, 120],
  [159, 'SKURP-0217', 'Hair Treatment Mask', 'personal-care', 'Hair Care', '500mL', '1+1', 800, 320],

  // PERSONAL CARE - SKIN CARE (Pages 4-5)
  [160, 'SKURP-1150', 'Aloe Neem Tulsi Bathing Soap', 'personal-care', 'Skin Care', '75g', 'Single', 28, 5],
  [161, 'SKURP-1199', 'Aloe Neem Bathing Soap', 'personal-care', 'Skin Care', '100 g', 'Single', 40, 6],
  [162, 'SKURP-1170', 'Beauty Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 40, 6],
  [163, 'SKURP-1200', 'Chandan Haldi Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 40, 6],
  [164, 'SKURP-1171', 'Neem Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 40, 6],
  [165, 'SKURP-1169', 'Papaya Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 40, 6],
  [166, 'SKURP-1216', 'Transparent Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 48, 12],
  [167, 'SKURP-N529', 'Charcoal Bathing Soap', 'personal-care', 'Skin Care', '100g', 'Single', 43, 12],
  [168, 'SKURP-1227', 'SHPL Petroleum Jelly', 'personal-care', 'Skin Care', '100g', 'Single', 160, 64],
  [169, 'SKURP-1205', 'Lip Balm Strawberry', 'personal-care', 'Skin Care', '5g', '1+1', 199, 80],
  [170, 'SKURP-1129', 'Rose Beauty Body Talc', 'personal-care', 'Skin Care', '100g', '1+1', 165, 50],
  [171, 'SKURP-1136', 'Cool Cool Body Talc', 'personal-care', 'Skin Care', '100g', '1+1', 165, 50],
  [172, 'SKURP-0086', 'Premium Neem Solution', 'personal-care', 'Skin Care', '100mL', '1+1', 210, 84],
  [173, 'SKURP-0084', 'Premium Orange Solution', 'personal-care', 'Skin Care', '100mL', '1+1', 210, 84],
  [174, 'SKURP-0085', 'Premium Rose Solution', 'personal-care', 'Skin Care', '100 mL', '1+1', 210, 84],
  [175, 'SKURP-1198', 'Neem Face Wash', 'personal-care', 'Skin Care', '100 mL', '1+1', 250, 100],
  [176, 'SKURP-0625', 'Ubtan Face Wash', 'personal-care', 'Skin Care', '100mL', '1+1', 250, 100],
  [177, 'SKURP-0704', 'Vitamin C Face Wash', 'personal-care', 'Skin Care', '100mL', '1+1', 250, 100],
  [178, 'SKURP-0703', 'Papaya Face Wash', 'personal-care', 'Skin Care', '100mL', '1+1', 250, 100],
  [179, 'SKURP-0077', 'Deep Cleansing Milk', 'personal-care', 'Skin Care', '200mL', '1+1', 250, 100],
  [180, 'SKURP-0692', 'Fairness Cream', 'personal-care', 'Skin Care', '50 g', '1+1', 250, 100],
  [181, 'SKURP-0113', 'Aloevera Gel', 'personal-care', 'Skin Care', '100mL', '1+1', 270, 108],
  [182, 'SKURP-0699', 'Foot Cream', 'personal-care', 'Skin Care', '50g', '1+1', 299, 120],
  [183, 'SKURP-0701', 'Charcoal Face Wash', 'personal-care', 'Skin Care', '100mL', '1+1', 300, 120],
  [184, 'SKURP-0705', 'Gold Face Wash', 'personal-care', 'Skin Care', '100 mL', '1+1', 300, 120],
  [185, 'SKURP-0103', 'Papaya Face Pack', 'personal-care', 'Skin Care', '100mL', '1+1', 300, 120],
  [186, 'SKURP-1120', 'Papaya Face Pack', 'personal-care', 'Skin Care', '500mL', '1+1', 499, 120],
  [187, 'SKURP-1214', 'Aloe Neem Face Wash', 'personal-care', 'Skin Care', '100mL', 'Single', 120, 48],
  [188, 'SKURP-1217', 'Breast Massage Cream', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [189, 'SKURP-1218', 'Anti Cellulite Gel', 'personal-care', 'Skin Care', '50g', '1+1', 500, 200],
  [190, 'SKURP-1133', 'Fruit Scrub (With Apricot)', 'personal-care', 'Skin Care', '100g', '1+1', 300, 120],
  [191, 'SKURP-1108', 'Olive Body Oil', 'personal-care', 'Skin Care', '200mL', '1+1', 300, 60],
  [192, 'SKURP-1119', 'Anti Acne & Anti Pimple Cream', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [193, 'SKURP-N212', 'Aloevera Moisturising Cream', 'personal-care', 'Skin Care', '100g', '1+1', 328, 140],
  [194, 'SKURP-1130', 'Anti Ageing cream with Almond & Rose', 'personal-care', 'Skin Care', '50 g', '1+1', 350, 140],
  [195, 'SKURP-1121', 'BB All in One Fairness Cream', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [196, 'SKURP-0104', 'Charcoal Face Mask', 'personal-care', 'Skin Care', '100g', '1+1', 350, 140],
  [197, 'SKURP-1132', 'Melasma Cream with Papaya & Sandal', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [198, 'SKURP-1125', 'Night Cream (Avocado & Wheat)', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [199, 'SKURP-1222', 'S-Moist Moisturising Lotion', 'personal-care', 'Skin Care', '200g', '1+1', 350, 140],
  [200, 'SKURP-0691', 'Papaya Sunscreen SPF-30', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [201, 'SKURP-1123', 'Under Eye Cream', 'personal-care', 'Skin Care', '50g', '1+1', 350, 140],
  [202, 'SKURP-1124', 'Day Defence Cream SPF 20', 'personal-care', 'Skin Care', '50 g', '1+1', 350, 140],
  [203, 'SKURP-0518', 'Aloevera & Vitamin E Hydrating Cream', 'personal-care', 'Skin Care', '100g', '1+1', 375, 150],
  [204, 'SKURP-0322', 'Vitamin-E Moisturizing Lotion', 'personal-care', 'Skin Care', '350mL', '1+1', 399, 128],
  [205, 'SKURP-0690', 'Aloe vera Sunscreen Gel SPF 50', 'personal-care', 'Skin Care', '50g', '1+1', 399, 160],
  [206, 'SKURP-N560', 'Aqua Fresh Shower Gel', 'personal-care', 'Skin Care', '300mL', '1+1', 400, 180],
  [207, 'SKURP-0561', 'Ubtan Shower Gel', 'personal-care', 'Skin Care', '300mL', '1+1', 450, 180],
  [208, 'SKURP-1096', 'Foot Soak Salt (Rose)', 'personal-care', 'Skin Care', '200g', '1+1', 650, 260],
  [209, 'SKURP-1097', 'Foot Soak Salt (Lemon)', 'personal-care', 'Skin Care', '200g', '1+1', 650, 260],
  [210, 'SKURP-1122', 'Vitamin C Face Serum', 'personal-care', 'Skin Care', '30 mL', '1+1', 750, 300],
  [211, 'SKURP-0254', '24 Carat Gold Burst Facial Spa', 'personal-care', 'Skin Care', '7X5+20mL', '1+1', 1500, 400],
  [212, 'SKURP-0255', 'Anti Ageing Fruit Facial Spa', 'personal-care', 'Skin Care', '7X5+20mL', '1+1', 1500, 400],
  [213, 'SKURP-0235', 'Glow Diamond Facial Spa', 'personal-care', 'Skin Care', '7X5+20mL', '1+1', 1500, 400],
  [214, 'SKURP-0252', 'Charcoal Facial Kit', 'personal-care', 'Skin Care', '7X5+20mL', '1+1', 1500, 400],
  [215, 'SKURP-1146', 'Boost Bleach gluta Shine', 'personal-care', 'Skin Care', '220 g', '1+1', 1499, 600],
  [216, 'SKURP-1212', 'Lamore Moisturising Lotion Spf 30', 'personal-care', 'Skin Care', '200 mL', '1+1', 850, 680],

  // PERSONAL CARE - ESSENTIAL OIL (Page 5)
  [217, 'SKURP-0665', 'Tea Tree Essential Oil', 'personal-care', 'Essential Oil', '15mL', '1+1', 499, 200],
  [218, 'SKURP-0683', 'Rosemary Essential Oil', 'personal-care', 'Essential Oil', '15mL', '1+1', 499, 200],
  [219, 'SKURP-0688', 'Ascorbic Acid Glutathione Face Serum', 'personal-care', 'Essential Oil', '30mL', '1+1', 950, 400],
  [220, 'SKURP-0689', 'Niacinamide & Hyaluronic Acid Face Serum', 'personal-care', 'Essential Oil', '30mL', '1+1', 950, 400],

  // PERSONAL CARE - WOW ME (Page 5)
  [221, 'SKURP-N538', 'WOW Me Shampoo with Conditioner', 'personal-care', 'Wow Me', '6mL X 12 sachet', 'Single', 43, 12],
  [222, 'SKURP-0545', 'Liquid Sindoor Red', 'personal-care', 'Wow Me', '7mL', '1+1', 125, 63],
  [223, 'SKURP-0546', 'Liquid Sindoor Maroon', 'personal-care', 'Wow Me', '7mL', '1+1', 125, 63],
  [224, 'SKURP-1091', 'Color Protection Shampoo', 'personal-care', 'Wow Me', '250mL', '1+1', 445, 200],
  [225, 'SKURP-0540', 'Hair Colour Cream Burgundy', 'personal-care', 'Wow Me', '100g', '1+1', 499, 200],
  [226, 'SKURP-1221', 'Hair Colour Cream Black', 'personal-care', 'Wow Me', '100g', '1+1', 549, 220],

  // PERSONAL CARE - BODY SPRAY (Page 5)
  [227, 'SKURP-0374', 'True Me Pocket Perfume Men', 'personal-care', 'Body Spray', '20mL', '1+1', 100, 10],
  [228, 'SKURP-0375', 'True Me Pocket Perfume Women', 'personal-care', 'Body Spray', '20 mL', '1+1', 100, 10],
  [229, 'SKURP-1113', 'True Me For Women', 'personal-care', 'Body Spray', '135mL', '1+1', 350, 70],
  [230, 'SKURP-1112', 'True Me For Men', 'personal-care', 'Body Spray', '135mL', '1+1', 350, 70],
  [231, 'SKURP-0363', 'Invisible Deodrant Roll On', 'personal-care', 'Body Spray', '50mL', '1+1', 350, 100],

  // PERSONAL CARE - ORAL CARE (Page 5)
  [232, 'SKURP-1164', 'Neem Tulsi Herbal Toothpaste', 'personal-care', 'Oral Care', '100g', '1+1', 119, 35],
  [233, 'SKURP-1163', 'Saarvasri Herbal Toothpaste', 'personal-care', 'Oral Care', '100g', '1+1', 119, 35],
  [234, 'SKURP-1084', 'Charcoal Gel Toothpaste', 'personal-care', 'Oral Care', '120g', '1+1', 175, 70],
  [235, 'SKURP-1180', 'Gano Toothpaste', 'personal-care', 'Oral Care', '100g', '1+1', 150, 60],
  [236, 'SKURP-1148', 'Charcoal Twin Tooth Brush', 'personal-care', 'Oral Care', '2pcs', '1+1', 175, 70],

  // PERSONAL CARE - PERSONAL HYGIENE (Page 5)
  [237, 'SKURP-0586', 'Orange Hand Wash', 'personal-care', 'Personal Hygiene', '250mL', 'Single', 100, 25],
  [238, 'SKURP-0587', 'Lemon Hand Wash', 'personal-care', 'Personal Hygiene', '250mL', 'Single', 100, 25],
  [239, 'SKURP-0588', 'Pure Blue Hand Wash', 'personal-care', 'Personal Hygiene', '250mL', 'Single', 100, 25],
  [240, 'SKURP-0193', 'Mosquito Repellent body roll on', 'personal-care', 'Personal Hygiene', '40mL', '1+1', 150, 50],
  [241, 'SKURP-0642', 'Lady Fresh Sanitary Pad Day', 'personal-care', 'Personal Hygiene', '8pcs', '1+1', 200, 80],
  [242, 'SKURP-0643', 'Lady Fresh Sanitary Pad Night', 'personal-care', 'Personal Hygiene', '8pcs', '1+1', 200, 80],
  [243, 'SKURP-0644', 'Stay Long Sanitary Pad Day & Night', 'personal-care', 'Personal Hygiene', '4+4pcs', '1+1', 200, 80],
  [244, 'SKURP-1109', 'Cream Hair Remover', 'personal-care', 'Personal Hygiene', '50g', '1+1', 250, 80],
  [245, 'SKURP-0621', 'Mosquito Repellent Spray', 'personal-care', 'Personal Hygiene', '100mL', '1+1', 299, 100],
  [246, 'SKURP-1137', 'Shaving Gel', 'personal-care', 'Personal Hygiene', '100mL', '1+1', 250, 100],
  [247, 'SKURP-0178', 'Vaginal Wash', 'personal-care', 'Personal Hygiene', '100mL', '1+1', 300, 120],

  // HOME CARE (Page 6)
  [248, 'SKURP-1172', 'Spangle Dish Wash Tub', 'home-care', 'Home Care', '700 mL', 'Single', 75, 5],
  [249, 'SKURP-0352', 'Spangle Dish washing Liquid', 'home-care', 'Home Care', '500 mL', 'Single', 100, 15],
  [250, 'SKURP-0567', 'Spangle Toilet Cleaner', 'home-care', 'Home Care', '500mL', 'Single', 100, 15],
  [251, 'SKURP-0353', 'Spangle Glass Cleaner', 'home-care', 'Home Care', '500mL', 'Single', 100, 15],
  [252, 'SKURP-0366', 'Spangle Floor Cleaner', 'home-care', 'Home Care', '500mL', 'Single', 100, 15],
  [253, 'SKURP-0347', 'Spangle Liquid Detergent', 'home-care', 'Home Care', '1L', 'Single', 200, 30],
  [254, 'SKURP-0580', 'Spangle Detergent Powder', 'home-care', 'Home Care', '1kg', 'Single', 200, 50],
  [255, 'SKURP-0441', 'Spangle Concentrated Floor Cleaner', 'home-care', 'Home Care', '300mL', 'Single', 280, 100],

  // AGRO CARE (Page 6)
  [256, 'SKURP-0027', 'Saarva Sticker', 'agro-care', 'Agro Care', '100mL', '1+1', 300, 84],
  [257, 'SKURP-1190', 'FUN-G', 'agro-care', 'Agro Care', '100g', '1+1', 399, 160],
  [258, 'SKURP-1189', 'Saarva Black Magic', 'agro-care', 'Agro Care', '100g', '1+1', 350, 140],
  [259, 'SKURP-1191', 'Saarva Neem', 'agro-care', 'Agro Care', '500mL', '1+1', 750, 210],
  [260, 'SKURP-1187', 'Saarva Green', 'agro-care', 'Agro Care', '500mL', '1+1', 650, 185],
  [261, 'SKURP-1188', 'Saarva Max', 'agro-care', 'Agro Care', '500 mL', '1+1', 600, 240],
  [262, 'SKURP-1186', 'Saarva Humic Liquid', 'agro-care', 'Agro Care', '500mL', '1+1', 650, 260],
  [263, 'SKURP-1193', 'Jackpot', 'agro-care', 'Agro Care', '50mL', '1+1', 600, 240],
  [264, 'SKURP-0652', 'Liquid Organic Carbon', 'agro-care', 'Agro Care', '500mL', '1+2', 650, 260],
  [265, 'SKURP-0458', 'Saarva Doctarr Gold', 'agro-care', 'Agro Care', '50g', '1+1', 750, 300],
  [266, 'SKURP-0618', 'Saarva Sooper Gold', 'agro-care', 'Agro Care', '100g', '1+1', 750, 300],
  [267, 'SKURP-0650', 'Soil Health Max', 'agro-care', 'Agro Care', '1kg', '1+1', 950, 380],
  [268, 'SKURP-0401', 'Saarva Humas', 'agro-care', 'Agro Care', '2kg 250g', '1+1', 1000, 320],
  [269, 'SKURP-0341', 'Saarva Humic Granules', 'agro-care', 'Agro Care', '5kg', '1+1', 1000, 320],
  [270, 'SKURP-0600', 'Saarva Aqua Gel', 'agro-care', 'Agro Care', '500g', '1+1', 1050, 350],
  [271, 'SKURP-0640', 'pH Balancer Liquid', 'agro-care', 'Agro Care', '500mL', '1+1', 1250, 500],

  // ANIMAL CARE (Page 6)
  [272, 'SKURP-0655', 'Calsri More', 'animal-care', 'Animal Care', '100g', '1+1', 350, 175],
  [273, 'SKURP-0565', 'Calsri', 'animal-care', 'Animal Care', '1L', '1+1', 350, 100],
  [274, 'SKURP-0030', 'Chick Plus', 'animal-care', 'Animal Care', '500mL', '1+1', 750, 300],
  [275, 'SKURP-0466', 'Calsri Veterinary Calcium', 'animal-care', 'Animal Care', '5L', '1+1', 1250, 500],
  [276, 'SKURP-0487', 'Fish Grow', 'animal-care', 'Animal Care', '1kg', '1+1', 1250, 500],
  [277, 'SKURP-0461', 'Milk-O Plus', 'animal-care', 'Animal Care', '1kg', '1+1', 1250, 500],

  // KITCHEN CARE (Page 6)
  [278, 'SKURP-0239', 'Saarvasri Tea (Special)', 'kitchen-care', 'Kitchen Care', '50g', 'Single', 20, 5],
  [279, 'SKURP-1179', 'Dhania Powder', 'kitchen-care', 'Kitchen Care', '100g', 'Single', 40, 8],
  [280, 'SKURP-1176', 'Turmeric Powder', 'kitchen-care', 'Kitchen Care', '100g', 'Single', 48, 10],
  [281, 'SKURP-1175', 'Red Chilli Powder', 'kitchen-care', 'Kitchen Care', '100g', 'Single', 60, 12],
  [282, 'SKURP-1178', 'Jeera Powder', 'kitchen-care', 'Kitchen Care', '100 g', 'Single', 68, 14],
  [283, 'SKURP-1177', 'Garam Masala', 'kitchen-care', 'Kitchen Care', '100 g', 'Single', 76, 16],
  [284, 'SKURP-0417', 'Saarvasri Tea (Special)', 'kitchen-care', 'Kitchen Care', '250 g', 'Single', 100, 25],
  [285, 'SKURP-1210', 'Saarvasri Honey', 'kitchen-care', 'Kitchen Care', '500 mL', 'Single', 400, 120],
  [286, 'SKURP-1192', 'Rice Bran oil', 'kitchen-care', 'Kitchen Care', '2 L', 'Single', 600, 80],
  [287, 'SKURP-1081', 'Zaitoon Pomace Oil', 'kitchen-care', 'Kitchen Care', '250 mL', '1+1', 599, 200],

  // BABY CARE (Page 7)
  [288, 'SKURP-1209', 'Baby Soap', 'baby-care', 'Baby Care', '75g', 'Single', 60, 24],
  [289, 'SKURP-N634', 'Baby Lotion', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [290, 'SKURP-N635', 'Moisturising Baby Cream', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [291, 'SKURP-N636', 'Baby Wash', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [292, 'SKURP-N637', 'Baby Massage Oil', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [293, 'SKURP-N638', 'Baby Shampoo', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [294, 'SKURP-N639', 'Baby Hair Oil', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [295, 'SKURP-N647', 'Baby Powder', 'baby-care', 'Baby Care', '100mL', 'Single', 113, 30],
  [296, 'SKURP-1206', "Dantkid's", 'baby-care', 'Baby Care', '100g', '1+1', 150, 45],

  // LIFESTYLE PRODUCTS (Page 7)
  [297, 'SKURP-0022', 'NECK TIE', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 350, 100],
  [298, 'SKURP-0440', 'Saarvasri Laptop Bag', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 500, 50],
  [299, 'SKURP-0620', 'CAP WITH T-SHIRT', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 500, 100],
  [300, 'SKURP-0179', 'SHPL CUFFLINK, PIN, TIE PIN SET', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 750, 250],
  [301, 'SKURP-0307', 'SAARVASRI SAREE', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 1000, 200],
  [302, 'SKURP-0308', 'SAARVASRI SALWAR KAMEEZ', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 1000, 200],
  [303, 'SKURP-0328', 'AAA+ Mineralising Bottle', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 1500, 500],
  [304, 'SKURP-0623', 'Water Bottle Cover and Orthopedic Heat Belt', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 2250, 1350],
  [305, 'SKURP-0685', 'Bio-Energy Gold Plated Bracelet for Women', 'lifestyle', 'Lifestyle Products', '1pc', '1+1', 3999, 2500],
  [306, 'SKURP-0684', 'Bio-Energy Gold Plated Bracelet for Men', 'lifestyle', 'Lifestyle Products', '1pc', '1+1', 4499, 3000],
  [307, 'SKURP-0624', 'SHPL Couple Wrist Watch', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 5000, 2500],
  [308, 'SKURP-0589', 'SHPL Leather Bag', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 5000, 1500],
  [309, 'SKURP-0358', 'APNA ANDAZ SUITLENTH', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 5000, 3000],
  [310, 'SKURP-0657', 'Gold Plated Couple Bracelet', 'lifestyle', 'Lifestyle Products', '1pc', '1+1', 7499, 4500],
  [311, 'SKURP-0649', 'APNA ANDAZ SUITLENTH', 'lifestyle', 'Lifestyle Products', '2pc', 'Single', 7500, 4500],
  [312, 'SKURP-N597', 'Bio Magnetic Mattress Single(3X6)', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 8438, 4500],
  [313, 'SKURP-0654', 'Hydrogen Generating Bottle', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 15000, 6000],
  [314, 'SKURP-N598', 'Bio Magnetic Mattress Double (6X6)', 'lifestyle', 'Lifestyle Products', '1pc', 'Single', 14063, 7500],
  [315, 'SKURP-N599', 'Bio Magnetic Mattress Single(3X6)', 'lifestyle', 'Lifestyle Products', '2 set', 'Single', 14063, 7500],

  // BUSINESS PROMOTIONAL TOOLS (Page 7)
  [1, 'SKURP-0462', 'SMALL CARRY BAG', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 3, 0],
  [2, 'SKURP-N463', 'MEDIUM CARRY BAG', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 4, 0],
  [3, 'SKURP-N464', 'LARGE CARRY BAG', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 7, 0],
  [4, 'SKURP-N481', 'I LOVE SHPL Badge', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 23, 5],
  [5, 'SKURP-N351', 'SHPL WRITING PAD', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 24, 0],
  [6, 'SKURP-0659', 'FREEDOM BUSINESS PLAN BROCHURE HINDI', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 30, 3],
  [7, 'SKURP-0663', 'FREEDOM BUSINESS PLAN BROCHURE HINDI', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 30, 3],
  [8, 'SKURP-N542', 'SHPL HINDI MINI BROCHURE', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 38, 5],
  [9, 'SKURP-1213', 'SHPL PRODUCTS INFORMATION BOOK', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 120, 0],
  [10, 'SKURP-N544', 'SHPL BENGALI MINI BROCHURE', 'promotional-tools', 'Business Promotional Tools', '1pc', 'Single', 38, 5],
];

function resolveProductImage(
  sku: string,
  categoryId: Exclude<CategoryId, 'all'>
): { src: string; alt: string } {
  if (sku === 'SKURP-1210') {
    return {
      src: '/src/assets/images/prod_raw_forest_honey_1797413986914.jpg',
      alt: 'Glass jar of pure Saarvasri Honey with wooden dipper',
    };
  }
  if (sku === 'SKURP-1192' || sku === 'SKURP-1081') {
    return {
      src: '/src/assets/images/prod_cold_pressed_oils_1797413988757.jpg',
      alt: 'Bottle of natural Saarvasri culinary cooking oil',
    };
  }
  return CATEGORY_IMAGES[categoryId];
}

function buildSlug(sku: string, name: string): string {
  return `${sku}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const FEATURED_SKUS = new Set([
  'SKURP-N216',
  'SKURP-N196',
  'SKURP-N304',
  'SKURP-N302',
  'SKURP-1156',
  'SKURP-1162',
  'SKURP-1210',
  'SKURP-1192',
  'SKURP-0685',
]);

export const PRODUCTS: Product[] = SHPL_ROWS.map(
  ([slNo, sku, name, categoryId, subCategory, packSize, offer, rate, bv]) => {
    const categoryLabel = CATEGORY_LABELS[categoryId];
    const media = resolveProductImage(sku, categoryId);
    const offerLabel = offer === 'Single' ? 'Single Pack' : `${offer} Offer`;

    return {
      id: `shpl-${sku.toLowerCase()}`,
      slNo,
      sku,
      slug: buildSlug(sku, name),
      name,
      categoryId,
      categoryLabel,
      subCategory,
      offer,
      bv,
      featured: FEATURED_SKUS.has(sku),
      origin: 'Saarvasri Herbs Pvt. Ltd.',
      badge: offer === 'Single' ? undefined : `${offer} Offer`,
      shortDescription: `SKU ${sku} · ${subCategory} · ${packSize} · ${offerLabel}${bv > 0 ? ` · ${bv} BV` : ''}.`,
      details: `Official SHPL catalogue product (${sku}) under ${categoryLabel} — ${subCategory}. Supplied fresh through Murari Ayurvedic & Herbs, Saarvasri Herbs Private Limited Authorised Store.`,
      highlights: [
        `SKU Code: ${sku}`,
        `Pack Size: ${packSize} (${offerLabel})`,
        bv > 0 ? `Business Volume: ${bv} BV` : 'Official SHPL Store Supply',
      ],
      image: media.src,
      imageAlt: `${name} — ${media.alt}`,
      inStock: true,
      variants: [
        {
          id: `${sku.toLowerCase()}-default`,
          label: packSize,
          price: rate,
        },
      ],
    };
  }
);

export function getSubCategoriesForCategory(category: CategoryId): string[] {
  const seen = new Set<string>();
  for (const product of PRODUCTS) {
    if (category === 'all' || product.categoryId === category) {
      seen.add(product.subCategory);
    }
  }
  return Array.from(seen);
}

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 60;
export const COD_HANDLING_FEE = 0;
export const PROMO_CODES: Record<string, { code: string; percent: number; maxDiscount: number; label: string }> = {
  ORGANIC10: {
    code: 'ORGANIC10',
    percent: 10,
    maxDiscount: 250,
    label: '10% off (up to ₹250)',
  },
  WELCOME50: {
    code: 'WELCOME50',
    percent: 5,
    maxDiscount: 150,
    label: '5% welcome savings (up to ₹150)',
  },
};
