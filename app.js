document.addEventListener('DOMContentLoaded', () => {
    fetchQuizzes();
    initLiveNotifications();
});

async function fetchQuizzes() {
    const loadingEl = document.getElementById('loading-quizzes');
    const gridEl    = document.getElementById('quizzes-grid');
    const emptyEl   = document.getElementById('empty-state');
    const statEl    = document.getElementById('total-quizzes-stat');

    try {
        let quizzes = [];

        if (isFirebaseConfigured) {
            const snapshot = await db.collection('quizzes').orderBy('dateAdded', 'desc').get();
            snapshot.forEach(doc => quizzes.push({ id: doc.id, ...doc.data() }));
        } else {
            await new Promise(r => setTimeout(r, 600));
            quizzes = MOCK_QUIZZES;
        }

        if (statEl) statEl.textContent = quizzes.length;
        loadingEl.classList.add('hidden');

        if (quizzes.length === 0) {
            emptyEl.classList.remove('hidden');
        } else {
            renderQuizzes(quizzes, gridEl);
            gridEl.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Error fetching quizzes:", error);
        loadingEl.innerHTML = '<p style="color:var(--error)">حدث خطأ أثناء جلب الاختبارات.</p>';
    }
}

function getQuizProgress(quizId, totalQuestions) {
    const saved = localStorage.getItem(`quizProgress_${quizId}`);
    if (!saved) return { answered: 0, score: 0, percent: 0, status: 'new' };
    const data  = JSON.parse(saved);
    const answers = data.answers || {};
    const answered = Object.keys(answers).length;
    if (answered === 0) return { answered: 0, score: 0, percent: 0, status: 'new' };
    if (answered >= totalQuestions) return { answered, score: calcScore(answers, quizId), percent: 100, status: 'done' };
    return { answered, score: calcScore(answers, quizId), percent: Math.round((answered / totalQuestions) * 100), status: 'inprogress' };
}

function calcScore(answers, quizId) {
    // Only available if questions are cached; just return answered count for display
    return Object.keys(answers).length;
}

function getStatusBadge(status) {
    if (status === 'done')       return '<span class="status-badge badge-done"><i class="fa-solid fa-circle-check"></i> مكتمل</span>';
    if (status === 'inprogress') return '<span class="status-badge badge-inprogress"><i class="fa-solid fa-clock-rotate-left"></i> قيد الحل</span>';
    return '<span class="status-badge badge-new"><i class="fa-solid fa-sparkles"></i> جديد</span>';
}

function renderQuizzes(quizzes, container) {
    container.innerHTML = '';
    quizzes.forEach(quiz => {
        const total    = quiz.questionsCount || 0;
        const progress = getQuizProgress(quiz.id, total);
        const card     = document.createElement('div');
        card.className = 'quiz-card';
        card.innerHTML = `
            <div class="quiz-card-header">
                <div class="quiz-icon"><i class="fa-solid fa-notes-medical"></i></div>
                <div class="quiz-card-title-area">
                    <div class="quiz-title">${quiz.title || 'اختبار'}</div>
                    ${getStatusBadge(progress.status)}
                </div>
            </div>

            ${progress.status !== 'new' ? `
            <div class="quiz-progress-row">
                <div class="quiz-mini-progress">
                    <div class="quiz-mini-progress-fill" style="width:${progress.percent}%"></div>
                </div>
                <span class="quiz-mini-progress-text">${progress.answered}/${total}</span>
            </div>` : ''}

            <p class="quiz-desc">${quiz.description || 'اختبر معلوماتك في هذا الاختبار الطبي.'}</p>

            <div class="quiz-meta">
                <span class="quiz-meta-item"><i class="fa-solid fa-list-ol"></i> ${total} أسئلة</span>
                <span class="quiz-meta-item"><i class="fa-solid fa-bolt"></i> نتيجة فورية</span>
                <span class="quiz-meta-item"><i class="fa-solid fa-infinity"></i> محاولات غير محدودة</span>
            </div>

            <div class="quiz-card-actions">
                <a href="quiz.html?id=${quiz.id}" class="btn btn-primary" style="flex:1;">
                    ${progress.status === 'done' ? '<i class="fa-solid fa-eye"></i> عرض الإجابات' :
                      progress.status === 'inprogress' ? '<i class="fa-solid fa-play"></i> متابعة' :
                      '<i class="fa-solid fa-play"></i> ابدأ الاختبار'}
                </a>
                ${progress.status !== 'new' ? `
                <button class="btn btn-ghost" onclick="retakeQuiz('${quiz.id}', this)" title="إعادة الاختبار">
                    <i class="fa-solid fa-rotate-right"></i>
                </button>` : ''}
            </div>
        `;
        container.appendChild(card);
    });
}

function retakeQuiz(quizId, btn) {
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'إعادة الاختبار؟',
            text: 'سيتم مسح إجاباتك الحالية وبدء الاختبار من الصفر.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'نعم، أعد الاختبار',
            cancelButtonText: 'إلغاء',
            confirmButtonColor: '#f43f5e'
        }).then(result => {
            if (result.isConfirmed) {
                localStorage.removeItem(`quizProgress_${quizId}`);
                window.location.href = `quiz.html?id=${quizId}`;
            }
        });
    } else {
        if (confirm('سيتم مسح إجاباتك الحالية. هل تريد المتابعة؟')) {
            localStorage.removeItem(`quizProgress_${quizId}`);
            window.location.href = `quiz.html?id=${quizId}`;
        }
    }
}
