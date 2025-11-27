const XLSX = require('xlsx');
const fs = require('fs');
const { parse } = require('csv-parse');

// Process Excel files (XLSX/XLS)
const processExcelFile = async (filePath) => {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(worksheet);
  } catch (error) {
    throw new Error(`Error processing Excel file: ${error.message}`);
  }
};

// Process CSV files
const processCSVFile = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(parse({
        columns: true,
        skip_empty_lines: true
      }))
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(new Error(`Error processing CSV file: ${error.message}`)));
  });
};

// Process JSON files
const processJSONFile = async (filePath) => {
  try {
    const data = await fs.promises.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    throw new Error(`Error processing JSON file: ${error.message}`);
  }
};

// Main processor function
const processFile = async (filePath) => {
  const extension = filePath.toLowerCase().split('.').pop();
  
  try {
    let data;
    switch (extension) {
      case 'xlsx':
      case 'xls':
        data = await processExcelFile(filePath);
        break;
      case 'csv':
        data = await processCSVFile(filePath);
        break;
      case 'json':
        data = await processJSONFile(filePath);
        break;
      default:
        throw new Error('Unsupported file type');
    }
    
    return {
      success: true,
      data,
      records: Array.isArray(data) ? data.length : Object.keys(data).length
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  processFile
};