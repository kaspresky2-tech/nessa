document.addEventListener('DOMContentLoaded', async () => {
    
    if (!isFirebaseConfigured) {
        document.getElementById('firebase-warning').classList.remove('hidden');
        // Fallback for mock mode
        handlePasswordFallback();
        return;
    }

    try {
        const settingsRef = db.collection('admin').doc('settings');
        const doc = await settingsRef.get();

        if (!doc.exists || !doc.data().password) {
            // Setup new password for the first time
            Swal.fire({
                title: 'إعداد لأول مرة',
                text: 'الرجاء إنشاء كلمة مرور جديدة ومخصصة لك للوحة التحكم',
                input: 'password',
                inputPlaceholder: 'أدخل كلمة المرور الجديدة',
                icon: 'info',
                allowOutsideClick: false,
                allowEscapeKey: false,
                confirmButtonText: 'حفظ كلمة المرور',
                preConfirm: (newPassword) => {
                    if (!newPassword || newPassword.length < 4) {
                        Swal.showValidationMessage('يجب أن تتكون كلمة المرور من 4 أحرف على الأقل');
                    }
                    return newPassword;
                }
            }).then(async (result) => {
                if (result.isConfirmed) {
                    await settingsRef.set({ password: result.value }, { merge: true });
                    Swal.fire({
                        icon: 'success',
                        title: 'تم بنجاح',
                        text: 'تم حفظ كلمة المرور الخاصة بك. تذكرها جيداً للدخول في المرات القادمة!',
                        timer: 2000,
                        showConfirmButton: false
                    });
                    initAdminPanel();
                }
            });

        } else {
            const savedPassword = doc.data().password;
            // Ask for existing password
            Swal.fire({
                title: 'تسجيل الدخول',
                text: 'الرجاء إدخال كلمة مرور لوحة التحكم',
                input: 'password',
                inputPlaceholder: 'كلمة المرور',
                icon: 'lock',
                allowOutsideClick: false,
                allowEscapeKey: false,
                confirmButtonText: 'دخول',
                preConfirm: (password) => {
                    if (password !== savedPassword) {
                        Swal.showValidationMessage('كلمة المرور غير صحيحة');
                    }
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    initAdminPanel();
                }
            });
        }
    } catch (error) {
        console.error("Error checking password:", error);
        Swal.fire('خطأ', 'تعذر الاتصال بقاعدة البيانات. تأكد من أن قواعد الأمان (Rules) في Firestore تسمح بالقراءة والكتابة.', 'error');
    }
});

function handlePasswordFallback() {
    Swal.fire({
        title: 'تسجيل الدخول (وضع محاكاة)',
        text: 'بما أن Firebase غير متصل، كلمة المرور هي admin123',
        input: 'password',
        icon: 'lock',
        allowOutsideClick: false,
        confirmButtonText: 'دخول',
        preConfirm: (password) => {
            if (password !== 'admin123') Swal.showValidationMessage('كلمة المرور غير صحيحة');
        }
    }).then((result) => {
        if (result.isConfirmed) initAdminPanel();
    });
}

function initAdminPanel() {
    // Unhide the main admin content container after successful password verification
    const adminContent = document.getElementById('admin-content');
    if (adminContent) {
        adminContent.classList.remove('hidden');
    }

    if (!isFirebaseConfigured) {
        document.getElementById('firebase-warning').classList.remove('hidden');
    }

    const fileInput       = document.getElementById('excel-file');
    const fileNameDisplay = document.getElementById('file-name-display');
    const fileZone        = document.getElementById('file-zone');

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            fileNameDisplay.innerHTML = `<i class="fa-solid fa-file-check" style="color:var(--success)"></i> تم اختيار: ${e.target.files[0].name}`;
        } else {
            fileNameDisplay.textContent = 'اسحب الملف هنا أو اضغط للاختيار';
        }
    });

    // Drag-over visual effect
    if (fileZone) {
        fileZone.addEventListener('dragover', () => fileZone.classList.add('drag-over'));
        fileZone.addEventListener('dragleave', () => fileZone.classList.remove('drag-over'));
        fileZone.addEventListener('drop', () => fileZone.classList.remove('drag-over'));
    }

    document.getElementById('upload-form').addEventListener('submit', handleUpload);

    // Hook the Notification Form
    const notifForm = document.getElementById('notification-form');
    if (notifForm) {
        notifForm.addEventListener('submit', handleNotificationSend);
    }
}

