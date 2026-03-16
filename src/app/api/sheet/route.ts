import { NextResponse } from "next/server";
import { google } from "googleapis";

// Fallback mock data if env vars are missing
const RAW_TABLE_DATA = [
    ["ID", "Name", "Role", "Status", "Revenue Generated"],
    ["1", "Alice Smith", "Manager", "Active", "$12,000"],
    ["2", "Bob Johnson", "Developer", "Active", "$8,500"],
    ["3", "Charlie Davis", "Designer", "Inactive", "$4,200"],
    ["4", "Diana Evans", "Marketing", "Active", "$15,300"],
    ["5", "Evan Wright", "Sales", "Active", "$22,100"],
];

export async function GET() {
    const serviceAccountB64 = process.env.GOOGLE_SERVICE_ACCOUNT_B64;
    const sheetId = process.env.GOOGLE_SHEET_ID;

    if (!serviceAccountB64 || !sheetId) {
        console.log("Using mock data for /api/sheet since env vars are missing.");
        return NextResponse.json({
            success: true,
            data: RAW_TABLE_DATA,
            isMock: true,
            message: "Showing mock data. Configure GOOGLE_SERVICE_ACCOUNT_B64 and GOOGLE_SHEET_ID in .env.local to see live data."
        });
    }

    try {
        const serviceAccountJson = JSON.parse(Buffer.from(serviceAccountB64, 'base64').toString('utf-8'));

        const auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: serviceAccountJson.client_email,
                private_key: serviceAccountJson.private_key,
            },
            scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
        });

        const sheets = google.sheets({ version: "v4", auth });

        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: sheetId,
            range: "Sheet1!A1:E100", // Adjust range as needed
        });

        const rows = response.data.values;

        return NextResponse.json({
            success: true,
            data: rows || [],
            isMock: false
        });
    } catch (error: any) {
        console.error("Error fetching from Google Sheets:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
