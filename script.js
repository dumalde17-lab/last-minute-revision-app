const GEMINI_API_KEY = "your-gemini-api-key-here"; // Replace with your Gemini key
const MODEL_NAME = "gemini-1.5-pro";

async function processPDF() {
    const file = document.getElementById("pdfInput").files[0];
    const uploadFeedback = document.getElementById("uploadFeedback");
    const loadingOverlay = document.getElementById("loadingOverlay");

    if (!file) {
        alert("Please select a PDF file.");
        return;
    }

    loadingOverlay.style.display = "flex";
    uploadFeedback.textContent = "Processing PDF...";

    try {
        const text = await extractTextFromPDF(file);
        const shortText = text.slice(0, 4000); // limit for API safety

        const summary = await generateSummaryWithGemini(shortText);
        document.getElementById("summaryText").textContent = summary || "Summary not available.";

        const quiz = generateFillInTheBlanks(summary);
        displayQuiz(quiz);

        uploadFeedback.textContent = "PDF processed successfully!";
        showSection("summarySection");
    } catch (error) {
        console.error(error);
        uploadFeedback.textContent = "Error processing PDF.";
    } finally {
        loadingOverlay.style.display = "none";
    }
}

async function extractTextFromPDF(file) {
    const fileReader = new FileReader();
    return new Promise((resolve, reject) => {
        fileReader.onload = async function () {
            try {
                const typedarray = new Uint8Array(this.result);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                let text = "";

                for (let i = 1; i <= pdf.numPages; i++) {
                    let page = await pdf.getPage(i);
                    let content = await page.getTextContent();
                    text += content.items.map(item => item.str).join(" ") + " ";
                }

                resolve(text);
            } catch (err) {
                reject(err);
            }
        };
        fileReader.readAsArrayBuffer(file);
    });
}

async function generateSummaryWithGemini(text) {
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [
                        {
                            role: "user",
                            parts: [{ text: `Summarize this text in 200 words:\n\n${text}` }]
                        }
                    ]
                })
            }
        );

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || "Summary not available.";
    } catch (error) {
        console.error("Error generating summary:", error);
        return "Failed to generate summary.";
    }
}

function generateFillInTheBlanks(summary) {
    if (!summary) return "No summary available for quiz.";
    return summary
        .split(" ")
        .map((word, index) => (index % 7 === 0 ? "____" : word))
        .join(" ");
}

function displayQuiz(quizText) {
    document.getElementById("quizContainer").innerHTML = `<p>${quizText}</p>`;
}

function showSection(sectionId) {
    document.querySelectorAll(".section").forEach(section => section.classList.remove("active"));
    document.getElementById(sectionId).classList.add("active");
}