async function handleUpload(e) {
    e.preventDefault();

    const title = document.getElementById('quiz-title').value.trim();
    const desc = document.getElementById('quiz-desc').value.trim();
    const file = document.getElementById('excel-file').files[0];

    if (!file) {
        Swal.fire('خطأ', 'الرجاء اختيار ملف Excel', 'error');
        return;
    }

    if (!isFirebaseConfigured) {
        Swal.fire({
            icon: 'info',
            title: 'وضع المحاكاة',
            text: 'نظام Firebase غير متصل. في الوضع الحقيقي، سيتم قراءة هذا الملف وحفظ الأسئلة في قاعدة البيانات.'
        });
        return;
    }

    // Process Excel File
    Swal.fire({
        title: 'جاري المعالجة...',
        text: 'يتم الآن قراءة وتحليل ملف الإكسيل',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        const reader = new FileReader();
        reader.onload = async function(e) {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            
            // Get first sheet
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // Convert to JSON
            const jsonData = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (jsonData.length < 2) {
                Swal.fire('خطأ', 'الملف فارغ أو لا يحتوي على أسئلة.', 'error');
                return;
            }

            const questions = parseExcelData(jsonData);
            
            if (questions.length === 0) {
                return; // Error already shown in parse function
            }

            // Save to Firebase
            await saveToFirebase(title, desc, questions);
            
        };
        reader.readAsArrayBuffer(file);
    } catch (error) {
        console.error(error);
        Swal.fire('خطأ', 'حدث خطأ أثناء قراءة الملف', 'error');
    }
}

function parseExcelData(data) {
    const questions = [];
    // Skip header row (index 0)
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!row || row.length === 0 || !row[0]) continue; // Skip empty rows

        const question = row[0];
        const optA = row[1];
        const optB = row[2];
        const optC = row[3];
        const optD = row[4];
        let correctOpt = row[5];

        if (!question || !optA || !optB || !correctOpt) {
            Swal.fire('خطأ في البيانات', `الصف رقم ${i + 1} يفتقص لبعض البيانات الأساسية.`, 'error');
            return [];
        }

        // Clean correct option to be A, B, C, or D
        correctOpt = String(correctOpt).trim().toUpperCase();
        if (!['A', 'B', 'C', 'D'].includes(correctOpt)) {
            Swal.fire('خطأ في البيانات', `الإجابة الصحيحة في الصف ${i + 1} يجب أن تكون حرفاً باللغة الإنجليزية (A, B, C, D). تم العثور على: ${correctOpt}`, 'error');
            return [];
        }

        questions.push({
            q: String(question),
            a: String(optA),
            b: String(optB),
            c: optC ? String(optC) : "",
            d: optD ? String(optD) : "",
            correct: correctOpt
        });
    }
    return questions;
}

async function saveToFirebase(title, description, questions) {
    try {
        Swal.fire({
            title: 'جاري الرفع...',
            text: 'يتم الآن حفظ الاختبار في قاعدة البيانات',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        // 1. Create Quiz Document
        const quizRef = await db.collection('quizzes').add({
            title: title,
            description: description,
            questionsCount: questions.length,
            dateAdded: firebase.firestore.FieldValue.serverTimestamp()
        });

        // 2. Add questions to subcollection (Batch Write is better for multiple documents)
        const batch = db.batch();
        questions.forEach(q => {
            const qRef = db.collection('quizzes').doc(quizRef.id).collection('questions').doc();
            batch.set(qRef, q);
        });

        await batch.commit();

        Swal.fire({
            icon: 'success',
            title: 'تم الرفع بنجاح!',
            text: `تم إضافة اختبار "${title}" مع ${questions.length} أسئلة بنجاح.`,
            confirmButtonText: 'العودة للرئيسية'
        }).then(() => {
            window.location.href = 'index.html';
        });

    } catch (error) {
        console.error("Firebase Save Error:", error);
        Swal.fire('خطأ', 'حدث خطأ أثناء حفظ البيانات في Firebase', 'error');
    }
}

async function handleNotificationSend(e) {
    e.preventDefault();

    const title = document.getElementById('notif-title').value.trim();
    const message = document.getElementById('notif-message').value.trim();
    const submitBtn = document.getElementById('notif-submit-btn');

    if (!isFirebaseConfigured) {
        Swal.fire({
            icon: 'info',
            title: 'وضع المحاكاة',
            text: 'نظام Firebase غير متصل. في الوضع الحقيقي، سيتم إرسال هذا الإشعار وتنبيه الطلاب بالصوت.'
        });
        return;
    }

    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الإرسال...';

        await db.collection('notifications').add({
            title: title,
            message: message,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        Swal.fire({
            icon: 'success',
            title: 'تم الإرسال بنجاح!',
            text: 'تم إرسال الإشعار وسيصل فوراً لجميع الطلاب مع صوت التنبيه.',
            confirmButtonText: 'رائع',
            confirmButtonColor: '#0ea5e9'
        });

        document.getElementById('notification-form').reset();
    } catch (error) {
        console.error("Error sending notification:", error);
        Swal.fire('خطأ', 'تعذر إرسال الإشعار. حاول مرة أخرى.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> إرسال الإشعار فورا';
    }
}
