import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for base64 images and audio files
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not defined");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. API: Đánh giá phát âm từ file ghi âm của người dùng (Audio Evaluation)
app.post("/api/chinese/evaluate-pronunciation", async (req: Request, res: Response): Promise<void> => {
  try {
    const { audioBase64, expectedText, pinyin } = req.body;
    if (!audioBase64) {
      res.status(400).json({ error: "Missing audio data" });
      return;
    }

    const ai = getAiClient();
    const prompt = `Bạn là một giáo viên dạy tiếng Trung bản xứ chuyên nghiệp. Hãy phân tích file âm thanh ghi âm phát âm của học viên Việt Nam dưới đây.
Học viên đang cố gắng nói câu này: "${expectedText}" (Pinyin: "${pinyin}").

Hãy đánh giá phát âm của họ chi tiết và trả về kết quả dưới dạng JSON có cấu trúc như sau:
{
  "score": <số từ 0 đến 100>,
  "fluency": <số từ 0 đến 100>,
  "pronunciation": <số từ 0 đến 100>,
  "toneFeedback": "<nhận xét về thanh điệu/tones của học viên, chỉ ra lỗi sai cụ thể ở từ nào nếu có, viết bằng tiếng Việt>",
  "pinyinFeedback": "<nhận xét về các nguyên âm/phụ âm phát âm chưa chuẩn, viết bằng tiếng Việt>",
  "generalFeedback": "<nhận xét chung và lời khuyên nâng cao, viết bằng tiếng Việt>",
  "tips": ["<mẹo 1>", "<mẹo 2>"]
}

Hãy phân tích cực kỳ chính xác và khắt khe nhưng mang tính khuyến khích học viên học tập.`;

    const audioPart = {
      inlineData: {
        mimeType: "audio/webm", // Usually MediaRecorder records webm or mp4/wav
        data: audioBase64,
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [audioPart, prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            fluency: { type: Type.INTEGER },
            pronunciation: { type: Type.INTEGER },
            toneFeedback: { type: Type.STRING },
            pinyinFeedback: { type: Type.STRING },
            generalFeedback: { type: Type.STRING },
            tips: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["score", "fluency", "pronunciation", "toneFeedback", "pinyinFeedback", "generalFeedback", "tips"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error evaluating pronunciation:", error);
    res.status(500).json({ error: error.message || "Failed to evaluate pronunciation" });
  }
});

// 2. API: Tra từ điển nhanh bằng Camera (OCR + Tra cứu)
app.post("/api/chinese/camera-lookup", async (req: Request, res: Response): Promise<void> => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      res.status(400).json({ error: "Missing image data" });
      return;
    }

    const ai = getAiClient();
    const prompt = `Bạn là một từ điển tiếng Trung thông minh tích hợp camera. Hãy phân tích bức ảnh này và tìm tất cả các chữ tiếng Trung (chữ Hán/Hanzi) xuất hiện trong ảnh.
Đối với chữ Hán tìm thấy, hãy thực hiện nhận diện OCR, phiên âm Pinyin, dịch nghĩa sang tiếng Việt, giải thích chi tiết ngữ cảnh sử dụng, và tách nghĩa từng từ nếu đó là một cụm từ/câu.

Hãy trả về kết quả dưới dạng JSON như sau:
{
  "detectedText": "<toàn bộ đoạn văn bản tiếng Trung nhận diện được>",
  "pinyin": "<phiên âm Pinyin tương ứng toàn bộ>",
  "translation": "<bản dịch tiếng Việt tương ứng toàn bộ>",
  "vocabularyBreakdown": [
    {
      "word": "<từ đơn hoặc từ ghép phát hiện được>",
      "pinyin": "<pinyin từ đó>",
      "vietnameseDefinition": "<nghĩa tiếng Việt chi tiết>",
      "hanyuviet": "<phiên âm Hán Việt>",
      "example": "<câu ví dụ tiếng Trung>",
      "examplePinyin": "<pinyin câu ví dụ>",
      "exampleTranslation": "<bản dịch ví dụ>"
    }
  ],
  "grammarNotes": "<phân tích ngữ pháp hoặc lưu ý sử dụng nếu có câu hoặc cụm từ dài, viết bằng tiếng Việt>"
}

Nếu trong ảnh không chứa bất kỳ chữ tiếng Trung nào, hãy trả về trường "detectedText" là rỗng "" và báo lỗi thân thiện trong "grammarNotes".`;

    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: imageBase64,
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedText: { type: Type.STRING },
            pinyin: { type: Type.STRING },
            translation: { type: Type.STRING },
            vocabularyBreakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  pinyin: { type: Type.STRING },
                  vietnameseDefinition: { type: Type.STRING },
                  hanyuviet: { type: Type.STRING },
                  example: { type: Type.STRING },
                  examplePinyin: { type: Type.STRING },
                  exampleTranslation: { type: Type.STRING }
                },
                required: ["word", "pinyin", "vietnameseDefinition", "hanyuviet"]
              }
            },
            grammarNotes: { type: Type.STRING }
          },
          required: ["detectedText", "pinyin", "translation", "vocabularyBreakdown", "grammarNotes"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in camera lookup:", error);
    res.status(500).json({ error: error.message || "Failed to process image lookup" });
  }
});

