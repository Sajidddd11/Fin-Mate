import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import jsPDF from "jspdf";
import "jspdf-autotable";

class ExportService {
  constructor() {
    this.isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    console.log('ExportService initialized:', { isAndroid: this.isAndroid, platform: Capacitor.getPlatform() });
  }

  async writeFileAndroid({ path, data, encoding }) {
    // Try multiple directories for Android
    const directories = [
      { dir: Directory.Documents, name: 'Documents' },
      { dir: Directory.Data, name: 'Data' },
      { dir: Directory.External, name: 'External' }
    ];

    for (const { dir, name } of directories) {
      try {
        console.log(`ExportService: Trying to write to ${name} directory`);
        const result = await Filesystem.writeFile({
          path,
          data,
          directory: dir,
          encoding,
        });
        console.log(`ExportService: Successfully wrote to ${name} directory:`, result.uri);
        return { uri: result.uri, directory: name };
      } catch (e) {
        console.warn(`ExportService: Failed to write to ${name} directory:`, e);
        continue;
      }
    }
    
    throw new Error(`Failed to save file - tried all directories`);
  }

  async exportToCSV(data, filename = 'transactions.csv') {
    if (!data || data.length === 0) {
      throw new Error('No data to export');
    }
    try {
      console.log('ExportService: Exporting CSV with', data.length, 'records');
      const headers = ["Date", "Amount", "Description", "Type", "Category"];
      const csvRows = [headers.join(",")];
      data.forEach(row => {
        const csvRow = [
          new Date(row.date).toLocaleDateString(),
          row.amount,
          row.description || '',
          row.type || '',
          row.category || ''
        ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(",");
        csvRows.push(csvRow);
      });
      const csvString = csvRows.join('\n');
      console.log('ExportService: CSV content created, length:', csvString.length);
      
      if (this.isAndroid) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileName = `finmate_${timestamp}_${filename}`;
        const result = await this.writeFileAndroid({
          path: fileName,
          data: csvString,
          encoding: 'utf8',
        });
        console.log('ExportService: CSV file written to:', result.uri, 'in', result.directory);
        return { success: true, uri: result.uri, directory: result.directory, filename: fileName };
      } else {
        // Web fallback
        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        return { success: true, message: 'downloaded' };
      }
    } catch (error) {
      console.error('ExportService: Error exporting CSV:', error);
      throw error;
    }
  }

  async exportToPDF(data, filename = 'statement.pdf', user) {
    if (!data || data.length === 0) {
      throw new Error('No data to export');
    }
    try {
      console.log('ExportService: Exporting PDF with', data.length, 'records');
      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.text("Fin-Mate Account Statement", 105, 20, { align: "center" });
      doc.setFontSize(12);
      doc.text(user?.name || "User", 14, 35);
      doc.text(user?.email || "", 14, 42);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 49);
      doc.text(`Total Transactions: ${data.length}`, 14, 56);
      const totalIncome = data.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0);
      const totalExpense = data.filter(t => t.type === 'expense').reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);
      doc.text(`Total Income: ${totalIncome.toFixed(2)}`, 14, 63);
      doc.text(`Total Expenses: ${totalExpense.toFixed(2)}`, 14, 70);
      const headers = [["Date", "Amount", "Description", "Type", "Category"]];
      const rows = data.map(row => [
        new Date(row.date).toLocaleDateString(),
        row.amount?.toFixed(2) || '0.00',
        row.description || '',
        row.type || '',
        row.category || ''
      ]);
      doc.autoTable({
        startY: 80,
        head: headers,
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: [56, 128, 255] },
        styles: { fontSize: 8 },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 25 },
          2: { cellWidth: 50 },
          3: { cellWidth: 20 },
          4: { cellWidth: 30 }
        }
      });
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.text("Thank you for using Fin-Mate!", 105, pageHeight - 20, { align: "center" });
      
      if (this.isAndroid) {
        const pdfArrayBuffer = doc.output('arraybuffer');
        const uint8Array = new Uint8Array(pdfArrayBuffer);
        const binaryString = Array.from(uint8Array).map(byte => String.fromCharCode(byte)).join('');
        const base64String = btoa(binaryString);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileName = `finmate_${timestamp}_${filename}`;
        const result = await this.writeFileAndroid({
          path: fileName,
          data: base64String,
          encoding: 'base64',
        });
        console.log('ExportService: PDF file written to:', result.uri, 'in', result.directory);
        return { success: true, uri: result.uri, directory: result.directory, filename: fileName };
      } else {
        doc.save(filename);
        return { success: true, message: 'downloaded' };
      }
    } catch (error) {
      console.error('ExportService: Error exporting PDF:', error);
      throw error;
    }
  }

  async exportData(data, format, filename, user) {
    try {
      console.log('ExportService: Starting export with format:', format);
      if (format === 'csv') {
        return await this.exportToCSV(data, filename);
      } else if (format === 'pdf') {
        return await this.exportToPDF(data, filename, user);
      } else {
        throw new Error(`Unsupported format: ${format}`);
      }
    } catch (error) {
      console.error('ExportService: Export failed:', error);
      throw error;
    }
  }
}

const exportService = new ExportService();
export default exportService; 