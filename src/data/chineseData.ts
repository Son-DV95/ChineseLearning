export interface HSKLevel {
  level: number;
  title: string;
  vocabCount: number;
  description: string;
  weeklyGoal: string;
  topics: string[];
  grammarPoints: string[];
}

export interface VocabularyWord {
  id: string;
  character: string;
  pinyin: string;
  hanyuviet: string;
  definition: string;
  level: number;
  example: string;
  examplePinyin: string;
  exampleTranslation: string;
}

export interface HSKExamQuestion {
  id: string;
  type: "listening" | "reading" | "writing";
  audioText?: string; // For listening (we can read aloud via SpeechSynthesis)
  question: string;
  options?: string[];
  answer: string;
  pinyin?: string;
  translation?: string;
  writingTarget?: string; // For writing practice
  explanation: string;
}

export interface HSKMockExam {
  id: string;
  level: number;
  title: string;
  durationMinutes: number;
  questions: HSKExamQuestion[];
}

export interface PersonalizedPractice {
  id: string;
  level: number;
  type: "listening" | "reading";
  title: string;
  content: string; // Passage or transcription
  pinyin?: string;
  translation?: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface ConversationScenario {
  id: string;
  title: string;
  chineseTitle: string;
  description: string;
  iconName: string;
  starterPrompt: string;
  levelRequired: string;
  usefulPhrases: { zh: string; py: string; vi: string }[];
}

// 1. Lộ trình ôn luyện chi tiết cho từng cấp độ (HSK 1 - HSK 6)
export const hskRoadmaps: HSKLevel[] = [
  {
    level: 1,
    title: "HSK 1 - Sơ Cấp Khởi Đầu",
    vocabCount: 150,
    description: "Dành cho người mới bắt đầu. Hiểu và sử dụng được các cụm từ và câu đơn giản nhất để giao tiếp cơ bản hàng ngày.",
    weeklyGoal: "Học 15 từ mới & 2 cấu trúc ngữ pháp mỗi tuần. Hoàn thành lộ trình trong 6 tuần.",
    topics: [
      "Chào hỏi xã giao & Giới thiệu bản thân",
      "Số đếm, Ngày tháng & Thời gian",
      "Gia đình, nghề nghiệp & quốc tịch",
      "Mua sắm cơ bản & hỏi giá tiền"
    ],
    grammarPoints: [
      "Đại từ nhân xưng (我, 你, 他, 她)",
      "Cấu trúc khẳng định/phủ định với 是 và 不",
      "Trợ từ nghi vấn 吗",
      "Đại từ nghi vấn 什么, 谁, 哪儿"
    ]
  },
  {
    level: 2,
    title: "HSK 2 - Giao Tiếp Cơ Bản",
    vocabCount: 300,
    description: "Có khả năng giao tiếp đơn giản và trực tiếp về các chủ đề quen thuộc hằng ngày, công việc, mua sắm nâng cao.",
    weeklyGoal: "Học 25 từ mới & 3 cấu trúc ngữ pháp mỗi tuần. Hoàn thành lộ trình trong 8 tuần.",
    topics: [
      "Hẹn hò, đặt lịch hẹn & xin lỗi",
      "Hỏi đường, phương tiện giao thông & du lịch",
      "Ăn uống tại nhà hàng, gọi món & nhận xét mùi vị",
      "Thời tiết, sở thích & mô tả sức khỏe"
    ],
    grammarPoints: [
      "Trợ từ động thái 了 chỉ sự thay đổi hoặc hoàn thành",
      "So sánh bằng/hơn với 比 và 没有",
      "Phó từ chỉ tần suất (常常, 已经, 正在)",
      "Cấu trúc bổ ngữ chỉ kết quả cơ bản"
    ]
  },
  {
    level: 3,
    title: "HSK 3 - Trung Cấp Tự Tin",
    vocabCount: 600,
    description: "Có thể hoàn thành các nhiệm vụ giao tiếp cơ bản trong cuộc sống, học tập và công việc bằng tiếng Trung. Giao tiếp tự tin khi đi du lịch Trung Quốc.",
    weeklyGoal: "Học 40 từ mới & 4 cấu trúc ngữ pháp mỗi tuần. Hoàn thành lộ trình trong 10 tuần.",
    topics: [
      "Công sở, phỏng vấn xin việc & đàm phán cơ bản",
      "Giải trí, phim ảnh, âm nhạc & thể thao đại chúng",
      "Thuê nhà, dịch vụ ngân hàng & bưu điện",
      "Kế hoạch tương lai, ước mơ & bày tỏ quan điểm sâu sắc"
    ],
    grammarPoints: [
      "Cấu trúc nhấn mạnh 是...的",
      "Cấu trúc câu chữ 把 (把字句)",
      "Bổ ngữ xu hướng phức tạp (V + 起来/下去/出来)",
      "Liên từ liên kết phức tạp (虽然...但是..., 不仅...而且...)"
    ]
  },
  {
    level: 4,
    title: "HSK 4 - Trung Cao Cấp Độc Lập",
    vocabCount: 1200,
    description: "Có thể thảo luận về nhiều chủ đề bằng tiếng Trung và giao tiếp tương đối trôi chảy với người bản xứ. Đọc hiểu báo chí cơ bản.",
    weeklyGoal: "Học 60 từ mới mỗi tuần. Luyện tập viết các đoạn văn ngắn 100 chữ. Đọc hiểu văn bản trung bình.",
    topics: [
      "Văn hóa truyền thống Trung Hoa & lễ hội",
      "Khoa học công nghệ, mạng xã hội & bảo vệ môi trường",
      "Tâm lý học, mối quan hệ gia đình & ứng xử xã hội",
      "Giáo dục đại học, khởi nghiệp & tài chính cá nhân"
    ],
    grammarPoints: [
      "Câu bị động chữ 被 (被字句)",
      "Sự khác biệt giữa các phó từ cận nghĩa (竟然, 果然, 居然)",
      "Cấu trúc kết cấu song hành (一方面...另一方面...)",
      "Cách dùng bổ ngữ khả năng biểu thị giới hạn"
    ]
  },
  {
    level: 5,
    title: "HSK 5 - Cao Cấp Lưu Loát",
    vocabCount: 2500,
    description: "Có thể dễ dàng đọc báo chí, tạp chí tiếng Trung, thưởng thức phim ảnh tiếng Trung mà không cần phụ đề và diễn thuyết trôi chảy.",
    weeklyGoal: "Học 100 từ mới mỗi tuần. Thực hành đọc hiểu bài viết 500-800 chữ và viết tóm tắt.",
    topics: [
      "Kinh tế vĩ mô, đầu tư, thị trường chứng khoán Trung Quốc",
      "Triết học phương Đông, Đạo giáo, Nho giáo",
      "Y học cổ truyền (Trung y) và dưỡng sinh",
      "Vấn đề toàn cầu hóa, biến đổi khí hậu & tương lai nhân loại"
    ],
    grammarPoints: [
      "Cách dùng các quán ngữ cổ và thành ngữ (成语) thông dụng",
      "Từ nối mang tính văn viết cao (从而, 进而, 极其)",
      "Cấu trúc giả định kép phức tạp",
      "Nghệ thuật tu từ trong văn viết chính luận"
    ]
  },
  {
    level: 6,
    title: "HSK 6 - Tự Nhiên Như Người Bản Xứ",
    vocabCount: 5000,
    description: "Dễ dàng hiểu bất kỳ thông tin nào được nghe hoặc đọc bằng tiếng Trung. Diễn đạt suy nghĩ một cách cực kỳ lưu loát, chính xác.",
    weeklyGoal: "Nghiên cứu các bài luận chuyên ngành, luyện dịch song ngữ Việt - Trung văn bản chính trị/thương mại nâng cao.",
    topics: [
      "Văn học cổ điển Trung Quốc (Đường thi, Tống từ)",
      "Luật pháp quốc tế & Ngoại giao chính thức",
      "Trí tuệ nhân tạo, công nghệ sinh học & triết học hiện đại",
      "Địa lý, lịch sử các triều đại Trung Hoa"
    ],
    grammarPoints: [
      "Chỉnh sửa câu sai cấu trúc ngữ pháp cực khó (病句修改)",
      "Các hư từ cổ ngữ trong văn ngôn văn (之, 乎, 者, 也)",
      "Lược dịch và tóm tắt văn bản cực nhanh trong 10 phút",
      "Kỹ thuật viết báo cáo, nghị luận thấu đáo"
    ]
  }
];

// 2. Hệ thống ghi nhớ từ vựng thông minh Flashcards (HSK 1 - 6)
export const vocabularyDatabase: VocabularyWord[] = [];

// 3. Bài thi năng lực HSK định kỳ (HSK 1 - HSK 3)
export const hskMockExams: HSKMockExam[] = [];

// 4. Các bài tập thực hành nghe và đọc được cá nhân hóa
export const personalizedPractices: PersonalizedPractice[] = [];

// 5. Các kịch bản giao tiếp thực tế (Real-life Communication scenarios)
export const conversationScenarios: ConversationScenario[] = [
  {
    id: "s1",
    title: "Gọi món tại nhà hàng",
    chineseTitle: "在餐厅点菜",
    description: "Tập gọi món, yêu cầu hóa đơn và hỏi ý kiến phục vụ về món đặc sản bằng tiếng Trung.",
    iconName: "Utensils",
    starterPrompt: "Bạn đang bước vào nhà hàng ở Thượng Hải. Hãy chào nhân viên phục vụ (AI đóng vai) bằng tiếng Trung và hỏi món ăn nổi tiếng của quán.",
    levelRequired: "HSK 1 - 2",
    usefulPhrases: [
      { zh: "服务员，点菜！", py: "fúwùyuán, diǎncài!", vi: "Phục vụ ơi, gọi món!" },
      { zh: "你们有什么特色菜吗？", py: "nǐmen yǒu shénme tèsè cài ma?", vi: "Các bạn có món ăn đặc sắc nào không?" },
      { zh: "我不吃太辣 của nhà hàng.", py: "wǒ bù chī tài là de.", vi: "Tôi không ăn được cay quá." },
      { zh: "买单，谢谢！", py: "mǎidān, xièxie!", vi: "Thanh toán tiền, cảm ơn!" }
    ]
  },
  {
    id: "s2",
    title: "Nhận phòng tại Khách sạn",
    chineseTitle: "在酒店办理入住",
    description: "Hỏi phòng trống, thương lượng loại phòng, thời gian trả phòng và các dịch vụ đi kèm.",
    iconName: "Hotel",
    starterPrompt: "Bạn đã đặt một phòng đơn tại Bắc Kinh. Hãy nói với lễ tân khách sạn (AI) rằng bạn muốn nhận phòng và đưa hộ chiếu cho họ.",
    levelRequired: "HSK 2 - 3",
    usefulPhrases: [
      { zh: "我预订了一间单人房。", py: "wǒ yùdìng le yī jiān dānrén fáng.", vi: "Tôi đã đặt một phòng đơn." },
      { zh: "这是我的护照。", py: "zhè shì wǒ de hùzhào.", vi: "Đây là hộ chiếu của tôi." },
      { zh: "几点退房？", py: "jǐ diǎn tuìfáng?", vi: "Mấy giờ thì trả phòng?" },
      { zh: "房间里有无线网络吗？", py: "fángjiān lǐ yǒu wúxiàn wǎngluò ma?", vi: "Trong phòng có Wifi không?" }
    ]
  },
  {
    id: "s3",
    title: "Hỏi đường ở Bắc Kinh",
    chineseTitle: "在北京街头问路",
    description: "Hỏi vị trí của tàu điện ngầm hoặc bảo tàng, hỏi khoảng cách cách bao xa và cách đi bộ/xe bus.",
    iconName: "MapPin",
    starterPrompt: "Bạn đang bị lạc ở gần Tử Cấm Thành. Hãy hỏi người đi đường (AI) hướng đi đến ga tàu điện ngầm gần nhất.",
    levelRequired: "HSK 2",
    usefulPhrases: [
      { zh: "请问，最近的地铁站在哪儿？", py: "qǐngwèn, zuìjìn de dìtiězhàn zài nǎ'r?", vi: "Cho hỏi, ga tàu điện ngầm gần nhất ở đâu?" },
      { zh: "一直往前走吗？", py: "yīzhí wǎng qián zǒu ma?", vi: "Đi thẳng về phía trước đúng không?" },
      { zh: "离这里远不远？", py: "lí zhèlǐ yuǎn bù yuǎn?", vi: "Cách nơi này xa không?" },
      { zh: "谢谢你的指路！", py: "xièxie nǐ de zhǐlù!", vi: "Cảm ơn bạn đã chỉ đường!" }
    ]
  },
  {
    id: "s4",
    title: "Mặc cả mua sắm ở Quảng Châu",
    chineseTitle: "在广州 market 砍价",
    description: "Đàm phán giá cả mua quần áo, đồ lưu niệm, xin giảm giá và thương lượng phương thức thanh toán.",
    iconName: "ShoppingBag",
    starterPrompt: "Bạn muốn mua một món đồ lưu niệm có giá niêm yết 150 tệ. Hãy mặc cả giảm xuống 80 tệ với chủ cửa hàng (AI).",
    levelRequired: "HSK 2 - 4",
    usefulPhrases: [
      { zh: "this too expensive, cheap a bit.", py: "zhè ge tài guì le, piányi yīdiǎn ba.", vi: "Cái này đắt quá, rẻ một chút đi." },
      { zh: "打折吗？", py: "dǎzhé ma?", vi: "Có giảm giá không?" },
      { zh: "八十块钱卖不卖？", py: "bāshí kuài qián mài bù mài?", vi: "80 tệ có bán không?" },
      { zh: "我可以微信支付吗？", py: "wǒ kěyǐ wēixìn zhīfù ma?", vi: "Tôi có thể thanh toán bằng WeChat không?" }
    ]
  },
  {
    id: "s5",
    title: "Phỏng vấn xin việc bằng tiếng Trung",
    chineseTitle: "用中文进行面试",
    description: "Phỏng vấn xin việc cho vị trí trợ lý giám đốc hoặc biên dịch viên tiếng Trung, giới thiệu bản thân.",
    iconName: "Briefcase",
    starterPrompt: "Bạn đang phỏng vấn vào vị trí Trợ lý Giám đốc tại một công ty công nghệ lớn ở Thượng Hải. Hãy tự giới thiệu ngắn gọn bản thân (AI đóng vai nhà tuyển dụng).",
    levelRequired: "HSK 3 - 5",
    usefulPhrases: [
      { zh: "您好，我很荣幸能参加这次面试。", py: "Nínhǎo, wǒ hěn róngxìng néng cānjiā zhècì miànshì.", vi: "Chào ông/bà, tôi rất vinh hạnh được tham gia buổi phỏng vấn này." },
      { zh: "我有两年的外贸 công việc kinh nghiệm.", py: "Wǒ yǒu liǎng nián de wàimào gōngzuò jīngyàn.", vi: "Tôi có 2 năm kinh nghiệm làm việc thương mại quốc tế." },
      { zh: "我的专业 là Tiếng Trung ứng dụng.", py: "Wǒ de zhuānyè shì yìngyòng hànyǔ.", vi: "Chuyên ngành của tôi là tiếng Trung ứng dụng." },
      { zh: "我对这个职位非常感兴趣。", py: "Wǒ duì zhège zhíwèi fēicháng gǎn xìngqù.", vi: "Tôi cực kỳ quan tâm hứng thú với vị trí công việc này." }
    ]
  }
];