// 3. API: Sửa lỗi nét viết chữ Hán vẽ từ Canvas (Writing evaluation)
app.post("/api/chinese/check-writing", async (req: Request, res: Response): Promise<void> => {
  try {
    const { canvasImageBase64, targetCharacter } = req.body;
    if (!canvasImageBase64 || !targetCharacter) {
      res.status(400).json({ error: "Missing required parameters" });
      return;
    }

    const ai = getAiClient();
    const prompt = `Học viên đã vẽ chữ Hán "${targetCharacter}" trên bảng vẽ cảm ứng. Dưới đây là hình vẽ chữ Hán của họ.
Bạn là một thư pháp gia kiêm giáo viên dạy tiếng Trung. Hãy chấm điểm bức ảnh vẽ này so với chữ Hán chuẩn mực "${targetCharacter}".

Hãy phân tích kết cấu (layout), độ chính xác của các nét viết (stroke precision), thứ tự nét vẽ nếu có thể suy đoán, và nét cân đối tổng thể.
Trả về phản hồi dưới dạng JSON:
{
  "score": <số từ 0 đến 100>,
  "evaluation": "<nhận xét chi tiết về kết cấu, tỉ lệ chữ vẽ được bằng tiếng Việt>",
  "strokeFeedback": "<nhận xét về các nét cụ thể như nét phẩy, mác, ngang, sổ, móc... nét nào tốt nét nào xấu bằng tiếng Việt>",
  "isCorrect": <true nếu chữ nhận diện được đúng là chữ đó, ngược lại false>,
  "suggestions": ["<gợi ý cải thiện 1>", "<gợi ý cải thiện 2>"]
}`;

    const imagePart = {
      inlineData: {
        mimeType: "image/png",
        data: canvasImageBase64,
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            evaluation: { type: Type.STRING },
            strokeFeedback: { type: Type.STRING },
            isCorrect: { type: Type.BOOLEAN },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["score", "evaluation", "strokeFeedback", "isCorrect", "suggestions"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error evaluating writing:", error);
    res.status(500).json({ error: error.message || "Failed to evaluate writing" });
  }
});

// 4. API: Giao tiếp thực tế với AI (Chat Partner with Correction)
app.post("/api/chinese/chat", async (req: Request, res: Response): Promise<void> => {
  try {
    const { messages, scenario, level } = req.body;
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "Missing or invalid messages" });
      return;
    }

    const ai = getAiClient();
    
    // Scenario details
    const scenarioPrompt = `Kịch bản giao tiếp: "${scenario}". Cấp độ người học: "${level}".
Bạn đóng vai là đối tác trò chuyện người bản xứ Trung Quốc thân thiện trong tình huống này.
Nhiệm vụ của bạn:
1. Đọc tin nhắn mới nhất của người học (được viết bằng tiếng Trung, tiếng Việt hoặc Pinyin).
2. Sửa lỗi ngữ pháp, từ vựng hoặc cách diễn đạt trong tin nhắn đó của người học (nếu có lỗi). Giải thích ngắn gọn bằng tiếng Việt.
3. Trả lời lại bằng tiếng Trung đơn giản (phù hợp với trình độ ${level}), luôn đi kèm phiên âm Pinyin và bản dịch nghĩa tiếng Việt ở cuối.
4. Giữ cho cuộc hội thoại trôi chảy, đặt câu hỏi mở để người học có thể trả lời tiếp.

Hãy trả về phản hồi dưới dạng JSON:
{
  "aiResponse": "<Câu trả lời tiếng Trung của bạn>",
  "aiPinyin": "<Phiên âm Pinyin câu trả lời của bạn>",
  "aiTranslation": "<Bản dịch tiếng Việt của câu trả lời>",
  "userCorrection": "<Nhận xét chi tiết lỗi sai và sửa câu viết của người học sang dạng tự nhiên nhất (nếu câu người học tốt rồi thì khen ngợi họ bằng tiếng Việt), viết ngắn gọn>",
  "suggestedReplies": ["<Gợi ý câu trả lời mẫu 1 bằng tiếng Trung>", "<Gợi ý mẫu 2 bằng tiếng Trung>"]
}`;

    // Format previous messages for Gemini
    const formattedMessages = messages.map((m: any) => {
      return `${m.role === "user" ? "Học viên" : "Bạn (AI bản xứ)"}: ${m.text}`;
    }).join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `${scenarioPrompt}\n\nLịch sử trò chuyện:\n${formattedMessages}\n\nBạn hãy trả lời tin nhắn cuối cùng của Học viên dưới dạng JSON chuẩn.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            aiResponse: { type: Type.STRING },
            aiPinyin: { type: Type.STRING },
            aiTranslation: { type: Type.STRING },
            userCorrection: { type: Type.STRING },
            suggestedReplies: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["aiResponse", "aiPinyin", "aiTranslation", "userCorrection", "suggestedReplies"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error in conversation chat:", error);
    res.status(500).json({ error: error.message || "Failed to process chat" });
  }
});

// Serve frontend build or mount Vite dev middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

startServer();
