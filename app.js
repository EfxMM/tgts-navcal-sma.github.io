// Medical Imaging Exam Prep Application Logic
document.addEventListener("DOMContentLoaded", () => {
    // State Variables
    let currentLectureIndex = 0;
    let currentQuestionIndex = 0;
    let currentScore = 0;
    let answeredQuestions = {}; // Maps questionIndex -> {selectedOptionIndex, correct}
    let currentMode = "study"; // "study" or "quiz"
    let userProgress = JSON.parse(localStorage.getItem("med_prep_progress")) || {};
    let activeTheme = localStorage.getItem("med_prep_theme") || "dark";

    // DOM Elements
    const themeToggleBtn = document.getElementById("theme-toggle");
    const themeIcon = themeToggleBtn.querySelector("i");
    const searchInput = document.getElementById("search-input");
    const lectureListContainer = document.getElementById("lecture-list");
    const activeLectureTitle = document.getElementById("active-lecture-title");
    const switchStudyBtn = document.getElementById("switch-study");
    const switchQuizBtn = document.getElementById("switch-quiz");
    const mainContentContainer = document.getElementById("main-content-area");
    
    // Stats Elements
    const statTotalCompleted = document.getElementById("stat-completed-lectures");
    const statAverageScore = document.getElementById("stat-average-score");
    const statQuestionsAnswered = document.getElementById("stat-questions-answered");

    // Hamburger Mobile Elements
    const menuToggleBtn = document.getElementById("menu-toggle");
    const sidebar = document.querySelector("aside");
    const sidebarOverlay = document.getElementById("sidebar-overlay");

    // Initialize Theme
    document.documentElement.setAttribute("data-theme", activeTheme);
    updateThemeIcon();

    // Theme Toggle Handler
    themeToggleBtn.addEventListener("click", () => {
        activeTheme = activeTheme === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", activeTheme);
        localStorage.setItem("med_prep_theme", activeTheme);
        updateThemeIcon();
    });

    function updateThemeIcon() {
        if (activeTheme === "dark") {
            themeIcon.className = "fas fa-sun";
        } else {
            themeIcon.className = "fas fa-moon";
        }
    }

    // Toggle Mobile Sidebar
    if (menuToggleBtn) {
        menuToggleBtn.addEventListener("click", () => {
            const isOpen = sidebar.classList.toggle("open");
            if (isOpen) {
                sidebarOverlay.classList.add("active");
            } else {
                sidebarOverlay.classList.remove("active");
            }
        });
    }

    // Click on overlay to close sidebar
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener("click", () => {
            sidebar.classList.remove("open");
            sidebarOverlay.classList.remove("active");
        });
    }

    // Close sidebar on item click for mobile
    function closeSidebarOnMobile() {
        if (window.innerWidth <= 992) {
            sidebar.classList.remove("open");
            sidebarOverlay.classList.remove("active");
        }
    }

    // Search Logic
    searchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        renderSidebar(query);
    });

    // Render Sidebar Lecture List
    function renderSidebar(filterQuery = "") {
        lectureListContainer.innerHTML = "";
        
        lectureData.forEach((lecture, index) => {
            if (filterQuery && !lecture.title.toLowerCase().includes(filterQuery)) {
                return;
            }

            const isCompleted = userProgress[lecture.id] && userProgress[lecture.id].completed;
            const highScore = userProgress[lecture.id] ? userProgress[lecture.id].highScore : null;
            
            const item = document.createElement("div");
            item.className = `lecture-item ${index === currentLectureIndex ? "active" : ""}`;
            item.innerHTML = `
                <div class="lecture-badge">${index + 1}</div>
                <div class="lecture-info">
                    <div class="lecture-name">${lecture.title}</div>
                    <div class="lecture-meta">
                        <span>15 Soru</span>
                        <span>${isCompleted ? `En Yüksek: %${highScore}` : "Tamamlanmadı"}</span>
                    </div>
                </div>
            `;

            item.addEventListener("click", () => {
                currentLectureIndex = index;
                closeSidebarOnMobile();
                document.querySelectorAll(".lecture-item").forEach(el => el.classList.remove("active"));
                item.classList.add("active");
                initLectureView();
            });

            lectureListContainer.appendChild(item);
        });
    }

    // Update Global Statistics
    function updateStats() {
        const keys = Object.keys(userProgress);
        let completedCount = 0;
        let totalScoreSum = 0;
        let answeredCount = 0;

        lectureData.forEach(lecture => {
            const progress = userProgress[lecture.id];
            if (progress) {
                if (progress.completed) completedCount++;
                if (progress.highScore !== undefined) {
                    totalScoreSum += progress.highScore;
                }
                answeredCount += (progress.answeredCount || 0);
            }
        });

        const avgScore = completedCount > 0 ? Math.round(totalScoreSum / completedCount) : 0;

        statTotalCompleted.textContent = `${completedCount} / ${lectureData.length}`;
        statAverageScore.textContent = `%${avgScore}`;
        statQuestionsAnswered.textContent = answeredCount;
    }

    // Save progress helper
    function saveProgress(lectureId, scorePercent, totalCorrect) {
        if (!userProgress[lectureId]) {
            userProgress[lectureId] = { completed: true, highScore: scorePercent, answeredCount: 15 };
        } else {
            userProgress[lectureId].completed = true;
            userProgress[lectureId].highScore = Math.max(userProgress[lectureId].highScore, scorePercent);
            userProgress[lectureId].answeredCount = 15;
        }
        localStorage.setItem("med_prep_progress", JSON.stringify(userProgress));
        updateStats();
        renderSidebar(searchInput.value);
    }

    // Mode Switch Controls
    switchStudyBtn.addEventListener("click", () => {
        currentMode = "study";
        switchStudyBtn.classList.add("active");
        switchQuizBtn.classList.remove("active");
        renderContent();
    });

    switchQuizBtn.addEventListener("click", () => {
        currentMode = "quiz";
        switchQuizBtn.classList.add("active");
        switchStudyBtn.classList.remove("active");
        initQuiz();
    });

    // Initialize Active Lecture
    function initLectureView() {
        currentMode = "study";
        switchStudyBtn.classList.add("active");
        switchQuizBtn.classList.remove("active");
        
        const lecture = lectureData[currentLectureIndex];
        activeLectureTitle.textContent = lecture.title;
        renderContent();
    }

    // Core Render Router
    function renderContent() {
        mainContentContainer.innerHTML = "";
        
        if (currentMode === "study") {
            renderStudyNotes();
        } else {
            renderQuizCard();
        }
    }

    // Render Study Notes View
    function renderStudyNotes() {
        const lecture = lectureData[currentLectureIndex];
        const studyDiv = document.createElement("div");
        studyDiv.className = "study-container fade-in-el";

        lecture.notes.forEach(note => {
            const card = document.createElement("div");
            card.className = "note-card";
            card.innerHTML = `
                <div class="note-header">
                    <i class="fas fa-stethoscope note-icon"></i>
                    <h3>${note.subtitle}</h3>
                </div>
                <p>${note.content}</p>
            `;
            studyDiv.appendChild(card);
        });

        // Add a "Go to Quiz" shortcut card
        const quizLinkCard = document.createElement("div");
        quizLinkCard.className = "note-card";
        quizLinkCard.style.cursor = "pointer";
        quizLinkCard.style.background = "linear-gradient(135deg, rgba(14, 165, 233, 0.1), rgba(168, 85, 247, 0.1))";
        quizLinkCard.style.border = "1px dashed var(--accent-blue)";
        quizLinkCard.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h3 style="color: var(--accent-blue);">Konu Çalışması Bitti mi?</h3>
                    <p style="margin-top: 4px;">Hemen kendinizi test edin! Bu konu için 15 soruluk testi başlatın.</p>
                </div>
                <button class="nav-btn" style="box-shadow:none;"><i class="fas fa-tasks"></i> Teste Başla</button>
            </div>
        `;
        quizLinkCard.addEventListener("click", () => {
            switchQuizBtn.click();
        });
        studyDiv.appendChild(quizLinkCard);

        mainContentContainer.appendChild(studyDiv);
    }

    // Initialize Quiz Mode
    function initQuiz() {
        currentQuestionIndex = 0;
        currentScore = 0;
        answeredQuestions = {};
        renderContent();
    }

    // Render Quiz Container
    function renderQuizCard() {
        const lecture = lectureData[currentLectureIndex];
        
        // Check if quiz is finished
        if (currentQuestionIndex >= lecture.questions.length) {
            renderQuizSummary();
            return;
        }

        const question = lecture.questions[currentQuestionIndex];
        const progressPercent = (currentQuestionIndex / lecture.questions.length) * 100;
        
        const quizDiv = document.createElement("div");
        quizDiv.className = "quiz-container fade-in-el";

        // Progress Bar
        const progressContainer = document.createElement("div");
        progressContainer.className = "quiz-progress-bar-container";
        progressContainer.innerHTML = `<div class="quiz-progress-bar" style="width: ${progressPercent}%"></div>`;
        quizDiv.appendChild(progressContainer);

        // Core Question Card
        const card = document.createElement("div");
        card.className = "quiz-card";
        
        const header = document.createElement("div");
        header.className = "quiz-header";
        header.innerHTML = `
            <span>SORU ${currentQuestionIndex + 1} / ${lecture.questions.length}</span>
            <span>SKOR: %${Math.round((currentScore / lecture.questions.length) * 100)}</span>
        `;
        card.appendChild(header);

        const qText = document.createElement("div");
        qText.className = "question-text";
        qText.innerHTML = `<h3>${question.question}</h3>`;
        card.appendChild(qText);

        // Options List
        const optionsList = document.createElement("div");
        optionsList.className = "options-list";

        const hasBeenAnswered = answeredQuestions[currentQuestionIndex] !== undefined;
        const answerData = answeredQuestions[currentQuestionIndex];

        question.options.forEach((option, oIdx) => {
            const btn = document.createElement("button");
            btn.className = "option-btn";
            btn.innerHTML = `
                <span>${option}</span>
                <span class="option-icon option-icon-correct"><i class="fas fa-check-circle"></i></span>
                <span class="option-icon option-icon-wrong"><i class="fas fa-times-circle"></i></span>
            `;

            if (hasBeenAnswered) {
                btn.classList.add("disabled");
                if (oIdx === question.correct) {
                    btn.classList.add("correct");
                } else if (oIdx === answerData.selectedOptionIndex) {
                    btn.classList.add("wrong");
                }
            } else {
                btn.addEventListener("click", () => {
                    handleAnswer(oIdx, btn, optionsList);
                });
            }

            optionsList.appendChild(btn);
        });
        card.appendChild(optionsList);

        // Explanation Box
        const expBox = document.createElement("div");
        expBox.className = "explanation-card";
        expBox.innerHTML = `
            <h4><i class="fas fa-info-circle"></i> Çözüm ve Açıklama</h4>
            <p>${question.explanation}</p>
        `;
        if (hasBeenAnswered) {
            expBox.style.display = "block";
        }
        card.appendChild(expBox);

        // Nav Button
        const navDiv = document.createElement("div");
        navDiv.className = "quiz-nav";
        
        const nextBtn = document.createElement("button");
        nextBtn.className = "nav-btn";
        if (currentQuestionIndex === lecture.questions.length - 1) {
            nextBtn.innerHTML = `Testi Bitir <i class="fas fa-check-double"></i>`;
        } else {
            nextBtn.innerHTML = `Sonraki Soru <i class="fas fa-arrow-right"></i>`;
        }
        
        if (!hasBeenAnswered) {
            nextBtn.style.opacity = "0.5";
            nextBtn.style.pointerEvents = "none";
        } else {
            nextBtn.addEventListener("click", () => {
                currentQuestionIndex++;
                renderContent();
            });
        }
        navDiv.appendChild(nextBtn);
        card.appendChild(navDiv);

        quizDiv.appendChild(card);
        mainContentContainer.appendChild(quizDiv);
    }

    // Handle Option Click
    function handleAnswer(selectedOptionIndex, clickedBtn, optionsList) {
        const lecture = lectureData[currentLectureIndex];
        const question = lecture.questions[currentQuestionIndex];
        const isCorrect = selectedOptionIndex === question.correct;

        if (isCorrect) {
            currentScore++;
            clickedBtn.classList.add("correct");
        } else {
            clickedBtn.classList.add("wrong");
            // Highlight the correct one
            const correctBtn = optionsList.children[question.correct];
            correctBtn.classList.add("correct");
        }

        // Disable all buttons in list
        Array.from(optionsList.children).forEach(btn => {
            btn.classList.add("disabled");
        });

        // Store answers
        answeredQuestions[currentQuestionIndex] = { selectedOptionIndex, isCorrect };

        // Show explanation
        const explanationCard = document.querySelector(".explanation-card");
        explanationCard.style.display = "block";

        // Enable next nav button
        const nextBtn = document.querySelector(".quiz-nav button");
        nextBtn.style.opacity = "1";
        nextBtn.style.pointerEvents = "auto";
        nextBtn.addEventListener("click", () => {
            currentQuestionIndex++;
            renderContent();
        });
    }

    // Render Quiz Finished Summary View
    function renderQuizSummary() {
        const lecture = lectureData[currentLectureIndex];
        const scorePercent = Math.round((currentScore / lecture.questions.length) * 100);

        // Save progress to local storage
        saveProgress(lecture.id, scorePercent, currentScore);

        const summaryCard = document.createElement("div");
        summaryCard.className = "quiz-summary-card fade-in-el";

        let titleMsg = "Harika İş!";
        let textMsg = `Tebrikler! ${lecture.title} testini başarıyla tamamladınız.`;
        if (scorePercent < 50) {
            titleMsg = "Biraz Daha Çalışmalısın";
            textMsg = "Notları tekrar gözden geçirerek başarı oranını yükseltebilirsin.";
        } else if (scorePercent >= 85) {
            titleMsg = "Kusursuz Performans!";
            textMsg = "Bu konuya son derece hakimsin. Sınavda başarılar dileriz!";
        }

        summaryCard.innerHTML = `
            <div class="score-circle">
                <span class="score-num">%${scorePercent}</span>
                <p>BAŞARI</p>
            </div>
            <div class="summary-details">
                <h3>${titleMsg}</h3>
                <p>${textMsg}</p>
                <p style="font-size: 13px; font-weight:600; color: var(--accent-cyan); margin-top:10px;">
                    Doğru Soru Sayısı: ${currentScore} / ${lecture.questions.length}
                </p>
            </div>
            <div class="summary-actions">
                <button id="restart-quiz-btn" class="nav-btn"><i class="fas fa-redo"></i> Yeniden Başlat</button>
                <button id="back-notes-btn" class="nav-btn btn-secondary"><i class="fas fa-book-open"></i> Notları Oku</button>
            </div>
        `;

        mainContentContainer.appendChild(summaryCard);

        document.getElementById("restart-quiz-btn").addEventListener("click", () => {
            initQuiz();
        });

        document.getElementById("back-notes-btn").addEventListener("click", () => {
            initLectureView();
        });
    }

    // Initial Load
    renderSidebar();
    updateStats();
    initLectureView();
});
