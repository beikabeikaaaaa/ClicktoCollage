const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Image Converter Service
 * Converts HEIC/HEIF images to PNG format
 */
class ImageConverter {
  /**
   * Check if file is HEIC/HEIF format
   */
  isHeicFile(filePath) {
    try {
      // Use file command to check file type
      const result = execSync(`file -b "${filePath}"`, { encoding: 'utf-8' });
      return result.includes('HEIF') || result.includes('HEIC');
    } catch (error) {
      console.error('Error checking file type:', error);
      return false;
    }
  }

  /**
   * Convert HEIC to PNG using sips (macOS) or other tools
   */
  async convertHeicToPng(inputPath, outputPath) {
    try {
      // Check if sips is available (macOS)
      try {
        execSync('which sips', { stdio: 'ignore' });
        // Use sips to convert
        execSync(`sips -s format png "${inputPath}" --out "${outputPath}"`, { stdio: 'ignore' });
        return true;
      } catch (error) {
        console.error('sips not available, trying alternative methods');
        // Alternative: could use imagemagick or other tools
        return false;
      }
    } catch (error) {
      console.error('Error converting HEIC to PNG:', error);
      return false;
    }
  }

  /**
   * Ensure file is PNG format, convert if necessary
   */
  async ensurePngFormat(filePath) {
    if (!fs.existsSync(filePath)) {
      return { success: false, error: 'File not found' };
    }

    // Check if already PNG
    const fileType = execSync(`file -b "${filePath}"`, { encoding: 'utf-8' });
    if (fileType.includes('PNG') || fileType.includes('image/png')) {
      return { success: true, converted: false, path: filePath };
    }

    // Check if HEIC/HEIF
    if (this.isHeicFile(filePath)) {
      const dir = path.dirname(filePath);
      const ext = path.extname(filePath);
      const basename = path.basename(filePath, ext);
      const outputPath = path.join(dir, `${basename}.png`);

      // Convert
      const converted = await this.convertHeicToPng(filePath, outputPath);
      if (converted && fs.existsSync(outputPath)) {
        // Optionally delete original HEIC file
        // fs.unlinkSync(filePath);
        return { success: true, converted: true, path: outputPath };
      } else {
        return { success: false, error: 'Conversion failed' };
      }
    }

    return { success: false, error: 'Unsupported format' };
  }

  /**
   * Process all files in uploads directory
   */
  async processUploadsDirectory(uploadsDir) {
    try {
      const files = fs.readdirSync(uploadsDir);
      const pngFiles = files.filter(f => f.toLowerCase().endsWith('.png'));
      
      let convertedCount = 0;
      const results = [];

      for (const file of pngFiles) {
        const filePath = path.join(uploadsDir, file);
        const result = await this.ensurePngFormat(filePath);
        if (result.success && result.converted) {
          convertedCount++;
        }
        results.push({ file, ...result });
      }

      return { convertedCount, results };
    } catch (error) {
      console.error('Error processing uploads directory:', error);
      return { convertedCount: 0, results: [], error: error.message };
    }
  }
}

module.exports = new ImageConverter();

