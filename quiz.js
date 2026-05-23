let currentQuizId  = null;
let questions      = [];
let currentIndex   = 0;
let userAnswers    = {};  // { 0: 'A', 1: 'C', ... }

/* ───── INIT ───── */
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    currentQuizId = params.get('id');

    if (!currentQuizId) {
        Swal.fire({ icon:'error', title:'خطأ', text:'لم يتم تحديد الاختبار.', confirmButtonText:'العودة' })
            .then(() => window.location.href = 'index.html');
        return;
    }

    document.getElementById('next-btn').addEventListener('click', goNext);
    document.getElementById('prev-btn').addEventListener('click', goPrev);

    fetchQuizData();
});

/* ───── FETCH ───── */
async function fetchQuizData() {
    const loading = document.getElementById('quiz-loading');
    const area    = document.getElementById('quiz-area');

    try {
        if (isFirebaseConfigured) {
            const quizDoc = await db.collection('quizzes').doc(currentQuizId).get();
            if (!quizDoc.exists) throw new Error('not found');
            document.getElementById('quiz-title-display').textContent = quizDoc.data().title;

            const qSnap = await db.collection('quizzes').doc(currentQuizId).collection('questions').get();
            qSnap.forEach(d => questions.push(d.data()));
        } else {
            await new Promise(r => setTimeout(r, 400));
            const info = MOCK_QUIZZES.find(q => q.id === currentQuizId);
            if (!info) throw new Error('not found');
            document.getElementById('quiz-title-display').textContent = info.title;
            questions = [...(MOCK_QUESTIONS[currentQuizId] || [])];
        }

        if (!questions.length) {
            Swal.fire('تنبيه','هذا الاختبار لا يحتوي على أسئلة بعد.','warning')
                .then(() => window.location.href = 'index.html');
            return;
        }

        // Load saved progress from localStorage
        loadProgress();

        document.getElementById('total-q-num').textContent = questions.length;
        loading.classList.add('hidden');
        area.classList.remove('hidden');
        renderQuestion();

    } catch (e) {
        console.error(e);
        document.getElementById('quiz-loading').innerHTML = '<p style="color:var(--error)">حدث خطأ أثناء التحميل.</p>';
    }
}

/* ───── LOCAL STORAGE ───── */
function loadProgress() {
    const saved = localStorage.getItem(`quizProgress_${currentQuizId}`);
    if (saved) {
        const data = JSON.parse(saved);
        userAnswers  = data.answers  || {};
        currentIndex = data.currentIndex || 0;
        // Clamp in case questions changed
        if (currentIndex >= questions.length) currentIndex = 0;
    }
}

function saveProgress() {
    localStorage.setItem(`quizProgress_${currentQuizId}`, JSON.stringify({
        answers: userAnswers,
        currentIndex
    }));
}

