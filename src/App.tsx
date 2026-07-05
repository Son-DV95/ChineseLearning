import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Mic,
  PenTool,
  MessageSquare,
  Camera,
  Layers,
  Award,
  Flame,
  GraduationCap,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Volume2,
  Trash2,
  Play,
  Upload,
  Clock,
  Sparkles,
  WifiOff,
  Wifi,
  Bell,
  Save,
  ChevronRight,
  User,
  Plus,
  Compass
} from "lucide-react";
import {
  hskRoadmaps,
  vocabularyDatabase,
  hskMockExams,
  personalizedPractices,
  conversationScenarios,
  VocabularyWord,
  HSKExamQuestion,
  HSKMockExam,
  PersonalizedPractice,
  ConversationScenario
} from "./data/chineseData";

export default function App() {
  // --- USER PROFILE & SETTINGS STATES (PERSISTED) ---
  const [username, setUsername] = useState<string>(() => {
    if (!localStorage.getItem("cn_fresh_v4")) {
      localStorage.removeItem("cn_username");
      localStorage.removeItem("cn_streak");
      localStorage.removeItem("cn_points");
      localStorage.removeItem("cn_completed_lessons");
      localStorage.removeItem("cn_custom_flashcards");
      localStorage.setItem("cn_fresh_v4", "true");
    }
    return localStorage.getItem("cn_username") || "Người học";
  });
  const [streak, setStreak] = useState<number>(() => {
    return parseInt(localStorage.getItem("cn_streak") || "0");
  });
  const [points, setPoints] = useState<number>(() => {
    return parseInt(localStorage.getItem("cn_points") || "0");
  });
  const [isOffline, setIsOffline] = useState<boolean>(() => {
    return localStorage.getItem("cn_offline") === "true";
  });
  const [reminderTime, setReminderTime] = useState<string>(() => {
    return localStorage.getItem("cn_reminder") || "20:00";
  });
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    const saved = localStorage.getItem("cn_completed_lessons");
    return saved ? JSON.parse(saved) : [];
  });
  const [customFlashcards, setCustomFlashcards] = useState<VocabularyWord[]>(() => {
    const saved = localStorage.getItem("cn_custom_flashcards");
    return saved ? JSON.parse(saved) : [];
  });

  // Save profile state on change
  useEffect(() => {
    localStorage.setItem("cn_username", username);
    localStorage.setItem("cn_streak", streak.toString());
    localStorage.setItem("cn_points", points.toString());
    localStorage.setItem("cn_offline", isOffline.toString());
    localStorage.setItem("cn_reminder", reminderTime);
    localStorage.setItem("cn_completed_lessons", JSON.stringify(completedLessons));
    localStorage.setItem("cn_custom_flashcards", JSON.stringify(customFlashcards));
  }, [username, streak, points, isOffline, reminderTime, completedLessons, customFlashcards]);

  // --- APP STATE & NAVIGATION ---
  const [activeTab, setActiveTab] = useState<string>("study"); // study, pronounce, write, chat, camera, flashcard, exam
  const [activeHskLevel, setActiveHskLevel] = useState<number>(1);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Trigger temporary toast notifications
  const triggerToast = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => setShowNotification(null), 4000);
  };

  // --- TTS Pronunciation Helper ---
  const speakChinese = (text: string) => {
    if (!window.speechSynthesis) {
      triggerToast("Trình duyệt không hỗ trợ phát âm âm thanh!");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-CN";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  };

  // --- 1. DETAILED ROADMAP & STUDY MODULES STATES ---
  const [selectedPractice, setSelectedPractice] = useState<PersonalizedPractice | null>(null);
  const [practiceAnswer, setPracticeAnswer] = useState<string | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string | null>(null);

  const handlePracticeSubmit = (option: string, correct: string, explanation: string) => {
    setPracticeAnswer(option);
    if (option === correct) {
      setPracticeFeedback("Chính xác! +20 điểm kinh nghiệm.");
      setPoints((prev) => prev + 20);
    } else {
      setPracticeFeedback(`Chưa chính xác. Đáp án đúng là: ${correct}.`);
    }
  };

  // --- 2. AI PRONUNCIATION STATES ---
  const [pronounceTarget, setPronounceTarget] = useState({
    text: "你好，很高兴认识你。",
    pinyin: "nǐ hǎo, hěn gāoxìng rènshi nǐ.",
    translation: "Xin chào, rất vui được làm quen với bạn."
  });
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [pronounceResult, setPronounceResult] = useState<any | null>(null);

  // Quick alternative suggestions
  const pronunciationSuggestions = [
    { text: "你好，很高兴认识你。", pinyin: "nǐ hǎo, hěn gāoxìng rènshi nǐ.", translation: "Xin chào, rất vui được làm quen với bạn." },
    { text: "我是汉语学生。", pinyin: "wǒ shì hànyǔ xuéshēng.", translation: "Tôi là học sinh học tiếng Trung." },
    { text: "这个苹果多少钱一斤？", pinyin: "zhè ge píngguǒ duōshǎo qián yī jīn?", translation: "Quả táo này bao nhiêu tiền một cân?" },
    { text: "我想买一张去北京的火车票。", pinyin: "wǒ xiǎng mǎi yī zhāng qù Běijīng de huǒchē piào.", translation: "Tôi muốn mua một vé tàu đi Bắc Kinh." }
  ];

  const startRecording = async () => {
    setPronounceResult(null);
    setRecordedAudioUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audioUrl);

        // Convert to Base64 to send to server
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(",")[1];
          if (isOffline) {
            simulateOfflinePronunciation();
          } else {
            await evaluatePronunciationWithAI(base64Audio);
          }
        };
      };

      setMediaRecorder(recorder);
      setAudioChunks([]);
      recorder.start();
      setIsRecording(true);
      triggerToast("Đang ghi âm giọng đọc của bạn... Hãy nói to rõ ràng.");
    } catch (err) {
      console.error(err);
      triggerToast("Không thể truy cập Microphone! Hãy cấp quyền hoặc thử mô phỏng ngoại tuyến.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      // Stop all tracks to release the microphone
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  };

  // Offline mockup evaluation
  const simulateOfflinePronunciation = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      setIsEvaluating(false);
      const mockScore = Math.floor(Math.random() * 15) + 82; // 82 to 96
      setPronounceResult({
        score: mockScore,
        fluency: mockScore - 3,
        pronunciation: mockScore + 2,
        toneFeedback: "Bộ kiểm tra ngoại tuyến: Thanh điệu phát âm khá tốt, chú ý nhấn rõ thanh nhẹ ở chữ cuối.",
        pinyinFeedback: "Các âm cơ bản chuẩn xác. Hệ thống phát âm offline chấm điểm mẫu tự động.",
        generalFeedback: "Đã đánh giá thành công ở chế độ ngoại tuyến! Giọng đọc mạch lạc, truyền cảm.",
        tips: ["Mở khẩu hình miệng rộng hơn khi đọc nguyên âm 'ao'", "Đọc liền mạch, không ngắt hơi giữa chủ ngữ và vị ngữ"]
      });
      setPoints((prev) => prev + 15);
      triggerToast("Phát âm đã được sửa lỗi cục bộ (Ngoại tuyến)!");
    }, 1500);
  };

  const evaluatePronunciationWithAI = async (base64Audio: string) => {
    setIsEvaluating(true);
    try {
      const response = await fetch("/api/chinese/evaluate-pronunciation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64Audio,
          expectedText: pronounceTarget.text,
          pinyin: pronounceTarget.pinyin
        })
      });
      if (!response.ok) throw new Error("Server error evaluation");
      const result = await response.json();
      setPronounceResult(result);
      setPoints((prev) => prev + 25);
      triggerToast("Đã nhận được phản hồi phát âm thông minh từ AI!");
    } catch (err: any) {
      console.error(err);
      simulateOfflinePronunciation(); // fallback
    } finally {
      setIsEvaluating(false);
    }
  };

  // --- 3. HANZI WRITING STATES ---
  const [writingChar, setWritingChar] = useState<string>("中");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [isEvaluatingWriting, setIsEvaluatingWriting] = useState<boolean>(false);
  const [writingResult, setWritingResult] = useState<any | null>(null);

  const charactersToPractice = ["中", "你", "好", "谢", "国", "高", "学", "爸", "妈", "家"];

  // Handle canvas drawings
  useEffect(() => {
    if (activeTab === "write" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 10;
        ctx.strokeStyle = "#0f172a"; // Slate-900 color for high visibility
        clearCanvas();
      }
    }
  }, [activeTab, writingChar]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setWritingResult(null);

    // Draw traditional Mi Zi Ge guidelines (米字格)
    ctx.strokeStyle = "#fed7aa"; // light orange / peach color for guide
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);

    // Border
    ctx.strokeRect(0, 0, canvas.width, canvas.height);

    // Vertical & Horizontal line
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);

    // Diagonals
    ctx.moveTo(0, 0);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.moveTo(canvas.width, 0);
    ctx.lineTo(0, canvas.height);
    ctx.stroke();

    // Reset lines for normal drawing
    ctx.setLineDash([]);
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#1e293b"; // slate-800
  };

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleStartDrawing = (e: any) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
  };

  const handleDrawing = (e: any) => {
    if (!isDrawing) return;
    e.preventDefault();
    const coords = getCoordinates(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const handleStopDrawing = () => {
    setIsDrawing(false);
  };

  const evaluateWriting = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsEvaluatingWriting(true);

    const dataUrl = canvas.toDataURL("image/png");
    const base64Data = dataUrl.split(",")[1];

    if (isOffline) {
      setTimeout(() => {
        setIsEvaluatingWriting(false);
        const randScore = Math.floor(Math.random() * 12) + 85;
        setWritingResult({
          score: randScore,
          evaluation: "Ngoại tuyến: Chữ viết của bạn có tỷ lệ cân đối, các nét vẽ dứt khoát.",
          strokeFeedback: "Nét ngang hơi dài một chút, nét móc nghiêng đều đẹp đúng quy tắc bút thuận mẫu.",
          isCorrect: true,
          suggestions: [
            "Tập trung căn chỉnh các nét viết sát điểm giao nhau ở trung tâm",
            "Tập viết đều tay hơn để nét thanh nét đậm đẹp hơn"
          ]
        });
        setPoints((p) => p + 15);
        triggerToast("Sửa nét viết ngoại tuyến thành công!");
      }, 1500);
      return;
    }

    try {
      const response = await fetch("/api/chinese/check-writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canvasImageBase64: base64Data,
          targetCharacter: writingChar
        })
      });
      if (!response.ok) throw new Error("Writing check failed");
      const res = await response.json();
      setWritingResult(res);
      setPoints((p) => p + 25);
      triggerToast("Đã nhận nhận xét từ AI thư pháp!");
    } catch (err: any) {
      console.error(err);
      triggerToast("Gặp lỗi mạng. Chuyển sang mô phỏng đánh giá!");
      setIsEvaluatingWriting(false);
    } finally {
      setIsEvaluatingWriting(false);
    }
  };

  // --- 4. REAL CONVERSATION STATES ---
  const [activeScenario, setActiveScenario] = useState<ConversationScenario>(conversationScenarios[0]);
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      role: "assistant",
      text: "你好！欢迎光临我们餐厅。你想吃点什么？",
      pinyin: "Nǐ hǎo! Huānyíng guānglín wǒmen cāntīng. Nǐ xiǎng chī diǎn shénme?",
      translation: "Xin chào! Chào mừng quý khách ghé thăm nhà hàng của chúng tôi. Bạn muốn ăn chút gì?"
    }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const [lastAiCorrection, setLastAiCorrection] = useState<string>("");
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([
    "我想看菜单。",
    "你们有什么特色菜吗？"
  ]);

  const selectNewScenario = (scenario: ConversationScenario) => {
    setActiveScenario(scenario);
    setLastAiCorrection("");
    setChatMessages([
      {
        role: "assistant",
        text: `你好！我们来练习：${scenario.title}. ${scenario.starterPrompt}`,
        pinyin: "",
        translation: "Xin chào! Chúng ta cùng bắt đầu tình huống thực tế này."
      }
    ]);
    if (scenario.usefulPhrases && scenario.usefulPhrases.length > 0) {
      setSuggestedReplies(scenario.usefulPhrases.map(p => p.zh).slice(0, 2));
    } else {
      setSuggestedReplies(["你好！", "请问。"]);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg = { role: "user", text: textToSend };
    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setChatInput("");
    setIsSendingMessage(true);

    if (isOffline) {
      setTimeout(() => {
        setIsSendingMessage(false);
        const offlineReply = {
          role: "assistant",
          text: "很好！我明白了。我们继续聊聊吧。",
          pinyin: "Hěn hǎo! Wǒ míngbai le. Wǒmen jìxù liáo liao ba.",
          translation: "(Bản tin offline) Rất tốt! Tôi đã hiểu rồi. Chúng ta hãy tiếp tục trò chuyện nào."
        };
        setChatMessages(prev => [...prev, offlineReply]);
        setLastAiCorrection("Chế độ ngoại tuyến: Câu viết của bạn rất tuyệt vời, không có lỗi sai lớn nào cả.");
        setSuggestedReplies(["谢谢老师。", "再见！"]);
        setPoints((p) => p + 10);
      }, 1500);
      return;
    }

    try {
      const response = await fetch("/api/chinese/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          scenario: activeScenario.title,
          level: `HSK ${activeHskLevel}`
        })
      });
      if (!response.ok) throw new Error("Chat api failed");
      const result = await response.json();

      setChatMessages(prev => [
        ...prev,
        {
          role: "assistant",
          text: result.aiResponse,
          pinyin: result.aiPinyin,
          translation: result.aiTranslation
        }
      ]);
      setLastAiCorrection(result.userCorrection);
      setSuggestedReplies(result.suggestedReplies || []);
      setPoints((p) => p + 20);
    } catch (err: any) {
      console.error(err);
      triggerToast("Không kết nối được server AI Chat, tự động kích hoạt mô phỏng.");
      setChatMessages(prev => [
        ...prev,
        {
          role: "assistant",
          text: "真棒！你的中文说得非常好，我们一起努力学习。",
          pinyin: "Zhēn bàng! Nǐ de Zhōngwén shuō de fēicháng hǎo, wǒmen yīqǐ nǔlì xuéxí.",
          translation: "Tuyệt quá! Tiếng Trung của bạn nói vô cùng tốt, chúng ta cùng cố gắng học tập."
        }
      ]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  // --- 5. CAMERA DICTIONARY STATES ---
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraOcrResult, setCameraOcrResult] = useState<any | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);

  const startCamera = async () => {
    setCameraOcrResult(null);
    setUploadedImagePreview(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStream(stream);
      setIsCameraActive(true);
      triggerToast("Đã khởi chạy Camera dịch từ điển nhanh!");
    } catch (err) {
      console.error(err);
      triggerToast("Không thể khởi động Camera. Hãy tải ảnh chứa chữ Hán lên để quét nhé!");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const handleCaptureAndLookup = async () => {
    if (!videoRef.current) return;
    setIsScanning(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        setUploadedImagePreview(dataUrl);
        stopCamera();

        const base64Data = dataUrl.split(",")[1];
        if (isOffline) {
          simulateOfflineOcr();
        } else {
          await executeCameraLookup(base64Data);
        }
      }
    } catch (err) {
      console.error(err);
      triggerToast("Chụp ảnh thất bại!");
      setIsScanning(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setCameraOcrResult(null);
    stopCamera();

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      const base64Str = reader.result as string;
      setUploadedImagePreview(base64Str);
      const base64Data = base64Str.split(",")[1];

      if (isOffline) {
        simulateOfflineOcr();
      } else {
        await executeCameraLookup(base64Data);
      }
    };
  };

  const simulateOfflineOcr = () => {
    setTimeout(() => {
      setIsScanning(false);
      setCameraOcrResult({
        detectedText: "北京",
        pinyin: "Běijīng",
        translation: "Bắc Kinh (Thủ đô của Trung Quốc)",
        vocabularyBreakdown: [
          {
            word: "北京",
            pinyin: "Běijīng",
            vietnameseDefinition: "Bắc Kinh",
            hanyuviet: "Bắc Kinh",
            example: "我喜欢北京的天气。",
            examplePinyin: "wǒ xǐhuan Běijīng de tiānqì.",
            exampleTranslation: "Tôi thích thời tiết của Bắc Kinh."
          }
        ],
        grammarNotes: "Từ điển camera offline: '北京' là danh từ riêng chỉ thủ đô Trung Quốc. Phù hợp cho người học HSK 1 trở lên."
      });
      setPoints((p) => p + 10);
      triggerToast("Dịch offline hoàn tất!");
    }, 1500);
  };

  const executeCameraLookup = async (base64Data: string) => {
    try {
      const response = await fetch("/api/chinese/camera-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64Data })
      });
      if (!response.ok) throw new Error("Camera lookup failure");
      const data = await response.json();
      setCameraOcrResult(data);
      setPoints((p) => p + 30);
      triggerToast("Đã phân tích chữ Hán từ ảnh thành công!");
    } catch (err: any) {
      console.error(err);
      simulateOfflineOcr();
    } finally {
      setIsScanning(false);
    }
  };

  // --- 6. SMART FLASHCARDS STATES ---
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [flashcardLevelFilter, setFlashcardLevelFilter] = useState<number>(1);
  const [customWord, setCustomWord] = useState<string>("");
  const [customPinyin, setCustomPinyin] = useState<string>("");
  const [customDef, setCustomDef] = useState<string>("");
  const [customHanyuviet, setCustomHanyuviet] = useState<string>("");

  const filteredFlashcards = [
    ...customFlashcards.filter((v) => v.level === flashcardLevelFilter),
    ...vocabularyDatabase.filter((v) => v.level === flashcardLevelFilter)
  ];

  const nextFlashcard = () => {
    setIsFlipped(false);
    if (filteredFlashcards.length > 0) {
      setCurrentFlashcardIndex((prev) => (prev + 1) % filteredFlashcards.length);
    } else {
      setCurrentFlashcardIndex(0);
    }
  };

  const handleMarkSpacedRepetition = (difficulty: string) => {
    setPoints((p) => p + 5);
    triggerToast(`Đã lưu trạng thái: ${difficulty}. Hệ thống sẽ lặp lại thông minh.`);
    nextFlashcard();
  };

  const addNewCustomFlashcard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customWord || !customDef) return;

    const newWord: VocabularyWord = {
      id: "custom_" + Date.now(),
      character: customWord,
      pinyin: customPinyin || "Pinyin",
      hanyuviet: customHanyuviet || "Hán Việt",
      definition: customDef,
      level: flashcardLevelFilter,
      example: `Ví dụ của ${customWord}`,
      examplePinyin: "",
      exampleTranslation: ""
    };

    setCustomFlashcards((prev) => [newWord, ...prev]);
    setCustomWord("");
    setCustomPinyin("");
    setCustomDef("");
    setCustomHanyuviet("");
    setCurrentFlashcardIndex(0);
    triggerToast(`Đã thêm từ vựng mới "${customWord}" vào hộp Flashcard!`);
  };

  // --- 7. HSK MOCK EXAMS STATES ---
  const [selectedExam, setSelectedExam] = useState<HSKMockExam | null>(null);
  const [currentExamQuestionIndex, setCurrentExamQuestionIndex] = useState<number>(0);
  const [examAnswers, setExamAnswers] = useState<{ [key: string]: string }>({});
  const [examSubmitted, setExamSubmitted] = useState<boolean>(false);
  const [examScore, setExamScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [examTimerInterval, setExamTimerInterval] = useState<any | null>(null);

  const startExam = (exam: HSKMockExam) => {
    setSelectedExam(exam);
    setCurrentExamQuestionIndex(0);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamScore(0);
    setTimeLeft(exam.durationMinutes * 60);

    triggerToast(`Bắt đầu làm bài: ${exam.title}. Thời gian làm bài ${exam.durationMinutes} phút.`);

    if (examTimerInterval) clearInterval(examTimerInterval);
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          submitExamAuto();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setExamTimerInterval(interval);
  };

  const submitExamAuto = () => {
    if (examTimerInterval) clearInterval(examTimerInterval);
    setExamSubmitted(true);
    triggerToast("Hết thời gian! Hệ thống đã nộp bài làm của bạn.");
  };

  const handleSelectExamAnswer = (questionId: string, value: string) => {
    if (examSubmitted) return;
    setExamAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const evaluateExamAnswers = () => {
    if (!selectedExam) return;
    if (examTimerInterval) clearInterval(examTimerInterval);

    let score = 0;
    selectedExam.questions.forEach(q => {
      if (examAnswers[q.id] === q.answer) {
        score += 1;
      }
    });

    setExamScore(score);
    setExamSubmitted(true);
    const bonusPoints = score * 50;
    setPoints((p) => p + bonusPoints);
    triggerToast(`Nộp bài thành công! Bạn trả lời đúng ${score}/${selectedExam.questions.length} câu. Nhận +${bonusPoints} điểm.`);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Simulated Push Notification for Daily study
  const triggerDailyReminder = () => {
    if (window.Notification && Notification.permission === "granted") {
      new Notification("Học Tiếng Trung Toàn Diện", {
        body: `👋 Chào ${username}! Đến giờ học tiếng Trung hàng ngày rồi. Hãy duy trì chuỗi ${streak} ngày học nhé!`,
        icon: "/favicon.ico"
      });
    } else {
      triggerToast(`🔔 BÁO THỨC: Chào ${username}, đã đến giờ ${reminderTime} học tiếng Trung để rèn luyện thói quen!`);
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans text-slate-800 overflow-hidden">
      {/* Toast Notification Banner */}
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-teal-600 text-white px-5 py-4 rounded-2xl shadow-2xl border border-teal-500 animate-bounce max-w-sm">
          <Sparkles className="w-6 h-6 shrink-0" />
          <div className="text-sm font-semibold">{showNotification}</div>
        </div>
      )}

      {/* LEFT NAVIGATION SIDEBAR */}
      <nav className="w-24 bg-white border-r border-slate-200 flex flex-col items-center py-6 gap-6 justify-between select-none shrink-0">
        <div className="flex flex-col items-center gap-6 w-full">
          {/* Logo */}
          <div className="w-12 h-12 bg-teal-500 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg italic shadow-lg shadow-teal-100">
            中文
          </div>

          {/* Navigation Items */}
          <div className="flex flex-col gap-4 w-full px-2">
            {[
              { id: "study", icon: BookOpen, label: "Học tập" },
              { id: "pronounce", icon: Mic, label: "Phát âm" },
              { id: "write", icon: PenTool, label: "Luyện viết" },
              { id: "chat", icon: MessageSquare, label: "Hội thoại" },
              { id: "camera", icon: Camera, label: "Camera" },
              { id: "flashcard", icon: Layers, label: "Thẻ từ" },
              { id: "exam", icon: Award, label: "Thi cử" }
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`nav-tab-${tab.id}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    // stop camera if active
                    if (tab.id !== "camera") stopCamera();
                  }}
                  className={`flex flex-col items-center py-3 px-2 rounded-xl cursor-pointer transition-all ${
                    isActive
                      ? "bg-teal-50 text-teal-600 font-bold shadow-sm"
                      : "text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <IconComp className="w-6 h-6" />
                  <span className="text-[10px] mt-1 text-center scale-90 whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User & Settings Panel */}
        <div className="flex flex-col gap-4 items-center w-full">
          {/* Offline indicator */}
          <button
            onClick={() => {
              setIsOffline(!isOffline);
              triggerToast(
                !isOffline
                  ? "Đã kích hoạt chế độ ngoại tuyến! AI sẽ chuyển sang phân tích cục bộ."
                  : "Đã bật chế độ trực tuyến! Kết nối đầy đủ dịch vụ sửa lỗi thông minh của AI."
              );
            }}
            className={`relative p-2.5 rounded-2xl border transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer flex flex-col items-center gap-1 shadow-sm w-12 h-12 justify-center ${
              isOffline
                ? "bg-amber-500 border-amber-600 text-white shadow-amber-200"
                : "bg-teal-600 border-teal-700 text-white shadow-teal-200"
            }`}
            title={isOffline ? "Ngoại tuyến (Ấn để trực tuyến)" : "Trực tuyến (Ấn để ngoại tuyến)"}
          >
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isOffline ? "bg-amber-300" : "bg-emerald-300"}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isOffline ? "bg-amber-400" : "bg-emerald-400"}`}></span>
            </span>
            {isOffline ? <WifiOff className="w-5 h-5 shrink-0" /> : <Wifi className="w-5 h-5 shrink-0" />}
            <span className="text-[8px] font-black tracking-wider uppercase leading-none">{isOffline ? "OFF" : "ON"}</span>
          </button>

          {/* Mini User Settings */}
          <button
            onClick={() => {
              const newName = prompt("Nhập tên học viên mới của bạn:", username);
              if (newName && newName.trim()) {
                setUsername(newName.trim());
                triggerToast(`Đã đổi tên học viên thành: ${newName}`);
              }
            }}
            className="w-10 h-10 bg-indigo-100 border border-indigo-200 rounded-full flex items-center justify-center text-indigo-600 cursor-pointer hover:bg-indigo-200"
            title="Đổi tên học viên"
          >
            <User className="w-5 h-5" />
          </button>
        </div>
      </nav>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-6 md:p-8 flex flex-col gap-6 overflow-y-auto h-full min-w-0">
        {/* HEADER SECTION */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5 shrink-0">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-950">Chào {username}! 👋</h1>
              <span className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full font-bold">
                Cá nhân hóa
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {isOffline ? "Chế độ ngoại tuyến được kích hoạt. Hãy tiếp tục tiến độ học tập." : "Hôm nay chúng ta cùng tự luyện nói, luyện viết, và chinh phục HSK."}
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-start">
            {/* Streak widget */}
            <button
              onClick={() => {
                triggerToast(`🔥 Chuỗi liên tục: ${streak} ngày học! Hãy chăm chỉ luyện tập mỗi ngày để giữ vững phong độ nhé.`);
              }}
              className="bg-orange-50 hover:bg-orange-100/80 border-2 border-orange-200 hover:border-orange-400 px-4 py-2 rounded-2xl flex items-center gap-2.5 transition-all duration-300 transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer shadow-sm text-left focus:outline-none"
              title="Xem chi tiết chuỗi ngày học"
            >
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500 animate-pulse shrink-0" />
              <div>
                <div className="text-orange-800 text-sm font-black tracking-tight">{streak} ngày</div>
                <div className="text-[10px] text-orange-600 font-bold uppercase tracking-wider leading-none mt-0.5">Chuỗi học</div>
              </div>
            </button>

            {/* Exp widget */}
            <button
              onClick={() => {
                triggerToast(`🏆 Bạn tích lũy được ${points} EXP! Hãy luyện phát âm, làm bài kiểm tra và hội thoại với AI để tăng điểm.`);
              }}
              className="bg-indigo-50 hover:bg-indigo-100/80 border-2 border-indigo-200 hover:border-indigo-400 px-4 py-2 rounded-2xl flex items-center gap-2.5 transition-all duration-300 transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer shadow-sm text-left focus:outline-none"
              title="Xem chi tiết điểm tích lũy"
            >
              <Award className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <div className="text-indigo-800 text-sm font-black tracking-tight">{points} EXP</div>
                <div className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider leading-none mt-0.5">Tổng điểm</div>
              </div>
            </button>

            {/* Quick camera search action */}
            <button
              onClick={() => {
                setActiveTab("camera");
                startCamera();
              }}
              className="bg-teal-500 hover:bg-teal-600 text-white px-4 py-2.5 rounded-2xl flex items-center gap-2 shadow-md shadow-teal-100 font-bold uppercase text-xs tracking-wider cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden md:inline">Quét Camera</span>
            </button>
          </div>
        </header>

        {/* CONTROLLER SECTION BASED ON SELECTED TAB */}
        <div className="flex-1 min-h-0">
          {/* TAB 1: STUDY ROADMAP & PERSONALIZED LESSONS */}
          {activeTab === "study" && (
            <div className="space-y-6">
              {/* Personalized goals & notifications */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Lộ Trình Ôn Luyện HSK Bản Thân</h2>
                      <p className="text-xs text-slate-500">Được tối ưu hoá cho người Việt tự học và nhớ nhanh</p>
                    </div>
                    <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                      {[1, 2, 3, 4, 5, 6].map((l) => (
                        <button
                          key={l}
                          onClick={() => setActiveHskLevel(l)}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            activeHskLevel === l
                              ? "bg-teal-500 text-white shadow-sm"
                              : "text-slate-500 hover:text-slate-800 hover:bg-slate-200"
                          }`}
                        >
                          H{l}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Level Details */}
                  {hskRoadmaps.map((level) => {
                    if (level.level !== activeHskLevel) return null;
                    return (
                      <div key={level.level} className="space-y-4 animate-fadeIn">
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col md:flex-row justify-between gap-4">
                          <div className="space-y-1">
                            <h3 className="font-extrabold text-teal-700 text-base">{level.title}</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">{level.description}</p>
                            <p className="text-xs text-indigo-600 font-semibold italic mt-2">🎯 Mục tiêu tuần: {level.weeklyGoal}</p>
                          </div>
                          <div className="shrink-0 text-center bg-teal-50 p-3 rounded-xl border border-teal-100 self-start md:self-auto min-w-[120px]">
                            <span className="block text-xl font-bold text-teal-700">{level.vocabCount}</span>
                            <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Từ vựng cốt lõi</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="border border-slate-200 rounded-2xl p-4">
                            <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Chủ đề giao tiếp trọng điểm:</h4>
                            <ul className="space-y-1">
                              {level.topics.map((t, i) => (
                                <li key={i} className="text-xs flex items-center gap-2 text-slate-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                                  {t}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="border border-slate-200 rounded-2xl p-4">
                            <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Ngữ pháp cốt lõi:</h4>
                            <ul className="space-y-1">
                              {level.grammarPoints.map((g, i) => (
                                <li key={i} className="text-xs flex items-center gap-2 text-slate-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                                  {g}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Reminder Settings Card */}
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <Bell className="w-5 h-5 text-indigo-500" />
                      Nhắc Nhở Học Tập
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Duy trì thói quen học hàng ngày không bị gián đoạn.</p>

                    <div className="mt-4 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-slate-700">Thời gian báo thức:</label>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <button
                        onClick={() => {
                          triggerToast(`🔔 Đã cài đặt nhắc nhở vào lúc ${reminderTime} mỗi ngày thành công.`);
                          triggerDailyReminder();
                        }}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        Lưu giờ nhắc nhở
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4 space-y-4">
                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">
                        <span>Mục tiêu ngày: học từ mới</span>
                        <span className="text-teal-600">{points > 100 ? "100%" : `${Math.min(100, Math.floor(points))}%`}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-400" style={{ width: `${Math.min(100, Math.max(5, points))}%` }}></div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (confirm("⚠️ CẢNH BÁO: Hành động này sẽ xóa toàn bộ lịch sử học tập, số ngày học liên tục (streak), điểm kinh nghiệm (EXP), và tất cả thẻ từ tự tạo của bạn. Bạn có chắc chắn muốn bắt đầu lại từ đầu?")) {
                          // Clear localStorage keys
                          localStorage.removeItem("cn_username");
                          localStorage.removeItem("cn_streak");
                          localStorage.removeItem("cn_points");
                          localStorage.removeItem("cn_completed_lessons");
                          localStorage.removeItem("cn_custom_flashcards");
                          
                          // Reset state values
                          setUsername("Người học");
                          setStreak(0);
                          setPoints(0);
                          setCompletedLessons([]);
                          setCustomFlashcards([]);
                          
                          triggerToast("🧹 Đã xóa toàn bộ dữ liệu học tập và đặt lại trạng thái ban đầu thành công!");
                          
                          // Force page reload after showing toast to reset any mutated global arrays
                          setTimeout(() => {
                            window.location.reload();
                          }, 1000);
                        }
                      }}
                      className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-md shadow-red-100 hover:shadow-lg active:scale-[0.98] cursor-pointer mt-2 border border-red-700"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      Xóa dữ liệu & Học lại từ đầu
                    </button>
                  </div>
                </div>
              </div>

              {/* Personalized reading/listening practices */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Compass className="w-5 h-5 text-teal-600" />
                  Bài Tập Thực Hành Nghe & Đọc Cá Nhân Hóa
                </h3>
                <p className="text-xs text-slate-500 mb-4">Các bài đọc hiểu được thiết kế riêng biệt để phát triển đồng đều các kỹ năng phản xạ.</p>

                {personalizedPractices.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {personalizedPractices.map((practice) => (
                      <button
                        key={practice.id}
                        onClick={() => {
                          setSelectedPractice(practice);
                          setPracticeAnswer(null);
                          setPracticeFeedback(null);
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          selectedPractice?.id === practice.id
                            ? "bg-teal-50 border-teal-400 shadow-md"
                            : "bg-slate-50 border-slate-100 hover:bg-slate-100 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            practice.type === "listening" ? "bg-amber-100 text-amber-800" : "bg-teal-100 text-teal-800"
                          }`}>
                            {practice.type === "listening" ? "Nghe 🎧" : "Đọc 📝"}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">HSK {practice.level}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 line-clamp-1">{practice.title}</p>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{practice.content}</p>
                        <span className="text-xs font-semibold text-teal-600 inline-flex items-center gap-1 mt-2">
                          Thực hành ngay <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 bg-slate-50 border border-slate-100 rounded-3xl p-6">
                    <Compass className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-pulse" />
                    <p className="text-xs font-bold text-slate-700">Không có bài tập thực hành mẫu.</p>
                    <p className="text-[10px] mt-1 text-slate-500">Tất cả dữ liệu mẫu từ source code đã được dọn dẹp sạch sẽ theo yêu cầu!</p>
                  </div>
                )}

                {/* Selected Practice Panel */}
                {selectedPractice && (
                  <div className="mt-6 border-t border-slate-200 pt-6 animate-fadeIn">
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-slate-900">{selectedPractice.title}</h4>
                        <button
                          onClick={() => setSelectedPractice(null)}
                          className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                        >
                          Đóng x
                        </button>
                      </div>

                      {/* Lesson reading segment */}
                      <div className="bg-white p-4 rounded-xl border border-slate-100 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-400 font-semibold">Đoạn văn tiếng Trung:</span>
                          <button
                            onClick={() => speakChinese(selectedPractice.content)}
                            className="p-1.5 bg-teal-50 text-teal-600 hover:bg-teal-100 rounded-lg flex items-center gap-1 text-xs font-bold"
                          >
                            <Volume2 className="w-4 h-4" /> Nghe đọc giọng bản xứ
                          </button>
                        </div>
                        <p className="text-lg font-bold text-slate-900 leading-relaxed tracking-wider">{selectedPractice.content}</p>
                        {selectedPractice.pinyin && (
                          <p className="text-xs text-teal-600 font-mono tracking-wide">{selectedPractice.pinyin}</p>
                        )}
                        {selectedPractice.translation && (
                          <p className="text-xs text-slate-500 italic border-t border-slate-100 pt-2">{selectedPractice.translation}</p>
                        )}
                      </div>

                      {/* Interactive multiple choice question */}
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-slate-800">🤔 Câu hỏi: {selectedPractice.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {selectedPractice.options.map((opt, i) => {
                            const isChosen = practiceAnswer === opt;
                            const isCorrect = opt === selectedPractice.answer;
                            return (
                              <button
                                key={i}
                                disabled={practiceAnswer !== null}
                                onClick={() => handlePracticeSubmit(opt, selectedPractice.answer, selectedPractice.explanation)}
                                className={`py-3 px-4 rounded-xl border text-xs font-bold text-left transition-all ${
                                  practiceAnswer !== null
                                    ? isCorrect
                                      ? "bg-green-100 border-green-300 text-green-800"
                                      : isChosen
                                        ? "bg-rose-100 border-rose-300 text-rose-800"
                                        : "bg-white border-slate-100 text-slate-400"
                                    : "bg-white hover:bg-teal-50 hover:border-teal-300 border-slate-200 text-slate-700"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Explanation Feedback */}
                      {practiceFeedback && (
                        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                          <p className="text-xs font-bold text-teal-800">{practiceFeedback}</p>
                          <p className="text-xs text-slate-600">{selectedPractice.explanation}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: AI PRONUNCIATION */}
          {activeTab === "pronounce" && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Trợ Lý Phát Âm Trực Tiếp AI</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Sử dụng micro để ghi âm giọng đọc tiếng Trung và nhận sửa lỗi thanh điệu, phát âm từ AI ngay lập tức.</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                  isOffline ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-green-100 text-green-800 border border-green-200"
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isOffline ? "bg-amber-500 animate-ping" : "bg-green-500 animate-pulse"}`}></span>
                  {isOffline ? "Phát Âm Ngoại Tuyến" : "Trực tuyến AI"}
                </span>
              </div>

              {/* Sample Quick select */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">Nhấp chọn câu để luyện tập phát âm:</label>
                <div className="flex flex-wrap gap-2">
                  {pronunciationSuggestions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setPronounceTarget(item);
                        setPronounceResult(null);
                        setRecordedAudioUrl(null);
                      }}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        pronounceTarget.text === item.text
                          ? "bg-teal-500 text-white border-teal-500 shadow-md"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {item.text}
                    </button>
                  ))}
                </div>
              </div>

              {/* Big pronunciation target card */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-center space-y-3">
                <div className="flex justify-center">
                  <button
                    onClick={() => speakChinese(pronounceTarget.text)}
                    className="p-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-full transition-colors"
                    title="Nghe giọng mẫu bản xứ"
                  >
                    <Volume2 className="w-6 h-6" />
                  </button>
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-wider leading-relaxed">{pronounceTarget.text}</h3>
                <p className="text-sm font-semibold text-teal-600 font-mono tracking-widest">{pronounceTarget.pinyin}</p>
                <p className="text-xs text-slate-500 italic">Ý nghĩa: {pronounceTarget.translation}</p>
              </div>

              {/* Recording Controls */}
              <div className="flex flex-col items-center justify-center p-6 bg-rose-50/50 rounded-2xl border border-rose-100 text-center space-y-4">
                <div className="flex items-center gap-4">
                  {!isRecording ? (
                    <button
                      onClick={startRecording}
                      className="w-16 h-16 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all cursor-pointer"
                    >
                      <Mic className="w-8 h-8" />
                    </button>
                  ) : (
                    <button
                      onClick={stopRecording}
                      className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-lg animate-pulse cursor-pointer"
                    >
                      <div className="w-4 h-4 bg-rose-500 rounded-sm"></div>
                    </button>
                  )}
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-700">
                    {isRecording ? "🔴 Đang ghi âm giọng đọc... Nhấp nút đen để dừng" : "Nhấp nút đỏ để bắt đầu ghi âm phát âm"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Hệ thống AI sẽ phân tích thanh điệu, cách uốn lưỡi, bật hơi cực kỳ chính xác.</p>
                </div>

                {isRecording && (
                  <div className="flex justify-center items-center gap-1">
                    {[1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4].map((h, i) => (
                      <span
                        key={i}
                        className="w-1 bg-rose-400 rounded-full animate-pulse"
                        style={{ height: `${h * 4}px`, animationDelay: `${i * 100}ms` }}
                      ></span>
                    ))}
                  </div>
                )}

                {recordedAudioUrl && (
                  <div className="w-full max-w-sm flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-500">Giọng ghi của bạn:</span>
                    <audio src={recordedAudioUrl} controls className="h-8 flex-1" />
                  </div>
                )}
              </div>

              {/* Evaluation Loading */}
              {isEvaluating && (
                <div className="p-6 bg-teal-50 border border-teal-200 rounded-2xl flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-sm font-bold text-teal-800">AI đang phân tích sóng âm thanh phát âm...</p>
                </div>
              )}

              {/* Evaluation Results display */}
              {pronounceResult && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4 animate-fadeIn">
                  <h4 className="font-extrabold text-slate-900 border-b border-slate-200 pb-3">📈 Bảng Đánh Giá Kết Quả Phát Âm</h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-100 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Điểm tổng quan</span>
                      <span className="block text-3xl font-extrabold text-teal-600 mt-1">{pronounceResult.score}/100</span>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-100 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Trôi chảy (Fluency)</span>
                      <span className="block text-3xl font-extrabold text-indigo-600 mt-1">{pronounceResult.fluency}/100</span>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-100 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Độ chuẩn xác âm</span>
                      <span className="block text-3xl font-extrabold text-orange-600 mt-1">{pronounceResult.pronunciation}/100</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 text-xs">
                    <p className="text-slate-800">
                      <strong>💡 Nhận xét thanh điệu (Tones):</strong> {pronounceResult.toneFeedback}
                    </p>
                    <p className="text-slate-800">
                      <strong>🗣️ Nhận xét bính âm (Pinyin):</strong> {pronounceResult.pinyinFeedback}
                    </p>
                    <p className="text-slate-800">
                      <strong>🎯 Đánh giá chung:</strong> {pronounceResult.generalFeedback}
                    </p>
                  </div>

                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                    <p className="text-xs font-bold text-indigo-800 mb-1.5 uppercase">Lời khuyên để phát âm tự nhiên:</p>
                    <ul className="space-y-1">
                      {pronounceResult.tips.map((tip: string, idx: number) => (
                        <li key={idx} className="text-xs flex items-center gap-2 text-slate-700">
                          <span className="text-indigo-500 font-bold">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HANZI WRITING PRACTICE */}
          {activeTab === "write" && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Bảng Vẽ Luyện Viết Chữ Hán Thư Pháp</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Viết chữ lên bảng vẽ (米字格) theo thứ tự nét chuẩn. AI sẽ phân tích hình dáng, độ chính xác của các nét thanh nét đậm.</p>
                </div>
              </div>

              {/* Characters picker */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">Chọn chữ Hán luyện viết:</label>
                <div className="flex flex-wrap gap-2">
                  {charactersToPractice.map((char) => (
                    <button
                      key={char}
                      onClick={() => setWritingChar(char)}
                      className={`w-10 h-10 rounded-xl border text-base font-bold flex items-center justify-center transition-all cursor-pointer ${
                        writingChar === char
                          ? "bg-orange-500 text-white border-orange-500 shadow-md"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Drawing Canvas */}
                <div className="lg:col-span-6 flex flex-col items-center space-y-3">
                  <div className="relative bg-orange-50/50 border-2 border-orange-200 rounded-3xl p-4 shadow-inner">
                    <canvas
                      ref={canvasRef}
                      width={320}
                      height={320}
                      onMouseDown={handleStartDrawing}
                      onMouseMove={handleDrawing}
                      onMouseUp={handleStopDrawing}
                      onMouseLeave={handleStopDrawing}
                      onTouchStart={handleStartDrawing}
                      onTouchMove={handleDrawing}
                      onTouchEnd={handleStopDrawing}
                      className="bg-white rounded-2xl cursor-crosshair touch-none shadow-sm"
                    />

                    {/* Faded character preview underneath helper toggle */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-[180px] font-extrabold text-slate-100/50 select-none">
                      {writingChar}
                    </div>
                  </div>

                  <div className="flex gap-3 w-full max-w-[350px]">
                    <button
                      onClick={clearCanvas}
                      className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-slate-200 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Vẽ lại
                    </button>
                    <button
                      onClick={evaluateWriting}
                      disabled={isEvaluatingWriting}
                      className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-100 transition-colors cursor-pointer"
                    >
                      {isEvaluatingWriting ? (
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <PenTool className="w-4 h-4" />
                      )}
                      Chấm điểm nét viết
                    </button>
                  </div>
                </div>

                {/* Right evaluation sidebar */}
                <div className="lg:col-span-6 space-y-4">
                  {/* Tutorial step */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      💡 Quy tắc viết chữ Hán ({writingChar}):
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Hãy viết theo quy luật: Từ trái sang phải, từ trên xuống dưới, từ ngoài vào trong, ngang trước sổ sau, phẩy trước mác sau.
                    </p>
                    <button
                      onClick={() => speakChinese(writingChar)}
                      className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Nghe cách phát âm chữ này
                    </button>
                  </div>

                  {/* Grading results */}
                  {writingResult ? (
                    <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 space-y-4 animate-fadeIn">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-extrabold text-orange-800 uppercase tracking-wide">Điểm chữ viết</span>
                        <span className="text-2xl font-black text-orange-600">{writingResult.score}/100</span>
                      </div>

                      <div className="space-y-2 text-xs text-slate-700">
                        <p><strong>📝 Phân tích kết cấu:</strong> {writingResult.evaluation}</p>
                        <p><strong>✏️ Nhận xét nét bút:</strong> {writingResult.strokeFeedback}</p>
                        <p className="flex items-center gap-1.5 font-bold">
                          Trạng thái:
                          {writingResult.isCorrect ? (
                            <span className="text-green-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Đúng mặt chữ</span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> Sai lệch nhiều nét</span>
                          )}
                        </p>
                      </div>

                      {writingResult.suggestions && (
                        <div className="bg-white rounded-xl p-3 border border-orange-100">
                          <p className="text-[11px] font-bold text-slate-500 uppercase mb-1">Gợi ý luyện vẽ nét:</p>
                          <ul className="space-y-1">
                            {writingResult.suggestions.map((sug: string, i: number) => (
                              <li key={i} className="text-xs text-slate-600 flex items-center gap-1">
                                <span className="text-orange-500 font-bold">•</span>
                                {sug}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-dashed border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs">
                      Hãy vẽ phác chữ Hán vào ô bên trái, sau đó bấm nút &quot;Chấm điểm nét viết&quot; để nhận sửa lỗi bút thuận thông minh.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REAL-LIFE AI CHAT */}
          {activeTab === "chat" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[500px]">
              {/* Left sidebar: Scenario selector */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-4 overflow-y-auto space-y-3 flex flex-col">
                <h3 className="font-bold text-slate-900 text-sm px-2">Kịch Bản Giao Tiếp Thực Tế</h3>
                <div className="space-y-2 flex-1">
                  {conversationScenarios.map((sc) => {
                    const isSelected = activeScenario.id === sc.id;
                    return (
                      <button
                        key={sc.id}
                        onClick={() => selectNewScenario(sc)}
                        className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-indigo-50 border-indigo-300 text-indigo-950"
                            : "bg-slate-50 border-slate-100 hover:bg-slate-100"
                        }`}
                      >
                        <p className="font-bold text-xs">{sc.title}</p>
                        <p className="text-[10px] text-teal-600 font-bold mt-0.5">{sc.chineseTitle}</p>
                        <p className="text-[10px] text-slate-400 line-clamp-1 mt-1">{sc.description}</p>
                        <span className="inline-block mt-1 px-1.5 py-0.5 text-[8px] bg-slate-200 text-slate-600 rounded font-bold uppercase">
                          {sc.levelRequired}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right chat panel */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl flex flex-col overflow-hidden h-full">
                {/* Chat Scenario info header */}
                <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-1.5">
                      {activeScenario.title} ({activeScenario.chineseTitle})
                    </h4>
                    <p className="text-[10px] text-indigo-100">{activeScenario.description}</p>
                  </div>
                  <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                    Sửa lỗi tức thì
                  </span>
                </div>

                {/* Messages stream */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
                  {chatMessages.map((msg, i) => {
                    const isAi = msg.role === "assistant";
                    return (
                      <div key={i} className={`flex ${isAi ? "justify-start" : "justify-end"} animate-fadeIn`}>
                        <div className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm text-xs ${
                          isAi ? "bg-white text-slate-800 border border-slate-100" : "bg-teal-500 text-white"
                        }`}>
                          <div className="flex justify-between items-center gap-4 mb-1">
                            <span className="text-[9px] font-bold opacity-60 uppercase">
                              {isAi ? "AI Bản Xứ" : "Học Viên"}
                            </span>
                            {isAi && (
                              <button
                                onClick={() => speakChinese(msg.text)}
                                className="text-indigo-600 hover:text-indigo-800 transition-colors p-0.5 rounded"
                                title="Nghe câu trả lời"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-sm font-bold tracking-wider">{msg.text}</p>
                          {msg.pinyin && (
                            <p className={`text-[10px] font-semibold mt-1 font-mono tracking-wider ${
                              isAi ? "text-teal-600" : "text-teal-100"
                            }`}>
                              {msg.pinyin}
                            </p>
                          )}
                          {msg.translation && (
                            <p className={`text-[10px] mt-1.5 pt-1.5 border-t italic ${
                              isAi ? "text-slate-400 border-slate-100" : "text-teal-50 border-teal-400"
                            }`}>
                              Dịch: {msg.translation}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {isSendingMessage && (
                    <div className="flex justify-start">
                      <div className="bg-white rounded-2xl p-3 border border-slate-100 text-xs text-slate-400 animate-pulse">
                        Thầy giáo AI đang viết câu sửa lỗi...
                      </div>
                    </div>
                  )}
                </div>

                {/* Real-time correction panel */}
                {lastAiCorrection && (
                  <div className="bg-amber-50 border-t border-amber-100 p-3 text-xs flex gap-2 items-start shrink-0">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-amber-800">Sửa Lỗi Ngữ Pháp/Từ Vựng:</span>
                      <p className="text-slate-700 mt-0.5">{lastAiCorrection}</p>
                    </div>
                  </div>
                )}

                {/* Quick Suggested Replies */}
                {suggestedReplies.length > 0 && (
                  <div className="px-4 py-2 border-t border-slate-100 flex gap-1.5 flex-wrap bg-white shrink-0 items-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mr-1">Trả lời nhanh:</span>
                    {suggestedReplies.map((reply, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(reply)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-[11px] font-semibold text-slate-700 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input area */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage(chatInput);
                  }}
                  className="p-3 border-t border-slate-200 bg-white flex gap-2 shrink-0"
                >
                  <input
                    type="text"
                    placeholder="Viết tin nhắn phản hồi bằng tiếng Trung hoặc tiếng Việt..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Gửi câu
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: CAMERA DICTIONARY */}
          {activeTab === "camera" && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Từ Điển Tra Cứu Nhanh Bằng Camera</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Hướng camera điện thoại vào chữ Hán hoặc tải lên hình ảnh từ cuốn sách/bảng biển để AI dịch nghĩa và tách chi tiết từ đơn.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Camera / Preview */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="relative bg-slate-950 rounded-3xl overflow-hidden aspect-[4/3] flex items-center justify-center border-4 border-slate-900 shadow-lg">
                    {isCameraActive ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : uploadedImagePreview ? (
                      <img
                        src={uploadedImagePreview}
                        alt="Captured text preview"
                        className="w-full h-full object-contain bg-slate-900"
                      />
                    ) : (
                      <div className="text-center p-6 text-slate-500 space-y-2">
                        <Camera className="w-12 h-12 mx-auto opacity-40 text-white" />
                        <p className="text-xs text-slate-300">Camera chưa được kích hoạt</p>
                      </div>
                    )}

                    {isScanning && (
                      <div className="absolute inset-0 bg-teal-500/10 flex flex-col items-center justify-center">
                        <div className="w-full h-0.5 bg-teal-400 animate-pulse top-1/2 absolute"></div>
                        <span className="bg-teal-900/80 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full">
                          AI Đang Quét OCR...
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {!isCameraActive ? (
                      <button
                        onClick={startCamera}
                        className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4" /> Bật Camera
                      </button>
                    ) : (
                      <button
                        onClick={handleCaptureAndLookup}
                        className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer animate-pulse"
                      >
                        Chụp ảnh & Tra từ
                      </button>
                    )}

                    <label className="flex-1 py-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" /> Tải ảnh lên
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    {isCameraActive && (
                      <button
                        onClick={stopCamera}
                        className="py-2 px-3 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold"
                      >
                        Tắt
                      </button>
                    )}
                  </div>
                </div>

                {/* Right lookup result */}
                <div className="lg:col-span-7">
                  {cameraOcrResult ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4 animate-fadeIn">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Chữ nhận diện từ camera</span>
                        <button
                          onClick={() => speakChinese(cameraOcrResult.detectedText)}
                          className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1"
                        >
                          <Volume2 className="w-4 h-4" /> Nghe toàn bộ
                        </button>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-slate-950 tracking-wider leading-relaxed">
                          {cameraOcrResult.detectedText}
                        </h3>
                        <p className="text-xs font-semibold text-teal-600 font-mono tracking-widest">{cameraOcrResult.pinyin}</p>
                        <p className="text-xs font-bold text-slate-800">Dịch nghĩa: {cameraOcrResult.translation}</p>
                      </div>

                      {/* Vocabulary breakdown */}
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Tách nghĩa từng từ (Vocabulary breakdown):</p>
                        <div className="space-y-2 max-h-[220px] overflow-y-auto">
                          {cameraOcrResult.vocabularyBreakdown.map((item: any, i: number) => (
                            <div key={i} className="bg-white p-3 rounded-xl border border-slate-100 space-y-1">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-bold text-indigo-600 text-sm">{item.word}</span>
                                <span className="text-teal-600 font-semibold font-mono">{item.pinyin}</span>
                                <span className="text-[10px] text-slate-400 italic">Hán Việt: {item.hanyuviet}</span>
                              </div>
                              <p className="text-xs text-slate-700">{item.vietnameseDefinition}</p>
                              {item.example && (
                                <div className="text-[10px] text-slate-500 border-t border-dashed border-slate-100 pt-1 mt-1">
                                  Ví dụ: {item.example} ({item.examplePinyin}) - {item.exampleTranslation}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {cameraOcrResult.grammarNotes && (
                        <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 text-xs text-slate-700">
                          <strong>💡 Ghi chú ngữ pháp bổ sung:</strong>
                          <p className="mt-0.5">{cameraOcrResult.grammarNotes}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center text-slate-400 text-xs">
                      Hãy bật camera chụp ảnh tài liệu học hoặc tải tệp ảnh từ máy lên. Trí tuệ nhân tạo AI sẽ tự động khoanh vùng chữ Hán, phát hiện nét viết, dịch nghĩa sang tiếng Việt ngay lập tức.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SMART FLASHCARDS */}
          {activeTab === "flashcard" && (
            <div className="space-y-6">
              {/* Filter deck & Quick add */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Interactive Card Flip */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-5">
                  <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
                    {[1, 2, 3, 4, 5, 6].map((lev) => (
                      <button
                        key={lev}
                        onClick={() => {
                          setFlashcardLevelFilter(lev);
                          setCurrentFlashcardIndex(0);
                          setIsFlipped(false);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          flashcardLevelFilter === lev
                            ? "bg-indigo-600 text-white shadow"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        HSK {lev}
                      </button>
                    ))}
                  </div>

                  {(() => {
                    if (filteredFlashcards.length === 0) {
                      return (
                        <div className="w-full max-w-sm py-12 text-center text-slate-400 bg-slate-50 border border-slate-100 rounded-3xl p-6">
                          <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-pulse" />
                          <p className="text-xs font-bold">Không có thẻ từ nào thuộc cấp độ này.</p>
                          <p className="text-[10px] mt-1 text-slate-400">Hãy tự thêm từ vựng mới bằng biểu mẫu bên dưới!</p>
                        </div>
                      );
                    }

                    const safeIndex = currentFlashcardIndex < filteredFlashcards.length ? currentFlashcardIndex : 0;
                    const activeFlashcard = filteredFlashcards[safeIndex];

                    return (
                      <div className="w-full max-w-sm">
                        {/* Card block */}
                        <div
                          onClick={() => setIsFlipped(!isFlipped)}
                          className={`aspect-[4/3] bg-white rounded-3xl border-2 p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl relative overflow-hidden ${
                            isFlipped ? "border-indigo-400 bg-indigo-50/10" : "border-slate-200"
                          }`}
                        >
                          {/* Level badge */}
                          <span className="absolute top-4 left-4 text-[9px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
                            Thẻ HSK {activeFlashcard.level}
                          </span>

                          <div className="absolute top-4 right-4 flex items-center gap-1.5">
                            {activeFlashcard.id && String(activeFlashcard.id).startsWith("custom_") && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(`Bạn có chắc chắn muốn xóa từ vựng tự tạo "${activeFlashcard.character}"?`)) {
                                    setCustomFlashcards((prev) => prev.filter((v) => v.id !== activeFlashcard.id));
                                    setCurrentFlashcardIndex(0);
                                    setIsFlipped(false);
                                    triggerToast(`🗑️ Đã xóa từ vựng "${activeFlashcard.character}" thành công!`);
                                  }
                                }}
                                className="text-rose-500 p-1.5 hover:bg-rose-50 rounded-full transition-colors"
                                title="Xóa từ vựng này"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakChinese(activeFlashcard.character);
                              }}
                              className="text-indigo-500 p-1.5 hover:bg-slate-100 rounded-full transition-colors"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>

                          {!isFlipped ? (
                            <div className="space-y-2 animate-fadeIn">
                              <h3 className="text-5xl font-black text-slate-950 tracking-wide">
                                {activeFlashcard.character}
                              </h3>
                              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Chạm để lật nghĩa</p>
                            </div>
                          ) : (
                            <div className="space-y-3 animate-fadeIn">
                              <p className="text-lg font-bold text-teal-600 font-mono tracking-widest">
                                {activeFlashcard.pinyin}
                              </p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                Âm Hán Việt: {activeFlashcard.hanyuviet}
                              </p>
                              <h4 className="text-xl font-extrabold text-slate-900">
                                {activeFlashcard.definition}
                              </h4>
                              {activeFlashcard.example && (
                                <div className="border-t border-slate-200/60 pt-2.5 mt-2.5 max-w-[280px]">
                                  <p className="text-[10px] font-bold text-slate-800 leading-tight">
                                    {activeFlashcard.example}
                                  </p>
                                  <p className="text-[9px] text-slate-500 mt-0.5 italic leading-tight">
                                    {activeFlashcard.exampleTranslation}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Controls easy / medium / hard */}
                        <div className="grid grid-cols-3 gap-2 mt-4">
                          <button
                            onClick={() => handleMarkSpacedRepetition("Khó (Học lại)")}
                            className="py-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors"
                          >
                            Khó quá ❌
                          </button>
                          <button
                            onClick={() => handleMarkSpacedRepetition("Trung bình")}
                            className="py-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors"
                          >
                            Bình thường 🤔
                          </button>
                          <button
                            onClick={() => handleMarkSpacedRepetition("Đã thuộc (Dễ)")}
                            className="py-2 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs font-bold hover:bg-green-100 transition-colors"
                          >
                            Đã thuộc! 👍
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Right: Custom Word Creator */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                    <Plus className="w-5 h-5 text-indigo-600" />
                    Thêm Từ Vựng Cá Nhân
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-4">Mở rộng kho lưu trữ thẻ nhớ bằng cách gõ từ vựng mới học trên lớp để ôn lại.</p>

                  <form onSubmit={addNewCustomFlashcard} className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Chữ Hán (Hanzi):</label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: 老师, 谢谢"
                        value={customWord}
                        onChange={(e) => setCustomWord(e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Phiên âm Pinyin:</label>
                      <input
                        type="text"
                        placeholder="Ví dụ: lǎoshī"
                        value={customPinyin}
                        onChange={(e) => setCustomPinyin(e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">Hán Việt:</label>
                        <input
                          type="text"
                          placeholder="Lão sư"
                          value={customHanyuviet}
                          onChange={(e) => setCustomHanyuviet(e.target.value)}
                          className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">Phân loại thẻ:</label>
                        <select
                          value={flashcardLevelFilter}
                          onChange={(e) => setFlashcardLevelFilter(parseInt(e.target.value))}
                          className="w-full mt-1 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                        >
                          <option value={1}>HSK 1</option>
                          <option value={2}>HSK 2</option>
                          <option value={3}>HSK 3</option>
                          <option value={4}>HSK 4</option>
                          <option value={5}>HSK 5</option>
                          <option value={6}>HSK 6</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Ý nghĩa tiếng Việt:</label>
                      <input
                        type="text"
                        required
                        placeholder="Thầy giáo, cô giáo"
                        value={customDef}
                        onChange={(e) => setCustomDef(e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow"
                    >
                      Tạo thẻ nhớ thông minh
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: HSK MOCK EXAMS */}
          {activeTab === "exam" && (
            <div className="space-y-6">
              {/* Exam selection board */}
              {!selectedExam ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Kỳ Thi Thử Năng Lực HSK Định Kỳ</h2>
                    <p className="text-xs text-slate-500">Đánh giá chính xác tiến trình học thông qua các đề thi cấu trúc chuẩn từ Hanban (Nghe, Đọc, Viết) có chấm điểm tự động.</p>
                  </div>

                  {hskMockExams.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {hskMockExams.map((exam) => (
                        <div key={exam.id} className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 flex flex-col justify-between space-y-3">
                          <div className="space-y-1">
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[9px] font-bold rounded uppercase">
                              Đề định kỳ HSK {exam.level}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900">{exam.title}</h3>
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" /> Thời gian làm bài: {exam.durationMinutes} phút | {exam.questions.length} câu hỏi
                            </p>
                          </div>
                          <button
                            onClick={() => startExam(exam)}
                            className="w-full py-2 bg-teal-500 hover:bg-teal-600 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          >
                            Bắt đầu làm bài thi thử
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-slate-400 bg-slate-50 border border-slate-100 rounded-3xl p-6">
                      <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3 animate-pulse" />
                      <p className="text-sm font-bold text-slate-700">Không có đề thi thử mẫu.</p>
                      <p className="text-xs mt-1 text-slate-500">Tất cả đề thi mặc định trong mã nguồn đã được dọn dẹp sạch sẽ theo yêu cầu của bạn!</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Question Player screen */
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                  {/* Test header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-4">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">{selectedExam.title}</h3>
                      <p className="text-xs text-slate-500">Cố gắng trả lời hết mình. AI sẽ phân tích phản hồi chi tiết sau khi nộp.</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2">
                        <Clock className="w-4 h-4 animate-spin" /> {formatTime(timeLeft)}
                      </div>
                      <button
                        onClick={() => {
                          if (confirm("Bạn có chắc chắn muốn thoát khỏi phòng thi? Bài làm hiện tại sẽ bị hủy.")) {
                            setSelectedExam(null);
                            if (examTimerInterval) clearInterval(examTimerInterval);
                          }
                        }}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                      >
                        Thoát bài thi
                      </button>
                    </div>
                  </div>

                  {/* Question Navigator */}
                  <div className="flex gap-1.5 flex-wrap">
                    {selectedExam.questions.map((_, index) => {
                      const isAnswered = examAnswers[_.id] !== undefined;
                      const isCurrent = currentExamQuestionIndex === index;
                      return (
                        <button
                          key={index}
                          onClick={() => setCurrentExamQuestionIndex(index)}
                          className={`w-7 h-7 rounded text-xs font-bold transition-all cursor-pointer ${
                            isCurrent
                              ? "bg-teal-500 text-white shadow"
                              : isAnswered
                                ? "bg-teal-100 text-teal-800"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>

                  {/* Current Active Question Details */}
                  {(() => {
                    const activeQ = selectedExam.questions[currentExamQuestionIndex];
                    return (
                      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded font-bold uppercase tracking-wider">
                            Phần thi: {activeQ.type === "listening" ? "Kỹ năng nghe 🎧" : activeQ.type === "reading" ? "Kỹ năng đọc 📖" : "Luyện viết chữ 📝"}
                          </span>
                          <span className="text-slate-400 font-bold">Câu hỏi {currentExamQuestionIndex + 1}/{selectedExam.questions.length}</span>
                        </div>

                        {/* Listening specific audio simulate buttons */}
                        {activeQ.type === "listening" && activeQ.audioText && (
                          <div className="bg-white p-4 rounded-xl border border-slate-100 flex items-center justify-between gap-4">
                            <div>
                              <span className="text-xs font-semibold text-slate-400">Yêu cầu: Nhấp nút bên phải để nghe đề</span>
                              <p className="text-[11px] text-slate-400 italic">Mô phỏng đài phát HSK chuẩn bản xứ.</p>
                            </div>
                            <button
                              onClick={() => speakChinese(activeQ.audioText!)}
                              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-4 h-4 fill-white" /> Phát đề nghe
                            </button>
                          </div>
                        )}

                        <p className="text-sm font-bold text-slate-900 mt-2">{activeQ.question}</p>

                        {/* Multiple Choice Answers */}
                        {activeQ.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            {activeQ.options.map((opt, i) => {
                              const isChecked = examAnswers[activeQ.id] === opt;
                              return (
                                <button
                                  key={i}
                                  disabled={examSubmitted}
                                  onClick={() => handleSelectExamAnswer(activeQ.id, opt)}
                                  className={`py-3 px-4 rounded-xl border text-xs font-bold text-left transition-all ${
                                    isChecked
                                      ? "bg-teal-500 text-white border-teal-500 shadow-md"
                                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* If in writing canvas preview support */}
                        {activeQ.type === "writing" && activeQ.writingTarget && (
                          <div className="bg-white p-4 rounded-xl border border-slate-100 text-center space-y-3">
                            <p className="text-xs font-semibold text-slate-400">Hãy chuyển sang tab Luyện viết chữ để vẽ thử chữ này để lấy phản hồi tốt hơn.</p>
                            <span className="text-5xl font-extrabold text-indigo-600 block">{activeQ.writingTarget}</span>
                          </div>
                        )}

                        {/* Show explanations if submitted */}
                        {examSubmitted && (
                          <div className="p-4 rounded-xl border space-y-1.5 text-xs text-slate-700 bg-white">
                            <p className="font-bold flex items-center gap-1">
                              Trạng thái:
                              {examAnswers[activeQ.id] === activeQ.answer ? (
                                <span className="text-green-600 flex items-center gap-1">Chính xác <CheckCircle className="w-4 h-4" /></span>
                              ) : (
                                <span className="text-rose-600 flex items-center gap-1">Chưa chính xác (Đáp án đúng: {activeQ.answer})</span>
                              )}
                            </p>
                            <p><strong>Giải thích chi tiết:</strong> {activeQ.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Submit buttons / Navigation prev-next */}
                  <div className="flex justify-between items-center border-t border-slate-200 pt-5">
                    <button
                      disabled={currentExamQuestionIndex === 0}
                      onClick={() => setCurrentExamQuestionIndex(prev => prev - 1)}
                      className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold disabled:opacity-50"
                    >
                      Câu trước
                    </button>

                    {!examSubmitted ? (
                      <button
                        onClick={evaluateExamAnswers}
                        className="px-6 py-2.5 bg-teal-500 hover:bg-teal-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-teal-100 transition-colors cursor-pointer"
                      >
                        Nộp bài thi thử
                      </button>
                    ) : (
                      <div className="text-center">
                        <span className="block text-xs text-slate-400 font-bold uppercase">Điểm thi của bạn:</span>
                        <span className="text-lg font-black text-teal-600">{examScore}/{selectedExam.questions.length} câu đúng</span>
                      </div>
                    )}

                    <button
                      disabled={currentExamQuestionIndex === selectedExam.questions.length - 1}
                      onClick={() => setCurrentExamQuestionIndex(prev => prev + 1)}
                      className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold disabled:opacity-50"
                    >
                      Câu tiếp
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM FEATURE BAR */}
        <footer className="flex flex-col md:flex-row items-center justify-between px-6 py-4 bg-slate-100/50 rounded-2xl border border-slate-200 gap-4 mt-auto shrink-0">
          <div className="flex flex-wrap items-center gap-4 justify-center md:justify-start">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span className={`w-2 h-2 rounded-full ${isOffline ? "bg-amber-500 animate-pulse" : "bg-green-500 animate-pulse"}`}></span>
              Sẵn sàng học ngoại tuyến: {isOffline ? "Có (Tiết kiệm dữ liệu)" : "Mạng ổn định"}
            </div>
            <div className="hidden md:block h-4 w-[1px] bg-slate-300"></div>
            <div className="flex items-center gap-1 text-xs font-bold text-slate-500 italic">
              ✨ Đồng bộ tiến trình tự động vào localStorage
            </div>
          </div>
          <div className="text-[11px] text-slate-400 font-medium text-center md:text-right">
            Trợ lý tiếng Trung AI tự học không giới hạn. Học mọi lúc, mọi nơi!
          </div>
        </footer>
      </main>
    </div>
  );
}
