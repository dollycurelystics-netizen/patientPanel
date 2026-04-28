/**
 * locationData.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralised location data shared between Signup and Navbar.
 * Signup uses INDIAN_CITIES for full city autocomplete.
 * Navbar uses nearbyLocationsMap to show area-level options near detected city.
 */

// Full city list (used in Signup autocomplete)
export const INDIAN_CITIES = [
  'Mumbai, Maharashtra','Delhi, Delhi','Bangalore, Karnataka','Hyderabad, Telangana',
  'Ahmedabad, Gujarat','Chennai, Tamil Nadu','Kolkata, West Bengal','Surat, Gujarat',
  'Pune, Maharashtra','Jaipur, Rajasthan','Lucknow, Uttar Pradesh','Kanpur, Uttar Pradesh',
  'Nagpur, Maharashtra','Indore, Madhya Pradesh','Thane, Maharashtra','Bhopal, Madhya Pradesh',
  'Visakhapatnam, Andhra Pradesh','Patna, Bihar','Vadodara, Gujarat','Ghaziabad, Uttar Pradesh',
  'Ludhiana, Punjab','Agra, Uttar Pradesh','Nashik, Maharashtra','Faridabad, Haryana',
  'Meerut, Uttar Pradesh','Rajkot, Gujarat','Varanasi, Uttar Pradesh','Srinagar, Jammu & Kashmir',
  'Aurangabad, Maharashtra','Dhanbad, Jharkhand','Amritsar, Punjab','Navi Mumbai, Maharashtra',
  'Howrah, West Bengal','Ranchi, Jharkhand','Coimbatore, Tamil Nadu','Vijayawada, Andhra Pradesh',
  'Jodhpur, Rajasthan','Madurai, Tamil Nadu','Raipur, Chhattisgarh','Kota, Rajasthan',
  'Chandigarh, Chandigarh','Guwahati, Assam','Solapur, Maharashtra','Hubli-Dharwad, Karnataka',
  'Mysore, Karnataka','Tiruchirappalli, Tamil Nadu','Bareilly, Uttar Pradesh',
  'Aligarh, Uttar Pradesh','Moradabad, Uttar Pradesh','Jabalpur, Madhya Pradesh',
];

/**
 * Nearby areas/localities per detected city (city key in lowercase).
 * Used by Navbar dropdown to surface relevant options.
 */
export const nearbyLocationsMap = {
  hyderabad:   ['Hyderabad', 'Secunderabad', 'Gachibowli', 'Kondapur', 'Madhapur', 'Banjara Hills', 'Jubilee Hills', 'HITEC City'],
  secunderabad:['Secunderabad', 'Hyderabad', 'Malkajgiri', 'Uppal', 'Nacharam'],
  bangalore:   ['Bangalore', 'Koramangala', 'Whitefield', 'Indiranagar', 'Jayanagar', 'HSR Layout', 'Electronic City', 'Marathahalli'],
  bengaluru:   ['Bengaluru', 'Koramangala', 'Whitefield', 'Indiranagar', 'Jayanagar', 'HSR Layout', 'Electronic City', 'Marathahalli'],
  mumbai:      ['Mumbai', 'Andheri', 'Bandra', 'Powai', 'Dadar', 'Thane', 'Navi Mumbai', 'Borivali'],
  delhi:       ['Delhi', 'Connaught Place', 'Dwarka', 'Rohini', 'Lajpat Nagar', 'Karol Bagh', 'Pitampura', 'Saket'],
  chennai:     ['Chennai', 'Anna Nagar', 'Velachery', 'T. Nagar', 'Adyar', 'Porur', 'Tambaram', 'Nungambakkam'],
  kolkata:     ['Kolkata', 'Salt Lake', 'New Town', 'Park Street', 'Howrah', 'Dumdum', 'Rajarhat', 'Ballygunge'],
  pune:        ['Pune', 'Kothrud', 'Hinjewadi', 'Viman Nagar', 'Baner', 'Wakad', 'Hadapsar', 'Pimpri'],
  ahmedabad:   ['Ahmedabad', 'Satellite', 'Navrangpura', 'Bopal', 'Maninagar', 'Thaltej', 'Vastrapur', 'Prahlad Nagar'],
  jaipur:      ['Jaipur', 'Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'Tonk Road', 'C-Scheme', 'Jagatpura'],
  lucknow:     ['Lucknow', 'Gomti Nagar', 'Hazratganj', 'Aliganj', 'Indira Nagar', 'Alambagh', 'Mahanagar'],
  surat:       ['Surat', 'Adajan', 'Vesu', 'Athwa', 'Katargam', 'Varachha', 'Pal', 'Althan'],
  chandigarh:  ['Chandigarh', 'Mohali', 'Panchkula', 'Sector 17', 'Sector 22', 'Sector 35'],
  coimbatore:  ['Coimbatore', 'Peelamedu', 'RS Puram', 'Gandhipuram', 'Saibaba Colony', 'Tidel Park'],
  visakhapatnam:['Visakhapatnam', 'Vizag', 'MVP Colony', 'Gajuwaka', 'Dwaraka Nagar', 'Bheemunipatnam'],
  vijayawada:  ['Vijayawada', 'Benz Circle', 'Governorpet', 'Moghalrajpuram', 'Suryaraopet'],
  nagpur:      ['Nagpur', 'Dharampeth', 'Sadar', 'Civil Lines', 'Sitabuldi', 'Ramdaspeth'],
};

/** Default locations shown when city is undetected or unknown */
export const DEFAULT_NEARBY_LOCATIONS = [
  'Hyderabad', 'Mumbai', 'Delhi', 'Bangalore', 'Chennai',
  'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
];

/**
 * Given a raw city string returned by Nominatim, return the best matching
 * key for nearbyLocationsMap. Returns null if no match found.
 */
export function resolveCityKey(rawCity) {
  if (!rawCity) return null;
  const lower = rawCity.toLowerCase().trim();
  // Direct match
  if (nearbyLocationsMap[lower]) return lower;
  // Partial match (e.g. "Greater Hyderabad" → hyderabad)
  const keys = Object.keys(nearbyLocationsMap);
  return keys.find(k => lower.includes(k) || k.includes(lower)) ?? null;
}

/**
 * Return nearby locations for a given city string.
 * Falls back to DEFAULT_NEARBY_LOCATIONS if city is unknown.
 */
export function getNearbyLocations(cityName) {
  const key = resolveCityKey(cityName);
  return key ? nearbyLocationsMap[key] : DEFAULT_NEARBY_LOCATIONS;
}