/* ───── RENDER QUESTION ───── */
function renderQuestion() {
    const q = questions[currentIndex];

    // Tags & numbers
    document.getElementById('current-q-num').textContent = currentIndex + 1;
    document.getElementById('q-tag-num').textContent     = currentIndex + 1;
    document.getElementById('question-text').textContent  = q.q;

    // Progress bar
    document.getElementById('progress-bar').style.width =
        `${((currentIndex + 1) / questions.length) * 100}%`;

    // Score
    updateScoreDisplay();

    // Buttons
    document.getElementById('prev-btn').disabled = currentIndex === 0;
    const isLast = currentIndex === questions.length - 1;
    const nextBtn = document.getElementById('next-btn');
    nextBtn.innerHTML = isLast
        ? '<i class="fa-solid fa-flag-checkered"></i> عرض النتيجة'
        : 'التالي <i class="fa-solid fa-arrow-left"></i>';

    // Enable next only if this question was already answered
    nextBtn.disabled = !userAnswers[currentIndex];

    // Build options
    const container = document.getElementById('options-container');
    container.innerHTML = '';
    const opts = [
        { key:'A', text: q.a },
        { key:'B', text: q.b },
        { key:'C', text: q.c },
        { key:'D', text: q.d },
    ];
    opts.forEach(opt => {
        if (!opt.text) return;
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<div class="option-prefix">${opt.key}</div>${opt.text}`;
        btn.onclick = () => selectOption(opt.key);
        container.appendChild(btn);
    });

    // If already answered, re-show saved state
    if (userAnswers[currentIndex]) {
        applyAnswerStyles(userAnswers[currentIndex], q.correct);
        showFeedback(userAnswers[currentIndex] === q.correct, q);
    } else {
        hideFeedback();
    }
}

/* ───── SELECT OPTION ───── */
function selectOption(selectedKey) {
    const q = questions[currentIndex];
    userAnswers[currentIndex] = selectedKey;
    saveProgress();

    applyAnswerStyles(selectedKey, q.correct);
    showFeedback(selectedKey === q.correct, q);

    updateScoreDisplay();
    document.getElementById('next-btn').disabled = false;
}

function applyAnswerStyles(selectedKey, correctKey) {
    document.querySelectorAll('.option-btn').forEach(btn => {
        const key = btn.querySelector('.option-prefix').textContent.trim();
        btn.classList.remove('correct', 'wrong', 'selected');
        if (key === correctKey)                         btn.classList.add('correct');
        else if (key === selectedKey && selectedKey !== correctKey) btn.classList.add('wrong');
        else if (key === selectedKey)                   btn.classList.add('selected');
    });
}

/* ───── FEEDBACK ───── */
function showFeedback(isCorrect, q) {
    const area    = document.getElementById('feedback-area');
    const icon    = document.getElementById('feedback-icon');
    const title   = document.getElementById('feedback-title');
    const correct = document.getElementById('fb-correct-text');

    area.classList.remove('hidden', 'correct', 'wrong');
    area.classList.add(isCorrect ? 'correct' : 'wrong');
    icon.innerHTML = isCorrect
        ? '<i class="fa-solid fa-check"></i>'
        : '<i class="fa-solid fa-xmark"></i>';
    title.textContent = isCorrect ? 'إجابة صحيحة! أحسنت 🎉' : 'إجابة خاطئة!';

    if (!isCorrect) {
        const correctText = q[q.correct?.toLowerCase()] || '';
        correct.textContent = `الإجابة الصحيحة: ${q.correct} — ${correctText}`;
        correct.classList.remove('hidden');
    } else {
        correct.classList.add('hidden');
    }
}

function hideFeedback() {
    const area = document.getElementById('feedback-area');
    area.classList.add('hidden');
    area.classList.remove('correct','wrong');
    document.getElementById('fb-correct-text').classList.add('hidden');
}

/* ───── NAVIGATION ───── */
function goNext() {
    if (!userAnswers[currentIndex]) {
        Swal.fire({ toast:true, position:'top-end', icon:'warning', title:'اختر إجابة أولاً', timer:1800, showConfirmButton:false });
        return;
    }
    if (currentIndex < questions.length - 1) {
        currentIndex++;
        saveProgress();
        renderQuestion();
    } else {
        showResults();
    }
}

function goPrev() {
    if (currentIndex > 0) {
        currentIndex--;
        saveProgress();
        renderQuestion();
    }
}

/* ───── SCORE ───── */
function updateScoreDisplay() {
    let s = 0;
    questions.forEach((q, i) => { if (userAnswers[i] === q.correct) s++; });
    document.getElementById('score-display').textContent = s;
}

function calcFinalScore() {
    let s = 0;
    questions.forEach((q, i) => { if (userAnswers[i] === q.correct) s++; });
    return s;
}

/* ───── RESULTS ───── */
function showResults() {
    document.getElementById('quiz-area').classList.add('hidden');
    const resultsEl = document.getElementById('results-area');
    resultsEl.classList.remove('hidden');

    const score = calcFinalScore();
    const total = questions.length;
    const pct   = Math.round((score / total) * 100);

    document.getElementById('final-score-display').textContent = score;
    document.getElementById('final-total-display').textContent = total;
    document.getElementById('results-subtitle').textContent    = `لقد أجبت على ${total} سؤالاً`;

    // Grade
    const gradeEl = document.getElementById('results-grade');
    if (pct >= 90)      { gradeEl.textContent = '🌟 ممتاز'; gradeEl.style.cssText = 'background:#d1fae5;color:#065f46'; }
    else if (pct >= 75) { gradeEl.textContent = '👍 جيد جداً'; gradeEl.style.cssText = 'background:#dbeafe;color:#1e3a8a'; }
    else if (pct >= 60) { gradeEl.textContent = '✅ جيد'; gradeEl.style.cssText = 'background:#fef3c7;color:#92400e'; }
    else                { gradeEl.textContent = '📚 تحتاج لمراجعة'; gradeEl.style.cssText = 'background:#fee2e2;color:#991b1b'; }

    // Animate SVG ring
    const circumference = 2 * Math.PI * 60; // r=60 → 377
    const offset = circumference - (pct / 100) * circumference;
    setTimeout(() => {
        document.getElementById('score-ring-fill').style.strokeDashoffset = offset;
    }, 100);

    // Don't clear localStorage — user can browse back, but clicking Retake will clear
}


