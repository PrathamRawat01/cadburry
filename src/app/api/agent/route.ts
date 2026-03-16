import { NextResponse } from "next/server";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { google } from "googleapis";

// Initialize Gemini (Ensure you have a free API key from Google AI Studio)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const SYSTEM_INSTRUCTION = `
You are a friendly AI assistant for the Cadbury Analytics Dashboard.
If the user is just saying hello or asking a general question, reply naturally and helpfully, and return your action as "CHAT" with your text reply in the "reply" field.
If the user wants to add data to the Google Sheet, return the action "ADD_ROW" and extract the data properly.
If the user wants to update/modify an existing client's info, return the action "UPDATE_ROW" and extract the new data.
If the user wants to remove/delete a client entirely, return the action "DELETE_ROW".

Always return ONLY valid JSON matching this schema:
{
  "action": "ADD_ROW" | "UPDATE_ROW" | "DELETE_ROW" | "CHAT",
  "reply": "Your conversational response to show in the chat widget",
  "target_client_name": "Name of the client to update/delete (Only if action is UPDATE_ROW or DELETE_ROW)",
  "data": { "client": "...", "headshots": "...", "price": "...", "status": "...", "email": "..." } // Only if ADD_ROW or UPDATE_ROW. Omit fields that are not being updated.
}

Example inputs and outputs:
User: "Hi, how are you?"
Output:
{
  "action": "CHAT",
  "reply": "Hello! I am doing great. How can I help you analyze or update your Google Sheet today?"
}

User: "Add a new client named Pratham who got 6 headshots for 245, status complete, email Torarawat0101@gmail.com"
Output:
{
  "action": "ADD_ROW",
  "reply": "I'll add Pratham and their headshot details to the spreadsheet right away!",
  "data": { "client": "Pratham", "headshots": "6", "price": "245", "status": "Complete", "email": "Torarawat0101@gmail.com" }
}

User: "Update Pratham's status to In Progress"
Output:
{
  "action": "UPDATE_ROW",
  "reply": "Updating Pratham's status to 'In Progress' now!",
  "target_client_name": "Pratham",
  "data": { "status": "In Progress" }
}

