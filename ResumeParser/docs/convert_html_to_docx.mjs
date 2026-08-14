import fs from "node:fs";
import path from "node:path";
import HTMLtoDOCX from "html-to-docx";

const source = path.join(import.meta.dirname, "Auto_Job_Description_Implementation_Guide.html");
const output = path.join(import.meta.dirname, "Auto_Job_Description_Implementation_Guide.docx");
const html = fs.readFileSync(source, "utf8");
const buffer = await HTMLtoDOCX(html, null, {
  table: { row: { cantSplit: true } },
  footer: true,
  pageNumber: true,
  font: "Calibri",
  fontSize: 22,
  margins: {
    top: 1152,
    right: 1224,
    bottom: 1080,
    left: 1224,
    header: 708,
    footer: 708,
    gutter: 0
  },
  title: "Auto Job Description - Technical Implementation Guide",
  subject: "AI-assisted job description generation for Ezee Recruits",
  creator: "Ezee Recruits Engineering",
  description: "Architecture, API, Python, prompt, security, testing, deployment, and roadmap"
});
fs.writeFileSync(output, buffer);
console.log(output);
