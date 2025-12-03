const vision = require("@google-cloud/vision");
const {Translate} = require("@google-cloud/translate").v2;

const visionClient = new vision.ImageAnnotatorClient();
const translateClient = new Translate();

exports.analyzeImage = async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).send("");
  }

  try {
    const {image, targetLang = "uk"} = req.body;

    if (!image) {
      return res.status(400).json({error: "No image provided"});
    }

    const [result] = await visionClient.textDetection({
      image: {content: image},
    });

    const detectedText = result.fullTextAnnotation?.text;

    if (!detectedText) {
      return res.json({
        originalText: "",
        translatedText: "",
        message: "No text detected in image",
      });
    }

    const [translation] = await translateClient.translate(
      detectedText,
      targetLang,
    );

    res.json({
      originalText: detectedText,
      translatedText: translation,
      detectedLanguage: result.textAnnotations?.[0]?.locale || "unknown",
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      error: error.message,
      details: "Check cloud function logs for more info",
    });
  }
};
