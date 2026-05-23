// نظام الإشعارات الفورية للطلاب (MedQuiz Pro For BSNU)
let isNotifListenerInitialized = false;
const displayedNotifIds = new Set();
let isInitialLoad = true;

function playNotificationSound() {
    // 1. تشغيل صوت تركيبي فائق الجودة باستخدام Web Audio API (استجابة فورية بدون تحميل وبدون مشاكل CORS)
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            const ctx = new AudioContext();
            
            // نغمة ثنائية متناغمة (A5 و C#6) تعطي انطباعاً طبياً رقمياً أنيقاً
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            const gain2 = ctx.createGain();
            
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5
            gain1.gain.setValueAtTime(0.25, ctx.currentTime);
            gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
            
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(1108.73, ctx.currentTime); // C#6
            gain2.gain.setValueAtTime(0.12, ctx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
            
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            
            osc1.start(ctx.currentTime);
            osc1.stop(ctx.currentTime + 1.2);
            
            osc2.start(ctx.currentTime);
            osc2.stop(ctx.currentTime + 0.8);
        }
    } catch (e) {
        console.warn("Web Audio API Synthesizer is not fully supported yet on this browser.", e);
    }

    // 2. تشغيل نغمة رنين كلاسيكية من ملف صوتي كاحتياط لزيادة الواقعية
    try {
        const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav");
        audio.volume = 0.4;
        audio.play().catch(err => {
            console.log("Audio autoplay was prevented by browser policy. It will play once the student interacts with the page.", err);
        });
    } catch (e) {
        console.log("Audio file playback error:", e);
    }
}

function showNotificationToast(title, message) {
    // تشغيل صوت التنبيه الفوري
    playNotificationSound();

    // التحقق من تحميل SweetAlert2
    if (typeof Swal === 'undefined') {
        alert(`تنبيه هام: ${title}\n\n${message}`);
        return;
    }

    // إظهار تنبيه مركزي فاخر وصريح (NOTICE message) في منتصف الشاشة بدلاً من Toast جانبي صغير
    Swal.fire({
        title: `<div style="font-family:'Cairo',sans-serif; font-weight:800; color:var(--primary); font-size:1.45rem; line-height:1.4;"><i class="fa-solid fa-bell fa-bounce" style="margin-left: 10px; color: var(--warning);"></i> ${title}</div>`,
        html: `<div style="font-family:'Cairo',sans-serif; font-weight:600; color:var(--text); font-size:1.08rem; text-align:center; line-height:1.6; margin-top:15px; padding: 0 10px;">${message}</div>`,
        icon: 'info',
        iconColor: 'var(--primary)',
        background: 'var(--surface)',
        color: 'var(--text)',
        confirmButtonText: '<i class="fa-solid fa-circle-check" style="margin-left: 6px;"></i> حسناً، فهمت',
        confirmButtonColor: 'var(--primary)',
        customClass: {
            popup: 'premium-notice-popup',
            confirmButton: 'premium-notice-btn'
        },
        showClass: {
            popup: 'animate__animated animate__zoomIn animate__faster'
        },
        hideClass: {
            popup: 'animate__animated animate__zoomOut animate__faster'
        }
    });
}

function initLiveNotifications() {
    if (isNotifListenerInitialized) return;
    isNotifListenerInitialized = true;

    if (!isFirebaseConfigured) {
        console.log("Live notifications: Firebase is not configured (Mock Mode). Listener skipped.");
        return;
    }

    try {
        console.log("Initializing index-free live notification listener (Bulletproof NOTICE Mode)...");
        
        // استماع للتغييرات بدون استخدام orderBy لتجنب الحاجة لإنشاء كشافات (Indexes) وتفادي أي فشل اتصال نهائياً
        db.collection('notifications')
            .limit(50)
            .onSnapshot(snapshot => {
                // إذا كانت هذه اللقطة الأولى المحملة من السيرفر، نقوم بحفظ المعرفات الموجودة لتجنب إظهارها كإشعارات قديمة
                if (isInitialLoad) {
                    snapshot.forEach(doc => {
                        displayedNotifIds.add(doc.id);
                    });
                    isInitialLoad = false;
                    console.log("Live notifications listener initialized. Historical records ignored:", displayedNotifIds.size);
                    return;
                }

                snapshot.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        const doc = change.doc;
                        const data = doc.data();

                        // التحقق من أن المستند غير مكرر وأنه لم يتم عرضه
                        if (!displayedNotifIds.has(doc.id)) {
                            displayedNotifIds.add(doc.id);
                            
                            // نتحقق من وجود البيانات الأساسية قبل العرض
                            if (data.title && data.message) {
                                showNotificationToast(data.title, data.message);
                            }
                        }
                    }
                });
            }, error => {
                console.error("Firestore notification listener error:", error);
            });
    } catch (e) {
        console.error("Failed to initialize notifications listener:", e);
    }
}

// التشغيل التلقائي عند اكتمال تحميل عناصر الصفحة
document.addEventListener('DOMContentLoaded', () => {
    initLiveNotifications();
});
