// Preset locations (no maps API key needed): intern hubs plus the universities interns leave behind.
// Ids and labels are stored on requests, so don't rename existing entries.
export type Place = { id: string; label: string; metro: string; lat: number; lng: number };

export const PLACES: Place[] = [
  // Seattle / Eastside
  { id: "bellevue-downtown", label: "Bellevue – Downtown", metro: "Seattle area", lat: 47.6145, lng: -122.1927 },
  { id: "bellevue-crossroads", label: "Bellevue – Crossroads", metro: "Seattle area", lat: 47.6185, lng: -122.1297 },
  { id: "bellevue-factoria", label: "Bellevue – Factoria", metro: "Seattle area", lat: 47.5779, lng: -122.1690 },
  { id: "redmond-msft", label: "Redmond – Microsoft campus", metro: "Seattle area", lat: 47.6423, lng: -122.1391 },
  { id: "redmond-downtown", label: "Redmond – Downtown", metro: "Seattle area", lat: 47.6740, lng: -122.1215 },
  { id: "redmond-overlake", label: "Redmond – Overlake", metro: "Seattle area", lat: 47.6297, lng: -122.1424 },
  { id: "kirkland", label: "Kirkland", metro: "Seattle area", lat: 47.6769, lng: -122.2060 },
  { id: "bothell", label: "Bothell", metro: "Seattle area", lat: 47.7623, lng: -122.2054 },
  { id: "issaquah", label: "Issaquah", metro: "Seattle area", lat: 47.5301, lng: -122.0326 },
  { id: "sammamish", label: "Sammamish", metro: "Seattle area", lat: 47.6163, lng: -122.0356 },
  { id: "seattle-slu", label: "Seattle – South Lake Union", metro: "Seattle area", lat: 47.6256, lng: -122.3344 },
  { id: "seattle-downtown", label: "Seattle – Downtown", metro: "Seattle area", lat: 47.6062, lng: -122.3321 },
  { id: "seattle-capitol-hill", label: "Seattle – Capitol Hill", metro: "Seattle area", lat: 47.6253, lng: -122.3222 },
  { id: "seattle-udistrict", label: "Seattle – U District", metro: "Seattle area", lat: 47.6615, lng: -122.3138 },
  { id: "seattle-fremont", label: "Seattle – Fremont", metro: "Seattle area", lat: 47.6510, lng: -122.3505 },
  // Bay Area
  { id: "sf-soma", label: "San Francisco – SoMa", metro: "Bay Area", lat: 37.7785, lng: -122.4056 },
  { id: "mountain-view", label: "Mountain View", metro: "Bay Area", lat: 37.3861, lng: -122.0839 },
  { id: "sunnyvale", label: "Sunnyvale", metro: "Bay Area", lat: 37.3688, lng: -122.0363 },
  { id: "menlo-park", label: "Menlo Park", metro: "Bay Area", lat: 37.4530, lng: -122.1817 },
  { id: "san-jose", label: "San Jose – Downtown", metro: "Bay Area", lat: 37.3382, lng: -121.8863 },
  { id: "palo-alto", label: "Palo Alto – Stanford", metro: "Bay Area", lat: 37.4275, lng: -122.1697 },
  { id: "berkeley", label: "Berkeley – UC Berkeley", metro: "Bay Area", lat: 37.8719, lng: -122.2585 },
  { id: "sf-fidi", label: "San Francisco – Financial District", metro: "Bay Area", lat: 37.7946, lng: -122.3999 },
  { id: "santa-clara", label: "Santa Clara", metro: "Bay Area", lat: 37.3541, lng: -121.9552 },
  { id: "cupertino", label: "Cupertino", metro: "Bay Area", lat: 37.3230, lng: -122.0322 },
  { id: "oakland", label: "Oakland – Downtown", metro: "Bay Area", lat: 37.8044, lng: -122.2712 },
  // New York
  { id: "nyc-midtown", label: "New York – Midtown", metro: "New York", lat: 40.7549, lng: -73.9840 },
  { id: "nyc-brooklyn", label: "New York – Downtown Brooklyn", metro: "New York", lat: 40.6928, lng: -73.9903 },
  { id: "jersey-city", label: "Jersey City", metro: "New York", lat: 40.7178, lng: -74.0431 },
  { id: "nyc-fidi", label: "New York – Financial District", metro: "New York", lat: 40.7075, lng: -74.0113 },
  { id: "nyc-nyu", label: "New York – Greenwich Village (NYU)", metro: "New York", lat: 40.7295, lng: -73.9965 },
  { id: "nyc-columbia", label: "New York – Morningside Heights (Columbia)", metro: "New York", lat: 40.8075, lng: -73.9626 },
  { id: "nyc-chelsea", label: "New York – Chelsea", metro: "New York", lat: 40.7465, lng: -74.0014 },
  { id: "hoboken", label: "Hoboken", metro: "New York", lat: 40.7440, lng: -74.0324 },
  // Boston
  { id: "cambridge-kendall", label: "Cambridge – Kendall / MIT", metro: "Boston", lat: 42.3629, lng: -71.0901 },
  { id: "cambridge-harvard", label: "Cambridge – Harvard Square", metro: "Boston", lat: 42.3736, lng: -71.1190 },
  { id: "boston-back-bay", label: "Boston – Back Bay", metro: "Boston", lat: 42.3503, lng: -71.0810 },
  { id: "boston-seaport", label: "Boston – Seaport", metro: "Boston", lat: 42.3519, lng: -71.0446 },
  { id: "boston-fenway", label: "Boston – Fenway / Northeastern", metro: "Boston", lat: 42.3398, lng: -71.0892 },
  { id: "boston-bu", label: "Boston – BU / Allston", metro: "Boston", lat: 42.3505, lng: -71.1054 },
  // Austin & Texas
  { id: "austin-downtown", label: "Austin – Downtown", metro: "Texas", lat: 30.2672, lng: -97.7431 },
  { id: "austin-domain", label: "Austin – The Domain", metro: "Texas", lat: 30.4021, lng: -97.7253 },
  { id: "austin-ut", label: "Austin – UT / West Campus", metro: "Texas", lat: 30.2849, lng: -97.7341 },
  { id: "dallas-uptown", label: "Dallas – Uptown", metro: "Texas", lat: 32.7990, lng: -96.8010 },
  { id: "plano", label: "Plano – Legacy", metro: "Texas", lat: 33.0770, lng: -96.8230 },
  { id: "houston-downtown", label: "Houston – Downtown", metro: "Texas", lat: 29.7604, lng: -95.3698 },
  { id: "houston-rice", label: "Houston – Rice / Museum District", metro: "Texas", lat: 29.7174, lng: -95.4018 },
  { id: "college-station", label: "College Station – Texas A&M", metro: "Texas", lat: 30.6187, lng: -96.3365 },
  // Chicago & Midwest
  { id: "chicago-loop", label: "Chicago – The Loop", metro: "Chicago & Midwest", lat: 41.8786, lng: -87.6251 },
  { id: "chicago-river-north", label: "Chicago – River North / West Loop", metro: "Chicago & Midwest", lat: 41.8858, lng: -87.6440 },
  { id: "evanston", label: "Evanston – Northwestern", metro: "Chicago & Midwest", lat: 42.0565, lng: -87.6753 },
  { id: "chicago-hyde-park", label: "Chicago – Hyde Park (UChicago)", metro: "Chicago & Midwest", lat: 41.7943, lng: -87.5907 },
  { id: "ann-arbor", label: "Ann Arbor – University of Michigan", metro: "Chicago & Midwest", lat: 42.2780, lng: -83.7382 },
  { id: "champaign", label: "Champaign–Urbana – UIUC", metro: "Chicago & Midwest", lat: 40.1020, lng: -88.2272 },
  { id: "west-lafayette", label: "West Lafayette – Purdue", metro: "Chicago & Midwest", lat: 40.4237, lng: -86.9212 },
  { id: "madison", label: "Madison – UW–Madison", metro: "Chicago & Midwest", lat: 43.0766, lng: -89.4125 },
  { id: "minneapolis", label: "Minneapolis – Downtown / UMN", metro: "Chicago & Midwest", lat: 44.9778, lng: -93.2650 },
  { id: "columbus", label: "Columbus – Ohio State", metro: "Chicago & Midwest", lat: 40.0067, lng: -83.0305 },
  // Southern California
  { id: "la-santa-monica", label: "Los Angeles – Santa Monica", metro: "Southern California", lat: 34.0195, lng: -118.4912 },
  { id: "la-westwood", label: "Los Angeles – Westwood (UCLA)", metro: "Southern California", lat: 34.0689, lng: -118.4452 },
  { id: "la-usc", label: "Los Angeles – USC / Downtown", metro: "Southern California", lat: 34.0224, lng: -118.2851 },
  { id: "la-playa-vista", label: "Los Angeles – Playa Vista", metro: "Southern California", lat: 33.9773, lng: -118.4223 },
  { id: "irvine", label: "Irvine – UC Irvine", metro: "Southern California", lat: 33.6405, lng: -117.8443 },
  { id: "san-diego-la-jolla", label: "San Diego – La Jolla (UCSD)", metro: "Southern California", lat: 32.8801, lng: -117.2340 },
  { id: "san-diego-downtown", label: "San Diego – Downtown", metro: "Southern California", lat: 32.7157, lng: -117.1611 },
  // DC & Mid-Atlantic
  { id: "dc-downtown", label: "Washington DC – Downtown", metro: "DC & Mid-Atlantic", lat: 38.9007, lng: -77.0365 },
  { id: "dc-georgetown", label: "Washington DC – Georgetown", metro: "DC & Mid-Atlantic", lat: 38.9076, lng: -77.0723 },
  { id: "arlington", label: "Arlington – Crystal City / National Landing", metro: "DC & Mid-Atlantic", lat: 38.8579, lng: -77.0510 },
  { id: "college-park", label: "College Park – UMD", metro: "DC & Mid-Atlantic", lat: 38.9869, lng: -76.9426 },
  { id: "philly-university-city", label: "Philadelphia – University City (Penn / Drexel)", metro: "DC & Mid-Atlantic", lat: 39.9522, lng: -75.1932 },
  { id: "philly-center-city", label: "Philadelphia – Center City", metro: "DC & Mid-Atlantic", lat: 39.9526, lng: -75.1652 },
  { id: "pittsburgh-oakland", label: "Pittsburgh – Oakland (CMU / Pitt)", metro: "DC & Mid-Atlantic", lat: 40.4433, lng: -79.9436 },
  { id: "charlottesville", label: "Charlottesville – UVA", metro: "DC & Mid-Atlantic", lat: 38.0336, lng: -78.5080 },
  { id: "blacksburg", label: "Blacksburg – Virginia Tech", metro: "DC & Mid-Atlantic", lat: 37.2284, lng: -80.4234 },
  // Northeast college towns
  { id: "ithaca", label: "Ithaca – Cornell", metro: "Northeast", lat: 42.4534, lng: -76.4735 },
  { id: "princeton", label: "Princeton", metro: "Northeast", lat: 40.3431, lng: -74.6551 },
  { id: "new-haven", label: "New Haven – Yale", metro: "Northeast", lat: 41.3163, lng: -72.9223 },
  { id: "providence", label: "Providence – Brown", metro: "Northeast", lat: 41.8268, lng: -71.4025 },
  // Southeast
  { id: "atlanta-midtown", label: "Atlanta – Midtown / Georgia Tech", metro: "Southeast", lat: 33.7756, lng: -84.3963 },
  { id: "raleigh", label: "Raleigh – NC State", metro: "Southeast", lat: 35.7847, lng: -78.6821 },
  { id: "durham", label: "Durham – Duke", metro: "Southeast", lat: 36.0014, lng: -78.9382 },
  { id: "chapel-hill", label: "Chapel Hill – UNC", metro: "Southeast", lat: 35.9049, lng: -79.0469 },
  { id: "gainesville", label: "Gainesville – University of Florida", metro: "Southeast", lat: 29.6436, lng: -82.3549 },
  { id: "miami", label: "Miami – Brickell", metro: "Southeast", lat: 25.7617, lng: -80.1918 },
  // Mountain & Pacific Northwest
  { id: "denver", label: "Denver – Downtown", metro: "Mountain & Northwest", lat: 39.7392, lng: -104.9903 },
  { id: "boulder", label: "Boulder – CU Boulder", metro: "Mountain & Northwest", lat: 40.0076, lng: -105.2659 },
  { id: "salt-lake-city", label: "Salt Lake City / Lehi", metro: "Mountain & Northwest", lat: 40.7608, lng: -111.8910 },
  { id: "tempe", label: "Tempe – ASU", metro: "Mountain & Northwest", lat: 33.4242, lng: -111.9281 },
  { id: "portland", label: "Portland – Downtown", metro: "Mountain & Northwest", lat: 45.5152, lng: -122.6784 },
  { id: "hillsboro", label: "Hillsboro – Intel", metro: "Mountain & Northwest", lat: 45.5229, lng: -122.9898 },
  // Canada
  { id: "waterloo", label: "Waterloo – UWaterloo", metro: "Canada", lat: 43.4723, lng: -80.5449 },
  { id: "toronto", label: "Toronto – Downtown / UofT", metro: "Canada", lat: 43.6629, lng: -79.3957 },
  { id: "vancouver", label: "Vancouver – Downtown", metro: "Canada", lat: 49.2827, lng: -123.1207 },
];

export function findPlace(id: string | null | undefined): Place | undefined {
  return PLACES.find((p) => p.id === id);
}

export function findPlaceByLabel(label: string | null | undefined): Place | undefined {
  return PLACES.find((p) => p.label === label);
}

export const PLACE_TYPES = [
  { value: "room", label: "Private room" },
  { value: "studio", label: "Studio" },
  { value: "1br", label: "1 bedroom" },
  { value: "2br+", label: "2+ bedrooms" },
  { value: "other", label: "Other" },
] as const;
