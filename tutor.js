/* LanguageKuran — Quran reading course with a rule-based tutor.
   All knowledge is fixed in this file (no AI model, no server): letters,
   rules and questions are generated from vetted data, so answers are
   always correct by construction. */
(function () {
  "use strict";

  /* ───────────────────────── Data ───────────────────────── */

  const AUDIO = "https://audio.qurancdn.com/";
  const RTL = /^(ar|fa|ur|he|iw|ps|sd|ug|yi|dv|ckb)$/;
  const STORE = "lk-course-v1";
  const ZWJ = "‍";
  const FATHA = "َ", KASRA = "ِ", DAMMA = "ُ", SUKUN = "ْ",
    SHADDA = "ّ", FATHATAN = "ً", KASRATAN = "ٍ", DAMMATAN = "ٌ";

  // [letter, English name, Turkish name, Arabic name, IPA, transliteration]
  const LET = [
    ["ا", "Alif", "Elif", "ألف", "aː · ʔ", "ā"],
    ["ب", "Bāʾ", "Be", "باء", "b", "b"],
    ["ت", "Tāʾ", "Te", "تاء", "t", "t"],
    ["ث", "Thāʾ", "Se", "ثاء", "θ", "th"],
    ["ج", "Jīm", "Cim", "جيم", "d͡ʒ", "j"],
    ["ح", "Ḥāʾ", "Ha", "حاء", "ħ", "ḥ"],
    ["خ", "Khāʾ", "Hı", "خاء", "x", "kh"],
    ["د", "Dāl", "Dal", "دال", "d", "d"],
    ["ذ", "Dhāl", "Zel", "ذال", "ð", "dh"],
    ["ر", "Rāʾ", "Ra", "راء", "r", "r"],
    ["ز", "Zāy", "Ze", "زاي", "z", "z"],
    ["س", "Sīn", "Sin", "سين", "s", "s"],
    ["ش", "Shīn", "Şın", "شين", "ʃ", "sh"],
    ["ص", "Ṣād", "Sad", "صاد", "sˤ", "ṣ"],
    ["ض", "Ḍād", "Dad", "ضاد", "dˤ", "ḍ"],
    ["ط", "Ṭāʾ", "Tı", "طاء", "tˤ", "ṭ"],
    ["ظ", "Ẓāʾ", "Zı", "ظاء", "ðˤ", "ẓ"],
    ["ع", "ʿAyn", "Ayn", "عين", "ʕ", "ʿ"],
    ["غ", "Ghayn", "Ğayn", "غين", "ɣ", "gh"],
    ["ف", "Fāʾ", "Fe", "فاء", "f", "f"],
    ["ق", "Qāf", "Kaf", "قاف", "q", "q"],
    ["ك", "Kāf", "Kef", "كاف", "k", "k"],
    ["ل", "Lām", "Lam", "لام", "l", "l"],
    ["م", "Mīm", "Mim", "ميم", "m", "m"],
    ["ن", "Nūn", "Nun", "نون", "n", "n"],
    ["ه", "Hāʾ", "He", "هاء", "h", "h"],
    ["و", "Wāw", "Vav", "واو", "w · uː", "w"],
    ["ي", "Yāʾ", "Ye", "ياء", "j · iː", "y"],
  ];
  const HAMZA = ["ء", "Hamza", "Hemze", "همزة", "ʔ", "ʾ"];
  const BY = {};
  LET.concat([HAMZA]).forEach((r) => (BY[r[0]] = r));

  const NONJOIN = "ادذرزو";
  const THROAT = "ءهعحغخ"; // deepest: ء ه · middle: ع ح · top: غ خ
  const LIPS = "فبمو";
  const HEAVY = "خصضغطقظ";
  const QALQALA = "قطبجد";
  const SUN = "تثدذرزسشصضطظلن";
  const MOON = "ءبجحخعغفقكمهوي";
  const IDGHAM_G = "ينمو", IDGHAM_N = "لر", IQLAB = "ب";
  const IKHFA = "تثجدذزسشصضطظفقك";
  const FAMILIES = ["ابتث", "جحخ", "دذرز", "سشصض", "طظعغ", "فقكل", "منهوي"];
  const SIMILAR = ["بتثني", "جحخ", "دذ", "رز", "سش", "صض", "طظ", "عغ", "فق"];
  const CONS = LET.map((r) => r[0]).filter((c) => c !== "ا");
  const DIGRAPH = /^(th|kh|dh|sh|gh)$/;

  // Al-Fatiha, word by word (Ḥafṣ). Audio: Quran.com word recitation.
  const FATIHA = [
    [["بِسْمِ", "bismi"], ["ٱللَّهِ", "illāhi"], ["ٱلرَّحْمَٰنِ", "r-raḥmāni"], ["ٱلرَّحِيمِ", "r-raḥīm"]],
    [["ٱلْحَمْدُ", "al-ḥamdu"], ["لِلَّهِ", "lillāhi"], ["رَبِّ", "rabbi"], ["ٱلْعَٰلَمِينَ", "l-ʿālamīn"]],
    [["ٱلرَّحْمَٰنِ", "ar-raḥmāni"], ["ٱلرَّحِيمِ", "r-raḥīm"]],
    [["مَٰلِكِ", "māliki"], ["يَوْمِ", "yawmi"], ["ٱلدِّينِ", "d-dīn"]],
    [["إِيَّاكَ", "iyyāka"], ["نَعْبُدُ", "naʿbudu"], ["وَإِيَّاكَ", "wa-iyyāka"], ["نَسْتَعِينُ", "nastaʿīn"]],
    [["ٱهْدِنَا", "ihdinā"], ["ٱلصِّرَٰطَ", "ṣ-ṣirāṭa"], ["ٱلْمُسْتَقِيمَ", "l-mustaqīm"]],
    [["صِرَٰطَ", "ṣirāṭa"], ["ٱلَّذِينَ", "alladhīna"], ["أَنْعَمْتَ", "anʿamta"], ["عَلَيْهِمْ", "ʿalayhim"], ["غَيْرِ", "ghayri"], ["ٱلْمَغْضُوبِ", "l-maghḍūbi"], ["عَلَيْهِمْ", "ʿalayhim"], ["وَلَا", "walā"], ["ٱلضَّآلِّينَ", "ḍ-ḍāllīn"]],
  ];
  const pad3 = (n) => String(n).padStart(3, "0");
  const wordAudio = (v, w) => AUDIO + "wbw/001_" + pad3(v) + "_" + pad3(w) + ".mp3";

  const SMALL = [
    ["ٱلرَّحْمَٰنِ", "ar-raḥmāni", "ar-raḥmani"],
    ["هَٰذَا", "hādhā", "hadhā"],
    ["ذَٰلِكَ", "dhālika", "dhalika"],
    ["لَٰكِنَّ", "lākinna", "lakinna"],
    ["إِلَٰهَ", "ilāha", "ilaha"],
    ["مَٰلِكِ", "māliki", "maliki"],
    ["إِنَّهُۥ", "innahū", "innahu"],
    ["بِهِۦ", "bihī", "bihi"],
  ];
  const MOON_W = [["ٱلْقَمَرُ", "al-qamaru"], ["ٱلْكِتَٰبُ", "al-kitābu"], ["ٱلْحَمْدُ", "al-ḥamdu"], ["ٱلْبَيْتُ", "al-baytu"], ["ٱلْعِلْمُ", "al-ʿilmu"]];
  const SUN_W = [["ٱلشَّمْسُ", "ash-shamsu"], ["ٱلرَّحِيمِ", "ar-raḥīmi"], ["ٱلنَّاسِ", "an-nāsi"], ["ٱلدِّينِ", "ad-dīni"], ["ٱلصِّرَٰطَ", "aṣ-ṣirāṭa"]];
  // [example, madd key]
  const MADD = [
    ["قَالَ", "m_tabii"], ["نُوحِيهَا", "m_tabii"],
    ["جَآءَ", "m_muttasil"], ["ٱلسَّمَآءِ", "m_muttasil"],
    ["بِمَآ أُنزِلَ", "m_munfasil"], ["يَـٰٓأَيُّهَا", "m_munfasil"],
    ["ٱلضَّآلِّينَ", "m_lazim"], ["ٱلْحَآقَّةُ", "m_lazim"],
    ["ٱلْعَٰلَمِينَ", "m_arid"], ["نَسْتَعِينُ", "m_arid"],
  ];
  // [example, thick?]
  const ALLAH = [["قَالَ ٱللَّهُ", 1], ["رَسُولُ ٱللَّهِ", 1], ["ٱللَّهُ", 1], ["وَٱللَّهُ", 1], ["إِنَّ ٱللَّهَ", 1], ["عَبْدُ ٱللَّهِ", 1], ["عَلَى ٱللَّهِ", 1], ["بِسْمِ ٱللَّهِ", 0], ["لِلَّهِ", 0], ["فِى ٱللَّهِ", 0], ["بِٱللَّهِ", 0]];
  // [sign shown, meaning key]
  const WAQF = [["م", "w_lazim"], ["لا", "w_la"], ["ج", "w_jaiz"], ["صلى", "w_sila"], ["قلى", "w_qila"], ["ۛ ۛ", "w_muanaqa"]];

  /* ─────────────────────── Strings (EN base, TR) ─────────────────────── */

  const EN = {
    u_course: "Course", u_booklet: "Booklet", u_title: "Quran Reading Course",
    u_sub: "35 stages from the first letter to reading Al-Fatiha, with a guide that tracks your progress and tests you.",
    u_guide: "Your guide", u_progress: "Progress", u_stages: "The 35 stages", u_alphabet: "Alphabet — tap a letter",
    u_stage: "Stage", u_goal: "Goal", u_tipt: "Study technique", u_table: "Table", u_examples: "Examples",
    u_start_test: "Start the test", u_questions: "questions", u_need: "to pass", u_prev: "Previous stage", u_next: "Next stage",
    u_back_course: "Back to the course", u_back_stage: "Back to the lesson", u_question: "Question", u_of: "of",
    u_correct: "Correct.", u_wrong: "Not quite.", u_answer: "Correct answer", u_continue: "Continue", u_result: "Result",
    u_passed: "Passed", u_failed: "Not passed yet", u_retry: "Try again", u_mistakes: "Review these", u_locked: "Locked",
    u_done: "Done", u_current: "Now", u_learned: "What you have learned", u_stages_done: "Stages completed",
    u_accuracy: "Accuracy", u_streak: "Days studied", u_mastered: "Letters mastered", u_weak: "Needs practice",
    u_none_yet: "Nothing yet — start with stage 1.", u_review: "Review now", u_placement: "Level test (20 questions)",
    u_continue_at: "Continue: stage", u_reset: "Reset progress", u_reset_q: "Tap again to erase all progress",
    u_close: "Close", u_listen: "Listen", u_auto: "Explanations were translated automatically from English.",
    u_letter: "Letter", u_name: "Name", u_read: "Read as", u_ipa: "IPA", u_alone: "Alone", u_startf: "Start", u_mid: "Middle", u_end: "End",
    u_how: "How to say it", u_where: "Where it comes from", u_weight: "Weight", u_sunmoon: "With al-", u_joins: "Joins the next letter",
    u_qal: "Qalqala letter", u_vowels: "With vowels", u_yes: "Yes", u_no: "No", u_final_t: "Final exam",
    u_rule: "Rule", u_example: "Example", u_letters: "Letters", u_meaning: "Meaning", u_length: "Length", u_sign: "Sign",
    u_review_t: "Review", u_place_t: "Level test", u_unlocked: "Stages opened up to", u_open_stage: "Open the stage",

    g_new: "Welcome. I am your reading guide. We will go through 35 short stages, from the shapes of the letters to reading Al-Fatiha. Each stage has a lesson, a table and a test; you need 80% to move on.",
    g_new2: "15–20 minutes a day works better than a long session once a week.",
    g_place: "Already know the letters? Take the level test and I will open the right stage for you.",
    g_back: "Welcome back. Your next step:",
    g_due: "Some items are due for review. Reviewing them first fixes them in long-term memory:",
    g_weak: "These are the items you miss most. Look at them in the table before the next test:",
    g_pass: "Well done. You passed this stage. The next stage is open.",
    g_fail: "Not yet. Study the items below, read the lesson table again, then retake the test.",
    g_all: "You have completed all 35 stages. Read a page every day with a reciter, and read to a qualified teacher to perfect your tajwid.",
    g_place_r: "Based on your answers I opened the stages you can skip. Start at the first open stage.",
    g_place_0: "Best to start from stage 1. The letters are the foundation of everything else.",
    g_review_r: "Review finished. Correct answers move an item to a longer interval; mistakes bring it back sooner.",

    t1: "Learn letters in families: one shape, different dots. Fewer things to memorise.",
    t2: "Say every letter aloud as you look at it. Seeing and saying together builds memory faster.",
    t3: "Test yourself before you feel ready. Recalling an answer strengthens memory more than re-reading.",
    t4: "Compare similar pairs side by side (minimal pairs) until the difference is automatic.",
    t5: "Write the letters by hand in their start, middle and end shapes.",
    t6: "Mix old and new items in practice. Mixing (interleaving) makes knowledge last.",
    t7: "Read slowly and correctly first. Speed comes naturally from correct repetition.",
    t8: "Listen to a reciter and repeat right after him (shadowing).",
    t9: "Short daily sessions beat long rare ones. Review on day 1, 3, 7 and 15.",
    t10: "Link each rule to one example you know by heart, such as a word from Al-Fatiha.",

    q_name: "What is the name of this letter?", q_sound: "Which sound does this letter make?",
    q_which: "Which letter is this?", q_form: "Which letter is written in this shape?",
    q_join: "Does this letter join the letter after it?", q_read: "How is this read?",
    q_where: "Where is this letter pronounced from?", q_throat: "From which part of the throat does this letter come?",
    q_heavy: "Is this letter heavy or light?", q_sunmoon: "Before this letter, is the l of al- pronounced?",
    q_qal: "Is this a qalqala letter?", q_nun: "Nūn sākin or tanwin is followed by this letter. Which rule applies?",
    q_mim: "Mīm sākin is followed by this letter. Which rule applies?", q_madd: "Which madd is in this example?",
    q_allah: "How is the lām of Allah read here?", q_waqf: "What does this stop sign mean?",
    q_word: "How is this word read?",

    a_throat: "Throat", a_tongue: "Tongue", a_lips: "Lips", a_deep: "Deepest part", a_middle: "Middle", a_top: "Top",
    a_heavy: "Heavy", a_light: "Light", a_moon: "Yes, it is pronounced (moon letter)", a_sun: "No, it is silent (sun letter)",
    a_thick: "Thick", a_thin: "Thin",
    r_izhar: "Iẓhār — read clearly", r_idg_g: "Idghām with ghunna — merged, nasal", r_idg_n: "Idghām without ghunna — merged",
    r_iqlab: "Iqlāb — becomes m with ghunna", r_ikhfa: "Ikhfāʾ — hidden, nasal",
    r_ikhfa_s: "Ikhfāʾ shafawī — hidden m with ghunna", r_idg_s: "Idghām mithlayn — merged with ghunna", r_izhar_s: "Iẓhār shafawī — m read clearly",
    m_tabii: "Natural madd (ṭabīʿī)", m_muttasil: "Connected madd (muttaṣil)", m_munfasil: "Separated madd (munfaṣil)",
    m_lazim: "Necessary madd (lāzim)", m_arid: "Madd before a stop (ʿāriḍ li-s-sukūn)",
    m_tabii_d: "A long vowel with no hamza or sukun after it.", m_muttasil_d: "A long vowel followed by hamza in the same word.",
    m_munfasil_d: "A long vowel at the end of a word, hamza at the start of the next.", m_lazim_d: "A long vowel followed by a permanent sukun or shadda.",
    m_arid_d: "A long vowel before the last letter when you stop on it.",
    w_lazim: "Stop here (necessary)", w_la: "Do not stop here", w_jaiz: "Stopping and continuing are both allowed",
    w_sila: "Continuing is better", w_qila: "Stopping is better", w_muanaqa: "Stop at one of the two places, not both",

    x_is: "is", x_sound: "sound", x_nonjoin: "One of the six letters that never join the next letter: ا د ذ ر ز و.",
    x_join: "It joins the next letter.", x_throat: "Throat letters: ء ه ع ح غ خ.", x_lips: "Lip letters: ف ب م و.",
    x_tongue: "All other letters come from the tongue.", x_parts: "Deepest: ء ه · middle: ع ح · top: غ خ.",
    x_heavy: "Always heavy: خ ص ض غ ط ق ظ.", x_moon: "Moon letters: the l of al- is pronounced.", x_sun: "Sun letters: the l is silent and the next letter is doubled.",
    x_qal: "Qalqala letters: ق ط ب ج د.", x_nun: "Iẓhār: ء ه ع ح غ خ · Idghām with ghunna: ي ن م و · without: ل ر · Iqlāb: ب · Ikhfāʾ: the other 15.",
    x_mim: "Before ب: ikhfāʾ shafawī · before م: idghām · all others: iẓhār.", x_allah: "Thick after fatha or damma and at the start; thin after kasra.",
    x_vowel: "Fatha = a, kasra = i, damma = u.", x_sukun: "Sukun: no vowel, the letter closes the syllable.",
    x_tanwin: "Tanwin adds n: -an, -in, -un.", x_shadda: "Shadda doubles the letter.", x_long: "Fatha + alif = ā, kasra + yāʾ = ī, damma + wāw = ū.",
    x_small: "A small alif reads ā, small wāw ū, small yāʾ ī.",
  };

  const TR = {
    u_course: "Kurs", u_booklet: "Kitapçık", u_title: "Kur'an Okuma Kursu",
    u_sub: "İlk harften Fâtiha'yı okumaya 35 aşama; ilerlemeni takip eden ve seni test eden bir rehberle.",
    u_guide: "Rehberin", u_progress: "İlerleme", u_stages: "35 aşama", u_alphabet: "Alfabe — bir harfe dokun",
    u_stage: "Aşama", u_goal: "Hedef", u_tipt: "Çalışma tekniği", u_table: "Tablo", u_examples: "Örnekler",
    u_start_test: "Teste başla", u_questions: "soru", u_need: "geçmek için", u_prev: "Önceki aşama", u_next: "Sonraki aşama",
    u_back_course: "Kursa dön", u_back_stage: "Derse dön", u_question: "Soru", u_of: "/",
    u_correct: "Doğru.", u_wrong: "Yanlış.", u_answer: "Doğru cevap", u_continue: "Devam", u_result: "Sonuç",
    u_passed: "Geçtin", u_failed: "Henüz geçemedin", u_retry: "Tekrar dene", u_mistakes: "Bunları tekrar et", u_locked: "Kilitli",
    u_done: "Tamam", u_current: "Şimdi", u_learned: "Neler öğrendin", u_stages_done: "Tamamlanan aşama",
    u_accuracy: "Doğruluk", u_streak: "Çalışılan gün", u_mastered: "Oturan harf", u_weak: "Çalışman gerekenler",
    u_none_yet: "Henüz yok — 1. aşamadan başla.", u_review: "Şimdi tekrar et", u_placement: "Seviye testi (20 soru)",
    u_continue_at: "Devam et: aşama", u_reset: "İlerlemeyi sıfırla", u_reset_q: "Tüm ilerlemeyi silmek için tekrar dokun",
    u_close: "Kapat", u_listen: "Dinle", u_auto: "",
    u_letter: "Harf", u_name: "Adı", u_read: "Okunuşu", u_ipa: "IPA", u_alone: "Tek", u_startf: "Başta", u_mid: "Ortada", u_end: "Sonda",
    u_how: "Nasıl söylenir", u_where: "Çıktığı yer (mahreç)", u_weight: "Kalınlık", u_sunmoon: "“El-” ile", u_joins: "Sonraki harfe bitişir",
    u_qal: "Kalkale harfi", u_vowels: "Harekeli hâlleri", u_yes: "Evet", u_no: "Hayır", u_final_t: "Bitirme sınavı",
    u_rule: "Kural", u_example: "Örnek", u_letters: "Harfler", u_meaning: "Anlamı", u_length: "Süre", u_sign: "İşaret",
    u_review_t: "Tekrar", u_place_t: "Seviye testi", u_unlocked: "Açılan aşamalar: 1 –", u_open_stage: "Aşamayı aç",

    g_new: "Hoş geldin. Ben okuma rehberinim. Harflerin şekillerinden Fâtiha'yı okumaya kadar 35 kısa aşamadan geçeceğiz. Her aşamada bir ders, bir tablo ve bir test var; ilerlemek için %80 gerekiyor.",
    g_new2: "Günde 15–20 dakika, haftada bir uzun oturumdan daha etkilidir.",
    g_place: "Harfleri zaten biliyor musun? Seviye testini çöz, sana uygun aşamayı açayım.",
    g_back: "Tekrar hoş geldin. Sıradaki adımın:",
    g_due: "Tekrar zamanı gelen öğeler var. Önce bunları tekrar etmek, kalıcı hafızaya yerleştirir:",
    g_weak: "En çok yanıldığın öğeler bunlar. Sonraki testten önce tabloda bunlara bak:",
    g_pass: "Tebrikler, bu aşamayı geçtin. Sonraki aşama açıldı.",
    g_fail: "Henüz değil. Aşağıdaki öğeleri çalış, ders tablosunu tekrar oku, sonra testi yeniden çöz.",
    g_all: "35 aşamanın hepsini tamamladın. Her gün bir kâriyle bir sayfa oku ve tecvidini mükemmelleştirmek için ehil bir hocaya oku.",
    g_place_r: "Cevaplarına göre atlayabileceğin aşamaları açtım. İlk açık aşamadan başla.",
    g_place_0: "En doğrusu 1. aşamadan başlamak. Harfler her şeyin temelidir.",
    g_review_r: "Tekrar bitti. Doğru bildiğin öğeler daha uzun aralıkla, yanlışlar daha erken tekrar gelir.",

    t1: "Harfleri aileler hâlinde öğren: tek şekil, farklı noktalar. Ezberlenecek şey azalır.",
    t2: "Her harfe bakarken sesli söyle. Görmek ve söylemek birlikte hafızayı hızlandırır.",
    t3: "Kendini hazır hissetmeden test et. Cevabı hatırlamaya çalışmak, tekrar okumaktan daha kalıcıdır.",
    t4: "Benzer çiftleri yan yana karşılaştır; fark otomatikleşene kadar.",
    t5: "Harfleri baş, orta ve son şekilleriyle elle yaz.",
    t6: "Alıştırmada eski ve yeni öğeleri karıştır. Karışık çalışmak bilgiyi kalıcı kılar.",
    t7: "Önce yavaş ve doğru oku. Hız, doğru tekrardan kendiliğinden gelir.",
    t8: "Bir kâriyi dinle ve hemen ardından tekrar et (gölgeleme).",
    t9: "Kısa ve günlük çalışma, uzun ve seyrek çalışmadan iyidir. 1., 3., 7. ve 15. günlerde tekrar et.",
    t10: "Her kuralı ezbere bildiğin bir örneğe bağla; örneğin Fâtiha'dan bir kelimeye.",

    q_name: "Bu harfin adı nedir?", q_sound: "Bu harf hangi sesi verir?",
    q_which: "Bu hangi harf?", q_form: "Bu şekilde yazılan harf hangisi?",
    q_join: "Bu harf kendinden sonraki harfe bitişir mi?", q_read: "Bu nasıl okunur?",
    q_where: "Bu harf nereden çıkar?", q_throat: "Bu harf boğazın hangi kısmından çıkar?",
    q_heavy: "Bu harf kalın mı ince mi?", q_sunmoon: "Bu harften önce “el-” takısının l'si okunur mu?",
    q_qal: "Bu bir kalkale harfi mi?", q_nun: "Nûn sâkin veya tenvinden sonra bu harf geliyor. Hangi kural uygulanır?",
    q_mim: "Mîm sâkinden sonra bu harf geliyor. Hangi kural uygulanır?", q_madd: "Bu örnekteki med hangisi?",
    q_allah: "Burada Allah lafzının lam'ı nasıl okunur?", q_waqf: "Bu durak işareti ne anlama gelir?",
    q_word: "Bu kelime nasıl okunur?",

    a_throat: "Boğaz", a_tongue: "Dil", a_lips: "Dudaklar", a_deep: "En derin kısım", a_middle: "Orta", a_top: "Üst kısım",
    a_heavy: "Kalın", a_light: "İnce", a_moon: "Evet, okunur (kamerî harf)", a_sun: "Hayır, okunmaz (şemsî harf)",
    a_thick: "Kalın", a_thin: "İnce",
    r_izhar: "İzhâr — açık okunur", r_idg_g: "Ğunneli idğâm — katılır, genizden", r_idg_n: "Ğunnesiz idğâm — katılır",
    r_iqlab: "İklâb — ğunneli m'ye döner", r_ikhfa: "İhfâ — gizlenir, genizden",
    r_ikhfa_s: "İhfâ-i şefevî — m ğunneyle gizlenir", r_idg_s: "İdğâm-ı misleyn — ğunneyle katılır", r_izhar_s: "İzhâr-ı şefevî — m açık okunur",
    m_tabii: "Med-i tabiî", m_muttasil: "Med-i muttasıl", m_munfasil: "Med-i munfasıl", m_lazim: "Med-i lâzım", m_arid: "Med-i ârız",
    m_tabii_d: "Arkasından hemze veya sükûn gelmeyen uzun ünlü.", m_muttasil_d: "Uzun ünlüden sonra aynı kelimede hemze.",
    m_munfasil_d: "Uzun ünlü kelime sonunda, hemze sonraki kelimenin başında.", m_lazim_d: "Uzun ünlüden sonra kalıcı sükûn veya şedde.",
    m_arid_d: "Durulduğunda son harften önceki uzun ünlü.",
    w_lazim: "Burada durulur (gerekli)", w_la: "Burada durulmaz", w_jaiz: "Durmak da geçmek de caizdir",
    w_sila: "Geçmek daha iyidir", w_qila: "Durmak daha iyidir", w_muanaqa: "İki yerden birinde durulur, ikisinde birden değil",

    x_is: "=", x_sound: "ses", x_nonjoin: "Sonraki harfe hiç bitişmeyen altı harften biri: ا د ذ ر ز و.",
    x_join: "Sonraki harfe bitişir.", x_throat: "Boğaz harfleri: ء ه ع ح غ خ.", x_lips: "Dudak harfleri: ف ب م و.",
    x_tongue: "Diğer bütün harfler dilden çıkar.", x_parts: "En derin: ء ه · orta: ع ح · üst: غ خ.",
    x_heavy: "Daima kalın: خ ص ض غ ط ق ظ.", x_moon: "Kamerî harfler: “el-” takısının l'si okunur.", x_sun: "Şemsî harfler: l okunmaz, sonraki harf ikizlenir.",
    x_qal: "Kalkale harfleri: ق ط ب ج د.", x_nun: "İzhâr: ء ه ع ح غ خ · Ğunneli idğâm: ي ن م و · ğunnesiz: ل ر · İklâb: ب · İhfâ: kalan 15 harf.",
    x_mim: "ب'den önce: ihfâ-i şefevî · م'den önce: idğâm · diğerleri: izhâr.", x_allah: "Üstün veya ötreden sonra ve başta kalın; esreden sonra ince.",
    x_vowel: "Üstün = a, esre = i, ötre = u.", x_sukun: "Cezm: ünlü yok, harf heceyi kapatır.",
    x_tanwin: "Tenvin n ekler: -an, -in, -un.", x_shadda: "Şedde harfi ikizler.", x_long: "Üstün + elif = â, esre + ye = î, ötre + vav = û.",
    x_small: "Küçük elif â, küçük vav û, küçük ye î okunur.",
  };

  // Letter pronunciation hints [EN, TR]
  const HINT = {
    "ا": ["Carries a long ā after fatha. With a hamza sign it is a glottal stop.", "Üstünden sonra uzun â okutur. Üstünde hemze işareti varsa boğaz kesmesidir."],
    "ب": ["Like b.", "Türkçedeki b."],
    "ت": ["Light t: tongue tip at the roots of the upper front teeth.", "İnce t: dil ucu üst ön dişlerin dibinde."],
    "ث": ["Like th in “think”: tongue tip between the teeth.", "Peltek s: dil ucu dişlerin arasında (İngilizce “think”)."],
    "ج": ["Like j in “jam”.", "Türkçedeki c."],
    "ح": ["A clean, breathy h from the middle of the throat, without scraping.", "Boğazın ortasından, hırıltısız ve nefesli h."],
    "خ": ["A rough h from the top of the throat, like ch in German “Bach”.", "Boğazın üstünden hırıltılı h (Almanca “Bach”)."],
    "د": ["Light d.", "İnce d."],
    "ذ": ["Like th in “this”: tongue tip between the teeth, voiced.", "Peltek z: dil ucu dişlerin arasında (İngilizce “this”)."],
    "ر": ["A tapped r.", "Dil ucunun damağa bir kez vurduğu r."],
    "ز": ["Like z.", "Türkçedeki z."],
    "س": ["Light s.", "İnce s."],
    "ش": ["Like sh.", "Türkçedeki ş."],
    "ص": ["Heavy s: the back of the tongue rises and the sound is full.", "Kalın s: dilin arkası yükselir, ses dolgun çıkar."],
    "ض": ["Heavy d made with the side of the tongue against the upper molars.", "Kalın d: dilin yan kenarı üst azı dişlerine dayanır."],
    "ط": ["Heavy t.", "Kalın t."],
    "ظ": ["Heavy th as in “this”.", "Kalın peltek z."],
    "ع": ["A voiced squeeze in the middle of the throat; no English equivalent.", "Boğazın ortası sıkılarak çıkan sesli bir harf; Türkçede karşılığı yok."],
    "غ": ["A gargled sound from the top of the throat, like a French r.", "Gırtlağın üstünden, gargara yapar gibi ğ (Fransızca r)."],
    "ف": ["Like f.", "Türkçedeki f."],
    "ق": ["Deep k: the very back of the tongue touches the soft palate.", "Kalın k: dilin en arkası yumuşak damağa değer."],
    "ك": ["Light k.", "İnce k."],
    "ل": ["Like l. Thick only in the name Allah after a or u.", "İnce l. Yalnızca Allah lafzında üstün veya ötreden sonra kalın okunur."],
    "م": ["Like m.", "Türkçedeki m."],
    "ن": ["Like n.", "Türkçedeki n."],
    "ه": ["A soft h from the deepest part of the throat.", "Boğazın en derininden yumuşak h."],
    "و": ["As a consonant w (rounded lips); after damma a long ū.", "Ünsüz olarak w (dudaklar yuvarlak); ötreden sonra uzun û."],
    "ي": ["As a consonant y; after kasra a long ī.", "Ünsüz olarak y; esreden sonra uzun î."],
    "ء": ["A glottal stop, the catch in “uh-oh”.", "Boğaz kesmesi: “a-a” derken aradaki kesinti."],
  };

  /* ─────────────────────── Curriculum: 35 stages ─────────────────────── */
  // Each stage: [enTitle, trTitle, enGoal, trGoal, [enParas], [trParas], tableSpec, examples, quizSpec, tip]
  const S = [];
  const st = (o) => S.push(o);

  st({ t: ["Direction and the big picture", "Yön ve genel bakış"],
    g: ["Understand how the Arabic script works before learning the letters.", "Harfleri öğrenmeden önce Arap yazısının mantığını kavramak."],
    p: [["Arabic, the language of the Quran, is written and read from right to left.", "Kur'an'ın dili Arapça, sağdan sola yazılır ve okunur."],
      ["There are 28 basic letters. Most of them join the next letter, so a letter has different shapes at the start, in the middle and at the end of a word.", "28 temel harf vardır. Harflerin çoğu sonraki harfe bitişir; bu yüzden bir harfin kelimenin başında, ortasında ve sonunda farklı şekilleri olur."],
      ["Letters mostly write consonants. Short vowels are small marks above or below a letter, called harakat.", "Harfler çoğunlukla ünsüzleri yazar. Kısa ünlüler harfin üstüne veya altına konan küçük işaretlerdir; bunlara hareke denir."],
      ["Many letters share one base shape and differ only by their dots. That is why we learn them in families.", "Birçok harf aynı temel şekli paylaşır, yalnızca noktalarıyla ayrılır. Bu yüzden harfleri aileler hâlinde öğreneceğiz."]],
    table: { type: "alphabet" }, ex: [["بِسْمِ", "bismi"]], quiz: { fixed: "s1" }, tip: 1 });

  const famText = [
    [["Bāʾ, tāʾ and thāʾ share one boat-shaped body: one dot below is bāʾ, two dots above is tāʾ, three dots above is thāʾ.", "Be, te ve se aynı kayık gövdesini paylaşır: altında bir nokta be, üstünde iki nokta te, üstünde üç nokta se."],
      ["Alif is a single vertical stroke. It never joins the letter after it.", "Elif tek bir dikey çizgidir. Kendinden sonraki harfe hiç bitişmez."]],
    [["These three share one hook shape: one dot below is jīm, no dot is ḥāʾ, one dot above is khāʾ.", "Bu üç harf aynı kanca şeklini paylaşır: altında bir nokta cim, noktasız ha, üstünde bir nokta hı."],
      ["Ḥāʾ and khāʾ come from the throat: ḥāʾ is a clean, breathy h; khāʾ is rough, like clearing the throat.", "Ha ve hı boğazdan çıkar: ha temiz ve nefesli bir h'dir; hı, boğazı temizler gibi hırıltılıdır."]],
    [["Dāl and dhāl are a small angle; dhāl has one dot above. Rāʾ and zāy are a short curve dropping below the line; zāy has one dot above.", "Dal ve zel küçük bir açıdır; zel'in üstünde bir nokta vardır. Ra ve ze satırın altına inen kısa bir kavistir; ze'nin üstünde bir nokta vardır."],
      ["None of these four joins the letter after it.", "Bu dört harfin hiçbiri kendinden sonraki harfe bitişmez."]],
    [["Sīn has three small teeth; shīn adds three dots above.", "Sin'in üç küçük dişi vardır; şın'ın üstüne üç nokta eklenir."],
      ["Ṣād and ḍād have a closed loop; ḍād has one dot above. Both are heavy: the back of the tongue rises and the sound is full.", "Sad ve dad kapalı bir halkaya sahiptir; dad'ın üstünde bir nokta vardır. İkisi de kalındır: dilin arkası yükselir, ses dolgunlaşır."]],
    [["Ṭāʾ and ẓāʾ are a loop with a tall stroke; ẓāʾ has one dot. Both are heavy.", "Tı ve zı uzun çubuklu bir halkadır; zı'nın bir noktası vardır. İkisi de kalındır."],
      ["ʿAyn and ghayn share one shape; ghayn has one dot above. ʿAyn comes from the middle of the throat, ghayn from its top.", "Ayn ve ğayn aynı şekli paylaşır; ğayn'ın üstünde bir nokta vardır. Ayn boğazın ortasından, ğayn üst kısmından çıkar."]],
    [["Fāʾ has one dot above its loop; qāf has two dots and a deeper bowl.", "Fe'nin halkasının üstünde bir nokta vardır; kaf'ın iki noktası ve daha derin bir çanağı vardır."],
      ["Qāf is a deep k from the very back of the tongue; kāf is a light k.", "Kaf dilin en arkasından çıkan kalın k'dir; kef ise ince k'dir."],
      ["Lām is a tall hook. Lām followed by alif is written as one joined sign: لا.", "Lam uzun bir kancadır. Lam'dan sonra elif gelince ikisi tek bir işaretle yazılır: لا."]],
    [["Mīm is a small round head with a tail. Nūn is a bowl with one dot above.", "Mim kuyruklu küçük, yuvarlak bir baştır. Nun üstünde bir nokta olan bir çanaktır."],
      ["Hāʾ changes its shape strongly by position; learn its four shapes from the table.", "He kelimedeki yerine göre çok değişir; dört şeklini tablodan öğren."],
      ["Wāw and yāʾ are consonants (w, y) and also carry long vowels. Wāw does not join the letter after it.", "Vav ve ye hem ünsüzdür (w, y) hem de uzun ünlüleri taşır. Vav kendinden sonraki harfe bitişmez."]],
  ];
  FAMILIES.forEach((fam, i) => {
    const names = [...fam].map((c) => BY[c]);
    st({ t: [names.map((r) => r[1]).join(", "), names.map((r) => r[2]).join(", ")],
      g: ["Recognise, name and pronounce: " + [...fam].join(" "), "Tanı, adlandır ve söyle: " + [...fam].join(" ")],
      p: famText[i], table: { type: "letters", set: fam }, ex: [],
      quiz: { gen: ["name", "sound", "which", "form"], set: fam, pool: FAMILIES.slice(0, i + 1).join("") }, tip: [1, 2, 4, 5, 2, 3, 6][i] });
  });

  st({ t: ["Which letters join", "Hangi harfler bitişir"],
    g: ["Know the six letters that never join the next letter.", "Sonraki harfe hiç bitişmeyen altı harfi bilmek."],
    p: [["Six letters never join the letter after them: ا د ذ ر ز و. After one of them, the next letter starts again in its start shape.", "Altı harf kendinden sonrakine asla bitişmez: ا د ذ ر ز و. Bunlardan sonra gelen harf, baştaki şekliyle yeniden başlar."],
      ["All other 22 letters join on both sides.", "Diğer 22 harf her iki yana da bitişir."]],
    table: { type: "letters", set: NONJOIN }, ex: [["دَارٌ", "dārun"], ["وَرَدَ", "warada"]], quiz: { gen: ["join", "form"], set: LET.map((r) => r[0]).join("") }, tip: 5 });

  st({ t: ["Start, middle and end shapes", "Baş, orta ve son şekilleri"],
    g: ["Recognise every letter in all of its positions.", "Her harfi her konumunda tanımak."],
    p: [["Most letters keep their main body and only gain or lose a connecting tail. Look at the dots and the main body, not the tail.", "Harflerin çoğu ana gövdesini korur; yalnızca bağlantı kuyruğu eklenir veya düşer. Kuyruğa değil, noktalara ve ana gövdeye bak."],
      ["Hāʾ, ʿayn and ghayn change the most; study them closely in the table.", "En çok değişenler he, ayn ve ğayn'dır; tabloda dikkatle incele."]],
    table: { type: "letters", set: LET.map((r) => r[0]).join("") }, ex: [], quiz: { gen: ["form"], set: LET.map((r) => r[0]).join("") }, tip: 5 });

  st({ t: ["Telling similar letters apart", "Benzer harfleri ayırt etmek"],
    g: ["Never confuse letters that share a body.", "Aynı gövdeyi paylaşan harfleri asla karıştırmamak."],
    p: [["Most reading mistakes come from mixing up letters with the same body. Check two things: how many dots, and whether they are above or below.", "Okuma hatalarının çoğu aynı gövdeli harfleri karıştırmaktan gelir. İki şeye bak: kaç nokta var ve noktalar üstte mi altta mı."]],
    table: { type: "similar" }, ex: [], quiz: { gen: ["similar"] }, tip: 4 });

  st({ t: ["Throat letters", "Boğaz harfleri"],
    g: ["Pronounce the six throat letters from the right place.", "Altı boğaz harfini doğru yerden çıkarmak."],
    p: [["Six letters come from the throat. Deepest: hamza ء and hāʾ ه. Middle: ʿayn ع and ḥāʾ ح. Top: ghayn غ and khāʾ خ.", "Altı harf boğazdan çıkar. En derinden: hemze ء ve he ه. Ortasından: ayn ع ve ha ح. Üstünden: ğayn غ ve hı خ."],
      ["Practise them in pairs from deep to high, each with a vowel: ءَ هَ · عَ حَ · غَ خَ.", "Bunları derinden yukarıya çiftler hâlinde, harekeyle çalış: ءَ هَ · عَ حَ · غَ خَ."]],
    table: { type: "letters", set: THROAT }, ex: [["ءَ هَ", "ʾa ha"], ["عَ حَ", "ʿa ḥa"], ["غَ خَ", "gha kha"]], quiz: { gen: ["throat", "where"], set: THROAT }, tip: 2 });

  st({ t: ["Tongue and lip letters", "Dil ve dudak harfleri"],
    g: ["Know where every letter is pronounced from.", "Her harfin nereden çıktığını bilmek."],
    p: [["Four letters come from the lips: ف ب م و. Fāʾ uses the lower lip and the upper teeth; bāʾ, mīm and wāw use both lips.", "Dört harf dudaklardan çıkar: ف ب م و. Fe alt dudak ile üst dişlerden; be, mim ve vav iki dudaktan çıkar."],
      ["All other letters come from the tongue, from its back (ق ك) to its tip (ت د ط · ث ذ ظ · س ز ص).", "Diğer bütün harfler dilden çıkar: dilin arkasından (ق ك) ucuna kadar (ت د ط · ث ذ ظ · س ز ص)."]],
    table: { type: "letters", set: LIPS }, ex: [], quiz: { gen: ["where"], set: CONS.join("") }, tip: 2 });

  st({ t: ["Heavy and light letters", "Kalın ve ince harfler"],
    g: ["Say heavy letters full and light letters thin.", "Kalın harfleri dolgun, ince harfleri ince söylemek."],
    p: [["Seven letters are always heavy: خ ص ض غ ط ق ظ. Say them with the back of the tongue raised and a full mouth.", "Yedi harf her zaman kalın okunur: خ ص ض غ ط ق ظ. Bunları dilin arkası yükselmiş ve ağız dolu hâlde söyle."],
      ["The other letters are light. Rāʾ is thick with fatha or damma and thin with kasra; the lām of Allah follows its own rule (stage 29).", "Diğer harfler incedir. Ra, üstün veya ötreyle kalın, esreyle ince okunur; Allah lafzının lam'ı kendi kuralına uyar (29. aşama)."]],
    table: { type: "letters", set: HEAVY }, ex: [["صَ سَ", "ṣa sa"], ["طَ تَ", "ṭa ta"], ["قَ كَ", "qa ka"]], quiz: { gen: ["heavy"], set: CONS.join("") }, tip: 4 });

  st({ t: ["Fatha: the short a", "Üstün (fetha): kısa a"],
    g: ["Read every letter with fatha.", "Her harfi üstünle okumak."],
    p: [["A small slanted line above a letter adds a short a: بَ = ba.", "Harfin üstündeki küçük eğik çizgi kısa bir a ekler: بَ = ba."],
      ["With heavy letters the a sounds fuller.", "Kalın harflerde a sesi daha dolgun çıkar."]],
    table: { type: "marks", marks: ["fatha"] }, ex: [["بَ تَ ثَ", "ba ta tha"]], quiz: { gen: ["haraka"], marks: [FATHA] }, tip: 2 });

  st({ t: ["Kasra: the short i", "Esre (kesra): kısa i"],
    g: ["Read letters with fatha or kasra.", "Harfleri üstün veya esreyle okumak."],
    p: [["A small slanted line below a letter adds a short i: بِ = bi.", "Harfin altındaki küçük eğik çizgi kısa bir i ekler: بِ = bi."],
      ["Practise switching quickly: بَ بِ — ba bi.", "Hızlıca geçiş yap: بَ بِ — ba bi."]],
    table: { type: "marks", marks: ["fatha", "kasra"] }, ex: [["بِ تِ ثِ", "bi ti thi"]], quiz: { gen: ["haraka"], marks: [FATHA, KASRA] }, tip: 6 });

  st({ t: ["Damma: the short u", "Ötre (damme): kısa u"],
    g: ["Read any letter with any short vowel.", "Her harfi her kısa ünlüyle okumak."],
    p: [["A small curl, like a tiny wāw, above a letter adds a short u: بُ = bu.", "Harfin üstündeki küçük bir vav gibi kıvrım kısa bir u ekler: بُ = bu."],
      ["Now you can read every letter with three vowels: بَ بِ بُ.", "Artık her harfi üç ünlüyle okuyabilirsin: بَ بِ بُ."]],
    table: { type: "marks", marks: ["fatha", "kasra", "damma"] }, ex: [["بُ تُ ثُ", "bu tu thu"]], quiz: { gen: ["haraka"], marks: [FATHA, KASRA, DAMMA] }, tip: 3 });

  st({ t: ["Reading syllables", "Hece okuma"],
    g: ["Join letters with vowels into words.", "Harekeli harfleri birleştirip kelime okumak."],
    p: [["Read letter by letter, each with its vowel, then join them smoothly: كَتَبَ = ka-ta-ba → kataba.", "Harf harf, her birini harekesiyle oku, sonra akıcı biçimde birleştir: كَتَبَ = ka-ta-ba → kataba."],
      ["Read slowly and correctly first; speed comes later.", "Önce yavaş ve doğru oku; hız sonra gelir."]],
    table: null, ex: [["كَتَبَ", "kataba"], ["خَلَقَ", "khalaqa"], ["جَعَلَ", "jaʿala"]], quiz: { gen: ["syll"] }, tip: 7 });

  st({ t: ["Sukun: no vowel", "Cezm (sükûn): ünlüsüz harf"],
    g: ["Close syllables with sukun.", "Heceyi cezmle kapatmak."],
    p: [["A small circle above a letter means it has no vowel. It closes the syllable before it: بَتْ = bat.", "Harfin üstündeki küçük daire, o harfin ünlüsü olmadığını gösterir. Önceki heceyi kapatır: بَتْ = bat."],
      ["Never add a vowel to a letter with sukun.", "Cezimli harfe asla ünlü ekleme."]],
    table: { type: "marks", marks: ["sukun"] }, ex: [["قُلْ", "qul"], ["لَمْ", "lam"], ["بِسْمِ", "bismi"]], quiz: { gen: ["sukun"] }, tip: 7 });

  st({ t: ["Tanwin: -an, -in, -un", "Tenvin: -an, -in, -un"],
    g: ["Read the doubled vowel marks at the end of words.", "Kelime sonundaki çift harekeleri okumak."],
    p: [["A doubled vowel mark at the end of a word adds an n sound: ـً = -an, ـٍ = -in, ـٌ = -un.", "Kelime sonundaki çift hareke bir n sesi ekler: ـً = -an, ـٍ = -in, ـٌ = -un."],
      ["Fathatan usually sits with an extra alif that is not read: بًا = ban.", "Çift üstün genellikle okunmayan fazladan bir elifle yazılır: بًا = ban."]],
    table: { type: "marks", marks: ["fathatan", "kasratan", "dammatan"] }, ex: [["أَحَدٌ", "aḥadun"], ["عَلِيمًا", "ʿalīman"]], quiz: { gen: ["tanwin"] }, tip: 6 });

  st({ t: ["Shadda: the doubled letter", "Şedde: ikizlenen harf"],
    g: ["Read doubled letters correctly.", "İkizlenen harfleri doğru okumak."],
    p: [["Shadda (ـّ) doubles a letter: the first copy closes the syllable before it and the second carries the vowel: رَبِّ = rab-bi.", "Şedde (ـّ) harfi ikizler: birinci harf önceki heceyi kapatır, ikincisi harekeyi taşır: رَبِّ = rab-bi."],
      ["Nūn and mīm with shadda are held with a nasal sound (ghunna) for about two counts: إِنَّ, ثُمَّ.", "Şeddeli nun ve mim, yaklaşık iki hareke boyunca genizden (ğunne) tutulur: إِنَّ, ثُمَّ."]],
    table: { type: "marks", marks: ["shadda"] }, ex: [["رَبِّ", "rabbi"], ["إِنَّ", "inna"], ["ثُمَّ", "thumma"]], quiz: { gen: ["shadda"] }, tip: 7 });

  st({ t: ["Long vowels", "Uzun ünlüler"],
    g: ["Hold long vowels for two counts.", "Uzun ünlüleri iki hareke tutmak."],
    p: [["A vowel becomes long when its matching letter follows: fatha + alif = ā, kasra + yāʾ = ī, damma + wāw = ū.", "Bir ünlü, ardından kendi harfi gelince uzar: üstün + elif = â, esre + ye = î, ötre + vav = û."],
      ["Hold a long vowel for two counts (two harakat). This is the natural madd (madd ṭabīʿī).", "Uzun ünlüyü iki hareke tut. Buna med-i tabiî denir."]],
    table: { type: "long" }, ex: [["قَالَ", "qāla"], ["قِيلَ", "qīla"], ["يَقُولُ", "yaqūlu"]], quiz: { gen: ["long"] }, tip: 2 });

  st({ t: ["Small alif, small wāw and small yāʾ", "Küçük elif, küçük vav ve küçük ye"],
    g: ["Read the small long-vowel signs of the Quran.", "Kur'an'daki küçük uzatma işaretlerini okumak."],
    p: [["In the Quran a small alif above a letter is read as a long ā: هَٰذَا = hādhā.", "Kur'an'da harfin üstündeki küçük elif uzun â okunur: هَٰذَا = hâzâ (hādhā)."],
      ["A small wāw after hāʾ is read ū, and a small yāʾ is read ī: إِنَّهُۥ = innahū, بِهِۦ = bihī.", "He'den sonraki küçük vav û, küçük ye î okunur: إِنَّهُۥ = innahû, بِهِۦ = bihî."]],
    table: { type: "words", words: SMALL.map((w) => [w[0], w[1]]) }, ex: [], quiz: { gen: ["small", "long"] }, tip: 10 });

  st({ t: ["Madd: lengthening rules", "Med: uzatma kuralları"],
    g: ["Recognise the five main kinds of madd.", "Beş temel med çeşidini tanımak."],
    p: [["The wavy madd sign (ـٓ) over a long vowel tells you to hold it longer than two counts.", "Uzun ünlünün üstündeki dalgalı med işareti (ـٓ), onu iki harekeden daha uzun tutmanı söyler."],
      ["Lengths follow the Ḥafṣ reading through ash-Shāṭibiyya, the most widespread reading today.", "Süreler, bugün en yaygın kıraat olan Hafs (Şâtıbiyye tarîki) esas alınarak verilmiştir."]],
    table: { type: "madd" }, ex: [], quiz: { gen: ["madd"] }, tip: 10 });

  st({ t: ["Tāʾ marbūṭa and alif maqṣūra", "Tâ-i merbûta ve elif-i maksûra"],
    g: ["Read the two special word endings.", "İki özel kelime sonunu okumak."],
    p: [["ة is a tāʾ written at the end of a word. When you read on it is t: رَحْمَةٌ = raḥmatun. When you stop on it, it becomes h: raḥmah.", "ة kelime sonunda yazılan bir te'dir. Okumaya devam edince t okunur: رَحْمَةٌ = rahmetun. Durunca h olur: rahmeh."],
      ["ى at the end of a word, without dots, is read as a long ā: عَلَىٰ = ʿalā.", "Kelime sonundaki noktasız ى uzun â okunur: عَلَىٰ = ʿalâ."]],
    table: { type: "words", words: [["رَحْمَةٌ", "raḥmatun · raḥmah"], ["جَنَّةٍ", "jannatin · jannah"], ["عَلَىٰ", "ʿalā"], ["مُوسَىٰ", "mūsā"], ["هُدًى", "hudan · hudā"]] }, ex: [], quiz: { fixed: "s25" }, tip: 10 });

  st({ t: ["Hamza and the connecting alif", "Hemze ve vasl elifi"],
    g: ["Read hamza and know when an alif is silent.", "Hemzeyi okumak ve elifin ne zaman okunmadığını bilmek."],
    p: [["Hamza (ء) is a glottal stop. It may sit on alif, wāw or yāʾ, or stand alone: أَ إِ ؤ ئ ء.", "Hemze (ء) boğaz kesmesidir. Elif, vav veya ye üzerinde ya da tek başına durabilir: أَ إِ ؤ ئ ء."],
      ["An alif with a small ṣād-like sign (ٱ) is a connecting alif: it is read only when you start from that word; in the middle of a phrase it is silent: بِسْمِ ٱللَّهِ = bismi-llāhi.", "Üstünde küçük sad benzeri işaret olan elif (ٱ) vasl elifidir: yalnızca okumaya o kelimeden başlarsan okunur; cümlenin ortasında okunmaz: بِسْمِ ٱللَّهِ = bismillâhi."]],
    table: { type: "words", words: [["أَ", "ʾa"], ["إِ", "ʾi"], ["أُ", "ʾu"], ["سُئِلَ", "suʾila"], ["يُؤْمِنُ", "yuʾminu"]] }, ex: [], quiz: { fixed: "s26", gen: ["hamza", "small", "long"] }, tip: 2 });

  st({ t: ["The article al-: moon letters", "“El-” takısı: kamerî harfler"],
    g: ["Pronounce the l of al- before moon letters.", "Kamerî harflerden önce “el-” takısının l'sini okumak."],
    p: [["Before the 14 moon letters the l of al- is pronounced and carries a sukun: ٱلْقَمَرُ = al-qamaru.", "14 kamerî harften önce “el-” takısının l'si okunur ve cezimlidir: ٱلْقَمَرُ = el-kameru."],
      ["Moon letters: ء ب ج ح خ ع غ ف ق ك م ه و ي.", "Kamerî harfler: ء ب ج ح خ ع غ ف ق ك م ه و ي."]],
    table: { type: "words", words: MOON_W }, ex: [], quiz: { gen: ["sunmoon", "alword"], moon: 1 }, tip: 10 });

  st({ t: ["Sun letters", "Şemsî harfler"],
    g: ["Drop the l of al- before sun letters.", "Şemsî harflerden önce l'yi okumamak."],
    p: [["Before the 14 sun letters the l of al- is silent and the next letter is doubled with shadda: ٱلشَّمْسُ = ash-shamsu.", "14 şemsî harften önce “el-” takısının l'si okunmaz ve sonraki harf şeddeyle ikizlenir: ٱلشَّمْسُ = eş-şemsu."],
      ["Sun letters: ت ث د ذ ر ز س ش ص ض ط ظ ل ن. Quick check: if the letter after al- has a shadda, the l is silent.", "Şemsî harfler: ت ث د ذ ر ز س ش ص ض ط ظ ل ن. Pratik yol: “el-”den sonraki harfte şedde varsa l okunmaz."]],
    table: { type: "words", words: SUN_W }, ex: [], quiz: { gen: ["sunmoon", "alword"] }, tip: 6 });

  st({ t: ["The name Allah", "Allah lafzı"],
    g: ["Read the lām of Allah thick or thin correctly.", "Allah lafzının lam'ını doğru kalın veya ince okumak."],
    p: [["The lām in the name Allah is thick after fatha or damma, and when you start reading from it: قَالَ ٱللَّهُ, رَسُولُ ٱللَّهِ.", "Allah lafzındaki lam, üstün veya ötreden sonra ve okumaya onunla başlanınca kalın okunur: قَالَ ٱللَّهُ, رَسُولُ ٱللَّهِ."],
      ["It is thin after kasra: بِسْمِ ٱللَّهِ, لِلَّهِ.", "Esreden sonra ince okunur: بِسْمِ ٱللَّهِ, لِلَّهِ."]],
    table: { type: "allah" }, ex: [], quiz: { gen: ["allah"] }, tip: 10 });

  st({ t: ["Qalqala: the echo", "Kalkale: yankı"],
    g: ["Bounce the five qalqala letters when they carry sukun.", "Beş kalkale harfini cezimli olduklarında yankılatmak."],
    p: [["Five letters bounce with a light echo when they carry sukun: ق ط ب ج د (remember: quṭb jad).", "Beş harf cezimli olduğunda hafif bir yankıyla okunur: ق ط ب ج د (kolay hatırlama: kutbu ced)."],
      ["The echo is stronger when you stop on the letter: ٱلْفَلَقِ → al-falaq.", "Harfin üzerinde durulduğunda yankı daha belirgindir: ٱلْفَلَقِ → el-felak."]],
    table: { type: "letters", set: QALQALA }, ex: [["يَجْعَلُ", "yajʿalu"], ["قَدْ", "qad"], ["أَحَدْ", "aḥad"]], quiz: { gen: ["qal"] }, tip: 8 });

  st({ t: ["Nūn sākin and tanwin", "Nûn sâkin ve tenvin"],
    g: ["Apply the four rules of nūn sākin and tanwin.", "Nûn sâkin ve tenvinin dört kuralını uygulamak."],
    p: [["A nūn with sukun, or tanwin, follows one of four rules depending on the next letter.", "Cezimli nun veya tenvin, sonraki harfe göre dört kuraldan birine uyar."],
      ["Exception: inside a single word, nūn sākin before wāw or yāʾ is read clearly: دُنْيَا = dunyā.", "İstisna: tek bir kelimenin içinde, vav veya ye'den önceki nûn sâkin açık okunur: دُنْيَا = dunyâ."]],
    table: { type: "nun" }, ex: [], quiz: { gen: ["nun"] }, tip: 10 });

  st({ t: ["Mīm sākin", "Mîm sâkin"],
    g: ["Apply the three rules of mīm sākin.", "Mîm sâkinin üç kuralını uygulamak."],
    p: [["A mīm with sukun has three rules: before bāʾ it is hidden with ghunna; before another mīm it merges with ghunna; before every other letter it is read clearly.", "Cezimli mimin üç kuralı vardır: be'den önce ğunneyle gizlenir; başka bir mimden önce ğunneyle katılır; diğer bütün harflerden önce açık okunur."],
      ["Take extra care to read mīm clearly before fāʾ and wāw.", "Fe ve vav'dan önce mimi açık okumaya özellikle dikkat et."]],
    table: { type: "mim" }, ex: [], quiz: { gen: ["mim"] }, tip: 10 });

  st({ t: ["Stop signs", "Vakıf (durak) işaretleri"],
    g: ["Know where to stop and where to continue.", "Nerede durulup nerede devam edileceğini bilmek."],
    p: [["Small signs above the Quran text tell you where to stop or continue.", "Kur'an metninin üstündeki küçük işaretler nerede durup nerede devam edeceğini gösterir."],
      ["When you stop, drop the last vowel and end on sukun. Tanwin with fatha becomes a long ā; tāʾ marbūṭa becomes h.", "Durduğunda son harekeyi düşür ve cezimle bitir. Çift üstün uzun â'ya, tâ-i merbûta h'ye döner."]],
    table: { type: "waqf" }, ex: [], quiz: { fixed: "s33", gen: ["waqf", "madd"] }, tip: 8 });

  st({ t: ["Practice: Al-Fatiha", "Alıştırma: Fâtiha"],
    g: ["Read Al-Fatiha word by word on your own.", "Fâtiha'yı kelime kelime kendi başına okumak."],
    p: [["Read Al-Fatiha word by word. Tap a word to hear it, repeat it aloud, then read the whole verse.", "Fâtiha'yı kelime kelime oku. Dinlemek için kelimeye dokun, sesli tekrar et, sonra ayetin tamamını oku."],
      ["Word recitation from Quran.com. Notice every rule you have learned: sun letters, madd, the name Allah.", "Kelime okumaları Quran.com'dan. Öğrendiğin her kurala dikkat et: şemsî harfler, medler, Allah lafzı."]],
    table: { type: "fatiha" }, ex: [], quiz: { gen: ["fatiha"] }, tip: 8 });

  st({ t: ["Final exam", "Bitirme sınavı"],
    g: ["Show that you can read on your own.", "Kendi başına okuyabildiğini göstermek."],
    p: [["This exam covers all the stages: 20 questions. You need 16 correct answers to complete the course.", "Bu sınav bütün aşamaları kapsar: 20 soru. Kursu tamamlamak için 16 doğru gerekir."],
      ["After the course: read a page every day with a reciter, and read to a qualified teacher to perfect your tajwid.", "Kurstan sonra: her gün bir kâriyle bir sayfa oku ve tecvidini mükemmelleştirmek için ehil bir hocaya oku."]],
    table: null, ex: [], quiz: { final: 1 }, tip: 9 });

  // Fixed question banks: [enQ, trQ, [enOpts], [trOpts], correctIndex, arabicPrompt?]
  const FIXED = {
    s1: [
      ["In which direction is the Quran read?", "Kur'an hangi yönde okunur?", ["Right to left", "Left to right", "Top to bottom"], ["Sağdan sola", "Soldan sağa", "Yukarıdan aşağı"], 0],
      ["How many basic letters does the Arabic alphabet have?", "Arap alfabesinde kaç temel harf vardır?", ["28", "24", "32", "20"], ["28", "24", "32", "20"], 0],
      ["Why does a letter change its shape?", "Bir harfin şekli neden değişir?", ["Because of its place in the word: it joins its neighbours", "Because of the vowel on it", "Because of the reader's accent"], ["Kelimedeki yerine göre: komşu harflere bitişir", "Üzerindeki hareke yüzünden", "Okuyanın şivesi yüzünden"], 0],
      ["What do the small marks above and below letters (harakat) show?", "Harflerin üstündeki ve altındaki küçük işaretler (harekeler) neyi gösterir?", ["Short vowels", "The number of the letter", "Where to stop"], ["Kısa ünlüleri", "Harfin numarasını", "Nerede durulacağını"], 0],
      ["How do letters that share one body differ?", "Aynı gövdeyi paylaşan harfler nasıl ayrılır?", ["By their dots", "By their colour", "By their size"], ["Noktalarıyla", "Renkleriyle", "Büyüklükleriyle"], 0],
    ],
    s25: [
      ["How is this read when you continue reading?", "Okumaya devam edilince nasıl okunur?", ["raḥmatun", "raḥmah", "raḥman"], ["raḥmatun", "raḥmah", "raḥman"], 0, "رَحْمَةٌ"],
      ["How is this read when you stop on it?", "Üzerinde durulunca nasıl okunur?", ["raḥmah", "raḥmatun", "raḥmat"], ["raḥmah", "raḥmatun", "raḥmat"], 0, "رَحْمَةٌ"],
      ["How is the ending ى read here?", "Buradaki ى sonu nasıl okunur?", ["ʿalā", "ʿalī", "ʿalay"], ["ʿalā", "ʿalī", "ʿalay"], 0, "عَلَىٰ"],
      ["How is this word read?", "Bu kelime nasıl okunur?", ["mūsā", "mūsī", "mūsay"], ["mūsā", "mūsī", "mūsay"], 0, "مُوسَىٰ"],
      ["How is this read when you stop on it?", "Üzerinde durulunca nasıl okunur?", ["jannah", "jannatin", "jannat"], ["jannah", "jannatin", "jannat"], 0, "جَنَّةٍ"],
      ["What is ة called?", "ة'ye ne denir?", ["Tāʾ marbūṭa", "Hāʾ", "Tāʾ"], ["Tâ-i merbûta", "He", "Te"], 0, "ة"],
    ],
    s33: [
      ["How is this read when you stop on it?", "Üzerinde durulunca nasıl okunur?", ["ʿalīmā", "ʿalīman", "ʿalīm"], ["ʿalīmā", "ʿalīman", "ʿalīm"], 0, "عَلِيمًا"],
      ["How is this read when you stop on it?", "Üzerinde durulunca nasıl okunur?", ["nastaʿīn", "nastaʿīnu", "nastaʿīna"], ["nastaʿīn", "nastaʿīnu", "nastaʿīna"], 0, "نَسْتَعِينُ"],
      ["How is this read when you stop on it?", "Üzerinde durulunca nasıl okunur?", ["raḥmah", "raḥmatun", "raḥmatan"], ["raḥmah", "raḥmatun", "raḥmatan"], 0, "رَحْمَةٌ"],
    ],
    s26: [
      ["In the middle of a phrase, is the connecting alif (ٱ) pronounced?", "Cümlenin ortasında vasl elifi (ٱ) okunur mu?", ["No, it is skipped", "Yes, always", "Only with fatha"], ["Hayır, atlanır", "Evet, her zaman", "Yalnızca üstünle"], 0],
      ["How is this read?", "Bu nasıl okunur?", ["bismi-llāhi", "bismi allāhi", "bism allāh"], ["bismillâhi", "bismi allâhi", "bism allâh"], 0, "بِسْمِ ٱللَّهِ"],
      ["What sound is hamza (ء)?", "Hemze (ء) hangi sestir?", ["A glottal stop", "A long ā", "A nasal n"], ["Boğaz kesmesi", "Uzun â", "Genizden n"], 0],
    ],
  };

  /* ─────────────────────────── Helpers ─────────────────────────── */

  const lang = () => (window.getSiteLang && window.getSiteLang()) || "en";
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = (a) => [...new Set(a)];
  const today = () => new Date().toISOString().slice(0, 10);

  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") e.textContent = v;
      else if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids) if (c != null && c !== false) e.append(c);
    return e;
  }
  const ar = (s, cls) => el("span", { class: "tc-ar" + (cls ? " " + cls : ""), lang: "ar", dir: "rtl", text: s });

  /* ─────────────────────── Translation (lazy) ─────────────────────── */

  let L = EN; // active strings
  let isAuto = false;
  const stageText = {}; // n -> {t,g,p:[]}
  function T(k) { return L[k] != null ? L[k] : EN[k] != null ? EN[k] : k; }

  async function gtx(target, texts) {
    const out = [];
    let i = 0;
    while (i < texts.length) {
      const chunk = [];
      let len = 0;
      while (i < texts.length && (len + texts[i].length < 1400 || !chunk.length)) { chunk.push(texts[i]); len += texts[i].length + 1; i++; }
      const url = "https://translate.googleapis.com/translate_a/single?" + new URLSearchParams({ client: "gtx", sl: "en", tl: target, dt: "t", q: chunk.join("\n") });
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const lines = (await r.json())[0].map((x) => x[0]).join("").split("\n").map((s) => s.trim());
      if (lines.length !== chunk.length) throw new Error("lines");
      out.push(...lines);
    }
    return out;
  }
  const gtxLang = (l) => ({ "zh-CN": "zh-CN", "zh-TW": "zh-TW", iw: "iw", jw: "jw" }[l] || l);
  function cacheGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function cacheSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  async function loadUI(l) {
    isAuto = false;
    if (l === "tr") { L = Object.assign({}, EN, TR); return; }
    if (l === "en") { L = EN; return; }
    const key = "lk-tutor-ui-v1-" + l;
    const c = cacheGet(key);
    if (c && c.u_title) { L = Object.assign({}, EN, c); isAuto = true; return; }
    try {
      const keys = Object.keys(EN);
      const tr = await gtx(gtxLang(l), keys.map((k) => EN[k]));
      const o = {};
      keys.forEach((k, i) => (o[k] = tr[i] || EN[k]));
      cacheSet(key, o);
      L = Object.assign({}, EN, o);
      isAuto = true;
    } catch (e) { L = EN; }
  }
  function stageBase(n, idx) { // idx 0 = EN, 1 = TR
    const s = S[n - 1];
    return { t: s.t[idx], g: s.g[idx], p: s.p.map((x) => x[idx]) };
  }
  async function loadStage(n, l) {
    if (l === "tr") return stageBase(n, 1);
    if (l === "en") return stageBase(n, 0);
    const key = "lk-tutor-s-v1-" + l + "-" + n;
    const c = cacheGet(key);
    if (c && c.t) return c;
    const b = stageBase(n, 0);
    try {
      const tr = await gtx(gtxLang(l), [b.t, b.g, ...b.p]);
      const o = { t: tr[0], g: tr[1], p: tr.slice(2) };
      cacheSet(key, o);
      return o;
    } catch (e) { return b; }
  }
  let titles = null; // translated stage titles for the grid
  async function loadTitles(l) {
    if (l === "tr") return S.map((s) => s.t[1]);
    if (l === "en") return S.map((s) => s.t[0]);
    const key = "lk-tutor-titles-v1-" + l;
    const c = cacheGet(key);
    if (Array.isArray(c) && c.length === S.length) return c;
    try { const tr = await gtx(gtxLang(l), S.map((s) => s.t[0])); cacheSet(key, tr); return tr; } catch (e) { return S.map((s) => s.t[0]); }
  }
  const letterName = (c) => { const r = BY[c]; const l = lang(); return l === "tr" ? r[2] : l === "ar" ? r[3] : r[1]; };
  const hint = (c) => (HINT[c] ? HINT[c][lang() === "tr" ? 1 : 0] : "");
  const fixedQ = (q) => { const tr = lang() === "tr"; return { q: tr ? q[1] : q[0], o: tr ? q[3] : q[2] }; };

  /* ─────────────────────── Progress & memory ─────────────────────── */

  const blank = () => ({ v: 1, done: {}, unlock: 1, stats: {}, box: {}, days: [], right: 0, total: 0 });
  let P = (() => { const p = cacheGet(STORE); return p && p.v === 1 ? Object.assign(blank(), p) : blank(); })();
  const save = () => cacheSet(STORE, P);
  const DAY = 864e5, GAP = [0, 0, 1, 3, 7, 15];
  function mark(item, ok) {
    if (!item) return;
    const s = P.stats[item] || (P.stats[item] = [0, 0]);
    s[ok ? 0 : 1]++;
    const b = P.box[item] || { b: 1, due: 0 };
    b.b = ok ? Math.min(5, b.b + 1) : 1;
    b.due = Date.now() + GAP[b.b] * DAY;
    P.box[item] = b;
    P.total++; if (ok) P.right++;
    const d = today(); if (!P.days.includes(d)) P.days.push(d);
    save();
  }
  const isOpen = (n) => n <= Math.max(P.unlock, nextStage());
  function nextStage() { for (let i = 1; i <= S.length; i++) if (!P.done[i]) return i; return S.length + 1; }
  const dueItems = () => Object.keys(P.box).filter((k) => P.box[k].due <= Date.now() && P.stats[k] && /^(L|H|R):/.test(k));
  const weakItems = () => Object.keys(P.stats).filter((k) => { const [r, w] = P.stats[k]; return w > 0 && w >= r; }).sort((a, b) => P.stats[b][1] - P.stats[a][1]).slice(0, 8);
  const mastered = () => LET.filter((r) => (P.box["L:" + r[0]] || {}).b >= 3).map((r) => r[0]);
  const SHORT = { x_heavy: "خ ص ض غ ط ق ظ", x_moon: "ٱلْقَمَرُ", x_sun: "ٱلشَّمْسُ", x_allah: "ٱللَّهُ", x_qal: "ق ط ب ج د", x_long: "بَا بِي بُو", x_small: "هَٰذَا", x_parts: "ء ه ع ح غ خ", x_vowel: "بَ بِ بُ", fatiha: "ٱلْفَاتِحَة" };
  function itemLabel(k) { // -> [text, isArabic]
    const t = k.slice(0, 1), v = k.slice(2);
    if (t === "L") return [v, true];
    if (t === "H") return ["ب" + v, true];
    if (SHORT[v]) return [SHORT[v], true];
    if (/^s\d+$/.test(v)) return [titles ? titles[+v.slice(1) - 1] : v, false];
    return [T(v), false];
  }

  /* ───────────────────────── Question generators ───────────────────────── */
  // A question: {q: text, ar?: arabic prompt, o: [options], a: index, oar?: options are Arabic, x: explanation, item}

  function mk(q, arP, correct, wrongs, x, item, oar) {
    const opts = shuffle(uniq([correct, ...wrongs.filter((w) => w !== correct)]).slice(0, 4));
    if (!opts.includes(correct)) opts[0] = correct;
    return { q, ar: arP, o: opts, a: opts.indexOf(correct), x, item, oar };
  }
  const others = (pool, c, n) => shuffle([...pool].filter((x) => x !== c)).slice(0, n);
  const sylT = (c, v) => BY[c][5] + v;
  const nameX = (c) => c + " — " + letterName(c) + " · " + T("x_sound") + ": " + BY[c][5] + " /" + BY[c][4] + "/";
  const where = (c) => (THROAT.includes(c) ? "a_throat" : LIPS.includes(c) ? "a_lips" : "a_tongue");
  const throatPart = (c) => ("ءه".includes(c) ? "a_deep" : "عح".includes(c) ? "a_middle" : "a_top");
  const nunRule = (c) => (THROAT.includes(c) ? "r_izhar" : IDGHAM_G.includes(c) ? "r_idg_g" : IDGHAM_N.includes(c) ? "r_idg_n" : IQLAB.includes(c) ? "r_iqlab" : "r_ikhfa");
  const mimRule = (c) => (c === "ب" ? "r_ikhfa_s" : c === "م" ? "r_idg_s" : "r_izhar_s");
  const VOW = [[FATHA, "a"], [KASRA, "i"], [DAMMA, "u"]];

  const G = {
    name(sp) { const c = pick([...sp.set]); return mk(T("q_name"), c, letterName(c), others(sp.pool || sp.set, c, 3).map(letterName), nameX(c), "L:" + c); },
    sound(sp) { const c = pick([...sp.set]); return mk(T("q_sound"), c, "/" + BY[c][4] + "/  " + BY[c][5], others(sp.pool || sp.set, c, 3).map((d) => "/" + BY[d][4] + "/  " + BY[d][5]), nameX(c), "L:" + c); },
    which(sp) { const c = pick([...sp.set]); return Object.assign(mk(T("q_which") + " — " + letterName(c) + " (" + BY[c][5] + ")", null, c, others(sp.pool || sp.set, c, 3), nameX(c), "L:" + c, true)); },
    form(sp) {
      const c = pick([...sp.set]);
      const pos = pick(NONJOIN.includes(c) ? [1, 2] : [0, 1, 2]);
      const shape = pos === 0 ? c + ZWJ : pos === 1 ? ZWJ + c + ZWJ : ZWJ + c;
      const pool = sp.pool || LET.map((r) => r[0]).join("");
      const sim = SIMILAR.find((g) => g.includes(c));
      const wr = uniq([...(sim ? others(sim, c, 3) : []), ...others(pool, c, 3)]).slice(0, 3);
      return mk(T("q_form"), shape, c, wr, nameX(c), "L:" + c, true);
    },
    similar() { const g = pick(SIMILAR); const c = pick([...g]); const wr = others(g, c, 3); while (wr.length < 3) { const d = pick(CONS); if (d !== c && !wr.includes(d)) wr.push(d); } return mk(T("q_name"), c, letterName(c), wr.map(letterName), nameX(c), "L:" + c); },
    join(sp) { const c = pick(Math.random() < 0.5 ? [...NONJOIN] : [...sp.set]); const nj = NONJOIN.includes(c); return mk(T("q_join"), c, nj ? T("u_no") : T("u_yes"), [nj ? T("u_yes") : T("u_no")], nj ? T("x_nonjoin") : T("x_join"), "L:" + c); },
    throat(sp) { const c = pick([...THROAT]); return mk(T("q_throat"), c, T(throatPart(c)), ["a_deep", "a_middle", "a_top"].map(T), T("x_parts"), "R:x_parts"); },
    where(sp) { const c = pick([...sp.set]); const w = where(c); return mk(T("q_where"), c, T(w), ["a_throat", "a_tongue", "a_lips"].map(T), T(w === "a_throat" ? "x_throat" : w === "a_lips" ? "x_lips" : "x_tongue"), "L:" + c); },
    heavy(sp) { const c = Math.random() < 0.5 ? pick([...HEAVY]) : pick([...sp.set]); const h = HEAVY.includes(c); return mk(T("q_heavy"), c, T(h ? "a_heavy" : "a_light"), [T(h ? "a_light" : "a_heavy")], T("x_heavy"), "R:x_heavy"); },
    haraka(sp) {
      const c = pick(CONS); const marks = sp.marks || [FATHA, KASRA, DAMMA];
      const m = pick(marks); const v = VOW.find((x) => x[0] === m)[1];
      let wr;
      if (marks.length === 1) { const sim = SIMILAR.find((g) => g.includes(c)); wr = uniq([...(sim ? others(sim, c, 2) : []), ...others(CONS, c, 3)]).slice(0, 3).map((d) => sylT(d, v)); }
      else wr = VOW.filter((x) => x[1] !== v).map((x) => sylT(c, x[1])).concat([BY[c][5]]);
      return mk(T("q_read"), c + m, sylT(c, v), wr, T("x_vowel"), "H:" + m);
    },
    syll() {
      const cs = [pick(CONS), pick(CONS), pick(CONS)]; const vs = [pick(VOW), pick(VOW), pick(VOW)];
      const arS = cs.map((c, i) => c + vs[i][0]).join("");
      const right = cs.map((c, i) => sylT(c, vs[i][1])).join("");
      const wr = [];
      for (let k = 0; k < 6 && wr.length < 3; k++) { const j = rnd(3); const alt = VOW.filter((x) => x[1] !== vs[j][1]); const nv = vs.slice(); nv[j] = pick(alt); const w = cs.map((c, i) => sylT(c, nv[i][1])).join(""); if (w !== right && !wr.includes(w)) wr.push(w); }
      return mk(T("q_read"), arS, right, wr, T("x_vowel"), "H:" + vs[0][0]);
    },
    sukun() {
      const a = pick(CONS), b = pick(CONS.filter((c) => c !== a)); const v = pick(VOW);
      const arS = a + v[0] + b + SUKUN; const right = sylT(a, v[1]) + BY[b][5];
      const wr = VOW.filter((x) => x !== v).map((x) => sylT(a, x[1]) + BY[b][5]).concat([sylT(a, v[1]) + sylT(b, v[1])]);
      return mk(T("q_read"), arS, right, wr, T("x_sukun"), "H:" + SUKUN);
    },
    tanwin() {
      const c = pick(CONS.filter((x) => x !== "و" && x !== "ي")); const t = pick([[FATHATAN, "an"], [KASRATAN, "in"], [DAMMATAN, "un"]]);
      const arS = c + t[0] + (t[0] === FATHATAN ? "ا" : "");
      const right = BY[c][5] + t[1];
      const wr = ["an", "in", "un"].filter((x) => x !== t[1]).map((x) => BY[c][5] + x).concat([BY[c][5] + t[1][0]]);
      return mk(T("q_read"), arS, right, wr, T("x_tanwin"), "H:" + t[0]);
    },
    shadda() {
      const a = pick(CONS); const b = pick(CONS.filter((c) => !DIGRAPH.test(BY[c][5]) && c !== "ع" && c !== a)); const v = pick(VOW);
      const arS = a + FATHA + b + SHADDA + v[0]; const tb = BY[b][5];
      const right = sylT(a, "a") + tb + tb + v[1];
      const wr = [sylT(a, "a") + tb + v[1], sylT(a, "a") + tb + tb, sylT(a, "a") + tb + tb + pick(VOW.filter((x) => x !== v))[1]];
      return mk(T("q_read"), arS, right, wr, T("x_shadda"), "H:" + SHADDA);
    },
    long() {
      const c = pick(CONS.filter((x) => x !== "و" && x !== "ي")); const k = pick([[FATHA + "ا", "ā", "a"], [KASRA + "ي", "ī", "i"], [DAMMA + "و", "ū", "u"]]);
      const right = BY[c][5] + k[1];
      const wr = [BY[c][5] + k[2], ...["ā", "ī", "ū"].filter((x) => x !== k[1]).map((x) => BY[c][5] + x)];
      return mk(T("q_read"), c + k[0], right, wr, T("x_long"), "R:x_long");
    },
    small() { const w = pick(SMALL); const wr = [w[2], ...others(SMALL.map((x) => x[1]), w[1], 2)]; return mk(T("q_word"), w[0], w[1], wr, T("x_small"), "R:x_small"); },
    madd() { const m = pick(MADD); return mk(T("q_madd"), m[0], T(m[1]), others(["m_tabii", "m_muttasil", "m_munfasil", "m_lazim", "m_arid"], m[1], 3).map(T), T(m[1] + "_d"), "R:" + m[1]); },
    hamza() { const h = pick([["أَ", "ʾa"], ["إِ", "ʾi"], ["أُ", "ʾu"]]); return mk(T("q_read"), h[0], h[1], ["ʾa", "ʾi", "ʾu", "ā"].filter((x) => x !== h[1]), T("x_vowel"), "R:x_vowel"); },
    sunmoon(sp) { const c = sp.moon && Math.random() < 0.65 ? pick([...MOON]) : pick([...MOON, ...SUN]); const m = MOON.includes(c); return mk(T("q_sunmoon"), c, T(m ? "a_moon" : "a_sun"), [T(m ? "a_sun" : "a_moon")], T(m ? "x_moon" : "x_sun"), "R:" + (m ? "x_moon" : "x_sun")); },
    alword() { const all = MOON_W.concat(SUN_W); const w = pick(all); return mk(T("q_word"), w[0], w[1], others(all.map((x) => x[1]), w[1], 3), T(MOON_W.includes(w) ? "x_moon" : "x_sun"), "R:" + (MOON_W.includes(w) ? "x_moon" : "x_sun")); },
    allah() { const a = pick(ALLAH); return mk(T("q_allah"), a[0], T(a[1] ? "a_thick" : "a_thin"), [T(a[1] ? "a_thin" : "a_thick")], T("x_allah"), "R:x_allah"); },
    qal() { const c = Math.random() < 0.5 ? pick([...QALQALA]) : pick(CONS); const q = QALQALA.includes(c); return mk(T("q_qal"), c, T(q ? "u_yes" : "u_no"), [T(q ? "u_no" : "u_yes")], T("x_qal"), "R:x_qal"); },
    nun() { const c = pick(CONS.concat(["ء"]).filter((x) => x !== "ا")); const r = nunRule(c); return mk(T("q_nun"), "نْ + " + c, T(r), others(["r_izhar", "r_idg_g", "r_idg_n", "r_iqlab", "r_ikhfa"], r, 3).map(T), T("x_nun"), "R:" + r); },
    mim() { const c = Math.random() < 0.6 ? pick(["ب", "م"]) : pick(CONS); const r = mimRule(c); return mk(T("q_mim"), "مْ + " + c, T(r), ["r_ikhfa_s", "r_idg_s", "r_izhar_s"].filter((x) => x !== r).map(T), T("x_mim"), "R:" + r); },
    waqf() { const w = pick(WAQF); return mk(T("q_waqf"), w[0], T(w[1]), others(WAQF.map((x) => x[1]), w[1], 3).map(T), T(w[1]), "R:" + w[1]); },
    fatiha() { const all = FATIHA.flat(); const w = pick(all); return mk(T("q_word"), w[0], w[1], others(uniq(all.map((x) => x[1])), w[1], 3), "1:1–7", "R:fatiha"); },
  };

  function fixedQuestions(key) {
    return (FIXED[key] || []).map((f) => { const { q, o } = fixedQ(f); const c = o[f[4]]; return mk(q, f[5] || null, c, o.filter((x) => x !== c), null, "R:" + key); });
  }
  function buildQuiz(n) {
    const s = S[n - 1], sp = s.quiz, out = [];
    const seen = new Set();
    const push = (q) => { const k = (q.ar || "") + "|" + q.q + "|" + q.o[q.a]; if (q && !seen.has(k) && q.o.length >= 2) { seen.add(k); out.push(q); return true; } return false; };
    if (sp.fixed) fixedQuestions(sp.fixed).forEach(push);
    if (sp.final) return finalQuiz(20);
    const want = sp.fixed && !sp.gen ? out.length : 10;
    let guard = 0;
    while (out.length < want && guard++ < 400) push(G[pick(sp.gen)](sp));
    return shuffle(out);
  }
  function finalQuiz(n) {
    const out = [], seen = new Set();
    const kinds = ["name", "form", "similar", "haraka", "syll", "sukun", "tanwin", "shadda", "long", "small", "madd", "sunmoon", "alword", "allah", "qal", "nun", "mim", "waqf", "fatiha", "join"];
    const all = LET.map((r) => r[0]).join("");
    let guard = 0;
    for (const k of shuffle(kinds)) { if (out.length >= n) break; const q = G[k]({ set: all, pool: all }); const key = (q.ar || "") + q.q; if (!seen.has(key)) { seen.add(key); out.push(q); } }
    while (out.length < n && guard++ < 200) { const q = G[pick(kinds)]({ set: all, pool: all }); const key = (q.ar || "") + q.q; if (!seen.has(key)) { seen.add(key); out.push(q); } }
    return out;
  }
  function placementQuiz() {
    const all = LET.map((r) => r[0]).join("");
    const sec = (gen, k) => Array.from({ length: k }, () => Object.assign(G[gen]({ set: all, pool: all }), { sec: gen }));
    const a = [...sec("name", 2), ...sec("form", 2), ...sec("similar", 1)].map((q) => ((q.part = 1), q));
    const b = [...sec("where", 1), ...sec("heavy", 1), ...sec("haraka", 1), ...sec("sukun", 1), ...sec("tanwin", 1), ...sec("shadda", 1), ...sec("long", 1)].map((q) => ((q.part = 2), q));
    const c = [...sec("small", 1), ...sec("madd", 1), ...sec("sunmoon", 1), ...sec("allah", 1), ...sec("qal", 1), ...sec("nun", 1), ...sec("mim", 1), ...sec("waqf", 1)].map((q) => ((q.part = 3), q));
    return [...a, ...b, ...c];
  }
  function reviewQuiz() {
    const items = shuffle(dueItems()).slice(0, 10), out = [];
    const all = LET.map((r) => r[0]).join("");
    for (const k of items) {
      const t = k[0], v = k.slice(2);
      if (t === "L" && BY[v]) out.push(G[pick(["name", "form", "sound"])]({ set: v, pool: all }));
      else if (t === "H") { const g = { [FATHA]: "haraka", [KASRA]: "haraka", [DAMMA]: "haraka", [SUKUN]: "sukun", [SHADDA]: "shadda", [FATHATAN]: "tanwin", [KASRATAN]: "tanwin", [DAMMATAN]: "tanwin" }[v]; if (g) out.push(G[g]({})); }
      else if (t === "R") {
        const g = /^r_.*_s$/.test(v) ? "mim" : /^r_/.test(v) ? "nun" : /^m_/.test(v) ? "madd" : /^w_/.test(v) ? "waqf" : { x_heavy: "heavy", x_moon: "sunmoon", x_sun: "sunmoon", x_allah: "allah", x_qal: "qal", x_long: "long", x_small: "small", x_parts: "throat", x_vowel: "haraka", fatiha: "fatiha" }[v];
        if (g) out.push(G[g]({ set: CONS.join("") }));
      }
    }
    return out;
  }

  /* ─────────────────────────── Rendering ─────────────────────────── */

  const V = { root: null, view: "home", n: 1, quiz: null, confirmReset: false, tab: "course", host: null };
  const audio = new Audio(); audio.preload = "none";
  let playing = null;
  function play(btn, url) {
    if (playing) playing.classList.remove("is-play");
    if (playing === btn && !audio.paused) { audio.pause(); playing = null; return; }
    playing = btn; btn.classList.add("is-play"); audio.src = url;
    audio.play().catch(() => { btn.classList.remove("is-play"); playing = null; });
  }
  audio.addEventListener("ended", () => { if (playing) playing.classList.remove("is-play"); playing = null; });

  function letterBtn(c) {
    const b = el("button", { type: "button", class: "tc-lbtn", "aria-label": letterName(c), onclick: () => letterCard(c) }, ar(c));
    return b;
  }
  function tableWrap(t) { return el("div", { class: "tc-tw" }, t); }
  function thead(cols) { return el("thead", null, el("tr", null, ...cols.map((c) => el("th", { scope: "col", text: c })))); }

  function lettersTable(set) {
    return tableWrap(el("table", { class: "tc-table" },
      thead([T("u_letter"), T("u_name"), T("u_read"), T("u_startf"), T("u_mid"), T("u_end")]),
      el("tbody", null, ...[...set].map((c) => {
        const nj = NONJOIN.includes(c);
        return el("tr", null,
          el("td", null, letterBtn(c)),
          el("td", { text: letterName(c) }),
          el("td", { dir: "ltr" }, el("b", { text: BY[c][5] }), el("span", { class: "tc-ipa", text: " /" + BY[c][4] + "/" })),
          el("td", null, ar(nj ? c : c + ZWJ)), el("td", null, ar(ZWJ + c + (nj ? "" : ZWJ))), el("td", null, ar(ZWJ + c)));
      }))));
  }
  function wordsTable(rows, cols) {
    return tableWrap(el("table", { class: "tc-table" }, thead(cols || [T("u_example"), T("u_read")]),
      el("tbody", null, ...rows.map((r) => el("tr", null, el("td", null, ar(r[0], "tc-big")), ...r.slice(1).map((x) => el("td", { dir: "auto", text: x })))))));
  }
  function renderTable(spec) {
    if (!spec) return null;
    switch (spec.type) {
      case "alphabet": return el("div", { class: "tc-alpha", dir: "rtl" }, ...LET.map((r) => letterBtn(r[0])));
      case "letters": return lettersTable(spec.set);
      case "similar": return wordsTable(SIMILAR.map((g) => [[...g].join("  "), [...g].map(letterName).join(" · ")]), [T("u_letters"), T("u_name")]);
      case "marks": {
        const M = { fatha: [FATHA, "a"], kasra: [KASRA, "i"], damma: [DAMMA, "u"], sukun: [SUKUN, ""], shadda: [SHADDA, "×2"], fathatan: [FATHATAN, "an"], kasratan: [KASRATAN, "in"], dammatan: [DAMMATAN, "un"] };
        const rows = [];
        for (const k of spec.marks) for (const c of ["ب", "ت", "ن", "م", "ل", "ق"]) {
          const m = M[k];
          if (k === "sukun") rows.push(["بَ" + c + SUKUN, "ba" + BY[c][5]]);
          else if (k === "shadda") rows.push(["رَ" + c + SHADDA + FATHA, "ra" + BY[c][5] + BY[c][5] + "a"]);
          else rows.push([c + m[0] + (k === "fathatan" ? "ا" : ""), BY[c][5] + m[1]]);
        }
        return wordsTable(rows.slice(0, 12), [T("u_letter"), T("u_read")]);
      }
      case "long": return wordsTable([["بَا", "bā"], ["بِي", "bī"], ["بُو", "bū"], ["قَالَ", "qāla"], ["قِيلَ", "qīla"], ["يَقُولُ", "yaqūlu"]]);
      case "words": return wordsTable(spec.words);
      case "madd": return tableWrap(el("table", { class: "tc-table" }, thead([T("u_example"), T("u_rule"), T("u_length")]),
        el("tbody", null, ...MADD.filter((m, i) => i % 2 === 0).map((m) => el("tr", null, el("td", null, ar(m[0], "tc-big")),
          el("td", null, el("b", { text: T(m[1]) }), el("small", { class: "tc-desc", text: T(m[1] + "_d") })),
          el("td", { class: "tc-nw", dir: "ltr", text: { m_tabii: "2", m_muttasil: "4–5", m_munfasil: "4–5", m_lazim: "6", m_arid: "2 · 4 · 6" }[m[1]] }))))));
      case "allah": return wordsTable(ALLAH.map((a) => [a[0], T(a[1] ? "a_thick" : "a_thin")]), [T("u_example"), T("u_weight")]);
      case "nun": return nunTable();
      case "mim": return mimTable();
      case "waqf": return wordsTable(WAQF.map((w) => [w[0], T(w[1])]), [T("u_sign"), T("u_meaning")]);
      case "fatiha": return fatihaBlock();
    }
    return null;
  }
  function ruleTable(rows) {
    return tableWrap(el("table", { class: "tc-table" }, thead([T("u_letters"), T("u_rule"), T("u_examples")]),
      el("tbody", null, ...rows.map((r) => el("tr", null, el("td", null, ar(r[0])), el("td", { dir: "auto", text: T(r[1]) }), el("td", null, ar(r[2], "tc-big")))))));
  }
  function nunTable() { return ruleTable([["ء ه ع ح غ خ", "r_izhar", "مَنْ ءَامَنَ"], ["ي ن م و", "r_idg_g", "مَن يَعْمَلْ"], ["ل ر", "r_idg_n", "مِن رَّبِّهِمْ"], ["ب", "r_iqlab", "مِنۢ بَعْدِ"], ["ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", "r_ikhfa", "مِن قَبْلِ"]]); }
  function mimTable() { return ruleTable([["ب", "r_ikhfa_s", "تَرْمِيهِم بِحِجَارَةٍ"], ["م", "r_idg_s", "لَهُم مَّا"], ["…", "r_izhar_s", "عَلَيْهِمْ غَيْرِ"]]); }
  function fatihaBlock() {
    return el("div", { class: "tc-fatiha" }, ...FATIHA.map((ws, vi) => el("div", { class: "tc-verse", dir: "rtl" },
      ...ws.map((w, wi) => { const b = el("button", { type: "button", class: "tc-word", "aria-label": T("u_listen") + ": " + w[1] }, ar(w[0]), el("span", { class: "tc-lat", dir: "ltr", text: w[1] })); b.addEventListener("click", () => play(b, wordAudio(vi + 1, wi + 1))); return b; }),
      ar("۝" + (vi + 1).toLocaleString("ar-EG"), "tc-vno"))));
  }

  function letterCard(c) {
    const r = BY[c]; if (!r) return;
    const nj = NONJOIN.includes(c);
    const rows = [
      [T("u_name"), letterName(c)], [T("u_read"), r[5] + "   /" + r[4] + "/"], [T("u_how"), hint(c)],
      [T("u_where"), c === "ا" ? "—" : T(where(c))], [T("u_weight"), T(HEAVY.includes(c) ? "a_heavy" : "a_light")],
      [T("u_sunmoon"), c === "ا" ? "—" : T(MOON.includes(c) ? "a_moon" : "a_sun")], [T("u_joins"), T(nj ? "u_no" : "u_yes")],
      [T("u_qal"), T(QALQALA.includes(c) ? "u_yes" : "u_no")],
    ];
    const forms = el("div", { class: "tc-forms", dir: "rtl" }, ...[[T("u_alone"), c], [T("u_startf"), nj ? c : c + ZWJ], [T("u_mid"), ZWJ + c + (nj ? "" : ZWJ)], [T("u_end"), ZWJ + c]].map(([k, v]) => el("div", null, ar(v), el("small", { text: k }))));
    const vow = c === "ا" ? null : el("div", { class: "tc-vow", dir: "rtl" }, ...[[FATHA, "a"], [KASRA, "i"], [DAMMA, "u"], [SUKUN, ""], [FATHATAN, "an"], [KASRATAN, "in"], [DAMMATAN, "un"]].map(([m, v]) => el("div", null, ar((m === SUKUN ? "أَ" : "") + c + m + (m === FATHATAN && c !== "و" && c !== "ي" ? "ا" : "")), el("small", { dir: "ltr", text: m === SUKUN ? "ʾa" + r[5] : r[5] + v }))));
    const box = el("div", { class: "tc-modal", role: "dialog", "aria-modal": "true", "aria-label": letterName(c) },
      el("div", { class: "tc-mcard" },
        el("button", { type: "button", class: "tc-x", "aria-label": T("u_close"), text: "×", onclick: () => box.remove() }),
        ar(c, "tc-hero"), el("h4", { text: letterName(c) }), forms,
        el("dl", { class: "tc-dl" }, ...rows.map(([k, v]) => el("div", null, el("dt", { text: k }), el("dd", { text: v })))),
        vow ? el("p", { class: "tc-h", text: T("u_vowels") }) : null, vow));
    box.addEventListener("click", (e) => { if (e.target === box) box.remove(); });
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); box.remove(); } });
    V.root.append(box);
    setTimeout(() => box.querySelector(".tc-x").focus(), 20);
  }

  function guide(lines, actions) {
    return el("section", { class: "tc-guide", "aria-live": "polite" },
      el("div", { class: "tc-av", "aria-hidden": "true" }, ar("ع")),
      el("div", { class: "tc-gbody" }, el("b", { class: "tc-gname", text: T("u_guide") }), ...lines.filter(Boolean).map((x) => (typeof x === "string" ? el("p", { text: x }) : x)),
        actions && actions.length ? el("div", { class: "tc-actions" }, ...actions) : null));
  }
  const btn = (text, fn, cls) => el("button", { type: "button", class: "tc-btn" + (cls ? " " + cls : ""), text, onclick: fn });
  const chips = (items) => el("div", { class: "tc-chips" }, ...items.map((k) => { const [x, isAr] = itemLabel(k); return isAr ? el("span", { class: "tc-chip tc-chip-ar", lang: "ar", dir: "rtl", text: x }) : el("span", { class: "tc-chip", text: x }); }));

  function home() {
    const nx = nextStage(), doneN = Object.keys(P.done).length, due = dueItems(), weak = weakItems();
    const acc = P.total ? Math.round((P.right / P.total) * 100) + "%" : "—";
    const lines = [], acts = [];
    if (doneN >= S.length) lines.push(T("g_all"));
    else if (!P.total) { lines.push(T("g_new"), T("g_new2"), T("g_place")); acts.push(btn(T("u_continue_at") + " 1", () => openStage(1), "tc-primary"), btn(T("u_placement"), startPlacement)); }
    else { lines.push(T("g_back")); const n = Math.min(nx, S.length); acts.push(btn(T("u_continue_at") + " " + n + " — " + titles[n - 1], () => openStage(n), "tc-primary")); }
    if (due.length) { lines.push(T("g_due"), chips(due.slice(0, 10))); acts.push(btn(T("u_review") + " (" + Math.min(due.length, 10) + ")", startReview)); }
    else if (weak.length) lines.push(T("g_weak"), chips(weak));
    const tile = (i) => {
      const n = i + 1, d = P.done[n], open = isOpen(n), cur = n === nx;
      return el("li", null, el("button", { type: "button", class: "tc-tile" + (d ? " is-done" : "") + (cur ? " is-cur" : "") + (open ? "" : " is-locked"), disabled: !open, "aria-label": T("u_stage") + " " + n + ": " + titles[i] + (d ? " — " + T("u_done") : open ? "" : " — " + T("u_locked")), onclick: () => openStage(n) },
        el("span", { class: "tc-tn", text: String(n) }), el("span", { class: "tc-tt", text: titles[i] }),
        el("span", { class: "tc-ts", text: d ? (d > 0 ? "✓ " + d + "%" : "✓") : cur ? T("u_current") : open ? "" : "🔒" })));
    };
    const learned = Object.keys(P.done).map(Number).sort((a, b) => a - b);
    const m = mastered();
    return [
      el("div", { class: "tc-intro" }, el("h3", { text: T("u_title") }), el("p", { text: T("u_sub") }), isAuto && T("u_auto") ? el("p", { class: "tc-auto", text: T("u_auto") }) : null),
      guide(lines, acts),
      el("div", { class: "tc-prog" }, el("div", { class: "tc-pl" }, el("b", { text: T("u_progress") }), el("span", { text: doneN + " / " + S.length })),
        el("div", { class: "tc-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(S.length), "aria-valuenow": String(doneN) }, el("i", { style: null })),
        el("div", { class: "tc-stats" }, stat(T("u_accuracy"), acc), stat(T("u_streak"), String(P.days.length)), stat(T("u_mastered"), m.length + " / 28"))),
      el("h4", { class: "tc-h", text: T("u_alphabet") }),
      el("div", { class: "tc-alpha", dir: "rtl" }, ...LET.map((r) => { const b = letterBtn(r[0]); if (m.includes(r[0])) b.classList.add("is-m"); if (P.stats["L:" + r[0]] && P.stats["L:" + r[0]][1] > P.stats["L:" + r[0]][0]) b.classList.add("is-w"); return b; })),
      el("h4", { class: "tc-h", text: T("u_stages") }),
      el("ol", { class: "tc-grid" }, ...S.map((s, i) => tile(i))),
      el("h4", { class: "tc-h", text: T("u_learned") }),
      learned.length ? el("ul", { class: "tc-learned" }, ...learned.map((n) => el("li", null, el("b", { text: n + ". " }), titles[n - 1] + " — " + (P.done[n] > 0 ? P.done[n] + "%" : T("u_place_t"))))) : el("p", { class: "tc-muted", text: T("u_none_yet") }),
      weak.length ? el("div", null, el("p", { class: "tc-h2", text: T("u_weak") }), chips(weak)) : null,
      el("div", { class: "tc-foot" }, el("button", { type: "button", class: "tc-link", text: V.confirmReset ? T("u_reset_q") : T("u_reset"), onclick: () => { if (V.confirmReset) { P = blank(); save(); V.confirmReset = false; } else V.confirmReset = true; render(); } })),
    ];
  }
  const stat = (k, v) => el("div", null, el("b", { text: v }), el("small", { text: k }));

  async function openStage(n) { V.view = "stage"; V.n = n; V.confirmReset = false; await render(); scrollTop(); }
  function scrollTop() { const b = V.host && V.host.closest(".lr-body"); if (b) b.scrollTop = V.root.offsetTop - 8; }

  async function stageView() {
    const n = V.n, s = S[n - 1], tx = await loadStage(n, lang());
    const pre = (V.pre = { n, qs: buildQuiz(n) }), qn = pre.qs.length, need = Math.ceil(qn * 0.8);
    const tipK = "t" + s.tip;
    return [
      el("div", { class: "tc-bar2" }, btn("← " + T("u_back_course"), () => { V.view = "home"; render(); }, "tc-ghost"), el("span", { class: "tc-muted", text: T("u_stage") + " " + n + " / " + S.length })),
      el("h3", { class: "tc-stitle", text: n + ". " + tx.t }),
      el("div", { class: "tc-goal" }, el("b", { text: T("u_goal") + ": " }), tx.g),
      guide([el("p", null, el("b", { text: T("u_tipt") + ": " }), T(tipK))]),
      ...tx.p.map((p) => el("p", { class: "tc-p", text: p })),
      s.table ? el("h4", { class: "tc-h", text: T("u_table") }) : null,
      renderTable(s.table),
      s.ex.length ? el("h4", { class: "tc-h", text: T("u_examples") }) : null,
      s.ex.length ? el("div", { class: "tc-ex" }, ...s.ex.map((e) => el("div", null, ar(e[0], "tc-big"), el("span", { class: "tc-lat", dir: "ltr", text: e[1] })))) : null,
      el("div", { class: "tc-cta" }, btn(T("u_start_test") + " · " + qn + " " + T("u_questions") + " · " + need + " " + T("u_need"), () => startQuiz({ kind: "stage", n }), "tc-primary")),
      el("div", { class: "tc-nav" },
        n > 1 ? btn("← " + T("u_prev"), () => openStage(n - 1), "tc-ghost") : el("span"),
        n < S.length && isOpen(n + 1) ? btn(T("u_next") + " →", () => openStage(n + 1), "tc-ghost") : el("span")),
    ];
  }

  function startQuiz(o) {
    const qs = o.kind === "stage" ? (V.pre && V.pre.n === o.n && !o.again ? V.pre.qs : buildQuiz(o.n)) : o.kind === "place" ? placementQuiz() : reviewQuiz();
    V.pre = null;
    if (!qs.length) { V.view = "home"; render(); return; }
    V.quiz = Object.assign({ qs, i: 0, picked: null, right: 0, wrong: [] }, o);
    V.view = "quiz"; render(); scrollTop();
  }
  const startPlacement = () => startQuiz({ kind: "place" });
  const startReview = () => startQuiz({ kind: "review" });

  function quizView() {
    const Q = V.quiz, q = Q.qs[Q.i], answered = Q.picked != null;
    const title = Q.kind === "stage" ? T("u_stage") + " " + Q.n + (Q.n === S.length ? " · " + T("u_final_t") : "") : Q.kind === "place" ? T("u_place_t") : T("u_review_t");
    const opts = q.o.map((o, i) => {
      const cls = "tc-opt" + (answered ? (i === q.a ? " is-right" : i === Q.picked ? " is-wrong" : "") : "");
      const b = el("button", { type: "button", class: cls, disabled: answered, onclick: () => answer(i) }, q.oar ? ar(o, "tc-big") : el("span", { dir: "auto", text: o }));
      if (!answered) b.prepend(el("kbd", { text: String(i + 1), "aria-hidden": "true" }));
      return b;
    });
    return [
      el("div", { class: "tc-bar2" }, btn("← " + (Q.kind === "stage" ? T("u_back_stage") : T("u_back_course")), () => { V.view = Q.kind === "stage" ? "stage" : "home"; render(); }, "tc-ghost"), el("span", { class: "tc-muted", text: title })),
      el("div", { class: "tc-qhead" }, el("span", { text: T("u_question") + " " + (Q.i + 1) + " " + T("u_of") + " " + Q.qs.length }), el("div", { class: "tc-qbar" }, el("i", { style: null }))),
      el("p", { class: "tc-q", text: q.q }),
      q.ar ? el("div", { class: "tc-qar" }, ar(q.ar, "tc-hero")) : null,
      el("div", { class: "tc-opts" + (q.oar ? " tc-opts-ar" : "") }, ...opts),
      answered ? el("div", { class: "tc-fb " + (Q.picked === q.a ? "is-ok" : "is-no"), role: "status" },
        el("b", { dir: "auto", text: Q.picked === q.a ? T("u_correct") : T("u_wrong") + " " + T("u_answer") + ": " + q.o[q.a] }),
        q.x ? el("p", { text: q.x }) : null,
        btn(T("u_continue") + " →", next, "tc-primary")) : null,
    ];
  }
  function answer(i) {
    const Q = V.quiz; if (Q.picked != null) return;
    const q = Q.qs[Q.i]; Q.picked = i;
    const ok = i === q.a;
    if (ok) Q.right++; else Q.wrong.push(q);
    if (Q.kind === "place") (Q.parts || (Q.parts = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }))[q.part][ok ? 0 : 1]++;
    mark(q.item, ok);
    render().then(() => { const f = V.root.querySelector(".tc-fb .tc-primary"); if (f) f.focus({ preventScroll: false }); });
  }
  function next() {
    const Q = V.quiz; Q.i++; Q.picked = null;
    if (Q.i >= Q.qs.length) finish(); else render().then(() => { const o = V.root.querySelector(".tc-opt"); if (o) o.focus({ preventScroll: true }); });
  }
  function finish() {
    const Q = V.quiz, n = Q.qs.length, pct = Math.round((Q.right / n) * 100);
    Q.pct = pct; Q.pass = Q.right >= Math.ceil(n * 0.8);
    if (Q.kind === "stage" && Q.pass) { P.done[Q.n] = Math.max(P.done[Q.n] || 0, pct); P.unlock = Math.max(P.unlock, Q.n + 1); save(); }
    if (Q.kind === "place") {
      const ok = (p, k) => Q.parts && Q.parts[p] && Q.parts[p][0] >= k;
      let u = 1;
      if (ok(1, 4)) { u = 12; if (ok(2, 6)) { u = 23; if (ok(3, 7)) u = 34; } }
      Q.unlockTo = u; P.unlock = Math.max(P.unlock, u);
      for (let k = 1; k < u; k++) if (!P.done[k]) P.done[k] = -1;
      save();
    }
    V.view = "result"; render(); scrollTop();
  }
  function resultView() {
    const Q = V.quiz, n = Q.qs.length;
    const lines = [], acts = [];
    if (Q.kind === "stage") {
      lines.push(Q.pass ? (Q.n === S.length ? T("g_all") : T("g_pass")) : T("g_fail"));
      if (Q.pass && Q.n < S.length) acts.push(btn(T("u_continue_at") + " " + (Q.n + 1), () => openStage(Q.n + 1), "tc-primary"));
      if (!Q.pass) acts.push(btn(T("u_retry"), () => startQuiz({ kind: "stage", n: Q.n, again: true }), "tc-primary"), btn(T("u_back_stage"), () => openStage(Q.n)));
    } else if (Q.kind === "place") {
      lines.push(Q.unlockTo > 1 ? T("g_place_r") : T("g_place_0"));
      if (Q.unlockTo > 1) lines.push(T("u_unlocked") + " " + Q.unlockTo);
      acts.push(btn(T("u_open_stage") + " " + Math.min(nextStage(), S.length), () => openStage(Math.min(nextStage(), S.length)), "tc-primary"));
    } else lines.push(T("g_review_r"));
    acts.push(btn(T("u_back_course"), () => { V.view = "home"; render(); }));
    return [
      el("div", { class: "tc-score " + (Q.kind !== "stage" || Q.pass ? "is-ok" : "is-no") },
        el("b", { text: Q.right + " / " + n }), el("span", { text: Q.kind === "stage" ? (Q.pass ? T("u_passed") : T("u_failed")) : T("u_result") })),
      guide(lines, acts),
      Q.wrong.length ? el("h4", { class: "tc-h", text: T("u_mistakes") }) : null,
      Q.wrong.length ? el("ul", { class: "tc-miss" }, ...Q.wrong.map((q) => el("li", null, q.ar ? ar(q.ar, "tc-big") : null, el("div", null, el("small", { text: q.q }), el("b", { text: q.o[q.a] }), q.x ? el("p", { text: q.x }) : null)))) : null,
    ];
  }

  let renderTok = 0;
  async function render() {
    if (!V.root) return;
    const tok = ++renderTok;
    let kids;
    if (V.view === "stage") kids = await stageView();
    else if (V.view === "quiz") kids = quizView();
    else if (V.view === "result") kids = resultView();
    else kids = home();
    if (tok !== renderTok) return;
    const modal = V.root.querySelector(".tc-modal");
    V.body.replaceChildren(...kids.filter(Boolean));
    if (modal) V.root.append(modal);
    const bar = V.body.querySelector(".tc-bar i"); if (bar) bar.style.width = (Object.keys(P.done).length / S.length) * 100 + "%";
    const qb = V.body.querySelector(".tc-qbar i"); if (qb && V.quiz) qb.style.width = ((V.quiz.i + (V.quiz.picked != null ? 1 : 0)) / V.quiz.qs.length) * 100 + "%";
  }

  function setTab(tab) {
    V.tab = tab;
    const host = V.host; if (!host) return;
    const body = host.parentElement;
    for (const s of body.querySelectorAll(":scope > .lr-sec, :scope > .lr-foot")) s.classList.toggle("tc-hide", tab === "course");
    V.root.hidden = tab !== "course";
    for (const b of host.querySelectorAll(".tc-tab")) { const on = b.dataset.tab === tab; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false"); }
  }

  async function mount(bodyEl) {
    if (!bodyEl) return;
    const l = lang();
    const cover = bodyEl.querySelector(".lr-cover");
    const host = el("div", { class: "tc-host" });
    const tabs = el("div", { class: "tc-tabs", role: "tablist" });
    host.append(tabs);
    V.root = el("div", { class: "tc", lang: l });
    V.body = el("div", { class: "tc-body" });
    V.root.append(V.body);
    host.append(V.root);
    if (cover) cover.after(host); else bodyEl.prepend(host);
    V.host = host;
    V.body.append(el("p", { class: "tc-muted", text: "…" }));
    await loadUI(l);
    titles = await loadTitles(l);
    if (!host.isConnected) return;
    tabs.replaceChildren(
      el("button", { type: "button", role: "tab", class: "tc-tab", "data-tab": "course", text: T("u_course"), onclick: () => setTab("course") }),
      el("button", { type: "button", role: "tab", class: "tc-tab", "data-tab": "booklet", text: T("u_booklet"), onclick: () => setTab("booklet") }));
    if (V.view === "quiz" && !V.quiz) V.view = "home";
    await render();
    setTab(V.tab);
  }

  document.addEventListener("keydown", (e) => {
    if (!V.root || V.root.hidden || V.view !== "quiz" || !V.root.isConnected) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const Q = V.quiz; if (!Q) return;
    if (Q.picked == null && /^[1-4]$/.test(e.key)) { const i = +e.key - 1; if (i < Q.qs[Q.i].o.length) { e.preventDefault(); answer(i); } }
    else if (Q.picked != null && e.key === "Enter" && !(e.target && e.target.tagName === "BUTTON")) { e.preventDefault(); next(); }
  });

  window.LearnTutor = { mount, _test: { V, S, G, FIXED, buildQuiz, finalQuiz, placementQuiz, reviewQuiz, BY, LET, nunRule, mimRule, where, MOON, SUN, EN, TR, P: () => P } };
  const b = document.querySelector("#learn .lr-body");
  if (b && b.querySelector(".lr-cover") && !b.querySelector(".tc-host")) mount(b);
})();
