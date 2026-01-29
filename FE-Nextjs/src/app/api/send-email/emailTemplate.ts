import { readFileSync } from 'fs';
import path from 'path';

const templatesPath = path.join(
  process.cwd(),
  "src/app/api/send-email"
);

const readTemplate = (fileName: string): string => {
  return readFileSync(
    path.join(templatesPath, fileName),
    "utf-8"
  );
};

export const body = {
  template1: readTemplate("templategemini.html"),
  template2: readTemplate("templatekimi.html")
};