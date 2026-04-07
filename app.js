// ============================================
// CONSTANTS
// ============================================
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const QUALITY_DEFAULT = 75;
const FORMATS = ['jpeg', 'png', 'webp'];

// ============================================
// STATE MANAGEMENT
// ============================================
const state = {
  originalFile: null,
  compressedBlob: null
};

// ============================================
// DOM ELEMENTS (centralizados)
// ============================================
const els = {
  fileInput: document.getElementById('image-input'),
  fileName: document.getElementById('file-name'),
  fileSizeText: document.getElementById('file-size-text'),
  quality: document.getElementById('quality'),
  qualityValue: document.getElementById('quality-value'),
  format: document.querySelectorAll('input[name="format"]'),
  previewArea: document.getElementById('preview-area'),
  statsContainer: document.getElementById('stats-container'),
  downloadArea: document.getElementById('download-area'),
  origSizeValue: document.getElementById('orig-size'),
  compSizeValue: document.getElementById('comp-size'),
  reductionValue: document.getElementById('reduction'),
  downloadBtn: document.getElementById('download-btn'),
  resetBtn: document.getElementById('reset-btn'),
  wrapper: document.querySelector('.file-input-wrapper'),
  statusMsg: document.getElementById('status-msg'),
};

// ============================================
// INPUT MANAGER (patrón de normalización)
// ============================================
const inputManager = {
  getFile() {
    return els.fileInput.files?.[0] || null;
  },
  
  reset() {
    // Reset seguro del input file
    els.fileInput.value = '';
  }
};

// ============================================
// EVENT INITIALIZATION
// ============================================
function initializeEvents() {
  // File selection desde picker (el label ya activa el input por 'for' attribute)
  els.fileInput.addEventListener('change', (e) => {
    const file = inputManager.getFile();
    handleFileSelect(file);
  });
  
  // Quality slider
  els.quality.addEventListener('input', handleQualityChange);
  
  // Format selection
  els.format.forEach(radio => {
    radio.addEventListener('change', handleFormatChange);
  });
  
  // Download button
  els.downloadBtn.addEventListener('click', handleDownload);
  
  // Reset button
  els.resetBtn.addEventListener('click', handleReset);
  
  // Drag & drop
  initializeDragDrop();
}

// ============================================
// FILE SELECTION HANDLERS
// ============================================

function handleFileSelect(file) {
  // Aceptar file directamente (para drag-drop) o leerlo del input
  if (!file) {
    file = inputManager.getFile();
  }
  
  if (!file) return;

  // Validar archivo
  const validation = validator.validate(file);
  if (!validation.valid) {
    showError(validation.error);
    inputManager.reset();  // Resetear si hay error
    return;
  }

  // Actualizar estado ANTES de resetear
  state.originalFile = file;
  state.compressedBlob = null;
  
  // Resetear input ANTES de procesar para evitar problemas
  // El archivo ya está guardado en state.originalFile
  inputManager.reset();
  
  // Procesar archivo (usa state.originalFile, no el input)
  updateFileInfo();
  compressImage();
}

function updateFileInfo() {
  const file = state.originalFile;
  if (!file) return;
  
  els.fileName.textContent = file.name;
  els.fileSizeText.textContent = formatBytes(file.size);
  
  // Preview original
  const reader = new FileReader();
  reader.onload = (e) => {
    els.previewArea.innerHTML = `<img src="${e.target.result}" alt="preview">`;
  };
  reader.onerror = () => {
    showError('Error al cargar la vista previa');
  };
  reader.readAsDataURL(file);
}

// ============================================
// QUALITY CONTROL
// ============================================
function handleQualityChange(e) {
  els.qualityValue.textContent = e.target.value + '%';
  if (state.originalFile) {
    debounce(() => compressImage(), 300)();
  }
}

// ============================================
// FORMAT SELECTION
// ============================================
function handleFormatChange() {
  if (state.originalFile) compressImage();
}

// ============================================
// COMPRESSION ENGINE
// ============================================
function compressImage() {
  if (!state.originalFile) return;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  const quality = parseInt(els.quality.value) / 100;
  const format = getSelectedFormat();

  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);

    canvas.toBlob(
      (blob) => {
        // Validar que el blob se creó correctamente
        if (!blob) {
          showError('Error al comprimir la imagen. Intenta con otro formato.');
          return;
        }
        
        state.compressedBlob = blob;
        updateStats(blob);
        showSuccess('Compresión completada');
      },
      `image/${format}`,
      quality
    );
  };

  img.onerror = () => showError('Error al cargar la imagen');
  img.src = URL.createObjectURL(state.originalFile);
}

