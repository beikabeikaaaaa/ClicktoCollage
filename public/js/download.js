/**
 * Download Manager
 */

class DownloadManager {
  constructor(canvasManager, collageManager) {
    this.canvasManager = canvasManager;
    this.collageManager = collageManager;
  }

  /**
   * Download as PNG
   */
  downloadAsPNG(filename = 'collage.png') {
    try {
      // Create a temporary canvas for export (full resolution)
      const canvas = this.canvasManager.getCanvas();
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const ctx = exportCanvas.getContext('2d');

      // Fill with transparent background (or white if no background image)
      ctx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);

      // Draw background if exists
      if (this.canvasManager.backgroundImage) {
        ctx.drawImage(
          this.canvasManager.backgroundImage,
          0, 0,
          exportCanvas.width,
          exportCanvas.height
        );
      } else {
        // White background for export (optional - can be removed for true transparency)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      }

      // Draw all materials (including ghost materials from other users)
      const materials = this.collageManager.getMaterials();
      materials.forEach(material => {
        // Draw all materials, but for ghost materials, draw with full opacity (no border/label)
        if (material.image) {
          ctx.save();
          // For ghost materials, draw with full opacity (no transparency)
          if (material.isGhost) {
            ctx.globalAlpha = 1.0; // Full opacity for export
          }
          ctx.drawImage(
            material.image,
            material.x,
            material.y,
            material.width,
            material.height
          );
          ctx.restore();
        }
      });

      // Convert to blob and download
      exportCanvas.toBlob((blob) => {
        if (!blob) {
          console.error('Failed to create blob');
          alert('Download failed: Unable to create image file');
          return;
        }

        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        console.log('Download completed:', filename);
      }, 'image/png', 1.0);
    } catch (error) {
      console.error('Error downloading canvas:', error);
      alert('Download failed: ' + error.message);
    }
  }

  /**
   * Get data URL
   */
  getDataURL(format = 'image/png', quality = 1.0) {
    const canvas = this.canvasManager.getCanvas();
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');

    // Draw background
    if (this.canvasManager.backgroundImage) {
      ctx.drawImage(
        this.canvasManager.backgroundImage,
        0, 0,
        exportCanvas.width,
        exportCanvas.height
      );
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    }

    // Draw materials (including ghost materials from other users)
    const materials = this.collageManager.getMaterials();
    materials.forEach(material => {
      // Draw all materials, but for ghost materials, draw with full opacity (no border/label)
      if (material.image) {
        ctx.save();
        // For ghost materials, draw with full opacity (no transparency)
        if (material.isGhost) {
          ctx.globalAlpha = 1.0; // Full opacity for export
        }
        ctx.drawImage(
          material.image,
          material.x,
          material.y,
          material.width,
          material.height
        );
        ctx.restore();
      }
    });

    return exportCanvas.toDataURL(format, quality);
  }

  /**
   * Copy canvas to clipboard (if supported)
   */
  async copyToClipboard() {
    try {
      const dataURL = this.getDataURL();
      
      // Convert data URL to blob
      const response = await fetch(dataURL);
      const blob = await response.blob();
      
      // Copy to clipboard
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      
      console.log('Copied to clipboard');
      return true;
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      return false;
    }
  }
}

// Initialize download manager when both managers are ready
const initDownloadManager = () => {
  if (window.canvasManager && window.collageManager) {
    window.downloadManager = new DownloadManager(
      window.canvasManager,
      window.collageManager
    );
    
    // Setup download button
    const downloadBtn = document.getElementById('download-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        if (window.downloadManager) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const filename = `collage-${timestamp}.png`;
          window.downloadManager.downloadAsPNG(filename);
        } else {
          alert('Download feature is not ready, please try again later');
        }
      });
    }
  } else {
    setTimeout(initDownloadManager, 100);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDownloadManager);
} else {
  initDownloadManager();
}

