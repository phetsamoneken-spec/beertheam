// Parse locally off the UI thread. No workbook bytes are sent to the API.
self.importScripts("./vendor/read-excel-file.min.js");
self.onmessage = async ({ data: file }) => {
  try {
    const [first] = await self.readXlsxFile(file, {
      sheets: [1],
      worker: false,
      parseNumber: (value) => value,
    });
    if (first.data.length > 5000 || first.data.some((row) => row.length > 32)) {
      self.postMessage({ error: "FILE_LIMIT" });
      return;
    }
    self.postMessage({ data: first.data });
  } catch {
    self.postMessage({ error: "BAD_WORKBOOK" });
  }
};