User: "Delete Alice Smith from the records"
Output:
{
  "action": "DELETE_ROW",
  "reply": "Removing Alice Smith from the Google Sheet.",
  "target_client_name": "Alice Smith"
}
`;

export async function POST(req: Request) {
    try {
        const { message } = await req.json();

        if (!message) {
            return NextResponse.json({ success: false, error: "Message is required" }, { status: 400 });
        }

        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json({
                success: true,
                reply: "Please set GEMINI_API_KEY in the `.env.local` file.",
                isMock: true
            });
        }

        // 1. Call Gemini to parse intent into JSON
        console.log("Calling Gemini API with gemini-flash-latest...");
        const model = genAI.getGenerativeModel({
            model: "gemini-flash-latest", // Updated based on available models
            systemInstruction: SYSTEM_INSTRUCTION,
            generationConfig: {
                responseMimeType: "application/json",
            },
        });

        const result = await model.generateContent(message);
        const aiContent = result.response.text();

        if (!aiContent) throw new Error("No response from AI");

        let parsedAction;
        try {
            // Strip markdown formatting if Gemini includes it
            const cleanedContent = aiContent.replace(/```json/g, "").replace(/```/g, "").trim();
            parsedAction = JSON.parse(cleanedContent);
        } catch {
            console.error("Failed to parse AI response:", aiContent);
            throw new Error("Could not parse AI response into JSON");
        }

        // If it's just a regular chat message
        if (parsedAction.action === "CHAT") {
            return NextResponse.json({
                success: true,
                reply: parsedAction.reply || "Hello! It's great to talk to you. How can I help with your data?"
            });
        }

        // 2. Process action on Google Sheets
        const serviceAccountB64 = process.env.GOOGLE_SERVICE_ACCOUNT_B64;
        const sheetId = process.env.GOOGLE_SHEET_ID;

        if (!serviceAccountB64 || !sheetId) {
            return NextResponse.json({
                success: true,
                reply: `${parsedAction.reply || "Got it!"} \n*(I would execute ${parsedAction.action} but Google Sheets isn't configured yet!)*`,
                action: parsedAction,
                isMock: true
            });
        }

        // REAL GOOGLE SHEETS IMPLEMENTATION
        const serviceAccountJson = JSON.parse(Buffer.from(serviceAccountB64, 'base64').toString('utf-8'));
        const auth = new google.auth.GoogleAuth({
            credentials: { client_email: serviceAccountJson.client_email, private_key: serviceAccountJson.private_key },
            scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
        const sheets = google.sheets({ version: "v4", auth });

        if (parsedAction.action === "ADD_ROW") {
            await sheets.spreadsheets.values.append({
                spreadsheetId: sheetId,
                range: "Sheet1!A:E",
                valueInputOption: "USER_ENTERED",
                requestBody: {
                    values: [[
                        parsedAction.data?.client || "Unknown",
                        parsedAction.data?.headshots || "0",
                        parsedAction.data?.price || "0",
                        parsedAction.data?.status || "Pending",
                        parsedAction.data?.email || "N/A"
                    ]]
                }
            });
            return NextResponse.json({
                success: true,
                reply: parsedAction.reply || `Successfully added ${parsedAction.data?.client} to the sheet using Gemini!`
            });
        }

        if (parsedAction.action === "UPDATE_ROW" || parsedAction.action === "DELETE_ROW") {
            const targetName = parsedAction.target_client_name?.trim().toLowerCase();

            if (!targetName) {
                return NextResponse.json({ success: true, reply: "I couldn't figure out who you wanted me to modify. Please provide a client name." });
            }

            // Fetch the sheet to find the row index
            const getRes = await sheets.spreadsheets.values.get({
                spreadsheetId: sheetId,
                range: "Sheet1!A:E",
            });
            const rows = getRes.data.values || [];

            // Find the 0-indexed row (skip header)
            const rowIndex = rows.findIndex((row, idx) => idx > 0 && row[0]?.toLowerCase() === targetName);

            if (rowIndex === -1) {
                return NextResponse.json({ success: true, reply: `I couldn't find a client named "${parsedAction.target_client_name}" in the sheet.` });
            }

            const sheetRowNumber = rowIndex + 1; // 1-indexed for Sheets API

            if (parsedAction.action === "DELETE_ROW") {
                // Clear the row by overwriting it with empty values (simpler than structural delete shift)
                await sheets.spreadsheets.values.update({
                    spreadsheetId: sheetId,
                    range: `Sheet1!A${sheetRowNumber}:E${sheetRowNumber}`,
                    valueInputOption: "USER_ENTERED",
                    requestBody: { values: [["", "", "", "", ""]] }
                });
                return NextResponse.json({ success: true, reply: parsedAction.reply || `Successfully deleted ${parsedAction.target_client_name}.` });
            }

            if (parsedAction.action === "UPDATE_ROW") {
                // Merge old data with new data
                const currentRow = rows[rowIndex];
                const updatedRow = [
                    parsedAction.data?.client !== undefined ? parsedAction.data.client : currentRow[0],
                    parsedAction.data?.headshots !== undefined ? parsedAction.data.headshots : currentRow[1],
                    parsedAction.data?.price !== undefined ? parsedAction.data.price : currentRow[2],
                    parsedAction.data?.status !== undefined ? parsedAction.data.status : currentRow[3],
                    parsedAction.data?.email !== undefined ? parsedAction.data.email : currentRow[4],
                ];

                await sheets.spreadsheets.values.update({
                    spreadsheetId: sheetId,
                    range: `Sheet1!A${sheetRowNumber}:E${sheetRowNumber}`,
                    valueInputOption: "USER_ENTERED",
                    requestBody: { values: [updatedRow] }
                });
                return NextResponse.json({ success: true, reply: parsedAction.reply || `Successfully updated ${parsedAction.target_client_name}.` });
            }
        }

        // Default catch-all
        return NextResponse.json({
            success: true,
            reply: parsedAction.reply || `I understood you want to do: ${parsedAction.action}, but I haven't been programmed to execute that specific action yet!`
        });

    } catch (error: any) {
        console.error("Agent Error:", error);

        // Provide a friendly error message if it's the 503 overloaded error
        if (error.message?.includes("503") || error.message?.includes("high demand")) {
            return NextResponse.json({
                success: false,
                reply: "Oops, my brain (Google Gemini) is currently experiencing very high traffic and couldn't process that. Please try sending your message again in a moment!"
            });
        }

        return NextResponse.json({
            success: false,
            reply: "Sorry, I encountered an internal error trying to process that command. Check the terminal for details."
        });
    }
}
