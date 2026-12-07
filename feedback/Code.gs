function setup() {
    const properties = PropertiesService.getScriptProperties();
    const savedId = properties.getProperty("SPREADSHEET_ID");
    const spreadsheet = savedId
        ? SpreadsheetApp.openById(savedId)
        : SpreadsheetApp.getActiveSpreadsheet();

    if (!spreadsheet) {
        throw new Error("Open Apps Script from the response spreadsheet before running setup().");
    }

    spreadsheet.rename("Media Point Form Responses");
    const sheet = spreadsheet.getSheetByName("Form Responses") || spreadsheet.getSheets()[0];
    sheet.setName("Form Responses");
    if (sheet.getLastRow() === 0) {
        sheet.appendRow(["Submitted At", "Name", "Email", "Project Details"]);
    }

    properties.setProperty("SPREADSHEET_ID", spreadsheet.getId());
    Logger.log(spreadsheet.getUrl());
}

function doPost(event) {
    const parameters = event && event.parameter ? event.parameter : {};
    const nonce = String(parameters.nonce || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 100);

    try {
        const name = String(parameters.name || "").trim();
        const email = String(parameters.email || "").trim();
        const details = String(parameters.message || "").trim();

        if (!nonce || !name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return createResultPage(nonce, false, "Please enter a valid name and email.");
        }

        const spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
        if (!spreadsheetId) {
            throw new Error("Run setup() before deploying the web app.");
        }

        const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName("Form Responses");
        if (!sheet) {
            throw new Error('The "Form Responses" sheet is missing.');
        }

        sheet.appendRow([
            new Date(),
            safeCellValue(name),
            safeCellValue(email),
            safeCellValue(details)
        ]);

        return createResultPage(nonce, true, "Request saved.");
    } catch (error) {
        console.error(error);
        return createResultPage(nonce, false, "Could not save your request. Please try again.");
    }
}

function safeCellValue(value) {
    return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function createResultPage(nonce, success, message) {
    const result = JSON.stringify({
        type: "media-point-form-result",
        nonce: nonce,
        success: success,
        message: message
    });

    return HtmlService.createHtmlOutput(
        "<!doctype html><html><body><script>" +
        "window.top.postMessage(" + result + ", '*');" +
        "</script></body></html>"
    ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
