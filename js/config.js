// Public, front-end configuration.
// - CLIENT_ID: OAuth 2.0 Web client ID (Google Cloud > Google Auth Platform > Clients).
//   Only usable from the "Authorized JavaScript origins" configured on the client.
// - API_KEY: Google Cloud API key restricted to the Google Sheets API and to this
//   site's HTTP referrers, so it cannot be reused elsewhere.
// - SHEET_ID: the ID from the Google Sheet URL (/spreadsheets/d/<SHEET_ID>/edit).
// - RANGE: A1 range to read; without a sheet name it reads the first tab.
export const CONFIG = {
  CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
  API_KEY: 'YOUR_API_KEY',
  SHEET_ID: 'YOUR_SHEET_ID',
  RANGE: 'A1:F',
};

export const isConfigured = () =>
  !Object.values(CONFIG).some((v) => String(v).startsWith('YOUR_'));
