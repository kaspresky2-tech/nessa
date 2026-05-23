// إعدادات Firebase الحقيقية
const firebaseConfig = {
    apiKey: "AIzaSyCZqw9_svj6Qc9op6U6MqCLuuhbR-BTZm0",
    authDomain: "kkkk-aa173.firebaseapp.com",
    projectId: "kkkk-aa173",
    storageBucket: "kkkk-aa173.firebasestorage.app",
    messagingSenderId: "751348817218",
    appId: "1:751348817218:web:108d2b506f524332af7cdb",
    measurementId: "G-GYV2NVT3H6"
};

let db;
let isFirebaseConfigured = false;

try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    isFirebaseConfigured = true;
    console.log("Firebase initialized successfully.");
} catch (error) {
    console.error("Firebase initialization error:", error);
}

// بيانات وهمية للعرض في حال عدم ربط Firebase
const MOCK_QUIZZES = [
    {
        id: "quiz1",
        title: "اختبار علم التشريح (Anatomy)",
        description: "اختبار شامل لأساسيات علم التشريح البشري والأعضاء الرئيسية.",
        questionsCount: 3,
        dateAdded: new Date().toISOString()
    },
    {
        id: "quiz2",
        title: "علم الأدوية السريري (Pharmacology)",
        description: "أسئلة حول التفاعلات الدوائية وآلية عمل الأدوية الشائعة.",
        questionsCount: 2,
        dateAdded: new Date().toISOString()
    }
];

const MOCK_QUESTIONS = {
    "quiz1": [
        { q: "ما هو العضو المسؤول عن ضخ الدم في جسم الإنسان؟", a: "الكبد", b: "الرئتين", c: "القلب", d: "المعدة", correct: "C" },
        { q: "ما هو العظم الأطول في جسم الإنسان؟", a: "الكعبرة", b: "الفخذ", c: "الظنبوب", d: "العضد", correct: "B" },
        { q: "كم عدد غرف القلب في جسم الإنسان الطبيعي؟", a: "2", b: "3", c: "4", d: "5", correct: "C" }
    ],
    "quiz2": [
        { q: "أي من الأدوية التالية يُعتبر مضاداً حيوياً من فئة البنسلينات؟", a: "باراسيتامول", b: "أموكسيسيلين", c: "إيبوبروفين", d: "لوراتادين", correct: "B" },
        { q: "ما هو الاستخدام الأساسي لدواء الميتفورمين (Metformin)؟", a: "علاج ارتفاع ضغط الدم", b: "علاج السكري من النوع الثاني", c: "مسكن للألم", d: "مضاد للهيستامين", correct: "B" }
    ]
};
