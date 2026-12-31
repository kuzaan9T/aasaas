import path from "node:path";
import type { Types } from "mongoose";
import { extractText, getDocumentProxy } from "unpdf";
import { DocumentModel } from "@/models/document";
import { AppError } from "./errors";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_TEXT = 40_000;
const MAX_PAGES = 30;
const MAX_DOCUMENTS = 50;

/** Checks an upload, reads its text and saves only that text. */
export async function saveDocument(workspaceId: Types.ObjectId, file: File) {
  const type = path.extname(file.name).slice(1).toLowerCase();
  if (type !== "pdf" && type !== "txt" && type !== "csv") throw new AppError(422, "Please upload a PDF, TXT or CSV file.");
  if (file.size === 0) throw new AppError(422, "This file is empty.");
  if (file.size > MAX_BYTES) throw new AppError(413, "The file is larger than 5 MB.");
  if ((await DocumentModel.countDocuments({ workspaceId })) >= MAX_DOCUMENTS) {
    throw new AppError(409, `You can keep up to ${MAX_DOCUMENTS} documents. Delete one before uploading another.`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = (type === "pdf" ? await readPdf(bytes) : readPlainText(bytes)).trim();
  if (text.length < 10) {
    throw new AppError(422, "No readable text was found. If this is a scan or a photo, enter the information in the form instead.");
  }
  return DocumentModel.create({
    workspaceId,
    name: path.basename(file.name).slice(0, 200),
    type,
    sizeBytes: file.size,
    text: text.slice(0, MAX_TEXT),
  });
}

async function readPdf(bytes: Uint8Array) {
  // Check the content too: anyone can rename another file to .pdf.
  if (Buffer.from(bytes.subarray(0, 5)).toString("latin1") !== "%PDF-") throw new AppError(422, "This is not a valid PDF file.");
  try {
    const pdf = await getDocumentProxy(bytes);
    if (pdf.numPages > MAX_PAGES) throw new AppError(422, `The PDF has more than ${MAX_PAGES} pages.`);
    return (await extractText(pdf, { mergePages: true })).text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(422, "This PDF could not be read. It may be damaged or password-protected.");
  }
}

function readPlainText(bytes: Uint8Array) {
  if (bytes.includes(0)) throw new AppError(422, "This is not a text file.");
  return new TextDecoder().decode(bytes);
}
