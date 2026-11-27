// Flag state from the first three digits of the MMSI (the Maritime Identification Digits).
// Covers the flags that matter in the Gulf of Finland; anything else returns null.
const MID: Record<number, string> = {
  205: 'Belgium', 209: 'Cyprus', 210: 'Cyprus', 212: 'Cyprus', 211: 'Germany', 218: 'Germany',
  215: 'Malta', 229: 'Malta', 248: 'Malta', 249: 'Malta', 256: 'Malta',
  219: 'Denmark', 220: 'Denmark', 224: 'Spain', 225: 'Spain', 226: 'France', 227: 'France', 228: 'France',
  230: 'Finland', 231: 'Faroe Islands', 232: 'United Kingdom', 235: 'United Kingdom', 236: 'Gibraltar',
  237: 'Greece', 239: 'Greece', 240: 'Greece', 241: 'Greece', 244: 'Netherlands', 245: 'Netherlands', 246: 'Netherlands',
  247: 'Italy', 250: 'Ireland', 255: 'Madeira', 257: 'Norway', 258: 'Norway', 259: 'Norway',
  261: 'Poland', 263: 'Portugal', 265: 'Sweden', 266: 'Sweden', 271: 'Türkiye', 272: 'Ukraine', 273: 'Russia',
  275: 'Latvia', 276: 'Estonia', 277: 'Lithuania',
  304: 'Antigua and Barbuda', 305: 'Antigua and Barbuda', 308: 'Bahamas', 309: 'Bahamas', 311: 'Bahamas',
  314: 'Barbados', 319: 'Cayman Islands', 341: 'St Kitts and Nevis',
  351: 'Panama', 352: 'Panama', 353: 'Panama', 354: 'Panama', 355: 'Panama', 356: 'Panama', 357: 'Panama',
  370: 'Panama', 371: 'Panama', 372: 'Panama', 373: 'Panama', 374: 'Panama',
  375: 'St Vincent and the Grenadines', 376: 'St Vincent and the Grenadines', 377: 'St Vincent and the Grenadines',
  412: 'China', 413: 'China', 414: 'China', 419: 'India', 477: 'Hong Kong', 511: 'Palau', 518: 'Cook Islands',
  538: 'Marshall Islands', 563: 'Singapore', 564: 'Singapore', 565: 'Singapore', 566: 'Singapore', 572: 'Tuvalu',
  577: 'Vanuatu', 613: 'Cameroon', 620: 'Comoros', 626: 'Gabon', 636: 'Liberia', 637: 'Liberia',
  667: 'Sierra Leone', 671: 'Togo', 677: 'Tanzania',
};

export function flagFromMmsi(mmsi: number): string | null {
  return MID[Math.floor(mmsi / 1_000_000)] ?? null;
}
