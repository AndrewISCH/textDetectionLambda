const CREDS = {
  CLOUD_FUNCTION_URL:
    "https://europe-north1-cloudlambdaproject.cloudfunctions.net/analyzeImage",
};

let selectedFile = null;

const uploadArea = document.getElementById("uploadArea");
const imageInput = document.getElementById("imageInput");
const previewSection = document.getElementById("previewSection");
const imagePreview = document.getElementById("imagePreview");
const analyzeBtn = document.getElementById("analyzeBtn");
const loading = document.getElementById("loading");
const results = document.getElementById("results");
const errorDiv = document.getElementById("error");

uploadArea.addEventListener("click", () => imageInput.click());

uploadArea.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadArea.classList.add("drag-over");
});

uploadArea.addEventListener("dragleave", () => {
  uploadArea.classList.remove("drag-over");
});

uploadArea.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadArea.classList.remove("drag-over");

  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) {
    handleFileSelect(file);
  }
});

imageInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    handleFileSelect(file);
  }
});

function handleFileSelect(file) {
  selectedFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    imagePreview.src = e.target.result;
    uploadArea.style.display = "none";
    previewSection.style.display = "block";
    analyzeBtn.disabled = false;
  };
  reader.readAsDataURL(file);

  results.style.display = "none";
  errorDiv.style.display = "none";
}

function removeImage() {
  selectedFile = null;
  imageInput.value = "";
  uploadArea.style.display = "block";
  previewSection.style.display = "none";
  analyzeBtn.disabled = true;
  results.style.display = "none";
  errorDiv.style.display = "none";
}

async function analyzeImage() {
  if (!selectedFile) return;

  loading.style.display = "block";
  results.style.display = "none";
  errorDiv.style.display = "none";
  analyzeBtn.disabled = true;

  try {
    const base64Image = await fileToBase64(selectedFile);
    const targetLang = document.getElementById("targetLang").value;

    const response = await fetch(CREDS.CLOUD_FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image: base64Image,
        targetLang: targetLang,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error);
    }

    displayResults(data);
  } catch (error) {
    console.error("Error:", error);
    showError(`Failed to analyze image: ${error.message}`);
  } finally {
    loading.style.display = "none";
    analyzeBtn.disabled = false;
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function displayResults(data) {
  const {originalText, translatedText, detectedLanguage, message} = data;

  if (message) {
    showError(message);
    return;
  }

  const langNames = {
    en: "English",
    uk: "Ukrainian",
    pl: "Polish",
    de: "German",
    fr: "French",
    es: "Spanish",
  };

  document.getElementById("detectedLang").textContent = `Detected: ${
    langNames[detectedLanguage] || detectedLanguage || "Unknown"
  }`;

  document.getElementById("originalText").textContent =
    originalText || "No text detected";
  document.getElementById("translatedText").textContent =
    translatedText || "No translation available";

  results.style.display = "block";
  results.scrollIntoView({behavior: "smooth", block: "nearest"});
}

function showError(message) {
  errorDiv.textContent = `⚠️ ${message}`;
  errorDiv.style.display = "block";
  errorDiv.scrollIntoView({behavior: "smooth", block: "nearest"});
}
