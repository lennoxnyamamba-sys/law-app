"use strict";

/* ============================================================
   LAW MADE SIMPLE — COMPLETE REBUILD
   Kenyan Law Student Study Application
   PART 1 OF 4 — CORE, STORAGE, DESIGN AND CURRICULUM
   ============================================================ */

(function LAWMADEsimple() {
    if (window.LAW_MADE_SIMPLE_REBUILT) return;
    window.LAW_MADE_SIMPLE_REBUILT = true;

    /* ========================================================
       1. STORAGE — PRESERVE EXISTING APP DATA
       ======================================================== */

    const KEYS = {
        units: "lexkenyaUnits",
        notes: "lexkenyaNotes",
        cases: "lexkenyaCases",
        legislation: "lexkenyaLegislation",
        flashcards: "lexkenyaFlashcards",
        results: "lexkenyaResults",
        questions: "lexkenyaQuestions",
        completed: "lexkenyaCompletedTopics",
        pastPapers: "LMS_APP_PAST_PAPERS"
    };

    function readStore(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value === null ? fallback : value;
        } catch (error) {
            console.warn("Could not read:", key, error);
            return fallback;
        }
    }

    function saveStore(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("Could not save:", key, error);
            toast("Storage error. Your browser may be full.", "error");
            return false;
        }
    }

    let units = readStore(KEYS.units, []);
    let notes = readStore(KEYS.notes, []);
    let cases = readStore(KEYS.cases, []);
    let legislation = readStore(KEYS.legislation, []);
    let flashcards = readStore(KEYS.flashcards, []);
    let results = readStore(KEYS.results, []);
    let questions = readStore(KEYS.questions, []);
    let completedTopics = readStore(KEYS.completed, []);
    let pastPapers = readStore(KEYS.pastPapers, []);

    if (!Array.isArray(units)) units = [];
    if (!Array.isArray(notes)) notes = [];
    if (!Array.isArray(cases)) cases = [];
    if (!Array.isArray(legislation)) legislation = [];
    if (!Array.isArray(flashcards)) flashcards = [];
    if (!Array.isArray(results)) results = [];
    if (!Array.isArray(questions)) questions = [];
    if (!Array.isArray(completedTopics)) completedTopics = [];
    if (!Array.isArray(pastPapers)) pastPapers = [];

    function saveAll() {
        saveStore(KEYS.units, units);
        saveStore(KEYS.notes, notes);
        saveStore(KEYS.cases, cases);
        saveStore(KEYS.legislation, legislation);
        saveStore(KEYS.flashcards, flashcards);
        saveStore(KEYS.results, results);
        saveStore(KEYS.questions, questions);
        saveStore(KEYS.completed, completedTopics);
        saveStore(KEYS.pastPapers, pastPapers);
    }

    /* ========================================================
       2. APPLICATION STATE
       ======================================================== */

    let currentPage = "dashboard";
    let activeUnitId = null;
    let activeTopicId = null;
    let activeQuiz = [];
    let quizIndex = 0;
    let quizAnswers = [];
    let quizSubmitted = false;
    let flashcardIndex = 0;
    let flashcardFlipped = false;
    let searchTerm = "";

    let editingNoteId = null;
    let editingCaseId = null;
    let editingLawId = null;
    let editingFlashcardId = null;

    let personalPDFDatabase = null;
    let activePDFUrl = null;

    /* ========================================================
       3. GENERAL HELPERS
       ======================================================== */

    function makeId(prefix = "lms") {
        return prefix + "-" + Date.now().toString(36) +
            "-" + Math.random().toString(36).slice(2, 9);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function formatDate(value) {
        if (!value) return "Date not recorded";
        return new Date(value).toLocaleDateString();
    }

    function toast(message, type = "success") {
        let element = document.getElementById("lmsToast");

        if (!element) {
            element = document.createElement("div");
            element.id = "lmsToast";
            document.body.appendChild(element);
        }

        element.className = "lms-toast " + type;
        element.textContent = message;
        element.style.display = "block";

        clearTimeout(element._timer);

        element._timer = setTimeout(() => {
            element.style.display = "none";
        }, 3500);
    }

    function setTitle(title) {
        const heading = document.getElementById("pageHeading");
        if (heading) heading.textContent = title;
    }

    function content() {
        return document.getElementById("appContent");
    }

    function setContent(html) {
        const host = content();
        if (host) host.innerHTML = html;
    }

    function markCompleted(topicId, checked) {
        const id = String(topicId);

        if (checked && !completedTopics.includes(id)) {
            completedTopics.push(id);
        }

        if (!checked) {
            completedTopics = completedTopics.filter(x => x !== id);
        }

        saveStore(KEYS.completed, completedTopics);
    }

    /* ========================================================
       4. APPLICATION DESIGN
       ======================================================== */

    function installStyles() {
        if (document.getElementById("lmsRebuiltStyles")) return;

        const style = document.createElement("style");
        style.id = "lmsRebuiltStyles";

        style.textContent = `
            :root {
                --lms-navy: #102b50;
                --lms-blue: #1d4770;
                --lms-gold: #c5a15a;
                --lms-bg: #f3f6fa;
                --lms-text: #1b2c42;
                --lms-muted: #718096;
                --lms-border: #e0e7ef;
                --lms-white: #ffffff;
                --lms-green: #287647;
                --lms-red: #a83232;
            }

            * {
                box-sizing: border-box;
            }

            body {
                margin: 0;
                background: var(--lms-bg);
                color: var(--lms-text);
                font-family: Inter, Arial, sans-serif;
            }

            .lms-layout {
                min-height: 100vh;
                display: flex;
            }

            .lms-sidebar {
                width: 255px;
                min-width: 255px;
                background: var(--lms-navy);
                color: white;
                min-height: 100vh;
                padding: 22px 14px;
                position: fixed;
                inset: 0 auto 0 0;
                overflow-y: auto;
                z-index: 1000;
            }

            .lms-brand {
                font-size: 19px;
                font-weight: 900;
                letter-spacing: 1px;
                padding: 12px 13px 25px;
                color: white;
            }

            .lms-brand small {
                display: block;
                font-size: 9px;
                color: #d5dfeb;
                margin-top: 7px;
                letter-spacing: 2px;
            }

            .lms-nav {
                display: grid;
                gap: 6px;
            }

            .lms-nav button {
                border: 0;
                background: transparent;
                color: #e3ebf5;
                text-align: left;
                padding: 13px 14px;
                border-radius: 9px;
                cursor: pointer;
                font-size: 14px;
                width: 100%;
                transition: .2s;
            }

            .lms-nav button:hover,
            .lms-nav button.active {
                background: var(--lms-gold);
                color: var(--lms-navy);
                font-weight: 800;
            }

            .lms-main {
                width: calc(100% - 255px);
                margin-left: 255px;
                min-width: 0;
            }

            .lms-topbar {
                min-height: 72px;
                background: white;
                border-bottom: 1px solid var(--lms-border);
                padding: 15px 25px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 15px;
                position: sticky;
                top: 0;
                z-index: 500;
            }

            .lms-topbar h2 {
                margin: 0;
                font-size: 21px;
                color: var(--lms-navy);
            }

            #lmsMobileMenu {
                display: none;
                border: 0;
                padding: 9px 12px;
                border-radius: 7px;
                background: var(--lms-navy);
                color: white;
                cursor: pointer;
            }

            #appContent {
                padding: 25px;
                max-width: 1500px;
                margin: auto;
            }

            .lms-hero {
                padding: 30px;
                border-radius: 17px;
                color: white;
                background: linear-gradient(130deg,#102b50,#28547e);
                margin-bottom: 22px;
            }

            .lms-hero h2 {
                color: white;
                margin: 0 0 10px;
                font-size: 27px;
            }

            .lms-hero p {
                color: #e2ebf5;
                line-height: 1.7;
                max-width: 800px;
            }

            .lms-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit,minmax(210px,1fr));
                gap: 16px;
                margin: 18px 0;
            }

            .lms-card {
                background: white;
                border: 1px solid var(--lms-border);
                border-radius: 13px;
                padding: 20px;
                box-shadow: 0 3px 13px #102b5008;
                min-width: 0;
            }

            .lms-card h3 {
                margin: 0 0 10px;
                color: var(--lms-navy);
            }

            .lms-stat {
                font-size: 29px;
                font-weight: 900;
                color: var(--lms-navy);
            }

            .lms-muted {
                color: var(--lms-muted);
                font-size: 13px;
                line-height: 1.6;
            }

            .lms-button {
                border: 0;
                background: var(--lms-gold);
                color: var(--lms-navy);
                padding: 10px 15px;
                border-radius: 8px;
                font-weight: 800;
                cursor: pointer;
                margin: 3px;
            }

            .lms-button.secondary {
                background: #eaf0f6;
                color: var(--lms-navy);
            }

            .lms-button.danger {
                background: #fff0f0;
                color: var(--lms-red);
            }

            .lms-button.dark {
                background: var(--lms-navy);
                color: white;
            }

            .lms-field,
            .lms-select,
            .lms-textarea {
                width: 100%;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 12px;
                background: white;
                color: var(--lms-text);
                font: inherit;
                margin: 6px 0 13px;
            }

            .lms-textarea {
                min-height: 130px;
                resize: vertical;
                line-height: 1.6;
            }

            .lms-label {
                display: block;
                font-weight: 800;
                font-size: 13px;
                margin-top: 8px;
            }

            .lms-list {
                display: grid;
                gap: 12px;
                margin-top: 15px;
            }

            .lms-list-item {
                background: white;
                border: 1px solid var(--lms-border);
                border-radius: 11px;
                padding: 17px;
            }

            .lms-list-item h3 {
                color: var(--lms-navy);
                margin: 0 0 8px;
            }

            .lms-reading {
                background: white;
                border: 1px solid var(--lms-border);
                border-radius: 13px;
                padding: 25px;
                line-height: 1.8;
                margin: 15px 0;
            }

            .lms-reading h2,
            .lms-reading h3 {
                color: var(--lms-navy);
            }

            .lms-reading p {
                line-height: 1.85;
            }

            .lms-topic {
                background: white;
                border: 1px solid var(--lms-border);
                border-radius: 11px;
                margin: 12px 0;
                overflow: hidden;
            }

            .lms-topic summary {
                padding: 16px;
                cursor: pointer;
                color: var(--lms-navy);
                font-weight: 800;
                background: #f8fafc;
            }

            .lms-topic-body {
                padding: 18px;
                line-height: 1.8;
            }

            .lms-progress-track {
                height: 10px;
                background: #e6edf4;
                border-radius: 20px;
                overflow: hidden;
                margin: 12px 0;
            }

            .lms-progress-fill {
                height: 100%;
                background: var(--lms-gold);
                width: 0;
            }

            .lms-toast {
                display: none;
                position: fixed;
                right: 20px;
                bottom: 20px;
                z-index: 5000;
                background: var(--lms-navy);
                color: white;
                padding: 14px 19px;
                border-radius: 9px;
                max-width: calc(100vw - 40px);
                box-shadow: 0 5px 25px #0003;
            }

            .lms-toast.error {
                background: #922f2f;
            }

            .lms-empty {
                background: #f8fafc;
                padding: 30px;
                text-align: center;
                border-radius: 12px;
                color: var(--lms-muted);
                line-height: 1.7;
            }

            .lms-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin-top: 12px;
            }

            .lms-tag {
                display: inline-block;
                background: #edf2f7;
                color: var(--lms-navy);
                padding: 5px 9px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 800;
            }

            @media(max-width:850px) {
                .lms-sidebar {
                    transform: translateX(-100%);
                    transition: transform .25s;
                }

                .lms-sidebar.open {
                    transform: translateX(0);
                    box-shadow: 10px 0 30px #0003;
                }

                .lms-main {
                    width: 100%;
                    margin-left: 0;
                }

                #lmsMobileMenu {
                    display: inline-block;
                }

                #appContent {
                    padding: 15px;
                }

                .lms-topbar {
                    padding: 13px 15px;
                }

                .lms-topbar h2 {
                    font-size: 18px;
                }

                .lms-hero {
                    padding: 22px;
                }
            }

            @media(max-width:480px) {
                .lms-grid {
                    grid-template-columns: 1fr;
                }

                .lms-reading {
                    padding: 17px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* ========================================================
       5. APPLICATION LAYOUT
       ======================================================== */

    function createLayout() {
        if (document.getElementById("lmsApplication")) return;

        document.body.innerHTML = `
            <div class="lms-layout" id="lmsApplication">

                <aside class="lms-sidebar" id="lmsSidebar">
                    <div class="lms-brand">
                        LAW MADE SIMPLE
                        <small>KENYAN LAW STUDENT LIBRARY</small>
                    </div>

                    <nav class="lms-nav">
                        <button data-page="dashboard">⌂ Dashboard</button>
                        <button data-page="units">▤ Study Units</button>
                        <button data-page="notes">✎ Study Notes</button>
                        <button data-page="cases">⚖ Case Law</button>
                        <button data-page="legislation">§ Legislation</button>
                        <button data-page="pastpapers">▧ App Past Papers</button>
                        <button data-page="library">▣ My Library</button>
                        <button data-page="quizzes">☑ Practice Quizzes</button>
                        <button data-page="flashcards">▤ Flashcards</button>
                        <button data-page="progress">◷ My Progress</button>
                    </nav>
                </aside>

                <main class="lms-main">
                    <header class="lms-topbar">
                        <div style="display:flex;align-items:center;gap:12px">
                            <button id="lmsMobileMenu">☰</button>
                            <h2 id="pageHeading">Dashboard</h2>
                        </div>
                        <span class="lms-muted">LAW MADE SIMPLE</span>
                    </header>

                    <div id="appContent"></div>
                </main>
            </div>
        `;
    }

    /* ========================================================
       6. CURRICULUM DATA — UNIVERSITY AND ATP
       Detailed explanations are expanded in Part 2.
       ======================================================== */

    const curriculum = [
        {
            id: "year1",
            name: "FIRST YEAR — FOUNDATIONS OF LAW",
            description: "The foundational subjects that introduce legal systems, legal reasoning, institutions and the basic branches of Kenyan law.",
            units: [
                {
                    id: "intro-law",
                    name: "Introduction to Law",
                    topics: [
                        {
                            id: "meaning-law",
                            title: "Meaning, Nature and Functions of Law",
                            content: `
                                <h3>Meaning of Law</h3>
                                <p>Law is a body of rules recognised and enforced by the state to regulate conduct, maintain order, protect rights, resolve disputes and promote justice. In Kenya, law derives its authority from the Constitution, legislation, judicial precedent, customary law where applicable, and other recognised sources.</p>
                                <h3>Nature of Law</h3>
                                <p>Law is normative because it prescribes standards of behaviour. It is institutional because recognised institutions make, interpret and enforce it. It is dynamic because it changes as society develops. It is also coercive because breach of legal rules may attract sanctions imposed through lawful procedures.</p>
                                <h3>Functions of Law</h3>
                                <ul>
                                    <li><b>Maintaining order:</b> establishes rules that regulate social conduct.</li>
                                    <li><b>Protecting rights:</b> safeguards liberty, equality, property and dignity.</li>
                                    <li><b>Resolving disputes:</b> provides courts and other mechanisms for settling disagreements.</li>
                                    <li><b>Promoting justice:</b> provides standards for fairness and accountability.</li>
                                    <li><b>Regulating power:</b> limits the exercise of public and private authority.</li>
                                </ul>
                                <h3>Kenyan Context</h3>
                                <p>Article 2 of the Constitution of Kenya, 2010 establishes the Constitution as the supreme law. Any law or conduct inconsistent with it is invalid to the extent of the inconsistency. Article 10 sets out national values and principles of governance, including the rule of law, democracy, participation, human dignity, equity and social justice.</p>
                            `
                        },
                        {
                            id: "sources-law",
                            title: "Sources of Law in Kenya",
                            content: `
                                <p>The sources of Kenyan law identify where legal rules originate and the authority under which they operate.</p>
                                <h3>1. The Constitution</h3>
                                <p>The Constitution of Kenya, 2010 is the supreme law. It establishes state organs, distributes governmental powers, protects fundamental rights and provides the framework within which all other laws must operate.</p>
                                <h3>2. Legislation</h3>
                                <p>Legislation consists of written laws enacted by Parliament or county assemblies within their constitutional authority. Acts of Parliament include the Penal Code, Law of Contract Act, Civil Procedure Act and Evidence Act.</p>
                                <h3>3. Delegated Legislation</h3>
                                <p>These are rules, regulations, orders and by-laws made by persons or bodies exercising powers delegated by an Act of Parliament. Delegated legislation must remain within the authority granted by the parent statute and comply with constitutional requirements.</p>
                                <h3>4. Judicial Precedent</h3>
                                <p>Judicial precedent refers to legal principles established in court decisions. Lower courts generally follow binding decisions of superior courts, subject to the doctrine of precedent and the hierarchy of courts.</p>
                                <h3>5. African Customary Law</h3>
                                <p>Customary law may apply where it is relevant and not inconsistent with written law, justice and morality, or the Constitution. Its application is subject to statutory limitations and constitutional rights.</p>
                                <h3>6. International Law</h3>
                                <p>Article 2(5) incorporates general rules of international law into Kenyan law, while Article 2(6) provides that treaties and conventions ratified by Kenya form part of Kenyan law under the Constitution.</p>
                            `
                        },
                        {
                            id: "classification-law",
                            title: "Classification of Law",
                            content: `
                                <p>Law may be classified in different ways to explain its purpose, operation and subject matter.</p>
                                <ul>
                                    <li><b>Public law:</b> regulates relationships between individuals and the state. Examples include constitutional, administrative and criminal law.</li>
                                    <li><b>Private law:</b> regulates relationships between private persons. Examples include contract, tort, property and family law.</li>
                                    <li><b>Criminal law:</b> defines offences and prescribes punishments.</li>
                                    <li><b>Civil law:</b> provides remedies for private wrongs and disputes.</li>
                                    <li><b>Substantive law:</b> creates rights, duties, offences and liabilities.</li>
                                    <li><b>Procedural law:</b> provides the methods through which legal rights and duties are enforced.</li>
                                    <li><b>Written law:</b> law expressed in formal written instruments.</li>
                                    <li><b>Unwritten law:</b> includes recognised principles developed through custom and judicial decisions.</li>
                                </ul>
                                <p>The classifications may overlap. For example, constitutional law is generally public law, while contract law is generally private law.</p>
                            `
                        }
                    ]
                },
                {
                    id: "constitutional-law",
                    name: "Constitutional Law",
                    topics: [
                        {
                            id: "constitution-concept",
                            title: "Meaning and Supremacy of the Constitution",
                            content: `
                                <p>A constitution is the fundamental legal framework that establishes the state, distributes public power, regulates institutions and protects the rights of individuals. Kenya's Constitution was promulgated on 27 August 2010.</p>
                                <p>Article 2 declares the Constitution to be the supreme law of the Republic. It binds all persons and all State organs at both levels of government. Any law or act inconsistent with the Constitution is void to the extent of the inconsistency.</p>
                                <h3>Key features</h3>
                                <ul>
                                    <li>Constitutional supremacy.</li>
                                    <li>Separation of powers.</li>
                                    <li>Devolution of governmental authority.</li>
                                    <li>Bill of Rights protection.</li>
                                    <li>Independent constitutional commissions and offices.</li>
                                    <li>Judicial authority and constitutional enforcement.</li>
                                </ul>
                            `
                        },
                        {
                            id: "bill-rights",
                            title: "The Bill of Rights",
                            content: `
                                <p>Chapter Four of the Constitution contains the Bill of Rights. Article 19 recognises rights and fundamental freedoms as an integral part of Kenya's democratic state and as the framework for social, economic and cultural policies.</p>
                                <p>Rights include equality and freedom from discrimination, human dignity, life, freedom and security, privacy, freedom of expression, access to information, association, assembly, political rights, property, labour rights, health, education, housing, food, water and fair administrative action.</p>
                                <h3>Limitation of rights</h3>
                                <p>Under Article 24, a right may only be limited by law and only to the extent that the limitation is reasonable and justifiable in an open and democratic society based on human dignity, equality and freedom. The nature of the right, purpose of the limitation, extent of limitation and availability of less restrictive means are relevant considerations.</p>
                                <h3>Enforcement</h3>
                                <p>Article 22 allows a person to institute court proceedings where a right or fundamental freedom has been denied, violated, infringed or threatened. Article 23 provides for appropriate relief, including declarations, injunctions, conservatory orders and compensation.</p>
                            `
                        }
                    ]
                },
                {
                    id: "criminal-law",
                    name: "Criminal Law",
                    topics: [
                        {
                            id: "criminal-liability",
                            title: "Principles of Criminal Liability",
                            content: `
                                <p>Criminal law defines conduct treated as an offence by the state and establishes the circumstances under which an accused person may be held criminally responsible.</p>
                                <h3>Actus reus</h3>
                                <p>Actus reus is the external or physical element of an offence. It may consist of a positive act, an omission where the law imposes a duty to act, specified circumstances or a prohibited consequence.</p>
                                <h3>Mens rea</h3>
                                <p>Mens rea is the mental element required for an offence. Depending on the offence, it may involve intention, knowledge, recklessness or another state of mind prescribed by law.</p>
                                <h3>Burden and standard of proof</h3>
                                <p>In criminal proceedings, the prosecution generally bears the burden of proving the accused person's guilt beyond reasonable doubt, subject to constitutional and statutory rules.</p>
                                <h3>Presumption of innocence</h3>
                                <p>Article 50(2)(a) of the Constitution guarantees every accused person the right to be presumed innocent until the contrary is proved.</p>
                            `
                        }
                    ]
                },
                {
                    id: "contract-law",
                    name: "Law of Contract",
                    topics: [
                        {
                            id: "contract-formation",
                            title: "Formation of a Contract",
                            content: `
                                <p>A contract is an agreement recognised by law as creating enforceable obligations between parties.</p>
                                <h3>Offer</h3>
                                <p>An offer is a clear expression of willingness to contract on definite terms, made with the intention that it will become binding upon acceptance.</p>
                                <h3>Acceptance</h3>
                                <p>Acceptance is an unqualified agreement to the terms of an offer. It must generally correspond with the offer and be communicated in accordance with applicable rules.</p>
                                <h3>Consideration</h3>
                                <p>Consideration is something of legal value exchanged between parties. It may consist of a promise, an act or forbearance, subject to the applicable rules.</p>
                                <h3>Intention to create legal relations</h3>
                                <p>The parties must intend their agreement to have legal consequences. Courts assess intention objectively from the circumstances.</p>
                                <h3>Capacity and legality</h3>
                                <p>Parties must have legal capacity to contract, and the agreement must have a lawful object and comply with any required formalities.</p>
                            `
                        }
                    ]
                },
                {
                    id: "tort-law",
                    name: "Law of Tort",
                    topics: [
                        {
                            id: "negligence",
                            title: "Negligence",
                            content: `
                                <p>Negligence is a civil wrong arising where a person fails to exercise the standard of care required by law and causes legally recognised damage to another.</p>
                                <h3>Elements</h3>
                                <ol>
                                    <li>A duty of care owed by the defendant to the claimant.</li>
                                    <li>Breach of that duty.</li>
                                    <li>Factual and legal causation.</li>
                                    <li>Damage that is not too remote.</li>
                                </ol>
                                <p>The standard of care is generally assessed objectively, taking account of the circumstances and the foreseeable risk of harm.</p>
                                <h3>Defences</h3>
                                <p>Depending on the facts, possible defences include contributory negligence, voluntary assumption of risk and illegality. Their availability and effect depend on the applicable law.</p>
                            `
                        }
                    ]
                },
                {
                    id: "legal-research",
                    name: "Legal Research and Writing",
                    topics: [
                        {
                            id: "legal-research-method",
                            title: "Legal Research Methods",
                            content: `
                                <p>Legal research is the systematic process of identifying, locating, interpreting and applying legal sources to answer a legal question.</p>
                                <h3>Primary sources</h3>
                                <p>Primary sources include the Constitution, statutes, subsidiary legislation, reported judgments and applicable treaties.</p>
                                <h3>Secondary sources</h3>
                                <p>Secondary sources include textbooks, journal articles, legal encyclopaedias, commentaries and research reports. They explain or analyse primary law but do not ordinarily replace binding legal authority.</p>
                                <h3>Research process</h3>
                                <ol>
                                    <li>Identify the legal issue.</li>
                                    <li>Formulate precise research questions.</li>
                                    <li>Locate relevant primary and secondary sources.</li>
                                    <li>Check whether the law is current and authoritative.</li>
                                    <li>Analyse the rules and apply them to the facts.</li>
                                    <li>Present the conclusion with proper citations.</li>
                                </ol>
                            `
                        }
                    ]
                }
            ]
        },
        {
            id: "year2",
            name: "SECOND YEAR — CORE LEGAL SUBJECTS",
            description: "Core private and public law subjects, procedural law, evidence, property and legal institutions.",
            units: [
                {
                    id: "civil-procedure",
                    name: "Civil Procedure",
                    topics: [
                        {
                            id: "civil-procedure-purpose",
                            title: "Nature and Purpose of Civil Procedure",
                            content: `
                                <p>Civil procedure is the body of rules governing the manner in which civil disputes are brought before courts, conducted and determined. In Kenya, the Civil Procedure Act and Civil Procedure Rules provide the principal framework for many civil proceedings.</p>
                                <p>Its objectives include fair determination of disputes, efficient use of judicial resources, access to justice, orderly presentation of evidence and enforcement of judgments.</p>
                                <h3>Key stages</h3>
                                <ol>
                                    <li>Institution of proceedings through the prescribed initiating process.</li>
                                    <li>Service of court documents and entry of appearance or response.</li>
                                    <li>Pleadings and identification of disputed issues.</li>
                                    <li>Pre-trial directions and case management.</li>
                                    <li>Hearing, evidence and submissions.</li>
                                    <li>Judgment, decree and enforcement where appropriate.</li>
                                </ol>
                            `
                        }
                    ]
                },
                {
                    id: "criminal-procedure",
                    name: "Criminal Procedure",
                    topics: [
                        {
                            id: "criminal-process",
                            title: "Stages of Criminal Proceedings",
                            content: `
                                <p>Criminal procedure regulates investigation, arrest, charging, plea taking, trial, sentencing and appeals. It is governed by the Constitution, the Criminal Procedure Code and other applicable legislation.</p>
                                <p>Article 49 protects the rights of arrested persons. Article 50 guarantees fair trial rights, including adequate time and facilities to prepare a defence, the right to legal representation and the right to challenge evidence.</p>
                                <h3>General stages</h3>
                                <ol>
                                    <li>Investigation of an alleged offence.</li>
                                    <li>Arrest or summons in accordance with law.</li>
                                    <li>Charging and presentation before court.</li>
                                    <li>Plea taking and pre-trial directions.</li>
                                    <li>Prosecution and defence cases.</li>
                                    <li>Judgment and, where applicable, sentencing.</li>
                                    <li>Appeal or review as provided by law.</li>
                                </ol>
                            `
                        }
                    ]
                },
                {
                    id: "law-evidence",
                    name: "Law of Evidence",
                    topics: [
                        {
                            id: "evidence-relevance",
                            title: "Relevance and Admissibility of Evidence",
                            content: `
                                <p>The law of evidence governs what information may be presented before a court and how facts in issue may be proved. The Evidence Act is a central statute in Kenya.</p>
                                <p>Evidence must generally be relevant to a fact in issue or a legally relevant fact. Relevance alone does not always guarantee admissibility because exclusionary rules may apply.</p>
                                <h3>Common categories</h3>
                                <ul>
                                    <li>Oral evidence.</li>
                                    <li>Documentary evidence.</li>
                                    <li>Real and physical evidence.</li>
                                    <li>Expert evidence.</li>
                                    <li>Direct and circumstantial evidence.</li>
                                    <li>Electronic records, subject to applicable legal requirements.</li>
                                </ul>
                                <p>The court assesses admissibility, credibility and weight. These are related but distinct questions.</p>
                            `
                        }
                    ]
                },
                {
                    id: "land-law",
                    name: "Land Law",
                    topics: [
                        {
                            id: "land-classification",
                            title: "Classification and Tenure of Land in Kenya",
                            content: `
                                <p>Land law concerns ownership, occupation, use, transfer and regulation of land. Article 60 of the Constitution establishes principles of land policy, including equitable access, security of land rights, sustainable management and elimination of gender discrimination in law, customs and practices related to land.</p>
                                <p>Article 61 classifies land in Kenya as public, community or private land. The Land Act, Land Registration Act and other statutes regulate land rights and transactions.</p>
                                <h3>Land interests</h3>
                                <p>Interests may include freehold ownership, leasehold interests, easements, charges and other registrable or legally recognised rights.</p>
                            `
                        }
                    ]
                },
                {
                    id: "administrative-law",
                    name: "Administrative Law",
                    topics: [
                        {
                            id: "judicial-review",
                            title: "Judicial Review and Fair Administrative Action",
                            content: `
                                <p>Administrative law regulates the exercise of public power by government bodies, public officers and other authorities performing public functions.</p>
                                <p>Article 47 guarantees every person the right to administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair. The Fair Administrative Action Act gives effect to this right.</p>
                                <h3>Common grounds of review</h3>
                                <ul>
                                    <li>Illegality or acting outside legal authority.</li>
                                    <li>Procedural unfairness or denial of a hearing.</li>
                                    <li>Unreasonableness or irrationality.</li>
                                    <li>Failure to consider relevant matters.</li>
                                    <li>Taking account of irrelevant considerations.</li>
                                    <li>Bad faith or improper purpose.</li>
                                </ul>
                            `
                        }
                    ]
                }
            ]
        },
        {
            id: "year3",
            name: "THIRD YEAR — ADVANCED LEGAL STUDIES",
            description: "Advanced substantive law, commercial relations, family matters, succession and legal accountability.",
            units: [
                {
                    id: "family-law",
                    name: "Family Law",
                    topics: [
                        {
                            id: "marriage-law",
                            title: "Marriage and Family Relations",
                            content: `
                                <p>Family law regulates marriage, divorce, parental responsibility, child welfare and related domestic relationships. The Constitution protects the family under Article 45 and recognises equality of spouses during marriage and at its dissolution.</p>
                                <p>The Marriage Act, 2014 provides the statutory framework for marriage in Kenya. It recognises different forms of marriage subject to legal requirements.</p>
                                <h3>Key areas</h3>
                                <ul>
                                    <li>Capacity and consent to marry.</li>
                                    <li>Registration and proof of marriage.</li>
                                    <li>Matrimonial property.</li>
                                    <li>Divorce and separation.</li>
                                    <li>Parental responsibility and child welfare.</li>
                                </ul>
                            `
                        }
                    ]
                },
                {
                    id: "succession-law",
                    name: "Law of Succession",
                    topics: [
                        {
                            id: "estate-administration",
                            title: "Administration of Estates",
                            content: `
                                <p>Succession law regulates the transfer and administration of a deceased person's estate. In Kenya, the Law of Succession Act is the principal statute, subject to constitutional principles and applicable exceptions.</p>
                                <p>An estate may be testate where the deceased left a valid will, or intestate where the deceased died without a valid will disposing of the relevant property.</p>
                                <h3>Administration process</h3>
                                <ol>
                                    <li>Identify the deceased's assets and liabilities.</li>
                                    <li>Determine whether a valid will exists.</li>
                                    <li>Apply for the appropriate grant of representation.</li>
                                    <li>Notify interested persons and address objections.</li>
                                    <li>Obtain confirmation of grant where required.</li>
                                    <li>Collect assets, settle liabilities and distribute the estate according to law.</li>
                                </ol>
                            `
                        }
                    ]
                },
                {
                    id: "commercial-law",
                    name: "Commercial Law",
                    topics: [
                        {
                            id: "sale-goods",
                            title: "Sale of Goods",
                            content: `
                                <p>Commercial law governs transactions undertaken in trade and business. The Sale of Goods Act regulates contracts involving the sale of goods and addresses matters such as transfer of property, delivery, implied terms and remedies.</p>
                                <p>Issues commonly examined include the distinction between a sale and an agreement to sell, conditions and warranties, transfer of title, risk, delivery, acceptance and remedies for breach.</p>
                            `
                        }
                    ]
                },
                {
                    id: "company-law",
                    name: "Company Law",
                    topics: [
                        {
                            id: "company-personality",
                            title: "Separate Legal Personality",
                            content: `
                                <p>A registered company is generally recognised as a legal person separate from its members. It may own property, enter contracts, sue and be sued in its own name.</p>
                                <p>The doctrine of separate legal personality is associated with the principle in <i>Salomon v Salomon & Co Ltd</i>. Kenyan company law is principally governed by the Companies Act, 2015.</p>
                                <h3>Consequences</h3>
                                <ul>
                                    <li>Company property belongs to the company.</li>
                                    <li>Company debts are ordinarily the company's liabilities.</li>
                                    <li>Membership may change without ending the company's existence.</li>
                                    <li>Members' liability depends on the company's legal form and applicable law.</li>
                                </ul>
                            `
                        }
                    ]
                },
                {
                    id: "international-law",
                    name: "Public International Law",
                    topics: [
                        {
                            id: "international-law-sources",
                            title: "Sources of International Law",
                            content: `
                                <p>Public international law regulates relations between states and other recognised international legal persons. It also addresses individuals and international organisations in several fields.</p>
                                <p>Article 38(1) of the Statute of the International Court of Justice identifies treaties, international custom, general principles of law and, subject to the applicable qualification, judicial decisions and scholarly writings as subsidiary means for determining rules of law.</p>
                                <p>In Kenya, Article 2(5) and Article 2(6) of the Constitution are important to the domestic status of international law.</p>
                            `
                        }
                    ]
                }
            ]
        },
        {
            id: "year4",
            name: "FOURTH YEAR — PROFESSIONAL AND SPECIALISED LAW",
            description: "Advanced legal practice, professional responsibility, specialised fields and preparation for legal work.",
            units: [
                {
                    id: "jurisprudence",
                    name: "Jurisprudence",
                    topics: [
                        {
                            id: "schools-jurisprudence",
                            title: "Major Schools of Jurisprudence",
                            content: `
                                <p>Jurisprudence is the philosophical and theoretical study of law. It asks what law is, why it is binding, how it relates to morality and justice, and how legal rules should be interpreted.</p>
                                <ul>
                                    <li><b>Natural law:</b> examines the relationship between law, morality and principles of justice.</li>
                                    <li><b>Legal positivism:</b> focuses on law as rules recognised through social and institutional sources.</li>
                                    <li><b>Legal realism:</b> studies how law operates in practice and how judicial decisions are influenced by facts and institutions.</li>
                                    <li><b>Historical school:</b> emphasises the historical development of law and social customs.</li>
                                    <li><b>Sociological jurisprudence:</b> examines law in relation to society and social needs.</li>
                                </ul>
                            `
                        }
                    ]
                },
                {
                    id: "professional-ethics",
                    name: "Professional Ethics",
                    topics: [
                        {
                            id: "advocate-duties",
                            title: "Duties and Responsibilities of an Advocate",
                            content: `
                                <p>Legal professional ethics governs the conduct of advocates and protects the integrity of the administration of justice. Advocates owe duties to clients, courts, the profession and the public.</p>
                                <h3>Core duties</h3>
                                <ul>
                                    <li>Act with honesty and integrity.</li>
                                    <li>Protect client confidentiality and legal professional privilege.</li>
                                    <li>Avoid conflicts of interest.</li>
                                    <li>Provide competent and diligent representation.</li>
                                    <li>Respect the court and the administration of justice.</li>
                                    <li>Account properly for client money and property.</li>
                                    <li>Comply with the Advocates Act and professional conduct requirements.</li>
                                </ul>
                            `
                        }
                    ]
                },
                {
                    id: "conveyancing",
                    name: "Conveyancing",
                    topics: [
                        {
                            id: "conveyancing-process",
                            title: "The Conveyancing Process",
                            content: `
                                <p>Conveyancing is the legal process through which interests in land are transferred or created. It involves due diligence, preparation of documents, completion requirements, payment of applicable taxes and registration.</p>
                                <h3>Typical stages</h3>
                                <ol>
                                    <li>Taking instructions and conducting an official search.</li>
                                    <li>Investigating title and relevant restrictions.</li>
                                    <li>Negotiating and preparing the agreement for sale.</li>
                                    <li>Preparing completion documents.</li>
                                    <li>Addressing consent, clearance and tax requirements.</li>
                                    <li>Completing the transaction and registering the transfer.</li>
                                    <li>Reporting to the client and accounting for funds.</li>
                                </ol>
                            `
                        }
                    ]
                },
                {
                    id: "legal-practice",
                    name: "Legal Practice Management",
                    topics: [
                        {
                            id: "law-office-management",
                            title: "Management of a Law Firm",
                            content: `
                                <p>Legal practice management concerns the organisation and supervision of a legal practice to ensure professional, ethical and financially responsible service delivery.</p>
                                <p>Important areas include client intake, conflict checks, file management, trust accounting, billing, record keeping, supervision, confidentiality, data protection, risk management and compliance with professional obligations.</p>
                            `
                        }
                    ]
                }
            ]
        },
        {
            id: "atp",
            name: "KENYA SCHOOL OF LAW — ADVOCATES TRAINING PROGRAMME",
            description: "The nine core ATP units, organised separately from the university curriculum.",
            units: [
                {
                    id: "atp100",
                    name: "ATP 100 — Civil Litigation",
                    topics: [
                        {
                            id: "atp100-pleadings",
                            title: "Pleadings and Institution of Civil Proceedings",
                            content: `
                                <p>Civil litigation is the process of resolving civil disputes through the courts. It involves identifying the cause of action, selecting the appropriate court, preparing pleadings, serving process, conducting pre-trial procedures, presenting evidence and obtaining judgment.</p>
                                <p>A pleading sets out a party's material facts and the relief sought. Pleadings define the issues for determination and give the opposing party notice of the case it must answer.</p>
                                <h3>Practical considerations</h3>
                                <ul>
                                    <li>Confirm jurisdiction and limitation periods.</li>
                                    <li>Identify the correct parties and legal capacity.</li>
                                    <li>Establish the cause of action and remedies.</li>
                                    <li>Prepare the prescribed initiating documents.</li>
                                    <li>Ensure proper service and proof of service.</li>
                                    <li>Comply with court directions and timelines.</li>
                                </ul>
                            `
                        },
                        {
                            id: "atp100-trial",
                            title: "Pre-trial, Hearing and Enforcement",
                            content: `
                                <p>After pleadings close, the court may issue directions to prepare the matter for hearing. Parties identify disputed issues, exchange relevant documents, address interlocutory applications and comply with case-management requirements.</p>
                                <p>At trial, parties present evidence through witnesses and documents, subject to the applicable rules of evidence and procedure. The court evaluates the evidence and applicable law before delivering judgment.</p>
                                <p>Enforcement may involve execution processes authorised by law. The successful party must use lawful procedures to realise the benefit of the judgment or decree.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp101",
                    name: "ATP 101 — Criminal Litigation",
                    topics: [
                        {
                            id: "atp101-prosecution",
                            title: "Prosecution and Defence of Criminal Cases",
                            content: `
                                <p>Criminal litigation involves the conduct of criminal proceedings from the charging stage to trial, judgment and sentence. The Constitution protects the rights of arrested persons and accused persons, while the Criminal Procedure Code provides procedural rules.</p>
                                <p>The prosecution must prove each essential element of the offence beyond reasonable doubt. The defence may challenge the evidence, raise legal objections, test witnesses and present a lawful defence.</p>
                            `
                        },
                        {
                            id: "atp101-sentencing",
                            title: "Sentencing, Appeals and Revision",
                            content: `
                                <p>Sentencing follows conviction and must comply with the applicable statute, constitutional protections and judicial principles. Relevant considerations may include the seriousness of the offence, mitigation, aggravating circumstances, proportionality and the circumstances of the offender.</p>
                                <p>Appeals and revision provide mechanisms for challenging or reviewing decisions within the jurisdiction and time limits prescribed by law.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp102",
                    name: "ATP 102 — Probate and Administration",
                    topics: [
                        {
                            id: "atp102-grants",
                            title: "Grants of Representation",
                            content: `
                                <p>Probate and administration concerns the legal authority to collect, preserve and distribute a deceased person's estate. A grant of representation gives the personal representative authority to administer the estate in accordance with the Law of Succession Act and court orders.</p>
                                <p>The appropriate grant depends on whether the deceased left a valid will and on the circumstances of the estate. Administrators and executors must act in the interests of beneficiaries and comply with statutory duties.</p>
                            `
                        },
                        {
                            id: "atp102-confirmation",
                            title: "Confirmation and Distribution of Estates",
                            content: `
                                <p>Confirmation of grant enables the court to approve the proposed distribution of an estate in accordance with the law. Beneficiaries, dependants, liabilities, assets and any disputes must be properly addressed.</p>
                                <p>Personal representatives must collect assets, pay lawful debts and expenses, keep proper accounts and distribute the net estate according to the confirmed grant and applicable law.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp103",
                    name: "ATP 103 — Legal Writing and Drafting",
                    topics: [
                        {
                            id: "atp103-opinions",
                            title: "Legal Opinions and Research Memoranda",
                            content: `
                                <p>A legal opinion provides reasoned advice on a legal problem. It should identify the material facts, issues, applicable law, analysis, risks and practical conclusion.</p>
                                <p>A useful structure is: issue, brief answer, relevant facts, applicable law, analysis and conclusion. The writer should distinguish binding authority from persuasive authority and cite sources accurately.</p>
                            `
                        },
                        {
                            id: "atp103-drafting",
                            title: "Legislative and Legal Document Drafting",
                            content: `
                                <p>Legal drafting converts instructions into clear, precise and enforceable legal language. A drafter should understand the legal policy, identify the intended effect, organise provisions logically and avoid ambiguity.</p>
                                <p>Legislative drafting commonly involves preliminary provisions, interpretation, substantive provisions, enforcement provisions, miscellaneous provisions, transitional arrangements and schedules where necessary.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp104",
                    name: "ATP 104 — Trial Advocacy",
                    topics: [
                        {
                            id: "atp104-examination",
                            title: "Examination-in-chief and Cross-examination",
                            content: `
                                <p>Trial advocacy is the practical skill of presenting a client's case effectively and ethically in court. Examination-in-chief is used to obtain a witness's evidence in a coherent manner, generally without leading questions on disputed matters.</p>
                                <p>Cross-examination tests the reliability, accuracy and credibility of the opposing party's witness. Questions should be relevant, controlled and consistent with the advocate's theory of the case.</p>
                            `
                        },
                        {
                            id: "atp104-submissions",
                            title: "Opening Statements and Closing Submissions",
                            content: `
                                <p>An opening statement outlines the case the advocate intends to present. It should be clear, accurate and based on admissible evidence expected to be produced.</p>
                                <p>Closing submissions connect the evidence to the legal issues and explain why the court should grant the relief sought. Effective submissions identify the burden of proof, address weaknesses and apply the relevant law.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp105",
                    name: "ATP 105 — Professional Ethics",
                    topics: [
                        {
                            id: "atp105-client",
                            title: "Client Care, Confidentiality and Conflicts",
                            content: `
                                <p>An advocate must act in the client's lawful interests while maintaining independence, honesty and duties to the court. Client confidentiality is fundamental, subject to recognised legal exceptions.</p>
                                <p>A conflict of interest may arise where duties to one client conflict with duties to another client or the advocate's personal interests. Proper conflict checks and informed professional judgment are essential.</p>
                            `
                        },
                        {
                            id: "atp105-accountability",
                            title: "Professional Misconduct and Accountability",
                            content: `
                                <p>Professional misconduct involves conduct that breaches legal or professional obligations. Advocates are expected to comply with the Advocates Act, professional conduct rules, duties relating to client money and the standards of the legal profession.</p>
                                <p>Disciplinary processes protect clients, the public and confidence in the administration of justice.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp106",
                    name: "ATP 106 — Legal Practice Management",
                    topics: [
                        {
                            id: "atp106-firm",
                            title: "Administration of an Advocates' Firm",
                            content: `
                                <p>Managing an advocates' firm requires systems for client intake, file opening, supervision, billing, record keeping, confidentiality, conflict management and compliance.</p>
                                <p>Partners and supervisors should establish clear responsibilities, monitor professional standards and ensure that client matters are handled competently and within required timelines.</p>
                            `
                        },
                        {
                            id: "atp106-trust",
                            title: "Client Accounts and Risk Management",
                            content: `
                                <p>Client money must be handled with strict accountability and kept distinct from the firm's own funds in accordance with applicable professional and statutory requirements.</p>
                                <p>Risk management includes file reviews, secure records, professional indemnity considerations, data protection, deadline monitoring and procedures for handling complaints.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp107",
                    name: "ATP 107 — Conveyancing",
                    topics: [
                        {
                            id: "atp107-search",
                            title: "Title Investigation and Due Diligence",
                            content: `
                                <p>Before advising on a land transaction, an advocate should investigate the title, ownership, encumbrances, restrictions, tenure, rates and rent position, consents and any relevant planning or environmental issues.</p>
                                <p>Due diligence helps identify risks that may affect the validity, completion or commercial value of the transaction.</p>
                            `
                        },
                        {
                            id: "atp107-transfer",
                            title: "Completion and Registration of Transfers",
                            content: `
                                <p>Completion involves satisfying contractual requirements, preparing and exchanging completion documents, addressing taxes and statutory clearances, paying the purchase price and presenting the transfer for registration.</p>
                                <p>The advocate should ensure that the client understands the legal and financial consequences of the transaction and receives proper completion reporting.</p>
                            `
                        }
                    ]
                },
                {
                    id: "atp108",
                    name: "ATP 108 — Commercial Transactions",
                    topics: [
                        {
                            id: "atp108-contracts",
                            title: "Commercial Contract Drafting and Negotiation",
                            content: `
                                <p>Commercial transactions involve agreements for the supply of goods and services, financing, distribution, agency, investment and other business activities.</p>
                                <p>A commercial contract should clearly identify the parties, subject matter, price, payment, performance obligations, warranties, risk allocation, confidentiality, termination, dispute resolution and governing law.</p>
                            `
                        },
                        {
                            id: "atp108-transactions",
                            title: "Business Transactions and Due Diligence",
                            content: `
                                <p>Commercial due diligence examines the legal, financial and operational position of a proposed transaction. It may involve reviewing corporate records, contracts, licences, assets, liabilities, litigation, regulatory obligations and intellectual property.</p>
                                <p>The purpose is to identify material risks, support informed negotiation and ensure that transaction documents accurately reflect the parties' agreement.</p>
                            `
                        }
                    ]
                }
            ]
        }
    ];

    /* ========================================================
       PART 1 ENDS HERE
       PART 2 WILL ADD THE CURRICULUM VIEWER AND STUDY TOOLS.
       DO NOT CLOSE THE OUTER FUNCTION YET.
       ======================================================== */    /* ========================================================
       7. CONNECT CURRICULUM TO THE STUDY UNIT LIBRARY
       ======================================================== */

    function flattenCurriculum() {
        const output = [];

        curriculum.forEach(year => {
            year.units.forEach(unit => {
                output.push({
                    id: unit.id,
                    name: unit.name,
                    description: year.description,
                    year: year.name,
                    topics: unit.topics,
                    curriculum: true
                });
            });
        });

        return output;
    }

    const curriculumUnits = flattenCurriculum();

    function findUnit(id) {
        return curriculumUnits.find(unit => unit.id === id) ||
            units.find(unit => unit.id === id);
    }

    function getUnitTopics(unit) {
        if (!unit) return [];
        return Array.isArray(unit.topics) ? unit.topics : [];
    }

    function getAllTopics() {
        return curriculumUnits.flatMap(unit =>
            getUnitTopics(unit).map(topic => ({
                ...topic,
                unitId: unit.id,
                unitName: unit.name
            }))
        );
    }

    function getTotalTopics() {
        return getAllTopics().length;
    }

    function getCompletedCount() {
        return completedTopics.length;
    }

    function completionPercentage() {
        const total = getTotalTopics();
        if (!total) return 0;

        const completed = getAllTopics().filter(topic =>
            completedTopics.includes(String(topic.id))
        ).length;

        return Math.round(completed / total * 100);
    }

    /* ========================================================
       8. INITIALISE DEFAULT DATA WITHOUT OVERWRITING USER DATA
       ======================================================== */

    function initialiseData() {
        if (!Array.isArray(units)) units = [];

        // Add missing default university and ATP units without
        // deleting or replacing any units already saved by the user.
        curriculumUnits.forEach(unit => {
            const exists = units.some(saved =>
                String(saved.id) === String(unit.id)
            );

            if (!exists) {
                units.push({
                    id: unit.id,
                    name: unit.name,
                    description: unit.description,
                    year: unit.year,
                    createdAt: Date.now(),
                    curriculum: true
                });
            }
        });

        saveStore(KEYS.units, units);
    }

    /* ========================================================
       9. DASHBOARD
       ======================================================== */

    function renderDashboard() {
        currentPage = "dashboard";
        activeUnitId = null;
        setTitle("Dashboard");

        const totalUnits = curriculumUnits.length;
        const totalTopics = getTotalTopics();
        const completed = getAllTopics().filter(topic =>
            completedTopics.includes(String(topic.id))
        ).length;

        const percent = completionPercentage();

        const recentResults = results.slice(-5).reverse();

        setContent(`
            <section class="lms-hero">
                <h2>Welcome to LAW MADE SIMPLE</h2>
                <p>
                    Your Kenyan law study centre. Learn legal principles,
                    explore legislation, understand case law, practise
                    examination questions and organise your personal
                    reading materials in one place.
                </p>
                <div class="lms-actions">
                    <button class="lms-button" data-page="units">
                        Continue Studying
                    </button>
                    <button class="lms-button secondary" data-page="library">
                        Open My Library
                    </button>
                </div>
            </section>

            <div class="lms-grid">
                <div class="lms-card">
                    <div class="lms-muted">Study Units</div>
                    <div class="lms-stat">${totalUnits}</div>
                    <div class="lms-muted">University and ATP units</div>
                </div>

                <div class="lms-card">
                    <div class="lms-muted">Study Topics</div>
                    <div class="lms-stat">${totalTopics}</div>
                    <div class="lms-muted">Topics with learning material</div>
                </div>

                <div class="lms-card">
                    <div class="lms-muted">Completed Topics</div>
                    <div class="lms-stat">${completed}</div>
                    <div class="lms-muted">Topics marked as completed</div>
                </div>

                <div class="lms-card">
                    <div class="lms-muted">Overall Progress</div>
                    <div class="lms-stat">${percent}%</div>
                    <div class="lms-progress-track">
                        <div class="lms-progress-fill"
                             style="width:${percent}%"></div>
                    </div>
                </div>
            </div>

            <div class="lms-grid">
                <div class="lms-card">
                    <h3>📚 Study Units</h3>
                    <p class="lms-muted">
                        Read detailed topics from first year through
                        fourth year, plus the Kenya School of Law ATP.
                    </p>
                    <button class="lms-button"
                            data-page="units">Open Units</button>
                </div>

                <div class="lms-card">
                    <h3>📄 My Library</h3>
                    <p class="lms-muted">
                        Upload your own PDFs and read them inside
                        LAW MADE SIMPLE.
                    </p>
                    <button class="lms-button"
                            data-page="library">Open My Library</button>
                </div>

                <div class="lms-card">
                    <h3>⚖ Case Law</h3>
                    <p class="lms-muted">
                        Keep important Kenyan and international cases,
                        legal principles and notes.
                    </p>
                    <button class="lms-button"
                            data-page="cases">Open Cases</button>
                </div>

                <div class="lms-card">
                    <h3>☑ Practice Quizzes</h3>
                    <p class="lms-muted">
                        Test your understanding and review your
                        performance.
                    </p>
                    <button class="lms-button"
                            data-page="quizzes">Start Quiz</button>
                </div>
            </div>

            <div class="lms-card">
                <h3>Recent Quiz Results</h3>
                ${recentResults.length ? recentResults.map(result => `
                    <div class="lms-list-item">
                        <strong>${escapeHTML(result.title || "Practice Quiz")}</strong>
                        <p class="lms-muted">
                            Score: ${Number(result.score || 0)}%
                            · ${formatDate(result.date)}
                        </p>
                    </div>
                `).join("") : `
                    <div class="lms-empty">
                        You have not completed a quiz yet.
                        Your results will appear here.
                    </div>
                `}
            </div>
        `);
    }

    /* ========================================================
       10. STUDY UNITS INDEX
       ======================================================== */

    function renderUnits() {
        currentPage = "units";
        activeUnitId = null;
        setTitle("Study Units");

        const years = curriculum;

        setContent(`
            <section class="lms-hero">
                <h2>Law School Curriculum</h2>
                <p>
                    Explore your university law subjects from first
                    year to fourth year, followed by the Kenya School
                    of Law Advocates Training Programme.
                </p>
            </section>

            <div class="lms-card">
                <label class="lms-label" for="unitSearch">
                    Search study units
                </label>
                <input class="lms-field"
                       id="unitSearch"
                       placeholder="Search by unit or subject name...">
            </div>

            <div id="unitYearSections">
                ${years.map(year => `
                    <section class="lms-card" style="margin-top:18px">
                        <h2>${escapeHTML(year.name)}</h2>
                        <p class="lms-muted">
                            ${escapeHTML(year.description)}
                        </p>

                        <div class="lms-grid">
                            ${year.units.map(unit => `
                                <article class="lms-list-item"
                                         data-unit-search="${escapeHTML(
                                             (unit.name + " " + year.name).toLowerCase()
                                         )}">
                                    <h3>${escapeHTML(unit.name)}</h3>
                                    <p class="lms-muted">
                                        ${unit.topics.length} learning topics
                                    </p>
                                    <button class="lms-button"
                                            data-action="open-unit"
                                            data-id="${escapeHTML(unit.id)}">
                                        Open Unit
                                    </button>
                                </article>
                            `).join("")}
                        </div>
                    </section>
                `).join("")}
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Your Custom Units</h3>
                <p class="lms-muted">
                    Add a unit that is not already included in the
                    standard curriculum.
                </p>

                <form id="customUnitForm">
                    <label class="lms-label">Unit name</label>
                    <input class="lms-field"
                           id="customUnitName"
                           required
                           placeholder="Enter unit name">

                    <label class="lms-label">Description</label>
                    <textarea class="lms-textarea"
                              id="customUnitDescription"
                              placeholder="What does this unit cover?"></textarea>

                    <button class="lms-button" type="submit">
                        Add Custom Unit
                    </button>
                </form>

                <div class="lms-list">
                    ${units.filter(unit => !unit.curriculum).map(unit => `
                        <div class="lms-list-item">
                            <h3>${escapeHTML(unit.name)}</h3>
                            <p class="lms-muted">
                                ${escapeHTML(unit.description || "Custom study unit")}
                            </p>
                            <div class="lms-actions">
                                <button class="lms-button"
                                        data-action="open-unit"
                                        data-id="${escapeHTML(unit.id)}">
                                    Open
                                </button>
                                <button class="lms-button danger"
                                        data-action="delete-custom-unit"
                                        data-id="${escapeHTML(unit.id)}">
                                    Delete
                                </button>
                            </div>
                        </div>
                    `).join("") || `
                        <div class="lms-empty">
                            No custom units have been added.
                        </div>
                    `}
                </div>
            </div>
        `);
    }

    function renderUnitSearch(value) {
        const query = String(value || "").toLowerCase();

        document.querySelectorAll("[data-unit-search]").forEach(item => {
            item.style.display =
                item.dataset.unitSearch.includes(query) ? "" : "none";
        });
    }

    function addCustomUnit(name, description) {
        const unit = {
            id: makeId("custom-unit"),
            name: name.trim(),
            description: description.trim(),
            topics: [],
            curriculum: false,
            createdAt: Date.now()
        };

        units.push(unit);
        saveStore(KEYS.units, units);
        toast("Custom unit added.");
        renderUnits();
    }

    function deleteCustomUnit(id) {
        const unit = units.find(item => item.id === id);

        if (!unit || unit.curriculum) {
            toast("Standard curriculum units cannot be deleted.", "error");
            return;
        }

        if (!confirm("Delete this custom unit and its topics?")) return;

        units = units.filter(item => item.id !== id);
        saveStore(KEYS.units, units);
        toast("Custom unit deleted.");
        renderUnits();
    }

    /* ========================================================
       11. INDIVIDUAL UNIT AND TOPIC READER
       ======================================================== */

    function showUnit(unitId) {
        currentPage = "unit-reader";
        activeUnitId = unitId;

        const unit = findUnit(unitId);

        if (!unit) {
            toast("Study unit not found.", "error");
            renderUnits();
            return;
        }

        setTitle(unit.name);

        const topics = getUnitTopics(unit);

        setContent(`
            <div class="lms-actions">
                <button class="lms-button secondary"
                        data-page="units">← Back to Units</button>
            </div>

            <section class="lms-hero">
                <h2>${escapeHTML(unit.name)}</h2>
                <p>${escapeHTML(unit.description || unit.year || "Study unit")}</p>
                <span class="lms-tag">${topics.length} topics</span>
            </section>

            <div class="lms-card">
                <h3>Learning Topics</h3>
                <p class="lms-muted">
                    Expand a topic to read the lesson. Mark it complete
                    after studying it.
                </p>

                ${topics.map((topic, index) => {
                    const done = completedTopics.includes(String(topic.id));

                    return `
                        <details class="lms-topic">
                            <summary>
                                ${index + 1}. ${escapeHTML(topic.title)}
                                ${done ? " ✓" : ""}
                            </summary>

                            <div class="lms-topic-body">
                                <div class="lms-reading">
                                    ${topic.content || `
                                        <p>Learning material for this topic
                                        will be added here.</p>
                                    `}
                                </div>

                                <label>
                                    <input type="checkbox"
                                           data-topic-completion="${escapeHTML(topic.id)}"
                                           ${done ? "checked" : ""}>
                                    Mark topic as completed
                                </label>

                                <div class="lms-actions">
                                    <button class="lms-button secondary"
                                            data-action="make-note-from-topic"
                                            data-id="${escapeHTML(topic.id)}">
                                        Create Study Note
                                    </button>
                                </div>
                            </div>
                        </details>
                    `;
                }).join("")}

                ${!topics.length ? `
                    <div class="lms-empty">
                        This custom unit has no topics yet.
                        Add your first topic below.
                    </div>
                ` : ""}
            </div>

            ${!unit.curriculum ? `
                <div class="lms-card" style="margin-top:18px">
                    <h3>Add a Topic to This Unit</h3>

                    <form id="customTopicForm">
                        <label class="lms-label">Topic title</label>
                        <input class="lms-field"
                               id="customTopicTitle"
                               required>

                        <label class="lms-label">Learning content</label>
                        <textarea class="lms-textarea"
                                  id="customTopicContent"
                                  required
                                  placeholder="Write the lesson content here..."></textarea>

                        <button class="lms-button" type="submit">
                            Add Topic
                        </button>
                    </form>
                </div>
            ` : ""}
        `);
    }

    function addCustomTopic(unitId, title, body) {
        const unit = units.find(item => item.id === unitId);

        if (!unit || unit.curriculum) {
            toast("You can add topics to your custom units.", "error");
            return;
        }

        if (!Array.isArray(unit.topics)) unit.topics = [];

        unit.topics.push({
            id: makeId("topic"),
            title: title.trim(),
            content: `<p>${escapeHTML(body).replace(/\n/g, "<br>")}</p>`,
            createdAt: Date.now()
        });

        saveStore(KEYS.units, units);
        toast("Topic added.");
        showUnit(unitId);
    }

    /* ========================================================
       12. STUDY NOTES LIBRARY
       ======================================================== */

    function renderNotes() {
        currentPage = "notes";
        setTitle("Study Notes");

        setContent(`
            <section class="lms-hero">
                <h2>Study Notes Library</h2>
                <p>
                    Create, save, search, edit and organise your
                    personal revision notes.
                </p>
            </section>

            <div class="lms-card">
                <h3>${editingNoteId ? "Edit Note" : "Create a Study Note"}</h3>

                <form id="noteForm">
                    <label class="lms-label">Note title</label>
                    <input class="lms-field"
                           id="noteTitle"
                           required
                           placeholder="Enter note title">

                    <label class="lms-label">Subject</label>
                    <input class="lms-field"
                           id="noteSubject"
                           placeholder="e.g. Constitutional Law">

                    <label class="lms-label">Your notes</label>
                    <textarea class="lms-textarea"
                              id="noteBody"
                              required
                              placeholder="Write your notes here..."></textarea>

                    <button class="lms-button" type="submit">
                        ${editingNoteId ? "Update Note" : "Save Note"}
                    </button>

                    ${editingNoteId ? `
                        <button class="lms-button secondary"
                                type="button"
                                data-action="cancel-note-edit">
                            Cancel
                        </button>
                    ` : ""}
                </form>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Saved Notes</h3>
                <input class="lms-field"
                       id="notesSearch"
                       placeholder="Search notes by title or subject...">

                <div id="notesList" class="lms-list">
                    ${notes.length ? notes.slice().reverse().map(note => `
                        <article class="lms-list-item">
                            <h3>${escapeHTML(note.title)}</h3>
                            <span class="lms-tag">
                                ${escapeHTML(note.subject || "General")}
                            </span>
                            <p class="lms-muted">
                                ${escapeHTML((note.body || "").slice(0, 260))}
                                ${(note.body || "").length > 260 ? "..." : ""}
                            </p>
                            <div class="lms-actions">
                                <button class="lms-button"
                                        data-action="view-note"
                                        data-id="${escapeHTML(note.id)}">
                                    Read
                                </button>
                                <button class="lms-button secondary"
                                        data-action="edit-note"
                                        data-id="${escapeHTML(note.id)}">
                                    Edit
                                </button>
                                <button class="lms-button danger"
                                        data-action="delete-note"
                                        data-id="${escapeHTML(note.id)}">
                                    Delete
                                </button>
                            </div>
                        </article>
                    `).join("") : `
                        <div class="lms-empty">
                            No saved notes yet. Create your first note above.
                        </div>
                    `}
                </div>
            </div>
        `);

        if (editingNoteId) {
            const note = notes.find(item => item.id === editingNoteId);

            if (note) {
                document.getElementById("noteTitle").value = note.title || "";
                document.getElementById("noteSubject").value = note.subject || "";
                document.getElementById("noteBody").value = note.body || "";
            }
        }
    }

    function saveNoteFromForm() {
        const title = document.getElementById("noteTitle").value.trim();
        const subject = document.getElementById("noteSubject").value.trim();
        const body = document.getElementById("noteBody").value.trim();

        if (!title || !body) {
            toast("Enter a title and note content.", "error");
            return;
        }

        if (editingNoteId) {
            const note = notes.find(item => item.id === editingNoteId);

            if (note) {
                note.title = title;
                note.subject = subject;
                note.body = body;
                note.updatedAt = Date.now();
            }

            editingNoteId = null;
            toast("Note updated.");
        } else {
            notes.push({
                id: makeId("note"),
                title,
                subject,
                body,
                createdAt: Date.now()
            });

            toast("Note saved.");
        }

        saveStore(KEYS.notes, notes);
        renderNotes();
    }

    function viewNote(id) {
        const note = notes.find(item => item.id === id);
        if (!note) return;

        setTitle(note.title);

        setContent(`
            <div class="lms-actions">
                <button class="lms-button secondary"
                        data-page="notes">← Back to Notes</button>
            </div>

            <article class="lms-reading">
                <h2>${escapeHTML(note.title)}</h2>
                <span class="lms-tag">${escapeHTML(note.subject || "General")}</span>
                <p class="lms-muted">Saved ${formatDate(note.createdAt)}</p>
                <div>${escapeHTML(note.body).replace(/\n/g, "<br>")}</div>
            </article>
        `);
    }

    function editNote(id) {
        editingNoteId = id;
        renderNotes();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function deleteNote(id) {
        if (!confirm("Delete this study note?")) return;

        notes = notes.filter(note => note.id !== id);
        saveStore(KEYS.notes, notes);
        toast("Note deleted.");
        renderNotes();
    }

    /* ========================================================
       13. CASE LAW LIBRARY
       ======================================================== */

    function renderCases() {
        currentPage = "cases";
        setTitle("Case Law");

        setContent(`
            <section class="lms-hero">
                <h2>Case Law Library</h2>
                <p>
                    Build a personal collection of judgments,
                    case summaries, legal principles and authorities.
                </p>
            </section>

            <div class="lms-card">
                <h3>${editingCaseId ? "Edit Case" : "Add a Case"}</h3>

                <form id="caseForm">
                    <label class="lms-label">Case name</label>
                    <input class="lms-field"
                           id="caseName"
                           required
                           placeholder="e.g. Republic v ...">

                    <label class="lms-label">Court and year</label>
                    <input class="lms-field"
                           id="caseCourt"
                           placeholder="Court, year or citation">

                    <label class="lms-label">Legal issue</label>
                    <textarea class="lms-textarea"
                              id="caseIssue"
                              placeholder="What legal issue did the court consider?"></textarea>

                    <label class="lms-label">Decision and principle</label>
                    <textarea class="lms-textarea"
                              id="casePrinciple"
                              required
                              placeholder="Summarise the decision and ratio decidendi..."></textarea>

                    <button class="lms-button" type="submit">
                        ${editingCaseId ? "Update Case" : "Save Case"}
                    </button>

                    ${editingCaseId ? `
                        <button class="lms-button secondary"
                                type="button"
                                data-action="cancel-case-edit">
                            Cancel
                        </button>
                    ` : ""}
                </form>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Saved Cases</h3>
                <input class="lms-field"
                       id="caseSearch"
                       placeholder="Search cases...">

                <div id="casesList" class="lms-list">
                    ${cases.length ? cases.slice().reverse().map(item => `
                        <article class="lms-list-item">
                            <h3>${escapeHTML(item.name)}</h3>
                            <span class="lms-tag">${escapeHTML(item.court || "Court not specified")}</span>
                            <p><b>Issue:</b> ${escapeHTML(item.issue || "Not specified")}</p>
                            <p class="lms-muted">
                                ${escapeHTML((item.principle || "").slice(0, 300))}
                            </p>
                            <div class="lms-actions">
                                <button class="lms-button secondary"
                                        data-action="edit-case"
                                        data-id="${escapeHTML(item.id)}">
                                    Edit
                                </button>
                                <button class="lms-button danger"
                                        data-action="delete-case"
                                        data-id="${escapeHTML(item.id)}">
                                    Delete
                                </button>
                            </div>
                        </article>
                    `).join("") : `
                        <div class="lms-empty">
                            Your saved cases will appear here.
                        </div>
                    `}
                </div>
            </div>
        `);

        if (editingCaseId) {
            const item = cases.find(x => x.id === editingCaseId);

            if (item) {
                document.getElementById("caseName").value = item.name || "";
                document.getElementById("caseCourt").value = item.court || "";
                document.getElementById("caseIssue").value = item.issue || "";
                document.getElementById("casePrinciple").value = item.principle || "";
            }
        }
    }

    function saveCaseFromForm() {
        const name = document.getElementById("caseName").value.trim();
        const court = document.getElementById("caseCourt").value.trim();
        const issue = document.getElementById("caseIssue").value.trim();
        const principle = document.getElementById("casePrinciple").value.trim();

        if (!name || !principle) {
            toast("Enter the case name and legal principle.", "error");
            return;
        }

        if (editingCaseId) {
            const item = cases.find(x => x.id === editingCaseId);

            if (item) {
                Object.assign(item, {
                    name, court, issue, principle,
                    updatedAt: Date.now()
                });
            }

            editingCaseId = null;
            toast("Case updated.");
        } else {
            cases.push({
                id: makeId("case"),
                name, court, issue, principle,
                createdAt: Date.now()
            });

            toast("Case saved.");
        }

        saveStore(KEYS.cases, cases);
        renderCases();
    }

    function editCase(id) {
        editingCaseId = id;
        renderCases();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function deleteCase(id) {
        if (!confirm("Delete this case?")) return;

        cases = cases.filter(item => item.id !== id);
        saveStore(KEYS.cases, cases);
        toast("Case deleted.");
        renderCases();
    }

    /* ========================================================
       14. LEGISLATION LIBRARY
       ======================================================== */

    function renderLegislation() {
        currentPage = "legislation";
        setTitle("Legislation");

        setContent(`
            <section class="lms-hero">
                <h2>Kenyan Legislation Library</h2>
                <p>
                    Record statutes, sections, legal requirements,
                    amendments and your own revision explanations.
                </p>
            </section>

            <div class="lms-card">
                <h3>${editingLawId ? "Edit Legislation" : "Add Legislation"}</h3>

                <form id="lawForm">
                    <label class="lms-label">Name of Act or law</label>
                    <input class="lms-field"
                           id="lawName"
                           required
                           placeholder="e.g. Constitution of Kenya, 2010">

                    <label class="lms-label">Section or Article</label>
                    <input class="lms-field"
                           id="lawSection"
                           placeholder="e.g. Article 27">

                    <label class="lms-label">Legal provision</label>
                    <textarea class="lms-textarea"
                              id="lawProvision"
                              required
                              placeholder="Enter the provision or your summary..."></textarea>

                    <label class="lms-label">Revision explanation</label>
                    <textarea class="lms-textarea"
                              id="lawExplanation"
                              placeholder="Explain the legal effect in simple language..."></textarea>

                    <button class="lms-button" type="submit">
                        ${editingLawId ? "Update Law" : "Save Law"}
                    </button>

                    ${editingLawId ? `
                        <button class="lms-button secondary"
                                type="button"
                                data-action="cancel-law-edit">
                            Cancel
                        </button>
                    ` : ""}
                </form>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Saved Legislation</h3>
                <input class="lms-field"
                       id="legislationSearch"
                       placeholder="Search legislation...">

                <div id="legislationList" class="lms-list">
                    ${legislation.length ? legislation.slice().reverse().map(item => `
                        <article class="lms-list-item">
                            <h3>${escapeHTML(item.name)}</h3>
                            <span class="lms-tag">${escapeHTML(item.section || "General provision")}</span>
                            <p>${escapeHTML((item.provision || "").slice(0, 280))}</p>
                            <p class="lms-muted">
                                ${escapeHTML(item.explanation || "")}
                            </p>
                            <div class="lms-actions">
                                <button class="lms-button secondary"
                                        data-action="edit-law"
                                        data-id="${escapeHTML(item.id)}">
                                    Edit
                                </button>
                                <button class="lms-button danger"
                                        data-action="delete-law"
                                        data-id="${escapeHTML(item.id)}">
                                    Delete
                                </button>
                            </div>
                        </article>
                    `).join("") : `
                        <div class="lms-empty">
                            No legislation has been saved yet.
                        </div>
                    `}
                </div>
            </div>
        `);

        if (editingLawId) {
            const item = legislation.find(x => x.id === editingLawId);

            if (item) {
                document.getElementById("lawName").value = item.name || "";
                document.getElementById("lawSection").value = item.section || "";
                document.getElementById("lawProvision").value = item.provision || "";
                document.getElementById("lawExplanation").value = item.explanation || "";
            }
        }
    }

    function saveLawFromForm() {
        const name = document.getElementById("lawName").value.trim();
        const section = document.getElementById("lawSection").value.trim();
        const provision = document.getElementById("lawProvision").value.trim();
        const explanation = document.getElementById("lawExplanation").value.trim();

        if (!name || !provision) {
            toast("Enter the name of the law and its provision.", "error");
            return;
        }

        if (editingLawId) {
            const item = legislation.find(x => x.id === editingLawId);

            if (item) {
                Object.assign(item, {
                    name, section, provision, explanation,
                    updatedAt: Date.now()
                });
            }

            editingLawId = null;
            toast("Legislation updated.");
        } else {
            legislation.push({
                id: makeId("law"),
                name, section, provision, explanation,
                createdAt: Date.now()
            });

            toast("Legislation saved.");
        }

        saveStore(KEYS.legislation, legislation);
        renderLegislation();
    }

    function editLaw(id) {
        editingLawId = id;
        renderLegislation();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function deleteLaw(id) {
        if (!confirm("Delete this legislation entry?")) return;

        legislation = legislation.filter(item => item.id !== id);
        saveStore(KEYS.legislation, legislation);
        toast("Legislation entry deleted.");
        renderLegislation();
    }

    /* ========================================================
       PART 2 ENDS HERE
       PART 3 WILL ADD PERSONAL PDF LIBRARY, PAST PAPERS,
       QUIZZES AND FLASHCARDS.
       ======================================================== */    /* ========================================================
       15. MY PERSONAL PDF LIBRARY
       Uses the existing database to preserve saved PDFs.
       ======================================================== */

    const PERSONAL_PDF_DB = "LAW_MADE_SIMPLE_PDF_LIBRARY";
    const PERSONAL_PDF_STORE = "pdf_files";

    function openPersonalPDFDatabase() {
        if (personalPDFDatabase) {
            return Promise.resolve(personalPDFDatabase);
        }

        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error("This browser does not support PDF storage."));
                return;
            }

            const request = indexedDB.open(PERSONAL_PDF_DB, 1);

            request.onupgradeneeded = function () {
                const db = request.result;

                if (!db.objectStoreNames.contains(PERSONAL_PDF_STORE)) {
                    db.createObjectStore(PERSONAL_PDF_STORE, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = function () {
                personalPDFDatabase = request.result;
                personalPDFDatabase.onversionchange = () => {
                    personalPDFDatabase.close();
                    personalPDFDatabase = null;
                };
                resolve(personalPDFDatabase);
            };

            request.onerror = function () {
                reject(request.error || new Error("Could not open PDF storage."));
            };

            request.onblocked = function () {
                reject(new Error("Close other LAW MADE SIMPLE tabs and try again."));
            };
        });
    }

    function personalPDFTransaction(mode, operation) {
        return openPersonalPDFDatabase().then(db => {
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(
                    PERSONAL_PDF_STORE,
                    mode
                );

                const store = transaction.objectStore(PERSONAL_PDF_STORE);

                operation(store, resolve, reject);

                transaction.onerror = () => {
                    reject(transaction.error || new Error("PDF storage error."));
                };

                transaction.onabort = () => {
                    reject(transaction.error || new Error("PDF operation cancelled."));
                };
            });
        });
    }

    function savePersonalPDF(file) {
        const record = {
            id: makeId("pdf"),
            name: file.name,
            size: file.size,
            type: "application/pdf",
            addedAt: Date.now(),
            dateAdded: Date.now(),
            blob: file,
            file: file
        };

        return personalPDFTransaction("readwrite", (store, resolve, reject) => {
            const request = store.put(record);
            request.onsuccess = () => resolve(record);
            request.onerror = () => reject(request.error);
        });
    }

    function getPersonalPDFs() {
        return personalPDFTransaction("readonly", (store, resolve, reject) => {
            const request = store.getAll();

            request.onsuccess = function () {
                const records = request.result || [];

                records.sort((a, b) =>
                    Number(b.addedAt || b.dateAdded || 0) -
                    Number(a.addedAt || a.dateAdded || 0)
                );

                resolve(records);
            };

            request.onerror = () => reject(request.error);
        });
    }

    function getPersonalPDF(id) {
        return personalPDFTransaction("readonly", (store, resolve, reject) => {
            const request = store.get(id);

            request.onsuccess = function () {
                if (request.result) resolve(request.result);
                else reject(new Error("PDF not found."));
            };

            request.onerror = () => reject(request.error);
        });
    }

    function deletePersonalPDF(id) {
        return personalPDFTransaction("readwrite", (store, resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    function getPDFBlob(record) {
        const stored = record.blob || record.file;

        if (stored instanceof Blob) return stored;

        if (stored) {
            return new Blob([stored], {
                type: "application/pdf"
            });
        }

        throw new Error("The stored PDF file could not be read.");
    }

    function formatFileSize(bytes) {
        const size = Number(bytes || 0);

        if (size < 1024) return size + " B";
        if (size < 1024 * 1024) {
            return (size / 1024).toFixed(1) + " KB";
        }

        return (size / (1024 * 1024)).toFixed(2) + " MB";
    }

    function renderPersonalLibrary() {
        currentPage = "library";
        setTitle("My Library");

        setContent(`
            <section class="lms-hero">
                <h2>My Personal PDF Library</h2>
                <p>
                    Upload your own university notes, lecture materials,
                    statutes, cases, handouts and textbooks. Your PDFs
                    are saved in this browser and can be read inside
                    LAW MADE SIMPLE.
                </p>
            </section>

            <div class="lms-card">
                <h3>＋ Add Your PDF Documents</h3>
                <p class="lms-muted">
                    Select one or more PDF files from your computer.
                    Your saved documents will remain in this browser
                    unless you clear the browser's site data.
                </p>

                <label class="lms-button"
                       for="lmsPersonalPDFPicker"
                       style="display:inline-block;padding:14px 20px">
                    Choose PDF Documents
                </label>

                <input type="file"
                       id="lmsPersonalPDFPicker"
                       accept=".pdf,application/pdf"
                       multiple
                       hidden>

                <div id="lmsPersonalPDFStatus"
                     class="lms-muted"
                     role="status"
                     style="margin-top:14px"></div>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
                    <h3>My Saved Documents</h3>
                    <button class="lms-button secondary"
                            data-action="refresh-personal-pdfs">
                        Refresh
                    </button>
                </div>

                <input class="lms-field"
                       id="personalPDFSearch"
                       placeholder="Search your PDF documents...">

                <div id="personalPDFList" class="lms-list">
                    <div class="lms-empty">Loading your PDFs...</div>
                </div>
            </div>

            <div id="personalPDFReader"
                 class="lms-card"
                 style="margin-top:18px"
                 hidden>
            </div>
        `);

        const picker = document.getElementById("lmsPersonalPDFPicker");

        picker.addEventListener("change", uploadPersonalPDFs);

        refreshPersonalPDFs();
    }

    function setPersonalPDFStatus(message, isError = false) {
        const status = document.getElementById("lmsPersonalPDFStatus");
        if (!status) return;

        status.textContent = message;
        status.style.color = isError ? "#a83232" : "#287647";
    }

    async function uploadPersonalPDFs(event) {
        const selected = Array.from(event.target.files || []);
        event.target.value = "";

        if (!selected.length) return;

        const valid = selected.filter(file =>
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf")
        );

        if (valid.length !== selected.length) {
            setPersonalPDFStatus(
                "Some files were skipped because they are not PDFs.",
                true
            );
        }

        if (!valid.length) {
            setPersonalPDFStatus("Please select PDF documents only.", true);
            return;
        }

        let saved = 0;

        for (const file of valid) {
            if (!file.size) {
                setPersonalPDFStatus(file.name + " is empty and was skipped.", true);
                continue;
            }

            try {
                setPersonalPDFStatus("Saving " + file.name + "...");

                await savePersonalPDF(file);
                saved++;
            } catch (error) {
                const message = error.name === "QuotaExceededError"
                    ? "Browser storage is full. Remove some unused PDFs."
                    : (error.message || "Unknown storage error.");

                setPersonalPDFStatus(
                    "Could not save " + file.name + ". " + message,
                    true
                );
                break;
            }
        }

        if (saved) {
            setPersonalPDFStatus(
                saved + " PDF document(s) successfully saved."
            );
        }

        await refreshPersonalPDFs();
    }

    async function refreshPersonalPDFs() {
        const list = document.getElementById("personalPDFList");
        if (!list) return;

        try {
            const documents = await getPersonalPDFs();

            if (!documents.length) {
                list.innerHTML = `
                    <div class="lms-empty">
                        <h3>Your personal library is empty.</h3>
                        <p>
                            Click Choose PDF Documents to upload your
                            first lecture notes or reading material.
                        </p>
                    </div>
                `;
                return;
            }

            list.innerHTML = documents.map(pdf => `
                <article class="lms-list-item"
                         data-personal-pdf-name="${escapeHTML(pdf.name).toLowerCase()}">
                    <h3>📄 ${escapeHTML(pdf.name)}</h3>

                    <p class="lms-muted">
                        ${formatFileSize(pdf.size)}
                        · Added ${formatDate(pdf.addedAt || pdf.dateAdded)}
                    </p>

                    <div class="lms-actions">
                        <button class="lms-button"
                                data-action="read-personal-pdf"
                                data-id="${escapeHTML(pdf.id)}">
                            Read PDF
                        </button>

                        <button class="lms-button secondary"
                                data-action="download-personal-pdf"
                                data-id="${escapeHTML(pdf.id)}">
                            Download
                        </button>

                        <button class="lms-button danger"
                                data-action="delete-personal-pdf"
                                data-id="${escapeHTML(pdf.id)}">
                            Delete
                        </button>
                    </div>
                </article>
            `).join("");

        } catch (error) {
            list.innerHTML = `
                <div class="lms-empty">
                    Your PDF library could not be opened.
                    ${escapeHTML(error.message || "")}
                </div>
            `;
        }
    }

    async function handlePersonalPDFAction(action, id) {
        try {
            if (action === "delete-personal-pdf") {
                const record = await getPersonalPDF(id);

                if (!confirm(
                    'Delete "' + record.name + '" from My Library?'
                )) return;

                await deletePersonalPDF(id);

                const reader = document.getElementById("personalPDFReader");

                if (reader) {
                    reader.hidden = true;
                    reader.innerHTML = "";
                }

                if (activePDFUrl) {
                    URL.revokeObjectURL(activePDFUrl);
                    activePDFUrl = null;
                }

                toast("PDF deleted from My Library.");
                await refreshPersonalPDFs();
                return;
            }

            const record = await getPersonalPDF(id);
            const blob = getPDFBlob(record);

            if (activePDFUrl) {
                URL.revokeObjectURL(activePDFUrl);
            }

            activePDFUrl = URL.createObjectURL(blob);

            if (action === "download-personal-pdf") {
                const link = document.createElement("a");
                link.href = activePDFUrl;
                link.download = record.name || "document.pdf";
                document.body.appendChild(link);
                link.click();
                link.remove();

                toast("PDF download started.");
                return;
            }

            if (action === "read-personal-pdf") {
                const reader = document.getElementById("personalPDFReader");
                if (!reader) return;

                reader.hidden = false;

                reader.innerHTML = `
                    <h3>📖 ${escapeHTML(record.name)}</h3>
                    <p class="lms-muted">
                        Use the PDF viewer controls to read and navigate
                        through your document.
                    </p>
                    <iframe
                        title="Personal PDF reader"
                        src="${activePDFUrl}#toolbar=1"
                        style="width:100%;height:75vh;border:0;border-radius:9px;background:white">
                    </iframe>
                `;

                reader.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        } catch (error) {
            toast(error.message || "Could not complete PDF action.", "error");
        }
    }

    /* ========================================================
       16. APP PAST PAPERS — SEPARATE STORAGE
       ======================================================== */

    const PAST_PAPER_DB = "LAW_MADE_SIMPLE_APP_PAST_PAPERS";
    const PAST_PAPER_STORE = "papers";
    let pastPaperDatabase = null;

    function openPastPaperDatabase() {
        if (pastPaperDatabase) {
            return Promise.resolve(pastPaperDatabase);
        }

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(PAST_PAPER_DB, 1);

            request.onupgradeneeded = function () {
                const db = request.result;

                if (!db.objectStoreNames.contains(PAST_PAPER_STORE)) {
                    db.createObjectStore(PAST_PAPER_STORE, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = function () {
                pastPaperDatabase = request.result;
                resolve(pastPaperDatabase);
            };

            request.onerror = () => reject(request.error);
        });
    }

    function pastPaperTransaction(mode, operation) {
        return openPastPaperDatabase().then(db => {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(PAST_PAPER_STORE, mode);
                const store = tx.objectStore(PAST_PAPER_STORE);

                operation(store, resolve, reject);

                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
        });
    }

    function savePastPaper(file, details) {
        const record = {
            id: makeId("past-paper"),
            name: file.name,
            size: file.size,
            unit: details.unit,
            year: details.year,
            institution: details.institution,
            addedAt: Date.now(),
            blob: file
        };

        return pastPaperTransaction("readwrite", (store, resolve, reject) => {
            const request = store.put(record);
            request.onsuccess = () => resolve(record);
            request.onerror = () => reject(request.error);
        });
    }

    function getPastPapers() {
        return pastPaperTransaction("readonly", (store, resolve, reject) => {
            const request = store.getAll();

            request.onsuccess = () => {
                resolve((request.result || []).sort(
                    (a, b) => b.addedAt - a.addedAt
                ));
            };

            request.onerror = () => reject(request.error);
        });
    }

    function deletePastPaper(id) {
        return pastPaperTransaction("readwrite", (store, resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    function renderPastPapers() {
        currentPage = "pastpapers";
        setTitle("App Past Papers");

        setContent(`
            <section class="lms-hero">
                <h2>App Past Papers</h2>
                <p>
                    A dedicated area for examination papers and
                    revision questions. This section is separate
                    from your personal PDF library.
                </p>
            </section>

            <div class="lms-card">
                <h3>＋ Add Past Paper</h3>

                <form id="pastPaperForm">
                    <label class="lms-label">Past paper PDF</label>
                    <input class="lms-field"
                           type="file"
                           id="pastPaperFile"
                           accept=".pdf,application/pdf"
                           required>

                    <label class="lms-label">Unit / Subject</label>
                    <input class="lms-field"
                           id="pastPaperUnit"
                           placeholder="e.g. Criminal Law"
                           required>

                    <label class="lms-label">Examination year</label>
                    <input class="lms-field"
                           id="pastPaperYear"
                           placeholder="e.g. 2025">

                    <label class="lms-label">Institution</label>
                    <input class="lms-field"
                           id="pastPaperInstitution"
                           placeholder="e.g. Chuka University">

                    <button class="lms-button" type="submit">
                        Save Past Paper
                    </button>
                </form>

                <div id="pastPaperStatus"
                     class="lms-muted"
                     style="margin-top:10px"></div>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Saved App Past Papers</h3>
                <input class="lms-field"
                       id="pastPaperSearch"
                       placeholder="Search by subject, year or institution">

                <div id="pastPaperList" class="lms-list">
                    <div class="lms-empty">Loading past papers...</div>
                </div>
            </div>
        `);

        document.getElementById("pastPaperForm")
            .addEventListener("submit", uploadPastPaper);

        refreshPastPapers();
    }

    async function uploadPastPaper(event) {
        event.preventDefault();

        const file = document.getElementById("pastPaperFile").files[0];
        const unit = document.getElementById("pastPaperUnit").value.trim();
        const year = document.getElementById("pastPaperYear").value.trim();
        const institution = document.getElementById("pastPaperInstitution").value.trim();

        const status = document.getElementById("pastPaperStatus");

        if (!file || !unit) {
            status.textContent = "Select a PDF and enter its subject.";
            return;
        }

        if (
            file.type !== "application/pdf" &&
            !file.name.toLowerCase().endsWith(".pdf")
        ) {
            status.textContent = "Only PDF files are accepted.";
            return;
        }

        try {
            status.textContent = "Saving past paper...";

            await savePastPaper(file, { unit, year, institution });

            toast("Past paper saved.");
            renderPastPapers();
        } catch (error) {
            status.textContent = error.message || "Could not save past paper.";
        }
    }

    async function refreshPastPapers() {
        const list = document.getElementById("pastPaperList");
        if (!list) return;

        try {
            const papers = await getPastPapers();

            if (!papers.length) {
                list.innerHTML = `
                    <div class="lms-empty">
                        No past papers have been added yet.
                    </div>
                `;
                return;
            }

            list.innerHTML = papers.map(paper => `
                <article class="lms-list-item">
                    <h3>📄 ${escapeHTML(paper.name)}</h3>
                    <p class="lms-muted">
                        ${escapeHTML(paper.unit || "General")}
                        · ${escapeHTML(paper.year || "Year not specified")}
                        · ${escapeHTML(paper.institution || "Institution not specified")}
                    </p>
                    <div class="lms-actions">
                        <button class="lms-button"
                                data-action="read-past-paper"
                                data-id="${escapeHTML(paper.id)}">
                            Read
                        </button>
                        <button class="lms-button secondary"
                                data-action="download-past-paper"
                                data-id="${escapeHTML(paper.id)}">
                            Download
                        </button>
                        <button class="lms-button danger"
                                data-action="delete-past-paper"
                                data-id="${escapeHTML(paper.id)}">
                            Delete
                        </button>
                    </div>
                </article>
            `).join("");

        } catch (error) {
            list.innerHTML = `
                <div class="lms-empty">
                    Could not load past papers.
                    ${escapeHTML(error.message || "")}
                </div>
            `;
        }
    }

    async function handlePastPaperAction(action, id) {
        try {
            if (action === "delete-past-paper") {
                if (!confirm("Delete this past paper?")) return;

                await deletePastPaper(id);
                toast("Past paper deleted.");
                refreshPastPapers();
                return;
            }

            const paper = (await getPastPapers()).find(item => item.id === id);

            if (!paper) throw new Error("Past paper not found.");

            const blob = paper.blob instanceof Blob
                ? paper.blob
                : new Blob([paper.blob], { type: "application/pdf" });

            const url = URL.createObjectURL(blob);

            if (action === "download-past-paper") {
                const link = document.createElement("a");
                link.href = url;
                link.download = paper.name;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 3000);
                return;
            }

            if (action === "read-past-paper") {
                setTitle(paper.name);

                setContent(`
                    <div class="lms-actions">
                        <button class="lms-button secondary"
                                data-page="pastpapers">
                            ← Back to Past Papers
                        </button>
                    </div>

                    <div class="lms-card">
                        <h3>${escapeHTML(paper.name)}</h3>
                        <iframe
                            title="Past paper reader"
                            src="${url}#toolbar=1"
                            style="width:100%;height:78vh;border:0">
                        </iframe>
                    </div>
                `);
            }

        } catch (error) {
            toast(error.message || "Past paper action failed.", "error");
        }
    }

    /* ========================================================
       17. PRACTICE QUIZZES
       ======================================================== */

    const defaultQuestions = [
        {
            id: "q1",
            unit: "Constitutional Law",
            question: "Which Article declares the Constitution of Kenya to be the supreme law?",
            options: ["Article 1", "Article 2", "Article 10", "Article 19"],
            answer: 1,
            explanation: "Article 2 establishes the supremacy of the Constitution."
        },
        {
            id: "q2",
            unit: "Constitutional Law",
            question: "Which Article contains the national values and principles of governance?",
            options: ["Article 10", "Article 22", "Article 24", "Article 47"],
            answer: 0,
            explanation: "Article 10 includes values such as the rule of law, participation, human dignity and social justice."
        },
        {
            id: "q3",
            unit: "Constitutional Law",
            question: "Which Article guarantees the right to fair administrative action?",
            options: ["Article 27", "Article 40", "Article 47", "Article 50"],
            answer: 2,
            explanation: "Article 47 protects the right to administrative action that is lawful, reasonable and procedurally fair."
        },
        {
            id: "q4",
            unit: "Criminal Law",
            question: "What does actus reus generally refer to?",
            options: [
                "The mental element",
                "The physical element of an offence",
                "The punishment",
                "The court's judgment"
            ],
            answer: 1,
            explanation: "Actus reus refers to the external or physical element of an offence."
        },
        {
            id: "q5",
            unit: "Criminal Law",
            question: "What is the general standard of proof in criminal cases?",
            options: [
                "Balance of probabilities",
                "Beyond reasonable doubt",
                "Clear suspicion",
                "Reasonable possibility"
            ],
            answer: 1,
            explanation: "The prosecution generally has to prove guilt beyond reasonable doubt."
        },
        {
            id: "q6",
            unit: "Law of Contract",
            question: "Which of the following is commonly required for formation of a simple contract?",
            options: [
                "Offer and acceptance",
                "A criminal charge",
                "A court judgment",
                "A police report"
            ],
            answer: 0,
            explanation: "Offer and acceptance are central elements of agreement formation."
        },
        {
            id: "q7",
            unit: "Law of Evidence",
            question: "Which statute is a principal source of evidence law in Kenya?",
            options: [
                "Evidence Act",
                "Companies Act",
                "Marriage Act",
                "Land Act"
            ],
            answer: 0,
            explanation: "The Evidence Act governs many questions concerning proof and admissibility of evidence."
        },
        {
            id: "q8",
            unit: "Law of Succession",
            question: "Which statute is the principal succession law in Kenya?",
            options: [
                "Civil Procedure Act",
                "Law of Succession Act",
                "Penal Code",
                "Advocates Act"
            ],
            answer: 1,
            explanation: "The Law of Succession Act regulates succession and administration of estates."
        },
        {
            id: "q9",
            unit: "Land Law",
            question: "How does Article 61 of the Constitution classify land in Kenya?",
            options: [
                "Urban and rural",
                "Public, community and private",
                "Freehold and leasehold only",
                "Government and individual"
            ],
            answer: 1,
            explanation: "Article 61 classifies land as public, community or private."
        },
        {
            id: "q10",
            unit: "Professional Ethics",
            question: "Which duty requires an advocate to protect confidential client information?",
            options: [
                "Duty of confidentiality",
                "Duty to advertise",
                "Duty to prosecute",
                "Duty to legislate"
            ],
            answer: 0,
            explanation: "An advocate must protect client confidentiality subject to recognised legal exceptions."
        }
    ];

    function availableQuestions() {
        const saved = questions.filter(item =>
            item && item.question && Array.isArray(item.options)
        );

        return [...defaultQuestions, ...saved];
    }

    function renderQuizzes() {
        currentPage = "quizzes";
        setTitle("Practice Quizzes");

        const bank = availableQuestions();

        setContent(`
            <section class="lms-hero">
                <h2>Practice Quizzes</h2>
                <p>
                    Test your understanding of Kenyan law.
                    Review explanations after submitting your answers.
                </p>
            </section>

            <div class="lms-grid">
                <div class="lms-card">
                    <h3>${bank.length}</h3>
                    <p class="lms-muted">Available questions</p>
                </div>
                <div class="lms-card">
                    <h3>${results.length}</h3>
                    <p class="lms-muted">Completed quiz attempts</p>
                </div>
            </div>

            <div class="lms-card">
                <h3>Start a Practice Quiz</h3>
                <p class="lms-muted">
                    A quiz will select up to 10 questions from the
                    available question bank.
                </p>
                <button class="lms-button"
                        data-action="start-quiz">
                    Start Quiz
                </button>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Add Your Own Question</h3>

                <form id="questionForm">
                    <label class="lms-label">Subject</label>
                    <input class="lms-field"
                           id="questionUnit"
                           placeholder="e.g. Criminal Law"
                           required>

                    <label class="lms-label">Question</label>
                    <textarea class="lms-textarea"
                              id="questionText"
                              required></textarea>

                    <label class="lms-label">Option A</label>
                    <input class="lms-field" id="optionA" required>

                    <label class="lms-label">Option B</label>
                    <input class="lms-field" id="optionB" required>

                    <label class="lms-label">Option C</label>
                    <input class="lms-field" id="optionC" required>

                    <label class="lms-label">Option D</label>
                    <input class="lms-field" id="optionD" required>

                    <label class="lms-label">Correct answer</label>
                    <select class="lms-select" id="correctOption">
                        <option value="0">Option A</option>
                        <option value="1">Option B</option>
                        <option value="2">Option C</option>
                        <option value="3">Option D</option>
                    </select>

                    <label class="lms-label">Explanation</label>
                    <textarea class="lms-textarea"
                              id="questionExplanation"></textarea>

                    <button class="lms-button" type="submit">
                        Save Question
                    </button>
                </form>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Previous Results</h3>
                ${results.length ? results.slice().reverse().map(result => `
                    <div class="lms-list-item">
                        <strong>${escapeHTML(result.title || "Practice Quiz")}</strong>
                        <p class="lms-muted">
                            ${Number(result.score || 0)}%
                            · ${formatDate(result.date)}
                        </p>
                    </div>
                `).join("") : `
                    <div class="lms-empty">
                        Your quiz results will appear here.
                    </div>
                `}
            </div>
        `);
    }

    function startQuiz() {
        const bank = availableQuestions().slice();

        for (let i = bank.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bank[i], bank[j]] = [bank[j], bank[i]];
        }

        activeQuiz = bank.slice(0, Math.min(10, bank.length));
        quizIndex = 0;
        quizAnswers = new Array(activeQuiz.length).fill(null);
        quizSubmitted = false;

        renderQuizQuestion();
    }

    function renderQuizQuestion() {
        currentPage = "quiz-active";

        if (!activeQuiz.length) {
            renderQuizzes();
            return;
        }

        const question = activeQuiz[quizIndex];

        setTitle("Practice Quiz");

        setContent(`
            <div class="lms-card">
                <div class="lms-muted">
                    Question ${quizIndex + 1} of ${activeQuiz.length}
                </div>

                <div class="lms-progress-track">
                    <div class="lms-progress-fill"
                         style="width:${((quizIndex + 1) / activeQuiz.length) * 100}%">
                    </div>
                </div>

                <h2>${escapeHTML(question.question)}</h2>
                <span class="lms-tag">${escapeHTML(question.unit || "General Law")}</span>

                <div style="margin-top:20px">
                    ${question.options.map((option, index) => `
                        <label class="lms-list-item"
                               style="display:block;cursor:pointer;margin-bottom:9px">
                            <input type="radio"
                                   name="quizAnswer"
                                   value="${index}"
                                   ${quizAnswers[quizIndex] === index ? "checked" : ""}
                                   ${quizSubmitted ? "disabled" : ""}>
                            ${String.fromCharCode(65 + index)}.
                            ${escapeHTML(option)}
                        </label>
                    `).join("")}
                </div>

                ${quizSubmitted ? `
                    <div class="lms-reading">
                        <h3>
                            ${quizAnswers[quizIndex] === question.answer
                                ? "Correct answer"
                                : "Incorrect answer"}
                        </h3>
                        <p>
                            <b>Correct option:</b>
                            ${escapeHTML(question.options[question.answer])}
                        </p>
                        <p>
                            ${escapeHTML(question.explanation || "Review this topic in your study notes.")}
                        </p>
                    </div>
                ` : ""}

                <div class="lms-actions">
                    ${quizIndex > 0 ? `
                        <button class="lms-button secondary"
                                data-action="quiz-previous">
                            Previous
                        </button>
                    ` : ""}

                    ${quizIndex < activeQuiz.length - 1 ? `
                        <button class="lms-button"
                                data-action="quiz-next">
                            Next
                        </button>
                    ` : ""}

                    ${quizIndex === activeQuiz.length - 1 && !quizSubmitted ? `
                        <button class="lms-button dark"
                                data-action="quiz-submit">
                            Submit Quiz
                        </button>
                    ` : ""}

                    ${quizSubmitted && quizIndex === activeQuiz.length - 1 ? `
                        <button class="lms-button"
                                data-action="quiz-finish">
                            View Final Result
                        </button>
                    ` : ""}
                </div>
            </div>
        `);
    }

    function moveQuiz(direction) {
        if (direction === "next" && quizIndex < activeQuiz.length - 1) {
            quizIndex++;
        }

        if (direction === "previous" && quizIndex > 0) {
            quizIndex--;
        }

        renderQuizQuestion();
    }

    function submitQuiz() {
        const unanswered = quizAnswers.filter(answer => answer === null).length;

        if (unanswered) {
            if (!confirm(
                "You have " + unanswered +
                " unanswered question(s). Submit anyway?"
            )) return;
        }

        quizSubmitted = true;
        renderQuizQuestion();
    }

    function finishQuiz() {
        let correct = 0;

        activeQuiz.forEach((question, index) => {
            if (quizAnswers[index] === question.answer) correct++;
        });

        const score = Math.round(correct / activeQuiz.length * 100);

        results.push({
            id: makeId("result"),
            title: "Practice Quiz",
            score,
            correct,
            total: activeQuiz.length,
            date: Date.now()
        });

        saveStore(KEYS.results, results);

        setTitle("Quiz Result");

        setContent(`
            <section class="lms-hero">
                <h2>Quiz Completed</h2>
                <p>You have completed your practice quiz.</p>
            </section>

            <div class="lms-card">
                <div class="lms-stat">${score}%</div>
                <h3>${correct} out of ${activeQuiz.length} correct</h3>
                <div class="lms-progress-track">
                    <div class="lms-progress-fill"
                         style="width:${score}%"></div>
                </div>
                <p class="lms-muted">
                    ${score >= 70
                        ? "Good work. Continue revising to strengthen your understanding."
                        : "Keep practising. Review the relevant topics and try again."}
                </p>
                <button class="lms-button"
                        data-page="quizzes">Back to Quizzes</button>
                <button class="lms-button secondary"
                        data-action="start-quiz">Try Again</button>
            </div>
        `);
    }

    function saveCustomQuestion() {
        const question = document.getElementById("questionText").value.trim();

        const options = [
            document.getElementById("optionA").value.trim(),
            document.getElementById("optionB").value.trim(),
            document.getElementById("optionC").value.trim(),
            document.getElementById("optionD").value.trim()
        ];

        if (!question || options.some(option => !option)) {
            toast("Complete the question and all four options.", "error");
            return;
        }

        questions.push({
            id: makeId("question"),
            unit: document.getElementById("questionUnit").value.trim(),
            question,
            options,
            answer: Number(document.getElementById("correctOption").value),
            explanation: document.getElementById("questionExplanation").value.trim()
        });

        saveStore(KEYS.questions, questions);
        toast("Your question has been added.");
        renderQuizzes();
    }

    /* ========================================================
       18. FLASHCARDS
       ======================================================== */

    const starterFlashcards = [
        {
            front: "What is constitutional supremacy?",
            back: "The principle that the Constitution is the highest law and all other laws and conduct must comply with it."
        },
        {
            front: "What is actus reus?",
            back: "The external or physical element of a criminal offence."
        },
        {
            front: "What is mens rea?",
            back: "The mental element required for a criminal offence, such as intention or knowledge where the law requires it."
        },
        {
            front: "What is judicial precedent?",
            back: "A legal principle established in a court decision that may bind or guide courts in later cases."
        },
        {
            front: "What is consideration in contract law?",
            back: "Something of legal value exchanged between parties to a contract."
        },
        {
            front: "What is negligence?",
            back: "A failure to exercise the legally required standard of care, causing legally recognised damage."
        },
        {
            front: "What is judicial review?",
            back: "Court supervision of the legality, fairness and lawfulness of the exercise of public power."
        },
        {
            front: "What is the doctrine of separate legal personality?",
            back: "The principle that a registered company has a legal identity separate from its members."
        }
    ];

    function allFlashcards() {
        return [...starterFlashcards, ...flashcards];
    }

    function renderFlashcards() {
        currentPage = "flashcards";
        setTitle("Flashcards");

        const deck = allFlashcards();

        if (!deck.length) {
            setContent(`<div class="lms-empty">No flashcards available.</div>`);
            return;
        }

        if (flashcardIndex >= deck.length) flashcardIndex = 0;

        const card = deck[flashcardIndex];

        setContent(`
            <section class="lms-hero">
                <h2>Flashcards</h2>
                <p>
                    Test your memory by reading the question,
                    thinking of the answer and flipping the card.
                </p>
            </section>

            <div class="lms-card" style="text-align:center">
                <div class="lms-muted">
                    Card ${flashcardIndex + 1} of ${deck.length}
                </div>

                <div class="lms-reading"
                     style="min-height:220px;display:flex;align-items:center;justify-content:center;flex-direction:column">
                    <span class="lms-tag">
                        ${flashcardFlipped ? "ANSWER" : "QUESTION"}
                    </span>
                    <h2 style="margin-top:20px">
                        ${escapeHTML(flashcardFlipped ? card.back : card.front)}
                    </h2>
                </div>

                <div class="lms-actions" style="justify-content:center">
                    <button class="lms-button"
                            data-action="flip-flashcard">
                        ${flashcardFlipped ? "Show Question" : "Reveal Answer"}
                    </button>

                    <button class="lms-button secondary"
                            data-action="previous-flashcard">
                        Previous
                    </button>

                    <button class="lms-button secondary"
                            data-action="next-flashcard">
                        Next
                    </button>
                </div>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Create Your Own Flashcard</h3>

                <form id="flashcardForm">
                    <label class="lms-label">Question / Front</label>
                    <textarea class="lms-textarea"
                              id="flashcardFront"
                              required></textarea>

                    <label class="lms-label">Answer / Back</label>
                    <textarea class="lms-textarea"
                              id="flashcardBack"
                              required></textarea>

                    <button class="lms-button" type="submit">
                        Save Flashcard
                    </button>
                </form>
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Your Custom Flashcards</h3>

                ${flashcards.length ? flashcards.map(card => `
                    <div class="lms-list-item">
                        <strong>${escapeHTML(card.front)}</strong>
                        <p class="lms-muted">${escapeHTML(card.back)}</p>
                        <button class="lms-button danger"
                                data-action="delete-flashcard"
                                data-id="${escapeHTML(card.id)}">
                            Delete
                        </button>
                    </div>
                `).join("") : `
                    <div class="lms-empty">
                        You have not created any custom flashcards yet.
                    </div>
                `}
            </div>
        `);
    }

    function flipFlashcard() {
        flashcardFlipped = !flashcardFlipped;
        renderFlashcards();
    }

    function moveFlashcard(direction) {
        const length = allFlashcards().length;

        if (!length) return;

        flashcardIndex = (flashcardIndex + direction + length) % length;
        flashcardFlipped = false;

        renderFlashcards();
    }

    function saveFlashcard() {
        const front = document.getElementById("flashcardFront").value.trim();
        const back = document.getElementById("flashcardBack").value.trim();

        if (!front || !back) {
            toast("Enter both the question and answer.", "error");
            return;
        }

        flashcards.push({
            id: makeId("flashcard"),
            front,
            back,
            createdAt: Date.now()
        });

        saveStore(KEYS.flashcards, flashcards);
        toast("Flashcard saved.");
        renderFlashcards();
    }

    function deleteFlashcard(id) {
        if (!confirm("Delete this flashcard?")) return;

        flashcards = flashcards.filter(card => card.id !== id);
        saveStore(KEYS.flashcards, flashcards);
        toast("Flashcard deleted.");
        renderFlashcards();
    }

    /* ========================================================
       PART 3 ENDS HERE
       PART 4 WILL ADD PROGRESS, NAVIGATION, EVENTS AND STARTUP.
       ======================================================== */    /* ========================================================
       19. MY PROGRESS
       ======================================================== */

    function renderProgress() {
        currentPage = "progress";
        setTitle("My Progress");

        const topics = getAllTopics();
        const completed = topics.filter(topic =>
            completedTopics.includes(String(topic.id))
        );

        const percentage = topics.length
            ? Math.round(completed.length / topics.length * 100)
            : 0;

        const grouped = curriculum.map(year => {
            const yearTopics = year.units.flatMap(unit => unit.topics);
            const done = yearTopics.filter(topic =>
                completedTopics.includes(String(topic.id))
            ).length;

            return {
                name: year.name,
                total: yearTopics.length,
                completed: done,
                percentage: yearTopics.length
                    ? Math.round(done / yearTopics.length * 100)
                    : 0
            };
        });

        setContent(`
            <section class="lms-hero">
                <h2>My Learning Progress</h2>
                <p>
                    Track the topics you have completed and monitor
                    your progress across the university curriculum
                    and the Advocates Training Programme.
                </p>
            </section>

            <div class="lms-grid">
                <div class="lms-card">
                    <div class="lms-muted">Overall Completion</div>
                    <div class="lms-stat">${percentage}%</div>
                    <div class="lms-progress-track">
                        <div class="lms-progress-fill"
                             style="width:${percentage}%"></div>
                    </div>
                </div>

                <div class="lms-card">
                    <div class="lms-muted">Topics Completed</div>
                    <div class="lms-stat">${completed.length}</div>
                    <div class="lms-muted">Out of ${topics.length} curriculum topics</div>
                </div>

                <div class="lms-card">
                    <div class="lms-muted">Quiz Attempts</div>
                    <div class="lms-stat">${results.length}</div>
                    <div class="lms-muted">Saved practice results</div>
                </div>
            </div>

            <div class="lms-card">
                <h3>Progress by Study Level</h3>

                ${grouped.map(year => `
                    <div style="margin:20px 0">
                        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                            <strong>${escapeHTML(year.name)}</strong>
                            <span class="lms-muted">
                                ${year.completed}/${year.total} topics · ${year.percentage}%
                            </span>
                        </div>

                        <div class="lms-progress-track">
                            <div class="lms-progress-fill"
                                 style="width:${year.percentage}%"></div>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Recently Completed Topics</h3>

                ${completed.length ? completed.slice(-10).reverse().map(topic => `
                    <div class="lms-list-item">
                        <strong>${escapeHTML(topic.title)}</strong>
                        <p class="lms-muted">
                            ${escapeHTML(topic.unitName)}
                        </p>
                    </div>
                `).join("") : `
                    <div class="lms-empty">
                        You have not marked any topics as completed.
                        Open a study unit and tick the completion box
                        after studying a topic.
                    </div>
                `}
            </div>

            <div class="lms-card" style="margin-top:18px">
                <h3>Quiz Performance</h3>

                ${results.length ? results.slice().reverse().map(result => `
                    <div class="lms-list-item">
                        <strong>${escapeHTML(result.title || "Practice Quiz")}</strong>
                        <p class="lms-muted">
                            Score: ${Number(result.score || 0)}%
                            · ${Number(result.correct || 0)}/${Number(result.total || 0)}
                            · ${formatDate(result.date)}
                        </p>
                    </div>
                `).join("") : `
                    <div class="lms-empty">
                        Complete a practice quiz to see your performance.
                    </div>
                `}
            </div>
        `);
    }

    /* ========================================================
       20. PAGE NAVIGATION
       ======================================================== */

    function updateActiveNavigation(page) {
        document.querySelectorAll(".lms-nav [data-page]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });
    }

    function openPage(page) {
        currentPage = page;
        activeUnitId = null;

        updateActiveNavigation(page);

        const sidebar = document.getElementById("lmsSidebar");
        if (sidebar) sidebar.classList.remove("open");

        switch (page) {
            case "dashboard":
                renderDashboard();
                break;

            case "units":
                renderUnits();
                break;

            case "notes":
                editingNoteId = null;
                renderNotes();
                break;

            case "cases":
                editingCaseId = null;
                renderCases();
                break;

            case "legislation":
                editingLawId = null;
                renderLegislation();
                break;

            case "library":
                renderPersonalLibrary();
                break;

            case "pastpapers":
                renderPastPapers();
                break;

            case "quizzes":
                renderQuizzes();
                break;

            case "flashcards":
                renderFlashcards();
                break;

            case "progress":
                renderProgress();
                break;

            default:
                renderDashboard();
        }

        updateActiveNavigation(page);
    }

    /* ========================================================
       21. ACTION HANDLER
       ======================================================== */

    function handleAction(action, id, button) {
        switch (action) {
            case "open-unit":
                showUnit(id);
                break;

            case "delete-custom-unit":
                deleteCustomUnit(id);
                break;

            case "view-note":
                viewNote(id);
                break;

            case "edit-note":
                editNote(id);
                break;

            case "delete-note":
                deleteNote(id);
                break;

            case "cancel-note-edit":
                editingNoteId = null;
                renderNotes();
                break;

            case "edit-case":
                editCase(id);
                break;

            case "delete-case":
                deleteCase(id);
                break;

            case "cancel-case-edit":
                editingCaseId = null;
                renderCases();
                break;

            case "edit-law":
                editLaw(id);
                break;

            case "delete-law":
                deleteLaw(id);
                break;

            case "cancel-law-edit":
                editingLawId = null;
                renderLegislation();
                break;

            case "make-note-from-topic": {
                const topic = getAllTopics().find(item =>
                    String(item.id) === String(id)
                );

                if (!topic) {
                    toast("Topic not found.", "error");
                    break;
                }

                notes.push({
                    id: makeId("note"),
                    title: topic.title,
                    subject: topic.unitName,
                    body: topic.content
                        .replace(/<[^>]*>/g, " ")
                        .replace(/\s+/g, " ")
                        .trim(),
                    createdAt: Date.now()
                });

                saveStore(KEYS.notes, notes);
                toast("Topic saved to Study Notes.");
                break;
            }

            case "refresh-personal-pdfs":
                refreshPersonalPDFs();
                break;

            case "read-personal-pdf":
            case "download-personal-pdf":
            case "delete-personal-pdf":
                handlePersonalPDFAction(action, id);
                break;

            case "read-past-paper":
            case "download-past-paper":
            case "delete-past-paper":
                handlePastPaperAction(action, id);
                break;

            case "start-quiz":
                startQuiz();
                break;

            case "quiz-next":
                moveQuiz("next");
                break;

            case "quiz-previous":
                moveQuiz("previous");
                break;

            case "quiz-submit":
                submitQuiz();
                break;

            case "quiz-finish":
                finishQuiz();
                break;

            case "flip-flashcard":
                flipFlashcard();
                break;

            case "next-flashcard":
                moveFlashcard(1);
                break;

            case "previous-flashcard":
                moveFlashcard(-1);
                break;

            case "delete-flashcard":
                deleteFlashcard(id);
                break;

            default:
                console.warn("Unknown LAW MADE SIMPLE action:", action);
        }
    }

    /* ========================================================
       22. FORM HANDLERS
       ======================================================== */

    function installFormHandlers() {
        document.addEventListener("submit", event => {
            const form = event.target;

            if (!(form instanceof HTMLFormElement)) return;

            switch (form.id) {
                case "customUnitForm":
                    event.preventDefault();

                    addCustomUnit(
                        document.getElementById("customUnitName").value,
                        document.getElementById("customUnitDescription").value
                    );
                    break;

                case "customTopicForm":
                    event.preventDefault();

                    addCustomTopic(
                        activeUnitId,
                        document.getElementById("customTopicTitle").value,
                        document.getElementById("customTopicContent").value
                    );
                    break;

                case "noteForm":
                    event.preventDefault();
                    saveNoteFromForm();
                    break;

                case "caseForm":
                    event.preventDefault();
                    saveCaseFromForm();
                    break;

                case "lawForm":
                    event.preventDefault();
                    saveLawFromForm();
                    break;

                case "questionForm":
                    event.preventDefault();
                    saveCustomQuestion();
                    break;

                case "flashcardForm":
                    event.preventDefault();
                    saveFlashcard();
                    break;
            }
        });
    }

    /* ========================================================
       23. CLICK EVENTS
       ======================================================== */

    function installClickHandlers() {
        document.addEventListener("click", event => {
            const target = event.target;

            if (!(target instanceof Element)) return;

            const pageButton = target.closest("[data-page]");

            if (pageButton) {
                event.preventDefault();
                openPage(pageButton.dataset.page);
                return;
            }

            const actionButton = target.closest("[data-action]");

            if (actionButton) {
                event.preventDefault();

                handleAction(
                    actionButton.dataset.action,
                    actionButton.dataset.id,
                    actionButton
                );

                return;
            }

            if (target.closest("#lmsMobileMenu")) {
                document.getElementById("lmsSidebar")
                    ?.classList.toggle("open");
            }
        });
    }

    /* ========================================================
       24. CHANGE EVENTS
       ======================================================== */

    function installChangeHandlers() {
        document.addEventListener("change", event => {
            const target = event.target;

            if (!(target instanceof Element)) return;

            if (target.matches("[data-topic-completion]")) {
                const topicId = target.dataset.topicCompletion;

                markCompleted(topicId, target.checked);

                const unitId = activeUnitId;

                if (unitId) {
                    showUnit(unitId);
                } else {
                    renderProgress();
                }

                return;
            }

            if (target.name === "quizAnswer") {
                quizAnswers[quizIndex] = Number(target.value);
            }
        });
    }

    /* ========================================================
       25. SEARCH EVENTS
       ======================================================== */

    function installSearchHandlers() {
        document.addEventListener("input", event => {
            const target = event.target;

            if (!(target instanceof HTMLInputElement)) return;

            if (target.id === "unitSearch") {
                renderUnitSearch(target.value);
                return;
            }

            if (target.id === "notesSearch") {
                const query = target.value.toLowerCase();

                document.querySelectorAll("#notesList .lms-list-item")
                    .forEach(item => {
                        item.style.display =
                            item.textContent.toLowerCase().includes(query)
                                ? ""
                                : "none";
                    });

                return;
            }

            if (target.id === "caseSearch") {
                const query = target.value.toLowerCase();

                document.querySelectorAll("#casesList .lms-list-item")
                    .forEach(item => {
                        item.style.display =
                            item.textContent.toLowerCase().includes(query)
                                ? ""
                                : "none";
                    });

                return;
            }

            if (target.id === "legislationSearch") {
                const query = target.value.toLowerCase();

                document.querySelectorAll("#legislationList .lms-list-item")
                    .forEach(item => {
                        item.style.display =
                            item.textContent.toLowerCase().includes(query)
                                ? ""
                                : "none";
                    });

                return;
            }

            if (target.id === "personalPDFSearch") {
                const query = target.value.toLowerCase();

                document.querySelectorAll("#personalPDFList [data-personal-pdf-name]")
                    .forEach(item => {
                        item.style.display =
                            item.dataset.personalPdfName.includes(query)
                                ? ""
                                : "none";
                    });

                return;
            }

            if (target.id === "pastPaperSearch") {
                const query = target.value.toLowerCase();

                document.querySelectorAll("#pastPaperList .lms-list-item")
                    .forEach(item => {
                        item.style.display =
                            item.textContent.toLowerCase().includes(query)
                                ? ""
                                : "none";
                    });
            }
        });
    }

    /* ========================================================
       26. START APPLICATION
       ======================================================== */

    function startApplication() {
        installStyles();
        createLayout();
        initialiseData();

        installClickHandlers();
        installFormHandlers();
        installChangeHandlers();
        installSearchHandlers();

        openPage("dashboard");

        console.log(
            "LAW MADE SIMPLE rebuilt successfully. " +
            "Personal PDF Library and App Past Papers are separate."
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            startApplication,
            { once: true }
        );
    } else {
        startApplication();
    }

})();