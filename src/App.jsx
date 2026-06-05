import { useState, useCallback } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Icons as SVG components
const UploadIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const GenerateIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const CopyIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const ResetIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const DownloadIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const ImageIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const CloseIcon = () => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const outputModes = [
  { value: 'detail', label: 'Prompt Detail' },
  { value: 'short', label: 'Prompt Singkat' },
  { value: 'indonesian', label: 'Prompt Bahasa Indonesia' },
  { value: 'english', label: 'Prompt Bahasa Inggris' },
  { value: 'edit', label: 'Prompt untuk Edit Image' },
  { value: 'generate', label: 'Prompt untuk Generate Image Baru' },
  { value: 'automotive', label: 'Prompt Automotive' },
  { value: 'fashion', label: 'Prompt Fashion / People' },
  { value: 'product', label: 'Prompt Product Shot' },
  { value: 'storyboard', label: 'Prompt Storyboard' },
];

function App() {
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMode, setSelectedMode] = useState('detail');
  const [additionalInstruction, setAdditionalInstruction] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleImageUpload = useCallback((file) => {
    if (!file) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Ukuran gambar terlalu besar. Gunakan gambar yang lebih kecil (maks 10MB).');
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, WebP, dll).');
      return;
    }

    setError('');
    setImageFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);

    // Convert to base64 for API
    const base64Reader = new FileReader();
    base64Reader.onload = (e) => {
      const base64String = e.target.result.split(',')[1];
      setImageData({
        data: base64String,
        mimeType: file.type
      });
    };
    base64Reader.readAsDataURL(file);
  }, []);

  const onFileInputChange = (e) => {
    const file = e.target.files[0];
    handleImageUpload(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleImageUpload(file);
  };

  const onDragOver = (e) => {
    e.preventDefault();
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageData(null);
    setGeneratedPrompt('');
    setError('');
    setSuccessMessage('');
  };

  const getModeInstructions = (mode) => {
    const instructions = {
      detail: 'Buat prompt sangat detail dengan semua elemen visual.',
      short: 'Buat prompt singkat namun tetap mencakup elemen penting.',
      indonesian: 'Gunakan bahasa Indonesia untuk seluruh prompt.',
      english: 'Use English for the entire prompt.',
      edit: 'Fokus pada instruksi editing berdasarkan referensi.',
      generate: 'Fokus pada instruksi generate image baru dari referensi.',
      automotive: 'Optimalkan untuk fotografi otomotif/kendaraan.',
      fashion: 'Optimalkan untuk fashion/people photography.',
      product: 'Optimalkan untuk product photography.',
      storyboard: 'Optimalkan untuk storyboard/cinematic framing.',
    };
    return instructions[mode] || '';
  };

  const buildPrompt = (mode) => {
    let languageInstruction = 'Gunakan bahasa Indonesia.';
    let styleInstruction = 'Buat prompt sangat detail dengan semua elemen visual.';
    let focusInstruction = '';

    switch (mode) {
      case 'short':
        styleInstruction = 'Buat prompt singkat namun tetap mencakup elemen penting.';
        break;
      case 'english':
        languageInstruction = 'Use English for the entire prompt.';
        break;
      case 'edit':
        focusInstruction = 'Fokus pada instruksi editing image berdasarkan referensi.';
        break;
      case 'generate':
        focusInstruction = 'Fokus pada instruksi generate image baru dari referensi.';
        break;
      case 'automotive':
        focusInstruction = 'Optimalkan untuk fotografi otomotif/kendaraan. Fokus pada model kendaraan, warna bodi, lampu, grill, velg, logo, sudut kendaraan, refleksi.';
        break;
      case 'fashion':
        focusInstruction = 'Optimalkan untuk fashion/people photography. Fokus pada wajah, ekspresi, pakaian, pose, arah pandang, skin texture, rambut.';
        break;
      case 'product':
        focusInstruction = 'Optimalkan untuk product photography. Fokus pada bentuk produk, material, warna, logo, label, tekstur, kemasan, posisi, branding.';
        break;
      case 'storyboard':
        focusInstruction = 'Optimalkan untuk storyboard/cinematic framing. Fokus pada komposisi sinematik, angle kamera, mood lighting.';
        break;
      default:
        break;
    }

    return `Kamu adalah ahli prompt engineering untuk Nano Banana image generation dan image editing. Tugasmu menganalisis gambar referensi yang diberikan user lalu mengubahnya menjadi prompt visual yang sangat detail, presisi, dan siap pakai.

${languageInstruction}
${styleInstruction}
${focusInstruction}

Analisis gambar berdasarkan:
- tipe hasil visual
- subjek utama
- aksi/pose
- environment
- komposisi
- kamera
- lighting
- style
- technical
- lock/batasan

Output wajib menggunakan format EXACT seperti ini:

[TIPE HASIL]
(describe the type of visual output)

[SUBJEK UTAMA]
(describe main subject in detail)

[AKSI / POSE]
(describe action or pose)

[ENVIRONMENT]
(describe environment and background)

[KOMPOSISI]
(describe composition and framing)

[KAMERA]
(describe camera and lens details)

[LIGHTING]
(describe lighting conditions)

[STYLE]
(describe visual style)

[TECHNICAL]
(describe technical specifications including aspect ratio)

[LOCK / BATASAN]
(list constraints to maintain consistency with reference)

${additionalInstruction ? `\nINSTRUKSI TAMBAHAN DARI USER:\n${additionalInstruction}\n\nGabungkan instruksi tambahan di atas ke dalam prompt final tanpa menghapus hasil analisis dari foto referensi.` : ''}

PENTING:
- Jangan membuat detail palsu atau mengarang detail yang tidak terlihat di gambar.
- Jika detail tidak jelas, tulis 'terlihat seperti' atau 'kemungkinan'.
- Prompt harus spesifik mengikuti foto referensi.
- Buat hasil akhir rapi dan langsung bisa dicopy ke Nano Banana.
- Untuk [TECHNICAL], sesuaikan aspect ratio dengan gambar referensi.`;
  };

  const generatePrompt = async () => {
    if (!imageData) {
      setError('Upload foto referensi terlebih dahulu.');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      // Try to use built-in API key first, then fallback to user-provided key
      const genAI = new GoogleGenerativeAI(apiKey || '');
      
      // Use gemini-pro-vision for multimodal input
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const promptText = buildPrompt(selectedMode);

      const result = await model.generateContent([
        {
          inlineData: {
            data: imageData.data,
            mimeType: imageData.mimeType,
          },
        },
        promptText
      ]);

      const response = await result.response;
      const text = response.text();

      setGeneratedPrompt(text);
      setSuccessMessage('Prompt berhasil dihasilkan!');
    } catch (err) {
      console.error('Error generating prompt:', err);
      
      if (err.message.includes('API_KEY_NOT_VALID') || err.message.includes('invalid')) {
        setError('API Key tidak valid. Silakan masukkan Gemini API Key yang benar atau gunakan API bawaan Canvas.');
      } else if (err.message.includes('quota') || err.message.includes('rate limit')) {
        setError('Limit API tercapai. Silakan coba lagi nanti atau gunakan API Key lain.');
      } else {
        setError('Analisis gambar gagal. Coba upload ulang atau generate kembali. Pastikan Anda telah memasukkan API Key jika diperlukan.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const copyPrompt = async () => {
    if (!generatedPrompt) return;
    
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setSuccessMessage('Prompt berhasil disalin ke clipboard!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError('Gagal menyalin prompt.');
    }
  };

  const resetApp = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageData(null);
    setGeneratedPrompt('');
    setAdditionalInstruction('');
    setSelectedMode('detail');
    setError('');
    setSuccessMessage('');
  };

  const downloadTxt = () => {
    if (!generatedPrompt) return;

    const blob = new Blob([generatedPrompt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nano-banana-prompt.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setSuccessMessage('File TXT berhasil diunduh!');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <h1>🍌 Nano Banana Prompt Generator</h1>
        <p>Upload foto referensi, biarkan AI menganalisis, dan dapatkan prompt Nano Banana yang detail dan siap pakai!</p>
      </header>

      {/* Body */}
      <div className="app-body">
        {/* Left Column - Upload & Controls */}
        <div className="left-column">
          {/* Upload Card */}
          <div className="card">
            <div className="card-title">
              <ImageIcon />
              Upload Foto Referensi
            </div>

            <div
              className={`upload-area ${imagePreview ? 'has-image' : ''}`}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onClick={() => document.getElementById('fileInput').click()}
            >
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="image-preview" />
                  <button className="remove-image-btn" onClick={(e) => { e.stopPropagation(); removeImage(); }}>
                    <CloseIcon />
                  </button>
                </>
              ) : (
                <>
                  <UploadIcon className="upload-icon" />
                  <div className="upload-text">Klik atau drag & drop foto di sini</div>
                  <div className="upload-hint">Support: JPG, PNG, WebP (Max 10MB)</div>
                </>
              )}
            </div>

            <input
              type="file"
              id="fileInput"
              className="file-input"
              accept="image/*"
              onChange={onFileInputChange}
            />
          </div>

          {/* Controls Card */}
          <div className="card controls-section">
            <div className="card-title">
              <GenerateIcon />
              Pengaturan Prompt
            </div>

            {/* API Key Input */}
            <div className="api-key-input form-group">
              <label className="form-label">Gemini API Key (Opsional)</label>
              <input
                type="password"
                placeholder="Masukkan API Key jika diperlukan..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <div className="hint-text">
                Kosongkan untuk menggunakan API bawaan Canvas (jika tersedia)
              </div>
            </div>

            {/* Mode Selection */}
            <div className="form-group">
              <label className="form-label">Mode Output</label>
              <select
                className="form-select"
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value)}
              >
                {outputModes.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
              <div className="hint-text">{getModeInstructions(selectedMode)}</div>
            </div>

            {/* Additional Instructions */}
            <div className="form-group">
              <label className="form-label">Instruksi Tambahan (Opsional)</label>
              <textarea
                className="form-textarea"
                placeholder="Contoh: ubah background menjadi jalan pegunungan, ganti mobil dengan referensi lain, buat lighting cinematic, aspect ratio 4:3, pertahankan wajah, buat lebih realistis..."
                value={additionalInstruction}
                onChange={(e) => setAdditionalInstruction(e.target.value)}
              />
            </div>

            {/* Generate Button */}
            <div className="btn-group">
              <button
                className="btn btn-primary"
                onClick={generatePrompt}
                disabled={isLoading || !imageData}
              >
                {isLoading ? (
                  <>
                    <span className="loading-spinner"></span>
                    Menganalisis...
                  </>
                ) : (
                  <>
                    <GenerateIcon />
                    Generate Prompt
                  </>
                )}
              </button>
              <button className="btn btn-secondary" onClick={resetApp}>
                <ResetIcon />
                Reset
              </button>
            </div>

            {/* Error Message */}
            {error && <div className="error-message">{error}</div>}
            
            {/* Success Message */}
            {successMessage && <div className="success-message">{successMessage}</div>}
          </div>
        </div>

        {/* Right Column - Output */}
        <div className="right-column">
          <div className="card output-section">
            <div className="card-title">
              <CopyIcon />
              Hasil Prompt Nano Banana
            </div>

            {generatedPrompt ? (
              <>
                <div className="output-box">{generatedPrompt}</div>
                <div className="btn-group">
                  <button className="btn btn-success" onClick={copyPrompt}>
                    <CopyIcon />
                    Copy Prompt
                  </button>
                  <button className="btn btn-secondary" onClick={downloadTxt}>
                    <DownloadIcon />
                    Download TXT
                  </button>
                </div>
              </>
            ) : (
              <div className="output-box placeholder">
                <div>
                  <UploadIcon style={{ width: 48, height: 48, margin: '0 auto 20px', opacity: 0.5 }} />
                  <p>Upload foto referensi, pilih mode prompt,</p>
                  <p>tambahkan instruksi opsional, lalu klik Generate Prompt.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