function getSelectedFormat() {
  const checked = Array.from(els.format).find(r => r.checked);
  return checked?.value || 'jpeg';
}

// ============================================
// VALIDATOR (patrón de validación centralizado)
// ============================================
const validator = {
  isImage(file) {
    return file?.type?.startsWith('image/');
  },
  
  isValidSize(file, max) {
    return file?.size <= max;
  },
  
  validate(file) {
    if (!this.isImage(file)) {
      return { valid: false, error: 'Solo se permiten archivos de imagen' };
    }
    
    if (!this.isValidSize(file, MAX_FILE_SIZE)) {
      return { valid: false, error: `Archivo demasiado grande (máx. 20MB)` };
    }
    
    return { valid: true };
  }
};

// ============================================
// STATISTICS
// ============================================
function updateStats(blob) {
  // Validación defensiva
  if (!blob || blob.size === 0) {
    showError('Error: No se pudo comprimir la imagen. Intenta con otro formato.');
    return;
  }
  
  if (!state.originalFile) {
    showError('Error: Archivo original no disponible.');
    return;
  }
  
  const origSize = state.originalFile.size;
  const compSize = blob.size;
  const reduction = ((1 - compSize / origSize) * 100).toFixed(1);

  els.origSizeValue.textContent = formatBytes(origSize);
  els.compSizeValue.textContent = formatBytes(compSize);
  els.reductionValue.textContent = reduction + '%';

  els.statsContainer.classList.remove('hidden');
  els.downloadArea.classList.remove('hidden');

  // Update download button filename
  const format = getSelectedFormat();
  const nameWithoutExt = state.originalFile.name.replace(/\.[^.]+$/, '');
  els.downloadBtn.dataset.filename = `${nameWithoutExt}-compressed.${format}`;
}

// ============================================
// DOWNLOAD COMMAND
// ============================================
const commands = {
  downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'image.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

// ============================================
// DOWNLOAD HANDLER
// ============================================
function handleDownload() {
  if (!state.compressedBlob || state.compressedBlob.size === 0) {
    showError('Por favor comprime una imagen primero.');
    return;
  }
  
  const filename = els.downloadBtn.dataset.filename || 'image.jpg';
  commands.downloadFile(state.compressedBlob, filename);
  showSuccess('¡Descarga iniciada!');
}

// ============================================
// RESET HANDLER
// ============================================
function handleReset() {
  state.originalFile = null;
  state.compressedBlob = null;
  inputManager.reset();
  
  els.fileName.textContent = 'Selecciona o arrastra una imagen';
  els.fileSizeText.textContent = '';
  els.quality.value = QUALITY_DEFAULT;
  els.qualityValue.textContent = QUALITY_DEFAULT + '%';
  els.previewArea.innerHTML = '<div class="preview-placeholder"><span class="placeholder-icon">🖼️</span><p>Previsualización</p></div>';
  els.statsContainer.classList.add('hidden');
  els.downloadArea.classList.add('hidden');
  clearStatus();
}

// ============================================
// UTILITIES
// ============================================
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function debounce(fn, delay) {
  let timeout;
  return function () {
    clearTimeout(timeout);
    timeout = setTimeout(fn, delay);
  };
}

// ============================================
// MESSENGER (patrón de mensajería centralizado)
// ============================================
const messenger = {
  show(msg, className, duration = 3000) {
    els.statusMsg.textContent = msg;
    els.statusMsg.className = 'status-msg visible ' + className;
    
    if (className === 'success') {
      setTimeout(() => this.clear(), duration);
    }
  },
  
  clear() {
    els.statusMsg.className = 'status-msg';
  }
};

function showSuccess(msg) {
  messenger.show('✓ ' + msg, 'success');
}

function showError(msg) {
  messenger.show('✗ ' + msg, 'error');
}

function clearStatus() {
  messenger.clear();
}

// ============================================
// DRAG & DROP MANAGEMENT
// ============================================
function initializeDragDrop() {
  const dropZone = els.wrapper;
  
  // Prevenir comportamiento por defecto
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  // Visual feedback
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
  });

  // Manejo del drop
  dropZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

function handleDrop(e) {
  const files = e.dataTransfer?.files;
  if (!files || files.length === 0) return;
  
  // Obtener el primer archivo del drop
  const file = files[0];
  
  // Pasar directamente el archivo a handleFileSelect
  handleFileSelect(file);
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initializeEvents();
});
