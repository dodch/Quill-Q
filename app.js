// ===== School-Q Dashboard =====
// Dynamic Server-Synced Schedule (Protected by Firestore Security Rules)

// Current Version of the Official Schedule (Groupe: 2ANG-AFF 1, 26/10/26)
const OFFICIAL_SCHEDULE_VERSION = 3;

// Default seed data matching the official university timetable (Groupe: 2ANG-AFF 1)
const DEFAULT_TIMETABLE_SEED = {
  Mon: {
    dayName: "Monday",
    dateLabel: "Monday, Oct 19",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Entrepreneurial Skills (Droit)", prof: "شابي علي صلاح", room: "Salle-14", type: "TD", color: "#e8987a", icon: "law" },
      { time: "10:00 AM – 11:30 AM", subject: "Writing", prof: "نسرين بن الصادق", room: "Salle-15", type: "TD", color: "#f6cf7c", current: true, icon: "writing" },
      { time: "11:30 AM – 01:00 PM", subject: "British History", prof: "عيادي روضة", room: "Amphi 1", type: "C", color: "#a9c6ec", icon: "history" },
      { time: "01:30 PM – 02:30 PM", subject: "Financial English 1", prof: "غربي إيمان", room: "Amphi 6", type: "C", color: "#5bae86", icon: "finance" }
    ]
  },
  Tue: {
    dayName: "Tuesday",
    dateLabel: "Tuesday, Oct 20",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Other Languages (French)", prof: "بن علي حافظ", room: "Salle-14", type: "TD", color: "#e8987a", icon: "language" },
      { time: "10:00 AM – 11:30 AM", subject: "Other Languages (Arabic for specific purposes)", prof: "جهاد معلى", room: "lab-3", type: "TD", color: "#f6cf7c", current: true, icon: "language" },
      { time: "11:30 AM – 01:00 PM", subject: "Grammar in Context", prof: "العفاس نجلاء", room: "Amphi 4", type: "C", color: "#a9c6ec", icon: "grammar" },
      { time: "01:00 PM – 02:30 PM", subject: "Grammar in Context", prof: "العفاس نجلاء", room: "Salle-18", type: "TD", color: "#5bae86", icon: "grammar" },
      { time: "02:30 PM – 04:00 PM", subject: "Drama/Poetry/Novel :Poetry", prof: "بن شهيدة مريم", room: "lab-3", type: "CI", color: "#e0835f", icon: "theater" }
    ]
  },
  Wed: {
    dayName: "Wednesday",
    dateLabel: "Wednesday, Oct 21",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Drama/Poetry/Novel :Drama", prof: "غمامي سناء", room: "Salle-15", type: "CI", color: "#e8987a", icon: "theater" },
      { time: "10:00 AM – 11:30 AM", subject: "Literary Trends", prof: "منيف حافظ", room: "Amphi 1", type: "C", color: "#f6cf7c", current: true, icon: "literature" },
      { time: "01:30 PM – 03:00 PM", subject: "Financial English 1", prof: "غربي أحمد عبد العزيز", room: "Salle-15", type: "TD", color: "#a9c6ec", icon: "finance" },
      { time: "03:00 PM – 04:30 PM", subject: "Drama/Poetry/Novel :Novel", prof: "كلثوم بالوافي", room: "Salle-16", type: "CI", color: "#5bae86", icon: "theater" }
    ]
  },
  Thu: {
    dayName: "Thursday",
    dateLabel: "Thursday, Oct 22",
    activeClassIndex: 0,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "09:30 AM – 11:00 AM", subject: "Introduction to Linguistics", prof: "رانية الدريسي", room: "Amphi 3", type: "C", color: "#f6cf7c", current: true, icon: "linguistics" },
      { time: "11:00 AM – 12:30 PM", subject: "Introduction to Linguistics", prof: "رانية الدريسي", room: "Salle-10", type: "TD", color: "#e8987a", icon: "linguistics" },
      { time: "01:30 PM – 03:00 PM", subject: "US History", prof: "كعمون وسيم", room: "Amphi 4", type: "C", color: "#a9c6ec", icon: "history" },
      { time: "03:00 PM – 04:30 PM", subject: "US History", prof: "كعمون وسيم", room: "Salle-12", type: "TD", color: "#5bae86", icon: "history" }
    ]
  },
  Fri: {
    dayName: "Friday",
    dateLabel: "Friday, Oct 23",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "British History", prof: "عيادي روضة", room: "Salle-13", type: "TD", color: "#e8987a", icon: "history" },
      { time: "10:00 AM – 11:30 AM", subject: "Commercial English 1", prof: "الشرقي سهلة", room: "Amphi 4", type: "C", color: "#f6cf7c", current: true, icon: "business" },
      { time: "11:30 AM – 01:00 PM", subject: "Commercial English 1", prof: "الشرقي سهلة", room: "Salle-10", type: "TD", color: "#a9c6ec", icon: "business" },
      { time: "02:00 PM – 03:30 PM", subject: "Entrepreneurial Skills", prof: "الغندري أحلام", room: "Salle-12", type: "TD", color: "#5bae86", icon: "law" },
      { time: "04:00 PM – 05:30 PM", subject: "Activités pratiques (TEFL)", prof: "رانية الدريسي", room: "Salle-11", type: "TD", color: "#e0835f", icon: "tefl" }
    ]
  },
  Sat: { dayName: "Saturday", dateLabel: "Saturday, Oct 24", activeClassIndex: -1, scheduleVersion: OFFICIAL_SCHEDULE_VERSION, items: [] },
  Sun: { dayName: "Sunday", dateLabel: "Sunday, Oct 25", activeClassIndex: -1, scheduleVersion: OFFICIAL_SCHEDULE_VERSION, items: [] }
};

const DEFAULT_TIMETABLE_SEED_GRP2 = {
  Mon: {
    dayName: "Monday",
    dateLabel: "Monday, Oct 19",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Writing", prof: "نسرين بن الصادق", room: "Salle 15", type: "C", color: "#f6cf7c", icon: "writing" },
      { time: "10:00 AM – 11:30 AM", subject: "Entrepreneurial Skills (Droit)", prof: "سابي علي صلاح", room: "Salle 14", type: "TD", color: "#e8987a", current: true, icon: "law" },
      { time: "11:30 AM – 12:30 PM", subject: "British History", prof: "عيادي روضة", room: "Amphi 6", type: "C", color: "#a9c6ec", icon: "history" },
      { time: "12:30 PM – 01:30 PM", subject: "Financial English 1", prof: "غريس إيمان", room: "Amphi 6", type: "C", color: "#5bae86", icon: "finance" }
    ]
  },
  Tue: {
    dayName: "Tuesday",
    dateLabel: "Tuesday, Oct 20",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Grammar in Context", prof: "العفاس نجلاء", room: "Amphi 4", type: "C", color: "#a9c6ec", icon: "grammar" },
      { time: "10:00 AM – 11:30 AM", subject: "Other Languages (French)", prof: "بن علي حافظ", room: "Salle 14", type: "TD", color: "#e8987a", current: true, icon: "language" },
      { time: "11:30 AM – 01:00 PM", subject: "Other Languages (Arabic for specific purposes)", prof: "مريم الهماصي", room: "lab 3", type: "TD", color: "#f6cf7c", icon: "language" },
      { time: "01:00 PM – 02:30 PM", subject: "Drama/Poetry/Novel (Poetry)", prof: "بن شهيدة مريم", room: "lab 3", type: "CI", color: "#e0835f", icon: "theater" },
      { time: "02:30 PM – 04:00 PM", subject: "Grammar in Context", prof: "العفاس نجلاء", room: "Salle 18", type: "TD", color: "#5bae86", icon: "grammar" }
    ]
  },
  Wed: {
    dayName: "Wednesday",
    dateLabel: "Wednesday, Oct 21",
    activeClassIndex: 1,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Financial English 1", prof: "غريس إيمان", room: "Salle 15", type: "TD", color: "#5bae86", icon: "finance" },
      { time: "10:00 AM – 11:30 AM", subject: "Literary Trends", prof: "عنيف حافظ", room: "Amphi 1", type: "C", color: "#f6cf7c", current: true, icon: "literature" },
      { time: "11:30 AM – 01:00 PM", subject: "Drama/Poetry/Novel (Novel)", prof: "كلثوم بالوافي", room: "Salle 16", type: "CI", color: "#a9c6ec", icon: "theater" },
      { time: "01:00 PM – 02:30 PM", subject: "Drama/Poetry/Novel (Drama)", prof: "غمامي سناء", room: "Salle 15", type: "CI", color: "#e8987a", icon: "theater" }
    ]
  },
  Thu: {
    dayName: "Thursday",
    dateLabel: "Thursday, Oct 22",
    activeClassIndex: 0,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "09:30 AM – 11:00 AM", subject: "Introduction to Linguistics", prof: "رانية الإدريسي", room: "Amphi 3", type: "C", color: "#f6cf7c", current: true, icon: "linguistics" },
      { time: "11:00 AM – 12:30 PM", subject: "US History", prof: "كعمون وسيم", room: "Amphi 4", type: "C", color: "#a9c6ec", icon: "history" },
      { time: "12:30 PM – 02:00 PM", subject: "US History", prof: "كعمون وسيم", room: "Salle 12", type: "TD", color: "#5bae86", icon: "history" },
      { time: "02:00 PM – 03:30 PM", subject: "Introduction to Linguistics", prof: "رانية الإدريسي", room: "Salle 10", type: "TD", color: "#e0835f", icon: "linguistics" }
    ]
  },
  Fri: {
    dayName: "Friday",
    dateLabel: "Friday, Oct 23",
    activeClassIndex: 0,
    scheduleVersion: OFFICIAL_SCHEDULE_VERSION,
    items: [
      { time: "08:30 AM – 10:00 AM", subject: "Commercial English 1", prof: "الشرقي سهلة", room: "Salle 10", type: "TD", color: "#a9c6ec", icon: "business" },
      { time: "10:00 AM – 11:30 AM", subject: "Commercial English 1", prof: "الشرقي سهلة", room: "Amphi 4", type: "C", color: "#f6cf7c", current: true, icon: "business" },
      { time: "11:30 AM – 01:00 PM", subject: "Entrepreneurial Skills (Droit)", prof: "الغندري أحلام", room: "Salle 12", type: "TD", color: "#5bae86", icon: "law" },
      { time: "01:00 PM – 02:30 PM", subject: "British History", prof: "عيادي روضة", room: "Salle 13", type: "TD", color: "#e8987a", icon: "history" },
      { time: "02:30 PM – 04:00 PM", subject: "Activités pratiques (TEFL)", prof: "رانية الإدريسي", room: "Salle 11", type: "TD", color: "#e0835f", icon: "tefl" }
    ]
  },
  Sat: { dayName: "Saturday", dateLabel: "Saturday, Oct 24", activeClassIndex: -1, scheduleVersion: OFFICIAL_SCHEDULE_VERSION, items: [] },
  Sun: { dayName: "Sunday", dateLabel: "Sunday, Oct 25", activeClassIndex: -1, scheduleVersion: OFFICIAL_SCHEDULE_VERSION, items: [] }
};

function getUserClassId(profile) {
  if (!profile) return "2ang-aff";
  if (profile.classId) return profile.classId;
  if (window.AcademicRegistry) {
    const norm = window.AcademicRegistry.normalizeProfileAcademic(profile);
    return norm.classId || "2ang-aff";
  }
  return "2ang-aff";
}

function getUserGroup(profile) {
  if (!profile) return "grp1";
  if (profile.group) return profile.group;
  if (window.AcademicRegistry) {
    const norm = window.AcademicRegistry.normalizeProfileAcademic(profile);
    return norm.group || "grp1";
  }
  const detail = String(profile.academicDetail || "").toLowerCase();
  if (detail.includes("grp 2") || detail.includes("grp2") || detail.includes("group 2") || detail.includes("2ang-aff 2") || detail.includes("2ang-trad 2")) {
    return "grp2";
  }
  return "grp1";
}

let allSchedulesCache = {
  "2ang-aff_grp1": JSON.parse(JSON.stringify(DEFAULT_TIMETABLE_SEED)),
  "2ang-aff_grp2": JSON.parse(JSON.stringify(DEFAULT_TIMETABLE_SEED_GRP2)),
  "grp1": JSON.parse(JSON.stringify(DEFAULT_TIMETABLE_SEED)),
  "grp2": JSON.parse(JSON.stringify(DEFAULT_TIMETABLE_SEED_GRP2))
};

let currentActiveScheduleClass = "2ang-aff";
let currentActiveScheduleGroup = "grp1";
let TIMETABLE = JSON.parse(JSON.stringify(DEFAULT_TIMETABLE_SEED));
let scheduleUnsubscribe = null;

function setScheduleGroup(group) {
  setScheduleClassAndGroup(currentActiveScheduleClass, group);
}

function setScheduleClassAndGroup(classId, groupId) {
  currentActiveScheduleClass = classId || "2ang-aff";
  currentActiveScheduleGroup = groupId || "grp1";
  currentSubjectsViewClass = currentActiveScheduleClass;

  updateScheduleGroupUIState();
  renderHomeworksView();
  syncHomeHomeworkNote();
  renderHomeOverview();
}

function renderHomeOverview() {
  const subjectsGrid = document.getElementById("home-subjects-grid");
  const statSubjects = document.getElementById("home-stat-subjects");
  const statHomeworks = document.getElementById("home-stat-homeworks");
  const statChat = document.getElementById("home-stat-chat");
  const approvalsCard = document.getElementById("home-quick-card-approvals");
  const statApprovals = document.getElementById("home-stat-approvals");

  const profile = currentProfile;
  const isSuperAdmin = isSuperAdminUser(profile);
  const isTeacher = profile && profile.role === "teacher";
  const isTeacherOrAdmin = isSuperAdmin || isTeacher;
  const activeClass = isTeacherOrAdmin ? (currentActiveScheduleClass || getUserClassId(profile)) : getUserClassId(profile);
  const activeGroup = isTeacherOrAdmin ? (currentActiveScheduleGroup || getUserGroup(profile)) : getUserGroup(profile);

  const setQuickBadge = (elId, count) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? "99+" : String(count);
      el.classList.remove("view-hidden");
    } else {
      el.textContent = "0";
      el.classList.add("view-hidden");
    }
  };

  // Show My Students (teachers/admins) OR Classmates (approved students)
  const isApprovedStudent = !isTeacherOrAdmin && !!profile && profile.status === "approved";
  if (approvalsCard) {
    approvalsCard.classList.toggle("view-hidden", !(isTeacherOrAdmin || isApprovedStudent));
    const titleEl = approvalsCard.querySelector(".home-quick-title");
    if (titleEl) titleEl.textContent = isTeacherOrAdmin ? "My Students" : "Classmates";
  }
  if (statApprovals && isTeacherOrAdmin) {
    const badgeEl = document.getElementById("nav-approvals-badge");
    const pendingNum = badgeEl && !badgeEl.classList.contains("view-hidden") ? parseInt(badgeEl.textContent, 10) || 0 : 0;
    statApprovals.textContent = pendingNum > 0 ? `${pendingNum} pending request${pendingNum > 1 ? "s" : ""}` : "Manage class roster";
    setQuickBadge("home-badge-approvals", pendingNum);
  } else if (statApprovals && isApprovedStudent) {
    statApprovals.textContent = "View class & send hearts";
    setQuickBadge("home-badge-approvals", 0);
  } else {
    setQuickBadge("home-badge-approvals", 0);
  }

  // Update Homeworks count for active class & group
  if (statHomeworks) {
    const allTasks = typeof getStoredTasks === "function" ? getStoredTasks() : [];
    const relevant = allTasks.filter((t) => {
      const tClass = t.classId || "2ang-aff";
      const tGroup = t.group || "grp1";
      return tClass === activeClass && tGroup === activeGroup;
    });
    const pendingCount = relevant.filter((t) => !isTaskCompletedByMe(t)).length;
    setQuickBadge("home-badge-homeworks", pendingCount);
    if (pendingCount > 0) {
      statHomeworks.textContent = `${pendingCount} pending task${pendingCount > 1 ? "s" : ""}`;
    } else if (relevant.length > 0) {
      statHomeworks.textContent = "All tasks completed";
    } else {
      statHomeworks.textContent = "All caught up";
    }
  }

  // Update Chat subtitle
  if (statChat) {
    const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function")
      ? window.AcademicRegistry.getGroup(activeClass, activeGroup)
      : null;
    const grpLabel = grpObj ? grpObj.name : (activeGroup === "grp2" ? "Group 2" : "Group 1");
    const chatBadge = document.getElementById("nav-chat-badge");
    const unreadNum = chatBadge && !chatBadge.classList.contains("view-hidden") ? parseInt(chatBadge.textContent, 10) || 0 : 0;
    setQuickBadge("home-badge-chat", unreadNum);
    statChat.textContent = unreadNum > 0 ? `${unreadNum} unread in ${grpLabel}` : `${grpLabel} discussion`;
  }

  // Populate Subjects count & compact strip
  const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
    ? window.AcademicRegistry.getSubjectsForClass(activeClass)
    : [];
  const clsObj = window.AcademicRegistry && typeof window.AcademicRegistry.getClassById === "function"
    ? window.AcademicRegistry.getClassById(activeClass)
    : null;
  const clsShort = clsObj ? (clsObj.shortName || clsObj.name) : "your class";

  const unreadSubjectsCount = (typeof SubjectUnreadTracker !== "undefined")
    ? subjects.filter((s) => SubjectUnreadTracker.hasUnread(activeClass, s.id)).length
    : 0;
  setQuickBadge("home-badge-subjects", unreadSubjectsCount);

  if (statSubjects) {
    statSubjects.textContent = subjects.length > 0
      ? `${subjects.length} subject${subjects.length > 1 ? "s" : ""} · ${clsShort}`
      : `Browse lessons & docs`;
  }

  renderHomeRecentItems(activeClass, clsShort);
}

function formatRecentTime(ms) {
  if (!ms || isNaN(ms)) return "Recently";
  const diff = Date.now() - ms;
  if (diff < 60000) return "Just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

let homeRecentFetchSeq = 0;

function renderHomeRecentItems(activeClass, clsShort) {
  const container = document.getElementById("home-recent-grid");
  if (!container) return;

  const targetClass = activeClass || currentActiveScheduleClass || "2ang-aff";

  const drawItems = (docs) => {
    const classDocs = (Array.isArray(docs) ? docs : []).filter((d) => !d.classId || d.classId === targetClass);
    if (!classDocs.length) {
      container.innerHTML = `<div class="home-subjects-empty">No recently added docs or exercises for ${escapeHtml(clsShort || "this class")} yet.</div>`;
      return;
    }

    const sorted = [...classDocs]
      .sort((a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0))
      .slice(0, 8);

    container.innerHTML = sorted.map((doc) => {
      const isEx = doc.docType === "exercise";
      const isHtmlPage = doc.renderMode === "html_page";
      const exParam = isEx ? "&type=exercise" : "";
      const href = `editor.html?subject=${encodeURIComponent(doc.subjectId)}&docId=${encodeURIComponent(doc.id)}${exParam}&class=${encodeURIComponent(targetClass)}`;
      const docTime = doc.createdAt || doc.updatedAt || 0;
      const timeLabel = formatRecentTime(docTime);

      const iconCls = isHtmlPage
        ? "fi-rr-globe"
        : (isEx ? "fi-rr-edit" : "fi-rr-document");
      const tintCls = isHtmlPage
        ? (isEx ? "recent-icon-purple" : "recent-icon-teal")
        : (isEx ? "recent-icon-amber" : "recent-icon-blue");
      const authorStr = (doc.authorName && doc.authorName !== "Faculty") ? doc.authorName : "";
      const isUnread = (typeof SubjectUnreadTracker !== "undefined" && docTime)
        ? docTime > SubjectUnreadTracker.getLastVisited(targetClass, doc.subjectId)
        : false;

      const safeCover = (doc.coverImage && typeof doc.coverImage === "string" && /^https:\/\//.test(doc.coverImage)) ? doc.coverImage : "";
      const thumbHtml = safeCover
        ? `<span class="home-recent-icon home-recent-thumb" aria-hidden="true"><img src="${escapeHtml(safeCover)}" alt="" loading="lazy" /></span>`
        : `<span class="home-recent-icon ${tintCls}" aria-hidden="true"><i class="fi ${iconCls}"></i></span>`;

      const typeTintClass = isHtmlPage
        ? (isEx ? "is-type-html-ex" : "is-type-html")
        : (isEx ? "is-type-exercise" : "is-type-doc");

      return `
        <a href="${href}"
           class="home-recent-card ${typeTintClass}"
           data-subject-id="${escapeHtml(doc.subjectId)}"
           data-class-id="${escapeHtml(targetClass)}">
          ${thumbHtml}
          <div class="home-recent-body">
            <div class="home-recent-title-row">
              <span class="home-recent-title">${escapeHtml(doc.title || "Untitled")}</span>
              ${isUnread ? `<span class="home-recent-unread-dot" title="New"></span>` : ""}
            </div>
            <span class="home-recent-meta">
              <span class="home-recent-subject">${escapeHtml(doc.subjectName || "Subject")}</span>${authorStr ? `<span class="home-recent-sep" aria-hidden="true">·</span><span class="home-recent-author">${escapeHtml(authorStr)}</span>` : ""}
            </span>
          </div>
          <div class="home-recent-right">
            <span class="home-recent-time">${escapeHtml(timeLabel)}</span>
            <i class="fi fi-rr-angle-small-right home-subject-chevron" aria-hidden="true"></i>
          </div>
        </a>`;
    }).join("");

    container.querySelectorAll(".home-recent-card").forEach((card) => {
      card.addEventListener("click", () => {
        const subjId = card.dataset.subjectId;
        const cId = card.dataset.classId || targetClass;
        if (subjId && typeof SubjectUnreadTracker !== "undefined") {
          SubjectUnreadTracker.markVisited(cId, subjId);
        }
      });
    });
  };

  if (typeof GlobalOmniSearch !== "undefined") {
    if (GlobalOmniSearch.hasDocsLoaded && GlobalOmniSearch.loadedClassId === targetClass) {
      drawItems(GlobalOmniSearch.docsIndex);
      return;
    }

    // Try instant sessionStorage / persistent localStorage cache before hitting Firestore (works offline on iOS PWA)
    let renderedFromCache = false;
    try {
      const rKey = GlobalOmniSearch.CACHE_KEY_PREFIX + targetClass;
      const cachedRaw = sessionStorage.getItem(rKey) || localStorage.getItem(rKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
          drawItems(parsed.items);
          renderedFromCache = true;
        }
      }
    } catch (e) {}

    // Show sleek loading skeleton cards while fetching from server
    if (!renderedFromCache) {
      container.innerHTML = Array.from({ length: 4 }, () => `
        <div class="home-recent-card home-recent-skeleton" aria-hidden="true">
          <span class="home-recent-icon skeleton-block"></span>
          <div class="home-recent-body">
            <span class="skeleton-line skeleton-line-title"></span>
            <span class="skeleton-line skeleton-line-meta"></span>
          </div>
          <span class="skeleton-line skeleton-line-time"></span>
        </div>
      `).join("");
    }

    const reqSeq = ++homeRecentFetchSeq;
    GlobalOmniSearch.lazyLoadServerDocs(false, targetClass).then((docs) => {
      if (reqSeq !== homeRecentFetchSeq) return;
      drawItems(docs);
    });
  }
}

function updateScheduleGroupUIState() {
  const btnGrp1 = document.getElementById("btn-sched-grp1");
  const btnGrp2 = document.getElementById("btn-sched-grp2");
  const btnHomeGrp1 = document.getElementById("btn-home-sched-grp1");
  const btnHomeGrp2 = document.getElementById("btn-home-sched-grp2");
  const btnHwGrp1 = document.getElementById("btn-hw-sched-grp1");
  const btnHwGrp2 = document.getElementById("btn-hw-sched-grp2");
  const badge = document.getElementById("schedule-active-group-badge");
  const homeBadge = document.getElementById("home-schedule-active-badge");
  const hwBadge = document.getElementById("hw-active-group-badge");
  const switcher = document.querySelector(".schedule-group-switcher");
  const homeHeader = document.getElementById("home-schedule-preview-header");
  const hwSwitcher = document.getElementById("hw-group-switcher");

  const classSwitcherWrap = document.getElementById("schedule-class-switcher-wrap");
  const classSelect = document.getElementById("schedule-class-select");
  const homeClassSelect = document.getElementById("home-schedule-class-select");
  const homeGroupSelect = document.getElementById("home-schedule-group-select");

  const profile = currentProfile;
  const canSwitch = isSuperAdminUser(profile) || (profile && profile.role === "teacher");

  if (switcher) switcher.style.display = canSwitch ? "inline-flex" : "none";
  if (homeHeader) homeHeader.style.display = canSwitch ? "flex" : "none";
  if (hwSwitcher) hwSwitcher.style.display = canSwitch ? "inline-flex" : "none";
  if (classSwitcherWrap) classSwitcherWrap.style.display = canSwitch ? "inline-flex" : "none";

  // Populate & sync class select dropdowns for teacher/admin
  if (canSwitch && window.AcademicRegistry) {
    const allClasses = window.AcademicRegistry.getAllClasses();
    const availableClasses = isSuperAdminUser(profile) ? allClasses : allClasses.filter(c => window.ProfileManager ? window.ProfileManager.teacherTeachesClass(profile, c.id) : true);
    const classesToRender = availableClasses.length ? availableClasses : allClasses;

    if (classSelect) {
      if (classSelect.options.length !== classesToRender.length) {
        classSelect.innerHTML = classesToRender.map(c => `<option value="${c.id}" ${c.id === currentActiveScheduleClass ? "selected" : ""}>${c.shortName || c.name}</option>`).join("");
      }
      classSelect.value = currentActiveScheduleClass;
    }

    if (homeClassSelect) {
      if (homeClassSelect.options.length !== classesToRender.length) {
        homeClassSelect.innerHTML = classesToRender.map(c => `<option value="${c.id}" ${c.id === currentActiveScheduleClass ? "selected" : ""}>${c.shortName || c.name}</option>`).join("");
      }
      homeClassSelect.value = currentActiveScheduleClass;
    }

    if (homeGroupSelect && typeof window.AcademicRegistry.getGroupsForClass === "function") {
      const groups = window.AcademicRegistry.getGroupsForClass(currentActiveScheduleClass);
      if (groups && groups.length) {
        const optionSig = groups.map(g => `${g.id}:${g.name}`).join("|");
        if (homeGroupSelect.dataset.sig !== optionSig) {
          homeGroupSelect.innerHTML = groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("");
          homeGroupSelect.dataset.sig = optionSig;
        }
        if (!groups.some(g => g.id === currentActiveScheduleGroup)) {
          currentActiveScheduleGroup = groups[0].id;
        }
        homeGroupSelect.value = currentActiveScheduleGroup;
      }
    }
  }

  const isGrp1 = currentActiveScheduleGroup === "grp1";
  const isGrp2 = currentActiveScheduleGroup === "grp2";

  if (btnGrp1) btnGrp1.classList.toggle("active", isGrp1);
  if (btnGrp2) btnGrp2.classList.toggle("active", isGrp2);
  if (btnHomeGrp1) btnHomeGrp1.classList.toggle("active", isGrp1);
  if (btnHomeGrp2) btnHomeGrp2.classList.toggle("active", isGrp2);
  if (btnHwGrp1) btnHwGrp1.classList.toggle("active", isGrp1);
  if (btnHwGrp2) btnHwGrp2.classList.toggle("active", isGrp2);

  // Group label with class name
  const clsObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getClassById === "function") ? window.AcademicRegistry.getClassById(currentActiveScheduleClass) : null;
  const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function") ? window.AcademicRegistry.getGroup(currentActiveScheduleClass, currentActiveScheduleGroup) : null;
  const clsCode = clsObj ? clsObj.code : (currentActiveScheduleClass === "2ang-trad" ? "2ANG-TRAD" : "2ANG-AFF");
  const grpName = grpObj ? grpObj.name : (isGrp2 ? "Group 2" : "Group 1");
  const groupLabel = `${grpName} (${clsCode} ${isGrp2 ? "2" : "1"})`;

  if (badge) badge.textContent = groupLabel;
  if (homeBadge) homeBadge.textContent = groupLabel;
  if (hwBadge) hwBadge.textContent = groupLabel;
}

function bindServerSchedule(user) {
  if (scheduleUnsubscribe) {
    try { scheduleUnsubscribe(); } catch (e) {}
    scheduleUnsubscribe = null;
  }

  const profile = currentProfile;
  const isSuperAdmin = isSuperAdminUser(profile);
  const isApproved = profile && (profile.status === "approved" || isSuperAdmin);
  const userGrp = getUserGroup(profile);
  const userClass = getUserClassId(profile);

  // If regular student, strictly lock their active class and group to their assigned values
  if (!isSuperAdmin && (!profile || profile.role !== "teacher")) {
    currentActiveScheduleClass = userClass;
    currentActiveScheduleGroup = userGrp;
  }

  // Bind Class Selectors
  const classSelect = document.getElementById("schedule-class-select");
  if (classSelect && !classSelect.dataset.bound) {
    classSelect.dataset.bound = "true";
    classSelect.addEventListener("change", (e) => {
      setScheduleClassAndGroup(e.target.value, currentActiveScheduleGroup);
    });
  }

  const homeClassSelect = document.getElementById("home-schedule-class-select");
  if (homeClassSelect && !homeClassSelect.dataset.bound) {
    homeClassSelect.dataset.bound = "true";
    homeClassSelect.addEventListener("change", (e) => {
      setScheduleClassAndGroup(e.target.value, currentActiveScheduleGroup);
    });
  }

  // Bind Schedule View Switcher Buttons
  const btnGrp1 = document.getElementById("btn-sched-grp1");
  const btnGrp2 = document.getElementById("btn-sched-grp2");
  if (btnGrp1 && !btnGrp1.dataset.bound) {
    btnGrp1.dataset.bound = "true";
    btnGrp1.addEventListener("click", () => setScheduleGroup("grp1"));
  }
  if (btnGrp2 && !btnGrp2.dataset.bound) {
    btnGrp2.dataset.bound = "true";
    btnGrp2.addEventListener("click", () => setScheduleGroup("grp2"));
  }

  // Bind Home View Group Selector (dropdown + legacy buttons fallback)
  const homeGroupSelect = document.getElementById("home-schedule-group-select");
  if (homeGroupSelect && !homeGroupSelect.dataset.bound) {
    homeGroupSelect.dataset.bound = "true";
    homeGroupSelect.addEventListener("change", (e) => {
      setScheduleGroup(e.target.value);
    });
  }

  const btnHomeGrp1 = document.getElementById("btn-home-sched-grp1");
  const btnHomeGrp2 = document.getElementById("btn-home-sched-grp2");
  if (btnHomeGrp1 && !btnHomeGrp1.dataset.bound) {
    btnHomeGrp1.dataset.bound = "true";
    btnHomeGrp1.addEventListener("click", () => setScheduleGroup("grp1"));
  }
  if (btnHomeGrp2 && !btnHomeGrp2.dataset.bound) {
    btnHomeGrp2.dataset.bound = "true";
    btnHomeGrp2.addEventListener("click", () => setScheduleGroup("grp2"));
  }

  // Bind Homework View Switcher Buttons
  const btnHwGrp1 = document.getElementById("btn-hw-sched-grp1");
  const btnHwGrp2 = document.getElementById("btn-hw-sched-grp2");
  if (btnHwGrp1 && !btnHwGrp1.dataset.bound) {
    btnHwGrp1.dataset.bound = "true";
    btnHwGrp1.addEventListener("click", () => setScheduleGroup("grp1"));
  }
  if (btnHwGrp2 && !btnHwGrp2.dataset.bound) {
    btnHwGrp2.dataset.bound = "true";
    btnHwGrp2.addEventListener("click", () => setScheduleGroup("grp2"));
  }

  updateScheduleGroupUIState();

  // Unapproved users cannot fetch schedule
  if (!user || !isApproved) {
    TIMETABLE = {
      Mon: { dayName: "Monday", dateLabel: "Monday, Oct 19", activeClassIndex: -1, items: [] },
      Tue: { dayName: "Tuesday", dateLabel: "Tuesday, Oct 20", activeClassIndex: -1, items: [] },
      Wed: { dayName: "Wednesday", dateLabel: "Wednesday, Oct 21", activeClassIndex: -1, items: [] },
      Thu: { dayName: "Thursday", dateLabel: "Thursday, Oct 22", activeClassIndex: -1, items: [] },
      Fri: { dayName: "Friday", dateLabel: "Friday, Oct 23", activeClassIndex: -1, items: [] },
      Sat: { dayName: "Saturday", dateLabel: "Saturday, Oct 24", activeClassIndex: -1, items: [] },
      Sun: { dayName: "Sunday", dateLabel: "Sunday, Oct 25", activeClassIndex: -1, items: [] }
    };
    updateScheduleGroupUIState();
    updateTodayStatus();
    renderDetailedSchedule(currentSelectedDay);
    renderSchedule();
    return;
  }

  // Load cached multi-group schedule if present
  try {
    const localGrp1 = localStorage.getItem("quill_q_server_schedule_grp1") || localStorage.getItem("quill_q_server_schedule");
    if (localGrp1) {
      allSchedulesCache.grp1 = JSON.parse(localGrp1);
      allSchedulesCache["2ang-aff_grp1"] = allSchedulesCache.grp1;
    }
    const localGrp2 = localStorage.getItem("quill_q_server_schedule_grp2");
    if (localGrp2) {
      allSchedulesCache.grp2 = JSON.parse(localGrp2);
      allSchedulesCache["2ang-aff_grp2"] = allSchedulesCache.grp2;
    }
  } catch (e) {}

  setScheduleClassAndGroup(currentActiveScheduleClass, currentActiveScheduleGroup);

  if (db) {
    // Cached one-time fetch instead of permanent onSnapshot stream (saves WebChannel overhead)
    try {
      const schedSyncKey = "quill_q_schedules_synced_v1";
      let alreadySynced = false;
      try { alreadySynced = sessionStorage.getItem(schedSyncKey) === "1"; } catch (e) {}
      if (alreadySynced && (allSchedulesCache.grp1 || allSchedulesCache.grp2)) {
        return;
      }
      db.collection("schedules").get().then((snapshot) => {
        if (!snapshot.empty) {
          snapshot.forEach((doc) => {
            if (doc.exists) {
              const docId = doc.id;
              const data = doc.data();

              if (docId.includes("_")) {
                const parts = docId.split("_");
                if (parts.length === 3) {
                  const [cId, gId, dKey] = parts;
                  const sKey = `${cId}_${gId}`;
                  if (!allSchedulesCache[sKey]) allSchedulesCache[sKey] = {};
                  allSchedulesCache[sKey][dKey] = data;

                  if (cId === "2ang-aff") {
                    if (!allSchedulesCache[gId]) allSchedulesCache[gId] = {};
                    allSchedulesCache[gId][dKey] = data;
                  }
                } else if (parts.length === 2) {
                  const [gId, dKey] = parts;
                  if (!allSchedulesCache[gId]) allSchedulesCache[gId] = {};
                  allSchedulesCache[gId][dKey] = data;

                  const sKey = `2ang-aff_${gId}`;
                  if (!allSchedulesCache[sKey]) allSchedulesCache[sKey] = {};
                  allSchedulesCache[sKey][dKey] = data;
                }
              } else {
                if (!allSchedulesCache.grp1) allSchedulesCache.grp1 = {};
                allSchedulesCache.grp1[docId] = data;
                if (!allSchedulesCache["2ang-aff_grp1"]) allSchedulesCache["2ang-aff_grp1"] = {};
                allSchedulesCache["2ang-aff_grp1"][docId] = data;
              }
            }
          });

          try {
            if (allSchedulesCache.grp1) localStorage.setItem("quill_q_server_schedule_grp1", JSON.stringify(allSchedulesCache.grp1));
            if (allSchedulesCache.grp2) localStorage.setItem("quill_q_server_schedule_grp2", JSON.stringify(allSchedulesCache.grp2));
            sessionStorage.setItem(schedSyncKey, "1");
          } catch (e) {}

          setScheduleClassAndGroup(currentActiveScheduleClass, currentActiveScheduleGroup);
        }
      }).catch((err) => {
        console.warn("Firestore schedule fetch warning:", err);
      });
    } catch (err) {
      console.warn("Could not bind server schedule:", err);
    }
  }
}

let currentSelectedDay = "Mon";

function getSubjectIcon(type) {
  switch (type) {
    case "break":
    case "coffee":
      // Recess / Break - Steaming coffee mug sketch doodle
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-break" fill="none">
          <rect x="7" y="10" width="16" height="15" rx="3.5" fill="#ece6db" stroke="#25211e" stroke-width="1.7" />
          <path d="M23 13h2.5a3 3 0 0 1 0 6H23" stroke="#25211e" stroke-width="1.7" stroke-linecap="round" />
          <path d="M10 5.5c0 1.2 1 1.8 1 2.8M15 5.5c0 1.2 1 1.8 1 2.8M20 5.5c0 1.2 1 1.8 1 2.8" stroke="#8a7c6d" stroke-width="1.3" stroke-linecap="round" />
          <line x1="5" y1="27" x2="25" y2="27" stroke="#25211e" stroke-width="1.7" stroke-linecap="round" />
        </svg>`;

    case "law":
    case "scroll":
      // Entrepreneurial Skills (Droit) - Legal Scroll with wax seal
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-law" fill="none">
          <path d="M8 8 C8 6 10 5 13 5 H23 C26 5 28 6.5 28 9 C28 11.5 26 12 24 12 H10 C8 12 7 13 7 15 V25 C7 27 8.5 28 11 28 H21 C24 28 26 27 26 25" stroke="#25211e" stroke-width="1.7" stroke-linecap="round" fill="#fcf8f0"/>
          <line x1="11" y1="17" x2="21" y2="17" stroke="#25211e" stroke-width="1.3" stroke-linecap="round"/>
          <line x1="11" y1="21" x2="18" y2="21" stroke="#25211e" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="21" cy="24" r="3" fill="#e0835f" stroke="#25211e" stroke-width="1.3"/>
        </svg>`;

    case "writing":
      // Writing - Tilted pencil with eraser and sharp tip
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-writing" fill="none">
          <g transform="rotate(-45 17 15)">
            <path d="M12 24 H22 V28 C22 29.5 20.5 30 17 30 C13.5 30 12 29.5 12 28 Z" fill="#e88971" stroke="#25211e" stroke-width="1.6" stroke-linejoin="round" />
            <rect x="12" y="21" width="10" height="3" fill="#cfcbc0" stroke="#25211e" stroke-width="1.4" />
            <rect x="12" y="7" width="10" height="14" fill="#f8cd62" stroke="#25211e" stroke-width="1.6" />
            <line x1="15.5" y1="7" x2="15.5" y2="21" stroke="#e0a936" stroke-width="1.2" />
            <line x1="18.5" y1="7" x2="18.5" y2="21" stroke="#e0a936" stroke-width="1.2" />
            <polygon points="12,7 22,7 17,-1" fill="#fdf2d8" stroke="#25211e" stroke-width="1.6" stroke-linejoin="round" />
            <polygon points="15.2,1.8 18.8,1.8 17,-1" fill="#25211e" />
          </g>
          <line x1="8" y1="28" x2="28" y2="28" stroke="#25211e" stroke-width="1.6" stroke-linecap="round" />
        </svg>`;

    case "history":
      // British & US History - Classic Roman/Ionic Pillar Column with archival bookmark
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-history" fill="none">
          <path d="M6 7 H28 V10 H6 Z" fill="#faf6ed" stroke="#25211e" stroke-width="1.7" stroke-linejoin="round"/>
          <path d="M9 10 V24 M14.3 10 V24 M19.7 10 V24 M25 10 V24" stroke="#25211e" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M5 24 H29 V28 H5 Z" fill="#faf6ed" stroke="#25211e" stroke-width="1.7" stroke-linejoin="round"/>
          <circle cx="17" cy="8.5" r="1.2" fill="#5b8fc9"/>
        </svg>`;

    case "finance":
    case "math":
      // Financial English & Numbers - Vintage accounting abacus / coin growth balance
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-finance" fill="none">
          <circle cx="17" cy="17" r="11" fill="#fcfaf2" stroke="#25211e" stroke-width="1.8"/>
          <circle cx="17" cy="17" r="8" stroke="#5bae86" stroke-width="1.4" stroke-dasharray="2 2"/>
          <path d="M17 11 V23 M14 14 H19.5 C20.5 14 21 14.8 21 15.5 C21 16.5 20 17 17 17 C14 17 13 17.5 13 18.5 C13 19.5 14 20 15 20 H20" stroke="#25211e" stroke-width="1.7" stroke-linecap="round"/>
        </svg>`;

    case "theater":
      // Drama - Comedy & Drama Masks with ribbon
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-theater" fill="none">
          <path d="M7 8 C7 5 11 5 17 5 C23 5 27 5 27 8 C27 15 24 23 17 26 C10 23 7 15 7 8 Z" fill="#faeee9" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
          <!-- Eyes -->
          <ellipse cx="13" cy="12" rx="2" ry="3" fill="#25211e"/>
          <ellipse cx="21" cy="12" rx="2" ry="3" fill="#25211e"/>
          <!-- Theatrical curved smile -->
          <path d="M12 18 C14 22 20 22 22 18" stroke="#25211e" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        </svg>`;

    case "poetry":
      // Poetry - Quill Feather & Inkpot
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-poetry" fill="none">
          <path d="M9 25 C12 25 15 23 18 20 C22 16 26 10 27 5 C23 7 17 11 14 15 C11 19 9 22 9 25 Z" fill="#faeee9" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M12 22 L24 10" stroke="#f6cf7c" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M6 28 C6 26 8 25 11 25 C14 25 16 26 16 28 Z" fill="#25211e"/>
          <path d="M7 29 H15" stroke="#25211e" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;

    case "novel":
      // Novel - Hardcover Book with Ribbon Bookmark
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-novel" fill="none">
          <path d="M7 7 C7 5.5 8.5 4 10.5 4 H25 C26.5 4 27.5 5 27.5 6.5 V24 C27.5 25.5 26.5 26.5 25 26.5 H10.5 C8.5 26.5 7 28 7 28 Z" fill="#dcf2e3" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M7 7 V28 H25" stroke="#25211e" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M11 4 V15 L14 12 L17 15 V4" fill="#e0835f" stroke="#25211e" stroke-width="1.3" stroke-linejoin="round"/>
          <line x1="12" y1="20" x2="22" y2="20" stroke="#25211e" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="12" y1="23.5" x2="19" y2="23.5" stroke="#25211e" stroke-width="1.5" stroke-linecap="round"/>
        </svg>`;

    case "language":
      // Other Languages (French / Arabic) - Conversational speech dialogue glyphs
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-language" fill="none">
          <path d="M5 8 C5 6 7 4 10 4 H21 C24 4 26 6 26 8 V16 C26 18 24 20 21 20 H12 L6 24 V20 C5 20 5 19 5 18 Z" fill="#fdfaf2" stroke="#25211e" stroke-width="1.7" stroke-linejoin="round"/>
          <path d="M10 11 H21 M10 15 H17" stroke="#5b8fc9" stroke-width="1.6" stroke-linecap="round"/>
          <circle cx="25" cy="23" r="4.5" fill="#e8987a" stroke="#25211e" stroke-width="1.4"/>
          <text x="23" y="25" font-size="6" font-weight="bold" fill="#fff" font-family="sans-serif">A</text>
        </svg>`;

    case "grammar":
      // Grammar in Context - Quotation marks & grammatical structure bracket
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-grammar" fill="none">
          <rect x="5" y="6" width="24" height="22" rx="3.5" fill="#f4f9f7" stroke="#25211e" stroke-width="1.7"/>
          <!-- Big stylized quote glyphs -->
          <path d="M10 13 C10 11 11.5 10 13.5 10 C14.5 10 15 11 15 12 C15 14.5 12 16.5 10.5 17" stroke="#5bae86" stroke-width="2" stroke-linecap="round"/>
          <path d="M17 13 C17 11 18.5 10 20.5 10 C21.5 10 22 11 22 12 C22 14.5 19 16.5 17.5 17" stroke="#5bae86" stroke-width="2" stroke-linecap="round"/>
          <line x1="10" y1="21" x2="24" y2="21" stroke="#25211e" stroke-width="1.4" stroke-linecap="round"/>
        </svg>`;

    case "linguistics":
      // Linguistics - Speech soundwave / phonetics vocal frequency icon
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-linguistics" fill="none">
          <circle cx="17" cy="17" r="12" fill="#faf6ed" stroke="#25211e" stroke-width="1.7"/>
          <line x1="8" y1="17" x2="10" y2="17" stroke="#25211e" stroke-width="2" stroke-linecap="round"/>
          <line x1="12" y1="13" x2="12" y2="21" stroke="#e0835f" stroke-width="2" stroke-linecap="round"/>
          <line x1="16" y1="9" x2="16" y2="25" stroke="#25211e" stroke-width="2" stroke-linecap="round"/>
          <line x1="20" y1="12" x2="20" y2="22" stroke="#e0835f" stroke-width="2" stroke-linecap="round"/>
          <line x1="24" y1="15" x2="24" y2="19" stroke="#25211e" stroke-width="2" stroke-linecap="round"/>
        </svg>`;

    case "literature":
      // Literary Trends - Open illustrated storybook
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-literature" fill="none">
          <path d="M17 10 C19 8 23 8 28 9 V23 C23 22 19 23 17 25 C15 23 11 22 6 23 V9 C11 8 15 8 17 10 Z" fill="#faf5ec" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="17" y1="10" x2="17" y2="25" stroke="#25211e" stroke-width="1.6"/>
          <path d="M20 13 H25 M20 17 H24" stroke="#7a6fc4" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M9 13 H14 M10 17 H14" stroke="#7a6fc4" stroke-width="1.2" stroke-linecap="round"/>
        </svg>`;

    case "business":
      // Commercial English - Executive briefcase with gold buckle
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-business" fill="none">
          <rect x="5" y="11" width="24" height="17" rx="3" fill="#faf6ed" stroke="#25211e" stroke-width="1.8"/>
          <path d="M12 11 V8 C12 7 13 6 14 6 H20 C21 6 22 7 22 8 V11" stroke="#25211e" stroke-width="1.7"/>
          <line x1="5" y1="17" x2="29" y2="17" stroke="#25211e" stroke-width="1.3"/>
          <rect x="15" y="15" width="4" height="4" rx="1" fill="#f8cd62" stroke="#25211e" stroke-width="1.2"/>
        </svg>`;

    case "tefl":
      // TEFL - Graduation cap & teaching whiteboard
      return `
        <svg viewBox="0 0 34 34" class="sched-subject-icon icon-tefl" fill="none">
          <polygon points="17,6 29,12 17,18 5,12" fill="#faf6ed" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M9 14.5 V21 C9 23 12 25 17 25 C22 25 25 23 25 21 V14.5" stroke="#25211e" stroke-width="1.6"/>
          <path d="M29 12 V20" stroke="#e0835f" stroke-width="1.6" stroke-linecap="round"/>
          <circle cx="29" cy="21" r="1.3" fill="#e0835f"/>
        </svg>`;

    case "reading":
    default:
      return `
        <svg viewBox="0 0 32 36" class="sched-subject-icon icon-reading" fill="none">
          <rect x="5" y="3" width="22" height="30" rx="3.5" fill="#e5987d" stroke="#25211e" stroke-width="1.8" />
          <line x1="11" y1="3" x2="11" y2="33" stroke="#25211e" stroke-width="1.5" />
          <circle cx="8" cy="10" r="1.2" fill="#25211e" />
          <circle cx="8" cy="18" r="1.2" fill="#25211e" />
          <circle cx="8" cy="26" r="1.2" fill="#25211e" />
          <rect x="15" y="12" width="8" height="12" rx="1.5" fill="#faf6ed" stroke="#25211e" stroke-width="1.3" />
          <line x1="17" y1="16" x2="21" y2="16" stroke="#25211e" stroke-width="1" />
          <line x1="17" y1="19" x2="21" y2="19" stroke="#25211e" stroke-width="1" />
        </svg>`;
  }
}

// --- Time Parsing Helper (Supports 12-hour AM/PM & 24-hour) ---
function parseTimeToMinutes(timeStr) {
  const clean = timeStr.trim();
  const isPM = /pm/i.test(clean);
  const isAM = /am/i.test(clean);
  const timeOnly = clean.replace(/[^\d:]/g, "");
  const parts = timeOnly.split(":");
  if (parts.length < 2) return 0;
  let hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);

  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

function parseTimeRange(rangeStr) {
  // e.g. "08:30 AM – 10:00 AM" or "08:30 - 10:00"
  const pieces = rangeStr.split(/–|-/);
  if (pieces.length < 2) return { start: 0, end: 0 };
  return {
    start: parseTimeToMinutes(pieces[0]),
    end: parseTimeToMinutes(pieces[1])
  };
}

function formatBreakDuration(minutes) {
  if (minutes < 60) {
    return `${minutes} min break`;
  }
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (remaining === 0) {
    return hours === 1 ? "1 hour break" : `${hours} hours break`;
  }
  return `${hours}h ${remaining}m break`;
}

// Get day abbreviation from Date object (Mon, Tue, Wed, Thu, Fri, Sat, Sun)
function getDayKey(date = new Date()) {
  const map = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return map[date.getDay()];
}

// Get tomorrow's day key
function getNextDayKey(dayKey) {
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const idx = order.indexOf(dayKey);
  return order[(idx + 1) % order.length];
}

// --- Dynamic Today's Status calculation ---
function updateTodayStatus() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = getDayKey(now);
  const dayData = TIMETABLE[todayKey] || { dayName: todayKey, items: [] };
  const items = dayData.items || [];

  const nowLabelEl = document.getElementById("status-now-label");
  const nextLabelEl = document.getElementById("status-next-label");
  const nowSubjectEl = document.getElementById("now-subject");
  const nowTimeEl = document.getElementById("now-time");
  const nowRoomEl = document.getElementById("now-room");
  const nowRoomWrap = document.getElementById("now-room-wrap");
  const liveDotEl = document.getElementById("live-dot");
  const progressBarEl = document.getElementById("progress-bar");
  const nextSubjectEl = document.getElementById("next-subject");
  const nextTimeEl = document.getElementById("next-time");

  // Reset classes and innerHTML on live dot
  if (liveDotEl) {
    liveDotEl.className = "live-dot";
    liveDotEl.innerHTML = "<span></span>";
  }

  // 1. Weekend / Day with no classes
  if (items.length === 0) {
    if (nowLabelEl) nowLabelEl.textContent = "Today's Status";
    if (nextLabelEl) nextLabelEl.textContent = "Coming Up";
    if (nowSubjectEl) nowSubjectEl.textContent = "Day Off • Rest";
    if (nowTimeEl) nowTimeEl.textContent = "No classes scheduled today";
    if (liveDotEl) {
      liveDotEl.classList.add("weekend");
      liveDotEl.innerHTML = `
        <svg viewBox="0 0 50 50" class="wink-face" aria-label="Winking and smiling face">
          <!-- Left Eye (Open and blinking) -->
          <circle cx="18" cy="21" r="3.2" class="wink-left-eye" />
          <!-- Right Eye (Winking arc) -->
          <path d="M28 21.5 C29.5 19 33.5 19 35 21.5" class="wink-right-eye" />
          <!-- Friendly Smile Arc -->
          <path d="M17 29 C21 37 31 37 35 29" class="wink-smile" />
          <!-- Rosy Cheek Blush -->
          <circle cx="14" cy="27" r="2.5" class="wink-blush" />
          <circle cx="37" cy="27" r="2.5" class="wink-blush" />
        </svg>`;
    }
    if (nowRoomWrap) nowRoomWrap.style.display = "none";
    if (progressBarEl) progressBarEl.style.width = "100%";

    // Look for next scheduled day
    let checkKey = getNextDayKey(todayKey);
    let nextDayData = null;
    for (let i = 0; i < 7; i++) {
      if (TIMETABLE[checkKey] && TIMETABLE[checkKey].items.length > 0) {
        nextDayData = TIMETABLE[checkKey];
        break;
      }
      checkKey = getNextDayKey(checkKey);
    }

    if (nextDayData && nextDayData.items.length > 0) {
      const firstClass = nextDayData.items[0];
      if (nextSubjectEl) nextSubjectEl.textContent = `${nextDayData.dayName}: ${firstClass.subject}`;
      if (nextTimeEl) nextTimeEl.textContent = `${firstClass.time} • ${firstClass.room}`;
    } else {
      if (nextSubjectEl) nextSubjectEl.textContent = "No upcoming classes";
      if (nextTimeEl) nextTimeEl.textContent = "Rest / No classes scheduled";
    }
    return;
  }

  if (nowRoomWrap) nowRoomWrap.style.display = "flex";

  // Find active, upcoming, or past classes today
  let activeIndex = -1;
  let nextIndex = -1;

  for (let i = 0; i < items.length; i++) {
    const { start, end } = parseTimeRange(items[i].time);
    if (currentMinutes >= start && currentMinutes < end) {
      activeIndex = i;
      nextIndex = i + 1 < items.length ? i + 1 : -1;
      break;
    } else if (currentMinutes < start) {
      if (nextIndex === -1) {
        nextIndex = i;
      }
    }
  }

  // Case A: A class is actively in progress right now
  if (activeIndex !== -1) {
    const activeClass = items[activeIndex];
    const { start, end } = parseTimeRange(activeClass.time);
    const duration = end - start;
    const elapsed = Math.max(0, currentMinutes - start);
    const pct = Math.min(100, Math.round((elapsed / duration) * 100));

    if (nowLabelEl) nowLabelEl.textContent = "Happening Now";
    if (nowSubjectEl) nowSubjectEl.textContent = activeClass.subject;
    if (nowTimeEl) nowTimeEl.textContent = activeClass.time;
    if (nowRoomEl) nowRoomEl.textContent = activeClass.room;
    if (nowRoomWrap) nowRoomWrap.style.display = "flex";
    if (progressBarEl) progressBarEl.style.width = `${pct}%`;

    if (nextIndex !== -1) {
      const nextClass = items[nextIndex];
      if (nextLabelEl) nextLabelEl.textContent = "Up Next";
      if (nextSubjectEl) nextSubjectEl.textContent = nextClass.subject;
      if (nextTimeEl) nextTimeEl.textContent = `${nextClass.time} • ${nextClass.room}`;
    } else {
      if (nextLabelEl) nextLabelEl.textContent = "Up Next";
      if (nextSubjectEl) nextSubjectEl.textContent = "End of Day";
      if (nextTimeEl) nextTimeEl.textContent = "No more classes today!";
    }
    return;
  }

  // Case B: Before classes have started today
  const firstClass = items[0];
  const firstRange = parseTimeRange(firstClass.time);
  if (currentMinutes < firstRange.start) {
    if (nowLabelEl) nowLabelEl.textContent = "Morning Preparation";
    if (nextLabelEl) nextLabelEl.textContent = "First Class";
    if (nowSubjectEl) nowSubjectEl.textContent = "Pre-class Study";
    if (nowTimeEl) nowTimeEl.textContent = `Starts at ${firstClass.time.split(/–|-/)[0].trim()}`;
    if (nowRoomWrap) nowRoomWrap.style.display = "none";
    if (liveDotEl) liveDotEl.classList.add("rest");
    if (progressBarEl) progressBarEl.style.width = "0%";

    if (nextSubjectEl) nextSubjectEl.textContent = firstClass.subject;
    if (nextTimeEl) nextTimeEl.textContent = `${firstClass.time} • ${firstClass.room}`;
    return;
  }

  // Case C: Between classes (break/rest period)
  if (nextIndex !== -1) {
    const prevClass = items[nextIndex - 1];
    const nextClass = items[nextIndex];
    const prevRange = parseTimeRange(prevClass.time);
    const nextRange = parseTimeRange(nextClass.time);

    const breakDuration = nextRange.start - prevRange.end;
    const elapsedBreak = currentMinutes - prevRange.end;
    const pct = breakDuration > 0 ? Math.min(100, Math.round((elapsedBreak / breakDuration) * 100)) : 50;

    if (nowLabelEl) nowLabelEl.textContent = "Break Time";
    if (nextLabelEl) nextLabelEl.textContent = "Next Class";
    if (nowSubjectEl) nowSubjectEl.textContent = "Break & Rest";
    if (nowTimeEl) nowTimeEl.textContent = `Until ${nextClass.time.split(/–|-/)[0].trim()}`;
    if (nowRoomWrap) nowRoomWrap.style.display = "none";
    if (liveDotEl) liveDotEl.classList.add("rest");
    if (progressBarEl) progressBarEl.style.width = `${pct}%`;

    if (nextSubjectEl) nextSubjectEl.textContent = nextClass.subject;
    if (nextTimeEl) nextTimeEl.textContent = `${nextClass.time} • ${nextClass.room}`;
    return;
  }

  // Case D: After all classes ended for today
  if (nowLabelEl) nowLabelEl.textContent = "Day Completed";
  if (nextLabelEl) nextLabelEl.textContent = "Tomorrow";
  if (nowSubjectEl) nowSubjectEl.textContent = "End of Day";
  if (nowTimeEl) nowTimeEl.textContent = "All classes done for today!";
  if (nowRoomWrap) nowRoomWrap.style.display = "none";
  if (liveDotEl) liveDotEl.classList.add("rest");
  if (progressBarEl) progressBarEl.style.width = "100%";

  const tomorrowKey = getNextDayKey(todayKey);
  const tomData = TIMETABLE[tomorrowKey];
  if (tomData && tomData.items.length > 0) {
    const tomFirst = tomData.items[0];
    if (nextSubjectEl) nextSubjectEl.textContent = `${tomData.dayName}: ${tomFirst.subject}`;
    if (nextTimeEl) nextTimeEl.textContent = `${tomFirst.time} • ${tomFirst.room}`;
  } else {
    if (nextSubjectEl) nextSubjectEl.textContent = `${tomorrowKey}: Day Off`;
    if (nextTimeEl) nextTimeEl.textContent = "Rest & homework time";
  }
}

// --- Render Home Quick Timeline (Today's Schedule or Tomorrow's Schedule when End of Day) ---
function renderSchedule() {
  const timelineEl = document.getElementById("timeline");
  const scheduleTitleEl = document.getElementById("schedule-title");
  if (!timelineEl) return;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = getDayKey(now);
  const todayData = TIMETABLE[todayKey] || { dayName: now.toLocaleDateString("en-US", { weekday: "long" }), items: [] };
  const todayItems = todayData.items || [];

  // Determine if all classes for today are completed (or if today is a day off)
  let isDayDone = false;
  if (todayItems.length === 0) {
    isDayDone = true;
  } else {
    const lastClass = todayItems[todayItems.length - 1];
    const { end } = parseTimeRange(lastClass.time);
    if (currentMinutes >= end) {
      isDayDone = true;
    }
  }

  // If today's classes have finished (or today is a free day), display tomorrow's schedule!
  const showingTomorrow = isDayDone;
  let targetKey = todayKey;
  let targetData = todayData;

  if (showingTomorrow) {
    targetKey = getNextDayKey(todayKey);
    targetData = TIMETABLE[targetKey] || { dayName: targetKey, items: [] };
  }

  const titleText = showingTomorrow ? "Tomorrow's Schedule" : "Today's Schedule";
  if (scheduleTitleEl) {
    scheduleTitleEl.innerHTML = `<i class="fi fi-rr-calendar-clock" style="font-size: 13px; color: #e07a5f;"></i> <span>${titleText}</span>`;
  }
  const schedExpandTitle = document.getElementById("sched-expand-title");
  if (schedExpandTitle) {
    schedExpandTitle.textContent = titleText;
  }

  const itemsToRender = targetData.items || [];

  if (itemsToRender.length === 0) {
    timelineEl.innerHTML = `
      <li class="tl-item" style="color: #7b7268; padding: 16px 8px; list-style: none; font-size: 13.5px;">
        No classes scheduled for ${showingTomorrow ? "tomorrow" : "today"} (${targetData.dayName || targetKey}).
      </li>`;
    return;
  }

  // Build unified entries (classes and break cutouts)
  const entries = [];
  itemsToRender.forEach((item, idx) => {
    entries.push({
      type: "class",
      item: item,
      classIndex: idx
    });

    if (idx < itemsToRender.length - 1) {
      const nextItem = itemsToRender[idx + 1];
      const currRange = parseTimeRange(item.time);
      const nextRange = parseTimeRange(nextItem.time);
      const breakMinutes = nextRange.start - currRange.end;

      if (breakMinutes > 0) {
        const breakStart = item.time.split(/–|-/)[1].trim();
        const breakEnd = nextItem.time.split(/–|-/)[0].trim();
        entries.push({
          type: "break",
          durationMinutes: breakMinutes,
          durationText: formatBreakDuration(breakMinutes),
          time: `${breakStart} – ${breakEnd}`,
          startMinutes: currRange.end,
          endMinutes: nextRange.start
        });
      }
    }
  });

  timelineEl.innerHTML = entries
    .map((entry, idx) => {
      if (entry.type === "break") {
        const isBreakCurrent = !showingTomorrow && currentMinutes >= entry.startMinutes && currentMinutes < entry.endMinutes;

        return `
          <li class="tl-item tl-item-break${isBreakCurrent ? " current-break" : ""}" style="--item-idx: ${idx};">
            <span class="tl-dot tl-dot-break"></span>
            <span class="tl-text tl-break-cutout">
              <span class="tl-content">
                <span class="tl-break-pill"><i class="fi fi-rr-coffee"></i> ${entry.durationText}</span>
                <span class="tl-break-time">${entry.time}</span>
                <span class="tl-break-label">${isBreakCurrent ? "Break in Progress" : "Recess / Free Time"}</span>
              </span>
            </span>
          </li>`;
      }

      const x = entry.item;
      const { start, end } = parseTimeRange(x.time);
      const isCurrent = !showingTomorrow && currentMinutes >= start && currentMinutes < end;

      const fullText = `${x.time} — ${x.subject} • ${x.room}`;
      return `
        <li class="tl-item${isCurrent ? " current" : ""}" style="--dot:${x.color}; --item-idx: ${idx};">
          <span class="tl-dot"></span>
          <span class="tl-text">
            <span class="tl-content">${fullText}</span>
          </span>
        </li>`;
    })
    .join("");

  checkTimelineMarquees();
}

function checkTimelineMarquees() {
  requestAnimationFrame(() => {
    document.querySelectorAll(".tl-text").forEach((el) => {
      const content = el.querySelector(".tl-content");
      if (!content) return;
      if (el.clientWidth === 0) return; // avoid zeroing when hidden

      // Exact overflow difference between text width and parent container
      const overflow = content.scrollWidth - el.clientWidth;
      if (overflow > 4) {
        el.classList.add("has-overflow");
        // Extra 14px cushion so the entire room name and last character are fully visible
        const targetDist = overflow + 14;
        el.style.setProperty("--marquee-dist", `-${targetDist}px`);

        // Natural smooth reading speed: ~60px per second, min 2s, max 5s
        const duration = Math.min(5, Math.max(2, (targetDist / 55).toFixed(2)));
        el.style.setProperty("--marquee-dur", `${duration}s`);
      } else {
        el.classList.remove("has-overflow");
        el.style.removeProperty("--marquee-dist");
        el.style.removeProperty("--marquee-dur");
      }
    });
  });
}

window.addEventListener("resize", () => {
  checkTimelineMarquees();
  checkDtlMarquees();
});

if (typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(() => {
    checkTimelineMarquees();
    checkDtlMarquees();
  });
  const dash = document.getElementById("dashboard-app");
  const tl = document.getElementById("timeline");
  const dtl = document.getElementById("detailed-timeline");
  if (dash) ro.observe(dash);
  if (tl) ro.observe(tl);
  if (dtl) ro.observe(dtl);
}

// --- Render Detailed Schedule in #view-schedule ---
function renderDetailedSchedule(dayKey = currentSelectedDay) {
  const dayData = TIMETABLE[dayKey] || TIMETABLE["Mon"];
  const detailedEl = document.getElementById("detailed-timeline");
  const subheadingEl = document.getElementById("detailed-sched-subheading");

  const now = new Date();
  const todayKey = getDayKey(now);
  const isActualToday = dayKey === todayKey;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (subheadingEl) {
    const grpName = currentActiveScheduleGroup === "grp2" ? "2ANG-AFF 2" : "2ANG-AFF 1";
    subheadingEl.innerHTML = `${dayData.dayName}'s Schedule (${dayData.dateLabel}) — <span style="font-weight: 500; font-size: 14.5px; color: #786e63;">Groupe: ${grpName}</span>`;
  }

  if (!detailedEl) return;

  if (dayData.items.length === 0) {
    detailedEl.innerHTML = `
      <div class="dtl-empty-card">
        <svg viewBox="0 0 48 48" class="dtl-empty-icon" fill="none" stroke="#a09485" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="24" cy="24" r="20" stroke="#d5cbbb" stroke-width="2.2" class="sm-ring" />
          <path d="M16 28 C20 34, 28 34, 32 28" class="sm-mouth" />
          <circle cx="18" cy="20" r="2.2" fill="#a09485" stroke="none" class="sm-eye sm-eye-left" />
          <circle cx="30" cy="20" r="2.2" fill="#a09485" stroke="none" class="sm-eye sm-eye-right" />
        </svg>
        <p class="dtl-empty-title">No classes scheduled on ${dayData.dayName}</p>
        <p class="dtl-empty-desc">Enjoy your weekend or use this time for study review!</p>
      </div>`;
    return;
  }

  // Build unified timeline entries (classes and dynamic inter-class break cutouts)
  const entries = [];
  dayData.items.forEach((item, idx) => {
    entries.push({
      type: "class",
      item: item,
      classIndex: idx
    });

    if (idx < dayData.items.length - 1) {
      const nextItem = dayData.items[idx + 1];
      const currRange = parseTimeRange(item.time);
      const nextRange = parseTimeRange(nextItem.time);
      const breakMinutes = nextRange.start - currRange.end;

      if (breakMinutes > 0) {
        const breakStart = item.time.split(/–|-/)[1].trim();
        const breakEnd = nextItem.time.split(/–|-/)[0].trim();
        entries.push({
          type: "break",
          durationMinutes: breakMinutes,
          durationText: formatBreakDuration(breakMinutes),
          time: `${breakStart} – ${breakEnd}`,
          startMinutes: currRange.end,
          endMinutes: nextRange.start
        });
      }
    }
  });

  const totalEntries = entries.length;
  detailedEl.innerHTML = entries
    .map((entry, idx) => {
      const isLast = idx === totalEntries - 1;

      if (entry.type === "break") {
        let isBreakActive = false;
        if (isActualToday) {
          isBreakActive = currentMinutes >= entry.startMinutes && currentMinutes < entry.endMinutes;
        }

        return `
          <div class="dtl-row dtl-row-break${isBreakActive ? " dtl-break-active" : ""}" style="--row-idx: ${idx};">
            <div class="dtl-side-connector dtl-break-connector">
              <div class="dtl-node-box dtl-break-node">
                ${getSubjectIcon("break")}
              </div>
              <svg class="svg-branch-line" viewBox="0 0 20 6" fill="none">
                <path d="M 1 2.9 L 5.5 3.1 M 8.5 2.9 L 13.5 3.0 M 16.5 3.1 L 20 2.9" stroke="#786f63" stroke-width="1.8" stroke-linecap="round" />
              </svg>
              ${
                !isLast
                  ? `<svg class="svg-stem-down" viewBox="0 0 8 46" fill="none">
                       <path d="M 4 2.5 L 3.9 8.1 
                                M 4.1 13.1 L 3.8 19.3 
                                M 4.2 24.3 L 4.0 30.9 
                                M 3.9 35.9 L 4.1 42.5" stroke="#786f63" stroke-width="1.8" stroke-linecap="round" />
                     </svg>`
                  : ""
              }
            </div>
            <div class="dtl-card dtl-break-card">
              <div class="dtl-break-info">
                <span class="break-pill-tag">☕ ${entry.durationText}</span>
                <span class="dtl-dash">—</span>
                <span class="dtl-time break-time">${entry.time}</span>
                <span class="dtl-bullet">•</span>
                <span class="break-status-note">${isBreakActive ? "Break in Progress" : "Recess / Free Time"}</span>
              </div>
              <div class="dtl-break-badge-wrap">
                <span class="break-cutout-tag">Empty Slot</span>
              </div>
            </div>
          </div>
        `;
      }

      const item = entry.item;
      let isActive = false;
      if (isActualToday) {
        const { start, end } = parseTimeRange(item.time);
        isActive = currentMinutes >= start && currentMinutes < end;
      }

      const sideConnectorHTML = `
        <div class="dtl-side-connector">
          ${
            isActive
              ? `<div class="dtl-node-box pulse-node-box">
                   <span class="pulse-aura"></span>
                   <span class="pulse-center"></span>
                 </div>`
              : `<div class="dtl-node-box">
                   ${getSubjectIcon(item.icon)}
                 </div>`
          }
          <svg class="svg-branch-line" viewBox="0 0 20 6" fill="none">
            <path d="M 1 2.9 L 5.5 3.1 M 8.5 2.9 L 13.5 3.0 M 16.5 3.1 L 20 2.9" stroke="#4a423a" stroke-width="2" stroke-linecap="round" />
          </svg>
          ${
            !isLast
              ? `<svg class="svg-stem-down" viewBox="0 0 8 46" fill="none">
                   <path d="M 4 2.5 L 3.9 8.1 
                            M 4.1 13.1 L 3.8 19.3 
                            M 4.2 24.3 L 4.0 30.9 
                            M 3.9 35.9 L 4.1 42.5" stroke="#4a423a" stroke-width="2" stroke-linecap="round" />
                 </svg>`
              : ""
          }
        </div>
      `;

      if (isActive) {
        return `
          <div class="dtl-row dtl-row-active" style="--row-idx: ${idx};">
            ${sideConnectorHTML}
            <div class="dtl-card active-card">
              <svg class="doodle-sound-left" viewBox="0 0 24 24" fill="none">
                <path d="M5 21 C 2 13, 8 5, 20 2" stroke="#df8e66" stroke-width="2.2" stroke-linecap="round" />
                <path d="M12 23 C 9 17, 13 10, 22 7" stroke="#df8e66" stroke-width="2.2" stroke-linecap="round" />
              </svg>
              <svg class="doodle-sound-right" viewBox="0 0 24 24" fill="none">
                <path d="M19 21 C 22 13, 16 5, 4 2" stroke="#df8e66" stroke-width="2.2" stroke-linecap="round" />
                <path d="M12 23 C 15 17, 11 10, 2 7" stroke="#df8e66" stroke-width="2.2" stroke-linecap="round" />
              </svg>

              <div class="dtl-active-inner">
                <div class="dtl-active-top">
                  <div class="dtl-info-wrap">
                    <div class="dtl-main-info dtl-slide-content">
                      <span class="dtl-subject">${item.subject}</span>
                    </div>
                  </div>
                </div>
                <div class="dtl-active-meta-row">
                  <span class="active-now-tag">Active Now</span>
                  <span class="active-meta-room">${item.room}</span>
                  <span class="meta-pipe">|</span>
                  <span class="active-timespan">${item.time}</span>
                </div>
              </div>
              <div class="dtl-active-right-art">
                <svg viewBox="0 0 54 40" class="sched-open-book-svg" fill="none">
                  <path d="M27 34 C19 32 9 32 2 34 L2 10 C9 8 19 8 27 10 C35 8 45 8 52 10 L52 34 C45 32 35 32 27 34 Z" fill="#9cb7cb" stroke="#25211e" stroke-width="1.8" stroke-linejoin="round"/>
                  <path d="M27 31 C19 29 10 29 4 31 L4 8 C10 6 19 6 27 8 Z" fill="#ffffff" stroke="#25211e" stroke-width="1.6" stroke-linejoin="round"/>
                  <path d="M27 31 C35 29 44 29 50 31 L50 8 C44 6 35 6 27 8 Z" fill="#ffffff" stroke="#25211e" stroke-width="1.6" stroke-linejoin="round"/>
                  <line x1="27" y1="8" x2="27" y2="31" stroke="#25211e" stroke-width="1.8" stroke-linecap="round"/>
                  <rect x="8" y="11" width="7" height="6" rx="1" fill="#e8cfbf" stroke="#25211e" stroke-width="1" />
                  <line x1="18" y1="13" x2="23" y2="13" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="8" y1="21" x2="23" y2="21" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="8" y1="25" x2="20" y2="25" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="31" y1="13" x2="46" y2="13" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="31" y1="17" x2="46" y2="17" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="31" y1="21" x2="46" y2="21" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                  <line x1="31" y1="25" x2="43" y2="25" stroke="#25211e" stroke-width="1.2" stroke-linecap="round"/>
                </svg>
                <span class="active-prof-name" dir="rtl">${item.prof}</span>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="dtl-row" style="--row-idx: ${idx};">
          ${sideConnectorHTML}
          <div class="dtl-card standard-card">
            <div class="dtl-info-wrap">
              <div class="dtl-main-info dtl-slide-content">
                <span class="dtl-time">${item.time}</span>
                <span class="dtl-dash">—</span>
                <span class="dtl-subject">${item.subject}</span>
                <span class="dtl-bullet">•</span>
                <span class="dtl-room">${item.room}</span>
              </div>
            </div>
            <div class="dtl-prof-info">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="#2b2623" stroke-width="1.6" stroke-linecap="round">
                <circle cx="10" cy="6" r="3.2" fill="#ffd8c2" stroke="#2b2623"/>
                <path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6" />
              </svg>
              <span class="dtl-prof-name" dir="rtl">${item.prof}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  checkDtlMarquees();
}

function checkDtlMarquees() {
  requestAnimationFrame(() => {
    document.querySelectorAll(".dtl-info-wrap").forEach((wrap) => {
      const content = wrap.querySelector(".dtl-slide-content");
      if (!content) return;
      if (wrap.clientWidth === 0) return;

      const overflow = content.scrollWidth - wrap.clientWidth;
      if (overflow > 2) {
        wrap.classList.add("has-overflow");
        const targetDist = overflow;
        wrap.style.setProperty("--slide-dist", `-${targetDist}px`);
        const duration = Math.min(5, Math.max(1.8, (targetDist / 45).toFixed(2)));
        wrap.style.setProperty("--slide-dur", `${duration}s`);
      } else {
        wrap.classList.remove("has-overflow");
        wrap.style.removeProperty("--slide-dist");
        wrap.style.removeProperty("--slide-dur");
      }
    });
  });
}

// --- Today's date in header ---
function renderDate() {
  const now = new Date();
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const month = now.toLocaleDateString("en-US", { month: "short" });
  const dateEl = document.getElementById("today-date");
  if (dateEl) {
    dateEl.textContent = `${weekday}, ${month} ${now.getDate()}, ${now.getFullYear()}`;
  }
}

// --- Sidebar navigation & View switching ---
function switchView(page) {
  const performSwitch = () => {
    const viewHome = document.getElementById("view-home");
    const viewSchedule = document.getElementById("view-schedule");
    const viewSubjects = document.getElementById("view-subjects");
    const viewHomeworks = document.getElementById("view-homeworks");
    const viewProfile = document.getElementById("view-profile");
    const viewChat = document.getElementById("view-chat");
    const viewApprovals = document.getElementById("view-approvals");
    const hwNote = document.getElementById("sticky-homework-note");
    const subjectsSide = document.getElementById("subjects-side-wrap");
    const homeworksSide = document.getElementById("homeworks-side-wrap");
    const mainEl = document.querySelector(".main");

    // Hide all view panels first
    if (viewHome) viewHome.classList.add("view-hidden");
    if (viewSchedule) viewSchedule.classList.add("view-hidden");
    if (viewSubjects) viewSubjects.classList.add("view-hidden");
    if (viewHomeworks) viewHomeworks.classList.add("view-hidden");
    if (viewProfile) viewProfile.classList.add("view-hidden");
    if (viewChat) viewChat.classList.add("view-hidden");
    if (viewApprovals) viewApprovals.classList.add("view-hidden");

    if (mainEl) {
      mainEl.setAttribute("data-current-page", page || "home");
    }

    // Keep URL query param synced with active view so refreshing stays on the current page
    // (fixes staying stuck on ?view=subjects after navigating back to Home)
    try {
      const normalizedPage = (page === "schedule" || !page) ? "home" : page;
      const url = new URL(window.location.href);
      const currentParam = url.searchParams.get("view") || url.searchParams.get("targetView");
      if (normalizedPage === "home") {
        if (url.searchParams.has("view") || url.searchParams.has("targetView")) {
          url.searchParams.delete("view");
          url.searchParams.delete("targetView");
          window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        }
      } else if (currentParam !== normalizedPage) {
        url.searchParams.delete("targetView");
        url.searchParams.set("view", normalizedPage);
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
    } catch (e) {}

    // Toggle Subjects icon between regular outline and solid filled
    const subjIcon = document.querySelector("#nav-subjects i");
    if (subjIcon) {
      if (page === "subjects") {
        subjIcon.classList.remove("fi-rr-books");
        subjIcon.classList.add("fi-sr-books");
      } else {
        subjIcon.classList.remove("fi-sr-books");
        subjIcon.classList.add("fi-rr-books");
      }
    }

    // Toggle Chat icon between regular outline and solid filled
    const chatIcon = document.getElementById("nav-chat-icon");
    if (chatIcon) {
      if (page === "chat") {
        chatIcon.classList.remove("fi-rr-comment-alt-dots");
        chatIcon.classList.add("fi-sr-comment-alt-dots");
      } else {
        chatIcon.classList.remove("fi-sr-comment-alt-dots");
        chatIcon.classList.add("fi-rr-comment-alt-dots");
      }
    }

    if (page === "schedule") {
      page = "home";
    }

    if (page === "subjects") {
      if (viewSubjects) viewSubjects.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      // In subjects view: show notes.png paperclip note & hide homework pin note
      if (hwNote) hwNote.classList.add("view-hidden");
      if (subjectsSide) subjectsSide.classList.remove("view-hidden");
      if (homeworksSide) homeworksSide.classList.add("view-hidden");
      if (!quickNotesUnsubscribe && (pendingQuickNotesUser || currentUser)) {
        bindQuickNotesListener(pendingQuickNotesUser || currentUser);
      }
      renderSubjectsView();
    } else if (page === "homeworks") {
      if (viewHomeworks) viewHomeworks.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      if (hwNote) hwNote.classList.add("view-hidden");
      if (subjectsSide) subjectsSide.classList.add("view-hidden");
      if (homeworksSide) homeworksSide.classList.remove("view-hidden");
      renderHomeworksView();
    } else if (page === "profile") {
      if (typeof renderOwnProfileInsights === "function") {
        renderOwnProfileInsights();
      }
      const viewProfile = document.getElementById("view-profile");
      if (viewProfile) viewProfile.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      if (hwNote) hwNote.classList.add("view-hidden");
      if (subjectsSide) subjectsSide.classList.add("view-hidden");
      if (homeworksSide) homeworksSide.classList.add("view-hidden");
      renderProfileView();
    } else if (page === "approvals") {
      if (viewApprovals) viewApprovals.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      if (hwNote) hwNote.classList.add("view-hidden");
      if (subjectsSide) subjectsSide.classList.add("view-hidden");
      if (homeworksSide) homeworksSide.classList.add("view-hidden");
      renderTeacherApprovalsView();
    } else if (page === "chat") {
      if (viewChat) viewChat.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      // Completely hide homework note, search bar, and side cards in Chat view
      if (hwNote) hwNote.classList.add("view-hidden");
      if (subjectsSide) subjectsSide.classList.add("view-hidden");
      if (homeworksSide) homeworksSide.classList.add("view-hidden");
      if (typeof onChatViewOpened === "function") {
        onChatViewOpened();
      }
    } else {
      // Default Home view: homework note stays as is
      if (viewHome) viewHome.classList.remove("view-hidden");
      if (mainEl) mainEl.classList.remove("on-schedule-view");
      if (hwNote) hwNote.classList.remove("view-hidden");
      if (subjectsSide) subjectsSide.classList.add("view-hidden");
      if (homeworksSide) homeworksSide.classList.add("view-hidden");
      renderHomeOverview();
    }

    // Keep top navbar consistent across all views: always show profile avatar & Quill-Q logo,
    // and show a quick "Home" back pill on sub-pages
    const mobileBackBtn = document.getElementById("mobile-nav-back-btn");
    const mobileAvatarBtn = document.getElementById("mobile-top-avatar-btn");
    const mobileTitle = document.getElementById("mobile-bar-title");

    if (mobileAvatarBtn) mobileAvatarBtn.classList.remove("view-hidden");
    if (mobileBackBtn) {
      mobileBackBtn.classList.toggle("view-hidden", !page || page === "home");
    }
    if (mobileTitle) {
      mobileTitle.textContent = "Quill-Q";
      mobileTitle.style.fontFamily = "'Patrick Hand', cursive";
      mobileTitle.style.fontSize = "26px";
      mobileTitle.style.fontWeight = "700";
      mobileTitle.style.letterSpacing = "normal";
    }

    // Re-apply any active search filter to freshly displayed view
    if (typeof reapplySearchFilter === "function") {
      reapplySearchFilter();
    }
  };

  if (document.startViewTransition) {
    document.startViewTransition(() => performSwitch());
  } else {
    performSwitch();
  }
}

function initSubjectFilters() {
  const filterBtns = document.querySelectorAll(".subj-filter-pill");
  if (!filterBtns.length) return;
  const cards = document.querySelectorAll(".bento-subject-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter || "all";

      cards.forEach((card, idx) => {
        const cat = card.dataset.category || "core";
        if (filter === "all" || cat === filter) {
          card.style.display = "flex";
          card.style.animation = `dtl-stagger-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.05}s forwards`;
        } else {
          card.style.display = "none";
        }
      });
    });
  });
}

function initNav() {
  const sidebar = document.querySelector(".sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");

  const closeMobileSidebar = () => {
    if (sidebar) sidebar.classList.remove("mobile-open");
    if (sidebarBackdrop) sidebarBackdrop.classList.remove("active");
  };

  const toggleMobileSidebar = () => {
    if (sidebar) sidebar.classList.toggle("mobile-open");
    if (sidebarBackdrop) sidebarBackdrop.classList.toggle("active");
  };

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMobileSidebar();
    });
  }

  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", () => {
      closeMobileSidebar();
    });
  }

  const items = document.querySelectorAll(".nav-item");
  items.forEach((item) =>
    item.addEventListener("click", (e) => {
      e.preventDefault();
      items.forEach((i) => i.classList.remove("active"));
      item.classList.add("active");
      const page = item.dataset.page || "home";
      switchView(page);
      closeMobileSidebar();
    })
  );

  // Weekly day card click interaction (Schedule view only - never alters Home schedule)
  const dayCards = document.querySelectorAll(".week-paper-card");
  dayCards.forEach((card) => {
    card.addEventListener("click", () => {
      dayCards.forEach((c) => c.classList.remove("active-day"));
      card.classList.add("active-day");
      currentSelectedDay = card.dataset.day || "Mon";
      renderDetailedSchedule(currentSelectedDay);
      if (typeof reapplySearchFilter === "function") {
        reapplySearchFilter();
      }
    });
  });

  // Clicking Home workspace quick cards or "View all" links navigates cleanly
  document.querySelectorAll("[data-nav-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetPage = btn.getAttribute("data-nav-page");
      if (!targetPage) return;
      items.forEach((i) => i.classList.toggle("active", i.dataset.page === targetPage));
      switchView(targetPage);
      closeMobileSidebar();
    });
  });

  // Clicking pinned homework note on home view navigates to Homeworks view
  const hwHeader = document.querySelector("#sticky-homework-note .sticky-header");
  if (hwHeader) {
    hwHeader.style.cursor = "pointer";
    hwHeader.addEventListener("click", () => {
      items.forEach((i) => i.classList.remove("active"));
      const navHw = document.getElementById("nav-homeworks");
      if (navHw) navHw.classList.add("active");
      switchView("homeworks");
      closeMobileSidebar();
    });
  }

  // Clicking sidebar user card (avatar or name) navigates to Profile & Admin view
  const sidebarUserCard = document.getElementById("sidebar-user-card");
  if (sidebarUserCard) {
    sidebarUserCard.addEventListener("click", (e) => {
      // Don't trigger if logout button was clicked
      if (e.target.closest("#btn-sidebar-logout")) return;
      items.forEach((i) => i.classList.remove("active"));
      const navProf = document.getElementById("nav-profile");
      if (navProf) navProf.classList.add("active");
      switchView("profile");
      closeMobileSidebar();
    });
  }

  // Dynamic slide-out on scroll down, slide-in on scroll up for mobile top bar
  const mobileTopBar = document.getElementById("mobile-top-bar");
  if (mobileTopBar) {
    let lastScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    let ticking = false;

    const onScroll = () => {
      if (window.innerWidth > 900) {
        mobileTopBar.classList.remove("nav-hidden");
        ticking = false;
        return;
      }

      const currentScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      const omniModal = document.getElementById("omni-search-modal");
      const isSearchOpen = omniModal && !omniModal.classList.contains("view-hidden");
      const isSidebarOpen = sidebar && sidebar.classList.contains("mobile-open");

      if (isSearchOpen || isSidebarOpen) {
        mobileTopBar.classList.remove("nav-hidden");
        lastScrollY = currentScrollY;
        ticking = false;
        return;
      }

      const diff = currentScrollY - lastScrollY;
      if (diff > 8 && currentScrollY > 60) {
        mobileTopBar.classList.add("nav-hidden");
      } else if (diff < -8 || currentScrollY <= 15) {
        mobileTopBar.classList.remove("nav-hidden");
      }

      lastScrollY = Math.max(0, currentScrollY);
      ticking = false;
    };

    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
  }

  // Global Dark/Light Theme Sync & Navbar Toggle (shared with subject.html & editor.html)
  (function initGlobalThemeToggle() {
    const STORAGE_KEY = "quill_doc_reading_theme";
    const mql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const toggleBtn = document.getElementById("btn-global-theme-toggle");
    const themeIcon = document.getElementById("global-theme-icon");

    const applyGlobalTheme = () => {
      let pref = "auto";
      try { pref = localStorage.getItem(STORAGE_KEY) || "auto"; } catch (e) {}
      let theme = pref;
      if (pref === "auto") {
        const osDark = mql ? mql.matches : false;
        theme = osDark ? "dark" : "light";
      }
      document.documentElement.setAttribute("data-doc-theme", theme);
      if (document.body) document.body.setAttribute("data-doc-theme", theme);
      if (themeIcon) {
        themeIcon.className = theme === "dark" ? "fi fi-rr-sun" : "fi fi-rr-moon";
      }
    };

    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = "true";
      toggleBtn.addEventListener("click", () => {
        const isDark = document.body.getAttribute("data-doc-theme") === "dark";
        const next = isDark ? "light" : "dark";
        try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
        applyGlobalTheme();
      });
    }

    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) applyGlobalTheme();
    });
    if (mql && typeof mql.addEventListener === "function") {
      mql.addEventListener("change", applyGlobalTheme);
    }
    applyGlobalTheme();
  })();
}

// --- Mobile-First Home Quick Navigation Hub & Expandable Schedule Controller ---
function initMobileHomeHub() {
  // 1. Mobile Home Quick Navigation Cards
  const hubCards = document.querySelectorAll(".mobile-nav-hub-card");
  hubCards.forEach((card) => {
    card.addEventListener("click", () => {
      const page = card.getAttribute("data-target-page");
      if (page) {
        // Sync active nav item in sidebar
        const navItems = document.querySelectorAll(".nav-item");
        navItems.forEach((i) => {
          if (i.dataset.page === page) {
            i.classList.add("active");
          } else {
            i.classList.remove("active");
          }
        });
        switchView(page);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  // 2. Expand/Collapse Today's Schedule on Mobile
  const toggleBar = document.getElementById("btn-toggle-today-schedule");
  const toggleIcon = document.getElementById("btn-toggle-today-schedule-icon");
  const schedSection = document.getElementById("home-schedule-section");
  const schedActionText = document.getElementById("sched-expand-action");
  const schedDot = document.getElementById("sched-expand-dot");

  const toggleTodayScheduleMobile = (e) => {
    if (e) e.preventDefault();
    if (!schedSection) return;

    const isExpanded = schedSection.classList.toggle("mobile-expanded");
    if (toggleBar) {
      toggleBar.classList.toggle("is-expanded", isExpanded);
      toggleBar.setAttribute("aria-expanded", String(isExpanded));
    }
    if (toggleIcon) {
      toggleIcon.classList.toggle("is-active", isExpanded);
      toggleIcon.setAttribute("aria-expanded", String(isExpanded));
    }
    if (schedActionText) {
      schedActionText.textContent = isExpanded ? "Collapse" : "Expand";
    }
    if (schedDot) {
      schedDot.style.background = isExpanded ? "#2fb35a" : "#e07a5f";
    }
  };

  if (toggleBar) {
    toggleBar.addEventListener("click", toggleTodayScheduleMobile);
  }
  if (toggleIcon) {
    toggleIcon.addEventListener("click", toggleTodayScheduleMobile);
  }

  // 3. Mobile Back to Home Navigation Button
  const mobileBackBtn = document.getElementById("mobile-nav-back-btn");
  if (mobileBackBtn) {
    mobileBackBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const navItems = document.querySelectorAll(".nav-item");
      navItems.forEach((i) => {
        if (i.dataset.page === "home") i.classList.add("active");
        else i.classList.remove("active");
      });
      switchView("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // 4. Mobile Brand Click -> Navigate to Home
  const brandBtn = document.getElementById("mobile-bar-brand");
  if (brandBtn) {
    brandBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const navItems = document.querySelectorAll(".nav-item");
      navItems.forEach((i) => {
        if (i.dataset.page === "home") i.classList.add("active");
        else i.classList.remove("active");
      });
      switchView("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // 5. Mobile Top Avatar -> Quick Profile Access
  const avatarBtn = document.getElementById("mobile-top-avatar-btn");
  if (avatarBtn) {
    avatarBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const navItems = document.querySelectorAll(".nav-item");
      navItems.forEach((i) => {
        if (i.dataset.page === "profile") i.classList.add("active");
        else i.classList.remove("active");
      });
      switchView("profile");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
}

// --- Homework & Reminders Manager (Server-Synced via Firestore, Auth-Protected, No Hardcoded Tasks) ---
const HW_KEY = "quill-q-homework-reminders-v8";
const DEFAULT_TASKS = [];

let currentTasks = [];
let tasksUnsubscribe = null;

function isTaskDueReached(task) {
  if (!task || !task.due) return false;

  // 1. If ISO date string YYYY-MM-DD
  const m = String(task.due).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const endOfDay = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), 23, 59, 59, 999);
    return Date.now() > endOfDay.getTime();
  }

  // 2. If parseable by Date()
  const d = new Date(task.due);
  if (!isNaN(d.getTime())) {
    if (d.getHours() === 0 && d.getMinutes() === 0) {
      d.setHours(23, 59, 59, 999);
    }
    return Date.now() > d.getTime();
  }

  // 3. If text format like "Due Mon, Oct 26"
  const cleaned = String(task.due).replace(/^due\s*/i, "").trim();
  const withYear = new Date(`${cleaned}, ${new Date().getFullYear()}`);
  if (!isNaN(withYear.getTime())) {
    withYear.setHours(23, 59, 59, 999);
    return Date.now() > withYear.getTime();
  }

  return false;
}

function isMyTask(task) {
  if (!task) return false;
  const myUid = currentUser ? currentUser.uid : (currentProfile ? currentProfile.uid : null);
  return !!(myUid && task.userId && task.userId === myUid);
}

function isTaskCompletedByMe(task) {
  if (!task) return false;
  const myUid = currentUser ? currentUser.uid : (currentProfile ? currentProfile.uid : null);
  if (myUid && task.completedBy && typeof task.completedBy[myUid] !== "undefined") {
    return !!task.completedBy[myUid];
  }
  return !!task.completed;
}

function getStoredTasks() {
  return currentTasks.filter((t) => !isTaskDueReached(t));
}

let isFirstHomeworkSnapshot = true;
const locallyCreatedTaskIds = new Set();

let sharedAudioCtx = null;

function getSharedAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

// Unlock audio on first user touch/click (essential for iOS Safari and mobile Chrome)
function unlockAudioOnMobile() {
  const unlock = () => {
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().then(() => {
        document.removeEventListener("touchstart", unlock);
        document.removeEventListener("touchend", unlock);
        document.removeEventListener("click", unlock);
      }).catch(() => {});
    } else if (ctx && ctx.state === "running") {
      document.removeEventListener("touchstart", unlock);
      document.removeEventListener("touchend", unlock);
      document.removeEventListener("click", unlock);
    }
  };
  document.addEventListener("touchstart", unlock, { passive: true });
  document.addEventListener("touchend", unlock, { passive: true });
  document.addEventListener("click", unlock, { passive: true });
}

function playNotificationChime() {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    
    // Harmonic note 1 (D5 -> A5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.55);

    // Harmonic note 2 (A5 -> D6)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(880, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.22);
    gain2.gain.setValueAtTime(0.08, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.7);
  } catch (e) {
    // Autoplay restrictions or audio unsupported
  }
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || 
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalonePWA() {
  return window.navigator.standalone === true || 
    window.matchMedia('(display-mode: standalone)').matches;
}

function showInAppToast(data) {
  const container = document.getElementById("inapp-toast-container");
  if (!container || !data) return;

  // Check if caller passed a homework/reminder task or a general notification object
  const nonTaskTypes = new Set(["chat", "info", "error", "warning", "doc", "exercise", "approval"]);
  const isTask = !nonTaskTypes.has(data.type) && !!(data.desc || data.due || data.subject);
  let typeClass = "toast-info";
  let badgeText = "Notification";
  let iconHtml = '<i class="fi fi-rr-bell"></i>';
  let title = data.title || "Notification";
  let desc = data.message || data.desc || "";
  let metaHtml = "";
  let isNavigatableToHw = false;

  if (isTask) {
    const isReminder = data.type === "reminder";
    typeClass = isReminder ? "toast-rem" : "toast-hw";
    badgeText = isReminder ? "Reminder" : (data.subject || "Homework");
    iconHtml = `<i class="fi ${isReminder ? "fi-rr-bookmark" : "fi-rr-book-alt"}"></i>`;
    const author = data.userName || "Classmate";
    const isMine = isMyTask(data);
    title = isReminder 
      ? (isMine ? "📌 Reminder Added" : "📌 New Reminder")
      : (isMine ? `📚 Homework Added: ${escapeHtml(data.subject || "General")}` : `📚 New Homework: ${escapeHtml(data.subject || "General")}`);
    desc = data.desc || "";
    metaHtml = `<div class="inapp-toast-meta">By ${escapeHtml(author)}${isMine ? ' (You)' : ''} • Due ${escapeHtml(formatDueDisplay(data.due))}</div>`;
    isNavigatableToHw = true;
  } else {
    // Custom alert/toast (e.g. Chat, Connection, Error, Warning)
    const toastType = data.type || "info";
    if (toastType === "error") {
      typeClass = "toast-error";
      badgeText = "Error";
      iconHtml = '<i class="fi fi-rr-cross-circle"></i>';
    } else if (toastType === "warning") {
      typeClass = "toast-warning";
      badgeText = "Notice";
      iconHtml = '<i class="fi fi-rr-info"></i>';
    } else if (toastType === "chat") {
      typeClass = "toast-chat";
      badgeText = "Class Chat";
      iconHtml = '<i class="fi fi-rr-comment-alt-dots"></i>';
    } else if (toastType === "exercise") {
      typeClass = "toast-exercise";
      badgeText = data.badge || "Exercise";
      iconHtml = '<i class="fi fi-rr-edit"></i>';
    } else if (toastType === "approval") {
      typeClass = "toast-warning";
      badgeText = data.badge || "Approval Request";
      iconHtml = '<i class="fi fi-rr-user-add"></i>';
    } else if (toastType === "doc") {
      typeClass = "toast-doc";
      badgeText = data.badge || "Document";
      iconHtml = '<i class="fi fi-rr-document"></i>';
    } else {
      typeClass = "toast-info";
      badgeText = data.badge || "Notice";
      iconHtml = data.icon || '<i class="fi fi-rr-comment-alt-dots"></i>';
    }
    if (data.meta) {
      metaHtml = `<div class="inapp-toast-meta">${escapeHtml(data.meta)}</div>`;
    }
  }

  const toast = document.createElement("div");
  toast.className = `inapp-toast ${typeClass}`;
  toast.setAttribute("role", "alert");
  toast.innerHTML = `
    <div class="inapp-toast-icon-wrap">
      ${iconHtml}
    </div>
    <div class="inapp-toast-body">
      <div class="inapp-toast-header">
        <span class="inapp-toast-badge">${escapeHtml(badgeText)}</span>
      </div>
      <div class="inapp-toast-title">${title}</div>
      ${desc ? `<div class="inapp-toast-desc">${escapeHtml(desc)}</div>` : ''}
      ${metaHtml}
    </div>
    <button type="button" class="inapp-toast-close" aria-label="Dismiss">&times;</button>
  `;

  // Clicking toast opens appropriate section
  toast.addEventListener("click", (e) => {
    if (e.target.closest(".inapp-toast-close")) return;
    if (isNavigatableToHw) {
      const items = document.querySelectorAll(".nav-item");
      items.forEach((i) => i.classList.remove("active"));
      const navHw = document.getElementById("nav-homeworks");
      if (navHw) navHw.classList.add("active");
      switchView("homeworks");
    } else if (data.type === "chat") {
      const items = document.querySelectorAll(".nav-item");
      items.forEach((i) => i.classList.remove("active"));
      const navChat = document.getElementById("nav-chat");
      if (navChat) navChat.classList.add("active");
      switchView("chat");
    } else if (data.type === "approval" || data.targetView === "approvals") {
      const items = document.querySelectorAll(".nav-item");
      items.forEach((i) => i.classList.remove("active"));
      const navApprovals = document.getElementById("nav-approvals");
      if (navApprovals) navApprovals.classList.add("active");
      switchView("approvals");
    } else if (data.type === "doc" || data.type === "exercise") {
      if (data.url) {
        window.location.href = data.url;
      } else if (data.subjectId) {
        const clsParam = data.classId ? `&class=${encodeURIComponent(data.classId)}` : "";
        window.location.href = `subject.html?id=${encodeURIComponent(data.subjectId)}${clsParam}`;
      }
    }
    closeToast();
  });

  const closeBtn = toast.querySelector(".inapp-toast-close");
  const closeToast = () => {
    toast.classList.add("is-leaving");
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 240);
  };

  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeToast();
    });
  }

  // Auto-dismiss after 6.5s
  setTimeout(closeToast, 6500);

  container.appendChild(toast);
}

// Register Service Worker for mobile device notifications (Android & iOS PWA)
async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register("./firebase-messaging-sw.js", { updateViaCache: "none" });
    console.log("Quill-Q Service Worker registered:", reg.scope);
    if (typeof reg.update === "function") {
      reg.update().catch(() => {});
    }

    // Automatically refresh standalone PWAs once when a newer Service Worker takes over
    if (!window.__quillSwControllerBound) {
      window.__quillSwControllerBound = true;
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloadingForSw = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || reloadingForSw) return;
        reloadingForSw = true;
        window.location.reload();
      });
    }

    // Listen for navigation messages sent when user taps on mobile notification
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data && event.data.type === "NAVIGATE_VIEW") {
        const view = event.data.view;
        if (view) {
          const navItem = document.getElementById(`nav-${view}`);
          if (navItem) {
            document.querySelectorAll(".nav-item").forEach((i) => i.classList.remove("active"));
            navItem.classList.add("active");
          }
          switchView(view);
        }
      }
    });
  } catch (err) {
    console.warn("Service Worker registration failed:", err);
  }
}

// Universal notification dispatcher (supports mobile Service Worker + desktop Notification fallback)
async function sendSystemNotification(title, options = {}, onClick = null) {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const defaultOptions = {
    icon: "assets/icon-192.png",
    badge: "assets/favicon-32x32-light.png",
    ...options
  };

  // 1. Try Service Worker showNotification first (Required for Android & iOS PWA)
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, defaultOptions);
        return;
      }
    } catch (swErr) {
      console.warn("ServiceWorker showNotification failed, trying fallback:", swErr);
    }
  }

  // 2. Desktop fallback: new Notification() constructor
  try {
    const notif = new Notification(title, defaultOptions);
    if (onClick && typeof onClick === "function") {
      notif.onclick = (e) => {
        window.focus();
        onClick(e);
        try { notif.close(); } catch (err) {}
      };
    }
  } catch (notifErr) {
    console.warn("Direct Notification constructor failed:", notifErr);
  }
}

// Deduplicates notifications across Firestore listeners and foreground FCM onMessage
const _recentNotifKeys = new Map();
function markNotificationSeen(key, windowMs = 8000) {
  if (!key) return false;
  const now = Date.now();
  // Prune stale entries lazily
  if (_recentNotifKeys.size > 80) {
    for (const [k, ts] of _recentNotifKeys.entries()) {
      if (now - ts > 15000) _recentNotifKeys.delete(k);
    }
  }
  const prev = _recentNotifKeys.get(key);
  if (prev && now - prev < windowMs) return true;
  _recentNotifKeys.set(key, now);
  return false;
}

function showBrowserNotification(task) {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  // Don't pop an OS/browser banner when the user is already inside the active web app
  if (!document.hidden) return;

  try {
    const isReminder = task.type === "reminder";
    const isMine = isMyTask(task);
    const title = isReminder 
      ? (isMine ? "📌 Reminder Added" : "📌 New Study Reminder")
      : (isMine ? `📚 Homework Added: ${task.subject || "General"}` : `📚 New Homework: ${task.subject || "General"}`);
    const author = task.userName || "Classmate";
    const body = `"${task.desc}"\nBy ${author}${isMine ? ' (You)' : ''} • Due ${formatDueDisplay(task.due)}`;

    sendSystemNotification(title, {
      body: body,
      icon: "assets/icon-192.png",
      badge: "assets/favicon-32x32-light.png",
      tag: "quill-task-" + (task.id || Date.now()),
      data: {
        url: "./index.html",
        targetView: "homeworks"
      }
    }, () => {
      const items = document.querySelectorAll(".nav-item");
      items.forEach((i) => i.classList.remove("active"));
      const navHw = document.getElementById("nav-homeworks");
      if (navHw) navHw.classList.add("active");
      switchView("homeworks");
    });
  } catch (e) {
    console.warn("Browser notification dispatch failed:", e);
  }
}

function triggerNewTaskNotification(task) {
  const dedupeKey = task && task.id ? `quill-task-${task.id}` : "";
  if (dedupeKey && markNotificationSeen(dedupeKey, 10000)) return;
  if (task && task.desc) markNotificationSeen(`body:${task.desc.trim().toLowerCase()}`, 4000);
  playNotificationChime();
  showInAppToast(task);
  showBrowserNotification(task);
}

function updateNotificationUIState() {
  const section = document.getElementById("home-notif-section");
  const btn = document.getElementById("btn-enable-notifs");
  const text = document.getElementById("btn-enable-notifs-text");

  if (!section) return;

  // If notifications are not supported by the browser: hide grid
  if (!("Notification" in window)) {
    if (isIOSDevice() && !isStandalonePWA()) {
      // Keep visible so iOS user can see setup guide
      section.style.display = "";
    } else {
      section.style.display = "none";
    }
    return;
  }

  // If permission is already granted (ACTIVE): cleanly remove/hide notification grid!
  if (Notification.permission === "granted") {
    section.style.display = "none";
    return;
  }

  // If NOT active (default) or BLOCKED (denied): show the grid again so user can activate or unblock
  section.style.display = "";
  if (text) {
    if (Notification.permission === "denied") {
      text.textContent = "Unblock in Settings";
    } else {
      text.textContent = "Enable Notifications";
    }
  }
}

function openIosPwaModal() {
  const modal = document.getElementById("ios-pwa-modal");
  if (modal) modal.classList.remove("view-hidden");
}

function closeIosPwaModal() {
  const modal = document.getElementById("ios-pwa-modal");
  if (modal) modal.classList.add("view-hidden");
}

// Helper to request notification permission supporting both Promises and older callback syntax
async function askNotificationPermission() {
  if (!("Notification" in window)) return "unsupported";
  try {
    const p = Notification.requestPermission();
    if (p && typeof p.then === "function") {
      return await p;
    }
  } catch (e) {}
  return new Promise((resolve) => {
    try {
      Notification.requestPermission((res) => resolve(res));
    } catch (e) {
      resolve(Notification.permission || "default");
    }
  });
}

async function requestNotificationAccess() {
  // If user is on an iOS device (iPhone/iPad) and NOT running in standalone PWA mode
  if (isIOSDevice() && !isStandalonePWA()) {
    openIosPwaModal();
    return;
  }

  if (!("Notification" in window)) {
    if (isIOSDevice()) {
      openIosPwaModal();
    } else {
      await showCustomAlert("This browser does not support web notifications.", "Notice", '<i class="fi fi-rr-info"></i>');
    }
    return;
  }

  if (Notification.permission === "denied") {
    await showCustomAlert(
      "Notifications are blocked in your browser settings. Please click the tune/padlock icon in your address bar to allow notifications for Quill-Q.",
      "Permission Needed",
      '<i class="fi fi-rr-settings"></i>'
    );
    return;
  }

  try {
    const permission = await askNotificationPermission();
    updateNotificationUIState();
    if (permission === "granted") {
      playNotificationChime();
      await sendSystemNotification("🔔 Live Notifications Enabled!", {
        body: "Quill-Q is ready. You will receive live homework and chat alerts on this device.",
        tag: "quill-welcome"
      });

      // Register device FCM push token into Firestore subscribers list
      await registerDeviceFCMToken();

      await showCustomAlert("Notifications enabled successfully on this device!", "All Set", '<i class="fi fi-rr-bell-ring"></i>');
    }
  } catch (err) {
    console.warn("Notification request permission failed:", err);
  }
}

// Universal background push notification dispatcher
async function broadcastPushNotification({ title, body, url, targetView, tag, targetGroup, targetRole }) {
  const endpoint = (typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
    ? firebaseConfig.pushEndpoint
    : "https://quill-push-dispatcher.dodchadam.workers.dev";

  if (!endpoint) return;

  try {
    const user = currentUser || (typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser);
    const profile = currentProfile;
    const defaultGroup = targetGroup || (profile ? getUserGroup(profile) : "grp1");
    const isApproval = (targetView === "approvals");
    const isClassWide = isApproval || targetView === "chat" || targetGroup === "all" || targetGroup === null;

    // Resolve full absolute URL with subpath so GitHub Pages never 404s
    let resolvedUrl = url || "./index.html";
    if (typeof window !== "undefined" && window.location) {
      try {
        const base = window.location.href.split("?")[0].split("#")[0];
        const parsed = new URL(resolvedUrl, base);
        if (targetView && targetView !== "home" && !parsed.searchParams.has("view") && !parsed.pathname.includes(".html#")) {
          parsed.searchParams.set("view", targetView);
        }
        resolvedUrl = parsed.href;
      } catch (e) {
        resolvedUrl = window.location.href;
      }
    }

    const payload = {
      title: title || "Quill-Q Notification",
      body: body || "",
      url: resolvedUrl,
      targetView: targetView || "home",
      targetGroup: isClassWide ? null : defaultGroup,
      targetRole: targetRole || (isApproval ? "teacher" : null),
      tag: tag || ("quill-" + Date.now()),
      senderId: user ? user.uid : null,
      senderName: user ? (user.displayName || null) : null
    };

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch((err) => console.warn("Push dispatch error:", err));
  } catch (e) {
    console.warn("Could not dispatch push notification:", e);
  }
}

// Registers this device's FCM push token in Firestore under /users/{uid}/fcmTokens
let _fcmForegroundBound = false;
async function registerDeviceFCMToken() {
  if (typeof firebase === "undefined" || typeof firebase.messaging !== "function") return;
  try {
    const messaging = firebase.messaging();
    const vKey = (typeof firebaseConfig !== "undefined" && firebaseConfig.vapidKey)
      ? firebaseConfig.vapidKey
      : "BFYzADoTQ1yCuaWyT00HXmt06FFxJ1xgW8Af7xrskV3-i51JYoL6idPnTnPqZAMRuyMl6D5tYebZ5ZWGmGcIyYw";

    let serviceWorkerRegistration = null;
    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register("./firebase-messaging-sw.js");
      } catch (e) {}
      try {
        // Wait until the service worker is active before calling getToken()
        serviceWorkerRegistration = await navigator.serviceWorker.ready;
      } catch (e) {}
    }

    const currentToken = await messaging.getToken({
      vapidKey: vKey,
      serviceWorkerRegistration: serviceWorkerRegistration || undefined
    });

    if (!_fcmForegroundBound && typeof messaging.onMessage === "function") {
      _fcmForegroundBound = true;
      messaging.onMessage((payload) => {
        const notif = (payload && payload.notification) || {};
        const data = (payload && payload.data) || {};
        const title = notif.title || data.title || "Quill-Q Notification";
        const body = notif.body || data.body || "";
        const targetView = data.targetView || "home";
        const targetUrl = data.url || "./index.html";
        if (targetView === "chat" && (chatSoundMuted || isChatViewActive)) {
          return;
        }
        // Skip duplicate foreground toast if a Firestore listener already alerted for this event
        const tagKey = data.tag || "";
        const bodyKey = body ? `body:${body.trim().toLowerCase()}` : "";
        if ((tagKey && markNotificationSeen(tagKey, 10000)) || (bodyKey && markNotificationSeen(bodyKey, 4000))) {
          return;
        }
        if (typeof showInAppToast === "function") {
          showInAppToast({
            type: targetView === "chat" ? "chat" : "info",
            badge: targetView === "chat" ? "Class Chat" : "Notification",
            title,
            message: body,
            onClick: () => {
              if (targetUrl && targetUrl.includes("subject.html") || targetUrl.includes("editor.html")) {
                window.location.href = targetUrl;
              } else if (targetView && typeof switchView === "function") {
                switchView(targetView);
              }
            }
          });
        }
      });
    }

    const user = currentUser || (typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser);
    if (currentToken && user && db) {
      console.log("FCM Device Token acquired successfully:", currentToken);
      const tokenDocId = btoa(currentToken.slice(-32)).replace(/[/+=]/g, "_");
      const userGroup = getUserGroup(currentProfile);
      const userClassId = (currentProfile && currentProfile.classId) ? currentProfile.classId : "2ang-aff";
      const userRole = currentProfile ? currentProfile.role : "student";
      await db.collection("users").doc(user.uid).collection("fcmTokens").doc(tokenDocId).set({
        token: currentToken,
        userId: user.uid,
        userRole: userRole,
        group: userGroup,
        classId: userClassId,
        platform: isIOSDevice() ? "ios" : (navigator.userAgent.includes("Android") ? "android" : "desktop"),
        userAgent: navigator.userAgent,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      await db.collection("users").doc(user.uid).set({
        fcmToken: currentToken,
        fcmUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
  } catch (fcmErr) {
    console.warn("Could not register FCM Device Token:", fcmErr);
  }
}

function initNotificationCenter() {
  const btnEnable = document.getElementById("btn-enable-notifs");
  const btnIosGuide = document.getElementById("btn-open-ios-guide");
  const modalClose = document.getElementById("ios-modal-close");
  const modalGotIt = document.getElementById("ios-modal-got-it");
  const modalBackdrop = document.getElementById("ios-pwa-modal");

  if (btnEnable) {
    btnEnable.addEventListener("click", () => {
      requestNotificationAccess();
    });
  }

  if (btnIosGuide) {
    btnIosGuide.addEventListener("click", () => {
      openIosPwaModal();
    });
  }

  if (modalClose) modalClose.addEventListener("click", closeIosPwaModal);
  if (modalGotIt) modalGotIt.addEventListener("click", closeIosPwaModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeIosPwaModal();
    });
  }

  updateNotificationUIState();
}

function bindUserTasks(user) {
  if (tasksUnsubscribe) {
    tasksUnsubscribe();
    tasksUnsubscribe = null;
  }

  isFirstHomeworkSnapshot = true;

  if (user) {
    const profile = currentProfile;
    const isSuperAdmin = isSuperAdminUser(profile);
    const isTeacher = profile && profile.role === "teacher";
    const myGroup = getUserGroup(profile);
    const userClass = getUserClassId(profile);

    // 1. Instant local read for snappy UI
    const local = localStorage.getItem("quill_q_shared_tasks");
    if (local) {
      try {
        currentTasks = JSON.parse(local).filter((t) => {
          if (isTaskDueReached(t)) return false;
          if (!isSuperAdmin && !isTeacher) {
            const taskGroup = t.group || "grp1";
            const taskClass = t.classId || "2ang-aff";
            return taskGroup === myGroup && taskClass === userClass;
          }
          return true;
        });
      } catch (e) {
        currentTasks = [];
      }
    } else {
      currentTasks = [];
    }
    renderHomeworksView();
    syncHomeHomeworkNote();

    // 2. Server-side real-time listener from Firestore shared collection
    if (db) {
      try {
        let query = db.collection("homeworks");
        // For students, filter strictly by their assigned class & group
        if (!isSuperAdmin && !isTeacher) {
          if (userClass && userClass !== "2ang-aff") {
            query = query.where("classId", "==", userClass).where("group", "==", myGroup);
          } else {
            query = query.where("group", "==", myGroup);
          }
        }

        tasksUnsubscribe = query.onSnapshot((snapshot) => {
          // Check for new additions added by other users or across tabs
          if (!isFirstHomeworkSnapshot) {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                const docData = change.doc.data();
                const taskClass = docData.classId || "2ang-aff";
                const taskGroup = docData.group || "grp1";
                if (!isSuperAdmin && !isTeacher && (taskClass !== userClass || taskGroup !== myGroup)) {
                  return;
                }
                // Trigger alert if task wasn't initiated in this exact tab session
                if (!locallyCreatedTaskIds.has(change.doc.id) && !isTaskDueReached(docData)) {
                  triggerNewTaskNotification({ id: change.doc.id, ...docData });
                }
              }
            });
          }
          isFirstHomeworkSnapshot = false;

          const list = [];
          snapshot.forEach((doc) => {
            const docData = doc.data();
            const taskClass = docData.classId || "2ang-aff";
            const taskGroup = docData.group || "grp1";
            if (!isSuperAdmin && !isTeacher && (taskClass !== userClass || taskGroup !== myGroup)) {
              return;
            }
            list.push({ id: doc.id, ...docData });
          });
          list.sort((a, b) => (a.due || "").localeCompare(b.due || ""));

          const active = [];
          list.forEach((t) => {
            if (isTaskDueReached(t)) {
              // Auto-cleanup: only delete on server if this user is the author
              if (isMyTask(t) && db) {
                db.collection("homeworks").doc(t.id).delete().catch(console.warn);
              }
            } else {
              active.push(t);
            }
          });

          currentTasks = active;
          try {
            localStorage.setItem("quill_q_shared_tasks", JSON.stringify(active));
          } catch (e) {}
          renderHomeworksView();
          syncHomeHomeworkNote();
          if (window.SubjectUnreadTracker) {
            SubjectUnreadTracker.syncWithServer(currentSubjectsViewClass);
          }
        }, (err) => {
          console.warn("Firestore homeworks real-time sync warning:", err);
        });
      } catch (subErr) {
        console.warn("Could not attach homeworks listener:", subErr);
      }
    }
  } else {
    currentTasks = [];
    renderHomeworksView();
    syncHomeHomeworkNote();
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// ===== Custom Popups (Alert & Confirm Dialogs) =====
let dialogResolveFn = null;

let _activeUndoDelete = null;
function _finalizeUndoDelete() {
  if (!_activeUndoDelete) return;
  const p = _activeUndoDelete;
  _activeUndoDelete = null;
  if (p.timeoutId) clearTimeout(p.timeoutId);
  if (p.intervalId) clearInterval(p.intervalId);
  if (p.el && p.el.parentNode) p.el.remove();
  if (typeof p.onCommit === "function") {
    try {
      Promise.resolve(p.onCommit()).catch((err) => console.error("Deferred delete failed:", err));
    } catch (err) {
      console.error("Deferred delete failed:", err);
    }
  }
}

function showUndoDeleteToast({ message = "Item deleted", durationMs = 6000, onCommit, onUndo } = {}) {
  if (_activeUndoDelete) _finalizeUndoDelete();
  const totalSec = Math.max(1, Math.ceil(durationMs / 1000));
  const el = document.createElement("div");
  el.className = "quill-undo-toast";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");

  const row = document.createElement("div");
  row.className = "quill-undo-toast-row";
  const msgWrap = document.createElement("div");
  msgWrap.className = "quill-undo-toast-msg-wrap";
  const icon = document.createElement("i");
  icon.className = "fi fi-rr-trash quill-undo-toast-icon";
  const msg = document.createElement("span");
  msg.className = "quill-undo-toast-msg";
  msg.textContent = message;
  const timerBadge = document.createElement("span");
  timerBadge.className = "quill-undo-toast-timer";
  timerBadge.textContent = `${totalSec}s`;
  const undoBtn = document.createElement("button");
  undoBtn.type = "button";
  undoBtn.className = "quill-undo-toast-btn";
  undoBtn.textContent = "Undo";
  const track = document.createElement("div");
  track.className = "quill-undo-toast-track";
  const bar = document.createElement("div");
  bar.className = "quill-undo-toast-bar";
  bar.style.transitionDuration = `${durationMs}ms`;

  msgWrap.appendChild(icon);
  msgWrap.appendChild(msg);
  row.appendChild(msgWrap);
  row.appendChild(timerBadge);
  row.appendChild(undoBtn);
  track.appendChild(bar);
  el.appendChild(row);
  el.appendChild(track);
  document.body.appendChild(el);

  requestAnimationFrame(() => {
    el.classList.add("is-visible");
    requestAnimationFrame(() => { bar.style.transform = "scaleX(0)"; });
  });

  const endTime = Date.now() + durationMs;
  const intervalId = setInterval(() => {
    timerBadge.textContent = `${Math.max(0, Math.ceil((endTime - Date.now()) / 1000))}s`;
  }, 200);
  const timeoutId = setTimeout(_finalizeUndoDelete, durationMs);
  _activeUndoDelete = { el, intervalId, timeoutId, onCommit, onUndo };

  undoBtn.addEventListener("click", () => {
    if (!_activeUndoDelete || _activeUndoDelete.el !== el) return;
    const p = _activeUndoDelete;
    _activeUndoDelete = null;
    clearTimeout(p.timeoutId);
    clearInterval(p.intervalId);
    el.classList.remove("is-visible");
    setTimeout(() => { if (el.parentNode) el.remove(); }, 220);
    if (typeof p.onUndo === "function") p.onUndo();
  });
}
window.addEventListener("pagehide", () => { if (_activeUndoDelete) _finalizeUndoDelete(); });

function showCustomAlert(message, title = "Notice", iconHtml = '<i class="fi fi-rr-info"></i>') {
  return new Promise((resolve) => {
    const modal = document.getElementById("custom-dialog-modal");
    const iconEl = document.getElementById("custom-dialog-icon");
    const titleEl = document.getElementById("custom-dialog-title");
    const msgEl = document.getElementById("custom-dialog-message");
    const cancelBtn = document.getElementById("custom-dialog-cancel");
    const confirmBtn = document.getElementById("custom-dialog-confirm");
    const confirmText = document.getElementById("custom-dialog-confirm-text");

    if (!modal) {
      window.alert(message);
      resolve(true);
      return;
    }

    if (iconEl) iconEl.innerHTML = iconHtml;
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    if (confirmText) confirmText.textContent = "OK";
    if (confirmBtn) {
      confirmBtn.classList.remove("btn-danger");
      confirmBtn.className = "task-btn-save";
    }
    if (cancelBtn) cancelBtn.style.display = "none";

    dialogResolveFn = () => {
      modal.classList.add("view-hidden");
      dialogResolveFn = null;
      resolve(true);
    };

    modal.classList.remove("view-hidden");
  });
}

function showCustomConfirm(message, title = "Are you sure?", iconHtml = '<i class="fi fi-rr-interrogation"></i>', confirmBtnLabel = "Confirm", cancelBtnLabel = "Cancel", isDanger = false) {
  // Support options object signature: showCustomConfirm({ message, title, confirmText, ... }) or (message, title, iconHtml, ...)
  let opt = {};
  if (typeof message === "object" && message !== null) {
    opt = message;
    message = opt.message || "";
    title = opt.title || "Are you sure?";
    iconHtml = opt.iconHtml || '<i class="fi fi-rr-interrogation"></i>';
    confirmBtnLabel = opt.confirmText || opt.confirmBtnLabel || "Confirm";
    cancelBtnLabel = opt.cancelText || opt.cancelBtnLabel || "Cancel";
    isDanger = !!(opt.isDanger || opt.danger);
  } else {
    // If the 3rd argument is NOT html/icon (i.e. caller passed confirmBtnLabel like "Delete"), adjust arguments
    if (typeof iconHtml === "string" && !iconHtml.includes("<") && !iconHtml.includes("fi-") && iconHtml.length < 20) {
      // Caller called: showCustomConfirm(msg, title, confirmBtnLabel, cancelBtnLabel, isDanger)
      isDanger = Boolean(confirmBtnLabel);
      cancelBtnLabel = typeof confirmBtnLabel === "string" ? confirmBtnLabel : "Cancel";
      confirmBtnLabel = iconHtml;
      iconHtml = '<i class="fi fi-rr-trash"></i>';
    }
  }

  return new Promise((resolve) => {
    const modal = document.getElementById("custom-dialog-modal");
    const iconEl = document.getElementById("custom-dialog-icon");
    const titleEl = document.getElementById("custom-dialog-title");
    const msgEl = document.getElementById("custom-dialog-message");
    const cancelBtn = document.getElementById("custom-dialog-cancel");
    const confirmBtn = document.getElementById("custom-dialog-confirm");
    const confirmText = document.getElementById("custom-dialog-confirm-text");

    if (!modal) {
      const res = window.confirm(message);
      resolve(res);
      return;
    }

    if (iconEl) iconEl.innerHTML = iconHtml;
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    if (confirmText) confirmText.textContent = confirmBtnLabel;
    if (confirmBtn) {
      confirmBtn.className = isDanger ? "task-btn-save btn-danger" : "task-btn-save";
    }
    if (cancelBtn) {
      cancelBtn.textContent = cancelBtnLabel;
      cancelBtn.style.display = "inline-flex";
    }

    dialogResolveFn = (result) => {
      modal.classList.add("view-hidden");
      dialogResolveFn = null;
      resolve(!!result);
    };

    modal.classList.remove("view-hidden");
  });
}

// Global modal event listeners for custom dialog
(function initCustomDialogListeners() {
  const modal = document.getElementById("custom-dialog-modal");
  const cancelBtn = document.getElementById("custom-dialog-cancel");
  const confirmBtn = document.getElementById("custom-dialog-confirm");

  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      if (dialogResolveFn) dialogResolveFn(true);
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      if (dialogResolveFn) dialogResolveFn(false);
    });
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        if (dialogResolveFn) dialogResolveFn(false);
      }
    });
  }

  // Intercept standard window.alert calls
  window.alert = function (msg) {
    return showCustomAlert(String(msg || ""), "Notice", "💡");
  };
})();


function formatDueDisplay(dueStr) {
  if (!dueStr) return "";
  const m = String(dueStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Due Today";
    if (diffDays === 1) return "Due Tomorrow";
    if (diffDays > 1 && diffDays <= 6) {
      return `Due ${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`;
    }
    return `Due ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  }
  return dueStr.startsWith("Due") ? dueStr : `Due ${dueStr}`;
}

// ===== Reusable Searchable Subject Dropdown Helper =====
function setupSearchableDropdown({
  wrapEl,
  triggerEl,
  labelEl,
  menuEl,
  searchEl,
  optionsEl,
  hiddenInput,
  getItems,
  placeholder = "Select Subject...",
  onSelect
}) {
  let items = [];
  let selectedValue = (hiddenInput && hiddenInput.value) || "";

  function renderOptions(filterText = "") {
    if (!optionsEl) return;
    const q = filterText.toLowerCase().trim();
    const filtered = items.filter(it => (it.name && it.name.toLowerCase().includes(q)) || (it.code && it.code.toLowerCase().includes(q)));
    if (!filtered.length) {
      optionsEl.innerHTML = `<div class="searchable-empty-hint">${items.length === 0 ? "No subjects configured for this class" : "No matching subjects found"}</div>`;
      return;
    }
    optionsEl.innerHTML = filtered.map(it => `
      <div class="searchable-option-item ${it.name === selectedValue ? "is-selected" : ""}" data-val="${escapeHtml(it.name)}" data-id="${escapeHtml(it.id)}">
        <span>${escapeHtml(it.name)}</span>
        ${it.code ? `<span class="searchable-option-code">${escapeHtml(it.code)}</span>` : ""}
      </div>
    `).join("");

    optionsEl.querySelectorAll(".searchable-option-item").forEach(itemEl => {
      itemEl.addEventListener("click", () => {
        const val = itemEl.dataset.val;
        selectedValue = val;
        if (hiddenInput) hiddenInput.value = val;
        if (labelEl) labelEl.textContent = val;
        closeMenu();
        if (typeof onSelect === "function") onSelect(val, itemEl.dataset.id);
      });
    });
  }

  function openMenu() {
    items = typeof getItems === "function" ? getItems() : [];
    if (searchEl) searchEl.value = "";
    renderOptions("");
    if (menuEl) menuEl.classList.add("is-open");
    if (triggerEl) {
      triggerEl.classList.add("is-open");
      triggerEl.setAttribute("aria-expanded", "true");
    }
    if (searchEl) setTimeout(() => searchEl.focus(), 50);
  }

  function closeMenu() {
    if (menuEl) menuEl.classList.remove("is-open");
    if (triggerEl) {
      triggerEl.classList.remove("is-open");
      triggerEl.setAttribute("aria-expanded", "false");
    }
  }

  if (triggerEl) {
    triggerEl.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menuEl && menuEl.classList.contains("is-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  }

  if (menuEl) {
    menuEl.addEventListener("click", (e) => e.stopPropagation());
  }

  if (searchEl) {
    searchEl.addEventListener("input", (e) => {
      renderOptions(e.target.value);
    });
  }

  document.addEventListener("click", () => closeMenu());

  return {
    setValue: (val) => {
      selectedValue = val || "";
      if (hiddenInput) hiddenInput.value = selectedValue;
      if (labelEl) labelEl.textContent = selectedValue || placeholder;
    },
    refresh: () => {
      items = typeof getItems === "function" ? getItems() : [];
      if (selectedValue && !items.some(it => it.name === selectedValue)) {
        selectedValue = items[0] ? items[0].name : "";
        if (hiddenInput) hiddenInput.value = selectedValue;
        if (labelEl) labelEl.textContent = selectedValue || placeholder;
      }
      if (menuEl && menuEl.classList.contains("is-open")) {
        renderOptions(searchEl ? searchEl.value : "");
      }
    }
  };
}

// ===== Subject Unread / New Content Activity Tracker =====
const SubjectUnreadTracker = {
  getVisitedKey(classId, subjectId) {
    const c = classId || "2ang-aff";
    return `quill_subject_visited_${c}_${subjectId}`;
  },

  getLatestKey(classId, subjectId) {
    const c = classId || "2ang-aff";
    return `quill_subject_latest_${c}_${subjectId}`;
  },

  getLastVisited(classId, subjectId) {
    try {
      const v = localStorage.getItem(this.getVisitedKey(classId, subjectId));
      return v ? parseInt(v, 10) : 0;
    } catch (e) {
      return 0;
    }
  },

  markVisited(classId, subjectId) {
    if (!subjectId) return;
    try {
      const c = classId || currentSubjectsViewClass || "2ang-aff";
      const now = Date.now();
      localStorage.setItem(this.getVisitedKey(c, subjectId), String(now));

      // Remove dot / New pill from DOM immediately with smooth animation
      const cards = document.querySelectorAll(`.bento-subject-card[data-subject-id="${subjectId}"]`);
      cards.forEach(card => {
        const indicator = card.querySelector(".subject-new-pill, .subject-unread-dot");
        if (indicator) {
          indicator.classList.add("fade-out");
          setTimeout(() => indicator.remove(), 220);
        }
      });

      this.updateGlobalBadges(c);
    } catch (e) {}
  },

  getLatestActivity(classId, subjectId) {
    try {
      const v = localStorage.getItem(this.getLatestKey(classId, subjectId));
      return v ? parseInt(v, 10) : 0;
    } catch (e) {
      return 0;
    }
  },

  recordActivity(classId, subjectId, timestamp) {
    if (!timestamp || !subjectId) return;
    const timeNum = typeof timestamp === "number"
      ? timestamp
      : (timestamp.toMillis ? timestamp.toMillis() : new Date(timestamp).getTime());
    if (isNaN(timeNum) || timeNum <= 0) return;
    try {
      const c = classId || "2ang-aff";
      const current = this.getLatestActivity(c, subjectId);
      if (timeNum > current) {
        localStorage.setItem(this.getLatestKey(c, subjectId), String(timeNum));
      }
    } catch (e) {}
  },

  hasUnread(classId, subjectId) {
    const c = classId || currentSubjectsViewClass || "2ang-aff";
    let latest = this.getLatestActivity(c, subjectId);

    // If latest not cached yet, inspect GlobalOmniSearch.docsIndex if available
    if (!latest && window.GlobalOmniSearch && Array.isArray(GlobalOmniSearch.docsIndex)) {
      GlobalOmniSearch.docsIndex.forEach(doc => {
        const docTime = doc.createdAt || doc.updatedAt || 0;
        if (doc.subjectId === subjectId && docTime) {
          this.recordActivity(c, subjectId, docTime);
        }
      });
      latest = this.getLatestActivity(c, subjectId);
    }

    if (!latest) return false;
    const visited = this.getLastVisited(c, subjectId);
    return latest > visited;
  },

  updateGlobalBadges(classId) {
    const activeClass = classId || currentSubjectsViewClass || "2ang-aff";
    const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
      ? window.AcademicRegistry.getSubjectsForClass(activeClass)
      : [];

    const unreadCount = subjects.filter(s => this.hasUnread(activeClass, s.id)).length;
    const anyUnread = unreadCount > 0;

    // Home quick card badge for Subjects
    const homeSubjBadge = document.getElementById("home-badge-subjects");
    if (homeSubjBadge) {
      if (unreadCount > 0) {
        homeSubjBadge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
        homeSubjBadge.classList.remove("view-hidden");
      } else {
        homeSubjBadge.textContent = "0";
        homeSubjBadge.classList.add("view-hidden");
      }
    }

    // Sidebar navigation item indicator
    const navItem = document.getElementById("nav-subjects");
    if (navItem) {
      let navDot = navItem.querySelector(".nav-item-unread-dot");
      if (anyUnread) {
        if (!navDot) {
          navDot = document.createElement("span");
          navDot.className = "nav-item-unread-dot";
          navItem.appendChild(navDot);
        }
      } else {
        if (navDot) navDot.remove();
      }
    }

    // Mobile hub card indicator
    const hubCard = document.querySelector(".card-nav-subjects");
    if (hubCard) {
      let hubDot = hubCard.querySelector(".mobile-hub-unread-dot");
      if (anyUnread) {
        if (!hubDot) {
          hubDot = document.createElement("span");
          hubDot.className = "mobile-hub-unread-dot";
          hubCard.appendChild(hubDot);
        }
      } else {
        if (hubDot) hubDot.remove();
      }
    }
  },

  refreshDOM(classId) {
    const activeClass = classId || currentSubjectsViewClass || "2ang-aff";
    document.querySelectorAll(".bento-subject-card").forEach(card => {
      const subjId = card.dataset.subjectId;
      if (subjId) {
        const unread = this.hasUnread(activeClass, subjId);
        const head = card.querySelector(".subject-card-head");
        if (head) {
          let pill = head.querySelector(".subject-new-pill");
          if (unread) {
            if (!pill) {
              pill = document.createElement("span");
              pill.className = "subject-new-pill";
              pill.setAttribute("title", "New content available");
              pill.textContent = "New";
              head.appendChild(pill);
            }
          } else if (pill) {
            pill.remove();
          }
          const staleDot = card.querySelector(".subject-unread-dot");
          if (staleDot) staleDot.remove();
        } else {
          let dot = card.querySelector(".subject-unread-dot");
          if (unread) {
            if (!dot) {
              dot = document.createElement("span");
              dot.className = "subject-unread-dot";
              dot.setAttribute("title", "New content available");
              card.appendChild(dot);
            }
          } else if (dot) {
            dot.remove();
          }
        }
      }
    });
    this.updateGlobalBadges(activeClass);
  },

  async syncWithServer(classId) {
    const activeClass = classId || currentSubjectsViewClass || "2ang-aff";

    // 1. Sync from sessionStorage cache first for 0ms startup
    try {
      const cachePrefix = (typeof GlobalOmniSearch !== "undefined" && GlobalOmniSearch.CACHE_KEY_PREFIX)
        ? GlobalOmniSearch.CACHE_KEY_PREFIX
        : "quill_q_search_docs_v5_";
      const cacheKey = cachePrefix + activeClass;
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.items)) {
          parsed.items.forEach(doc => {
            const docTime = doc.createdAt || doc.updatedAt || 0;
            if (doc.subjectId && docTime) {
              this.recordActivity(activeClass, doc.subjectId, docTime);
            }
          });
          this.refreshDOM(activeClass);
        }
      }
    } catch (e) {}

    // 2. Fetch fresh documents index in background
    if (window.GlobalOmniSearch) {
      try {
        const docs = await GlobalOmniSearch.lazyLoadServerDocs();
        if (Array.isArray(docs)) {
          docs.forEach(doc => {
            const docTime = doc.createdAt || doc.updatedAt || 0;
            if (doc.subjectId && docTime) {
              this.recordActivity(activeClass, doc.subjectId, docTime);
            }
          });
          this.refreshDOM(activeClass);
        }
      } catch (err) {}
    }

    // 3. Sync from current tasks / homeworks
    if (Array.isArray(currentTasks)) {
      const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
        ? window.AcademicRegistry.getSubjectsForClass(activeClass)
        : [];
      currentTasks.forEach(task => {
        if (task.subject) {
          const matched = subjects.find(s => s.id === task.subject || (task.subject && s.name.toLowerCase() === task.subject.toLowerCase()));
          if (matched) {
            const taskTime = task.updatedAt || task.createdAt || 0;
            this.recordActivity(activeClass, matched.id, taskTime);
          }
        }
      });
      this.refreshDOM(activeClass);
    }
  }
};
window.SubjectUnreadTracker = SubjectUnreadTracker;

// ===== Dynamic Bento Subjects View =====
let currentSubjectsViewClass = "2ang-aff";

function renderSubjectsView(targetClassId) {
  const container = document.getElementById("subjects-bento-grid");
  if (!container) return;

  const profile = currentProfile;
  const isSuperAdmin = isSuperAdminUser(profile);
  const isTeacher = profile && profile.role === "teacher";
  const canSwitchClass = isSuperAdmin || isTeacher;
  const userClass = getUserClassId(profile);

  // If student, strictly locked to their own class
  const activeClass = canSwitchClass ? (targetClassId || currentSubjectsViewClass || userClass) : userClass;
  currentSubjectsViewClass = activeClass;

  // Class Switcher in Subjects Header
  const switcherWrap = document.getElementById("subjects-class-switcher-wrap");
  const classSelect = document.getElementById("subjects-class-select");
  if (switcherWrap) switcherWrap.style.display = canSwitchClass ? "inline-flex" : "none";

  if (canSwitchClass && classSelect && window.AcademicRegistry) {
    const allClasses = window.AcademicRegistry.getAllClasses();
    const available = isSuperAdmin ? allClasses : allClasses.filter(c => window.ProfileManager ? window.ProfileManager.teacherTeachesClass(profile, c.id) : true);
    const classesToRender = available.length ? available : allClasses;
    if (classSelect.options.length !== classesToRender.length) {
      classSelect.innerHTML = classesToRender.map(c => `<option value="${c.id}" ${c.id === activeClass ? "selected" : ""}>${c.shortName || c.name}</option>`).join("");
    }
    classSelect.value = activeClass;
    if (!classSelect.dataset.bound) {
      classSelect.dataset.bound = "true";
      classSelect.addEventListener("change", (e) => {
        currentActiveScheduleClass = e.target.value;
        updateScheduleGroupUIState();
        renderSubjectsView(e.target.value);
      });
    }
  }

  // Get subjects for active class
  const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
    ? window.AcademicRegistry.getSubjectsForClass(activeClass)
    : [];

  const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(activeClass) : null;
  const className = clsObj ? clsObj.name : "Class";

  if (!subjects || subjects.length === 0) {
    const emptyHint = isSuperAdmin
      ? `No subjects configured for ${className} yet. Go to Admin Panel to add subjects for this class.`
      : `No subjects configured for ${className} yet. Only Super Admin can add subjects.`;
    container.innerHTML = `
      <div class="empty-state-card" style="grid-column: 1 / -1; padding: 48px 24px; text-align: center; background: #fffdf8; border: 2.5px dashed #1a1816; border-radius: 20px; box-shadow: 4px 6px 0 #1a1816;">
        <div style="font-size: 42px; margin-bottom: 12px;">📚</div>
        <h3 style="font-family: 'Patrick Hand', cursive; font-size: 26px; color: #1a1816; margin: 0 0 8px;">No Subjects Added Yet</h3>
        <p style="font-size: 14.5px; color: #72685d; max-width: 440px; margin: 0 auto;">${emptyHint}</p>
      </div>`;
    return;
  }

  const buildStatsMap = (docs) => {
    const map = {};
    if (!Array.isArray(docs)) return map;
    docs.forEach((doc) => {
      if (!doc || !doc.subjectId) return;
      if (doc.classId && doc.classId !== activeClass) return;
      const entry = map[doc.subjectId] || (map[doc.subjectId] = {
        docs: 0,
        exercises: 0,
        latestTime: 0,
        latestTitle: ""
      });
      if (doc.docType === "exercise") {
        entry.exercises += 1;
      } else {
        entry.docs += 1;
      }
      const ts = doc.createdAt || doc.updatedAt || 0;
      if (ts >= entry.latestTime) {
        entry.latestTime = ts;
        entry.latestTitle = doc.title || "Untitled";
      }
    });
    return map;
  };

  const getCachedDocs = () => {
    if (typeof GlobalOmniSearch === "undefined") return null;
    if (GlobalOmniSearch.hasDocsLoaded && GlobalOmniSearch.loadedClassId === activeClass && Array.isArray(GlobalOmniSearch.docsIndex)) {
      return GlobalOmniSearch.docsIndex;
    }
    try {
      const cachedRaw = sessionStorage.getItem(GlobalOmniSearch.CACHE_KEY_PREFIX + activeClass);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && Array.isArray(parsed.items)) return parsed.items;
      }
    } catch (e) {}
    return null;
  };

  const formatSubjectCounts = (st, loaded) => {
    if (!loaded) return "Loading...";
    if (!st || (st.docs === 0 && st.exercises === 0)) return "No docs yet";
    const parts = [];
    if (st.docs > 0) parts.push(`${st.docs} ${st.docs === 1 ? "doc" : "docs"}`);
    if (st.exercises > 0) parts.push(`${st.exercises} ${st.exercises === 1 ? "exercise" : "exercises"}`);
    return parts.join(" · ");
  };

  const drawCards = (docsOrNull) => {
    const isLoaded = Array.isArray(docsOrNull);
    const statsMap = isLoaded ? buildStatsMap(docsOrNull) : {};

    container.innerHTML = subjects.map((s) => {
      const bgClass = s.bgClass || "card-peach";
      const hasUnread = SubjectUnreadTracker.hasUnread(activeClass, s.id);
      const st = statsMap[s.id] || null;
      const countsText = formatSubjectCounts(st, isLoaded);
      const timeLabel = (st && st.latestTime && typeof formatRecentTime === "function")
        ? formatRecentTime(st.latestTime)
        : "";
      const latestText = (st && st.latestTitle)
        ? st.latestTitle
        : (isLoaded ? "Nothing added yet" : "");
      const distinctSubjectColors = {
        "drama": "#d96b43",
        "poetry": "#e5a93c",
        "novel": "#3f9b74",
        "writing": "#4f7fd1",
        "british-history": "#9b6248",
        "financial-english-1": "#2f8f83",
        "entrepreneurial-skills": "#c75d72",
        "commercial-english-1": "#3b82b6",
        "introduction-to-linguistics": "#6366c9",
        "literary-trends": "#9c66c7",
        "us-history": "#c95b4c",
        "grammar-in-context": "#3596a3",
        "other-languages": "#7a9a45",
        "activites-pratiques-tefl": "#d67d3e"
      };
      const legacySeedColors = new Set(["#e0835f", "#f6cf7c", "#5bae86", "#a9c6ec", "#e8987a", "#7ab8ea", "#ba90e8"]);
      const rawColor = (s.color && typeof s.color === "string") ? s.color.trim().toLowerCase() : "";
      const isValidCustom = /^#[0-9a-f]{6}$/.test(rawColor) && !legacySeedColors.has(rawColor);
      const safeHex = isValidCustom
        ? rawColor
        : (distinctSubjectColors[s.id] || (/^#[0-9a-f]{6}$/.test(rawColor) ? rawColor : ""));
      return `
        <a href="subject.html?id=${encodeURIComponent(s.id)}&class=${encodeURIComponent(activeClass)}"
           class="bento-subject-card ${bgClass}${safeHex ? " has-custom-color" : ""}"
           ${safeHex ? `style="--subj-color: ${safeHex};"` : ""}
           data-subject-id="${escapeHtml(s.id)}"
           data-class-id="${escapeHtml(activeClass)}">
          <div class="bento-card-top">
            <div class="bento-card-text">
              <div class="subject-card-head">
                <h3 class="bento-card-title">${escapeHtml(s.name)}</h3>
                ${hasUnread ? `<span class="subject-new-pill" title="New content available">New</span>` : ""}
              </div>
              <span class="subject-card-counts${(!isLoaded || !st) ? " is-muted" : ""}">${escapeHtml(countsText)}</span>
            </div>
          </div>
          <div class="subject-card-footer">
            <span class="subject-card-latest${(!st || !st.latestTitle) ? " is-muted" : ""}"${st && st.latestTitle ? ` title="${escapeHtml(st.latestTitle)}"` : ""}>${escapeHtml(latestText)}</span>
            ${timeLabel ? `<span class="subject-card-time">${escapeHtml(timeLabel)}</span>` : ""}
          </div>
        </a>`;
    }).join("");

    // Bind click listener on cards to immediately mark visited and animate-dismiss the New pill
    container.querySelectorAll(".bento-subject-card").forEach(card => {
      card.addEventListener("click", () => {
        const subjId = card.dataset.subjectId;
        const cId = card.dataset.classId || activeClass;
        if (subjId) {
          SubjectUnreadTracker.markVisited(cId, subjId);
        }
      });
    });
  };

  const cachedDocs = getCachedDocs();
  drawCards(cachedDocs);

  if (typeof GlobalOmniSearch !== "undefined" && typeof GlobalOmniSearch.lazyLoadServerDocs === "function") {
    const needFetch = !(GlobalOmniSearch.hasDocsLoaded && GlobalOmniSearch.loadedClassId === activeClass);
    if (needFetch) {
      GlobalOmniSearch.lazyLoadServerDocs(false, activeClass).then((docs) => {
        if (currentSubjectsViewClass !== activeClass) return;
        drawCards(Array.isArray(docs) ? docs : []);
      });
    }
  }

  SubjectUnreadTracker.updateGlobalBadges(activeClass);
  SubjectUnreadTracker.syncWithServer(activeClass);
}

function renderHomeworksView() {
  const container = document.getElementById("hw-tasks-list");
  if (!container) return;

  const isLoggedIn = !!currentUser || (currentProfile && currentProfile.profileCompleted);

  if (!isLoggedIn) {
    container.innerHTML = `
      <div class="hw-empty-state" style="grid-column: 1 / -1; padding: 44px 20px; text-align: center;">
        <div class="hw-empty-icon-wrap"><i class="fi fi-rr-lock"></i></div>
        <h4 class="hw-empty-text" style="font-size:18px; font-weight:600; color:#1f1d1a; margin:0 0 6px;">Sign in required</h4>
        <p class="hw-empty-hint" style="font-size:13.5px; color:#786e63; margin:0 0 16px;">Sign in with Google to create, view, and server-sync your homework and reminders.</p>
        <button type="button" class="btn-create-account" id="btn-hw-login-trigger" style="max-width: 220px; margin: 0 auto; display: inline-flex;">Sign In to Quill-Q →</button>
      </div>`;
    const btnLoginTrigger = document.getElementById("btn-hw-login-trigger");
    if (btnLoginTrigger) {
      btnLoginTrigger.addEventListener("click", navigateToAuth);
    }
    return;
  }

  const profile = currentProfile;
  const isTeacherOrAdmin = isSuperAdminUser(profile) || (profile && profile.role === "teacher");
  const userClass = getUserClassId(profile);
  const myGroup = getUserGroup(profile);

  let tasks = getStoredTasks();
  if (isTeacherOrAdmin) {
    tasks = tasks.filter((t) => {
      const tClass = t.classId || "2ang-aff";
      const tGroup = t.group || "grp1";
      return (!currentActiveScheduleClass || tClass === currentActiveScheduleClass) &&
             (!currentActiveScheduleGroup || tGroup === currentActiveScheduleGroup);
    });
  } else {
    tasks = tasks.filter((t) => {
      const tClass = t.classId || "2ang-aff";
      const tGroup = t.group || "grp1";
      return tClass === userClass && tGroup === myGroup;
    });
  }

  if (!tasks.length) {
    const activeGrp = isTeacherOrAdmin ? currentActiveScheduleGroup : myGroup;
    const grpName = activeGrp === "grp2" ? "Group 2" : "Group 1";
    const emptyMsg = isTeacherOrAdmin
      ? `No active homework or reminders for ${grpName}. Click Add Task on the side to post one.`
      : "No active homework or reminders. Use Quick Actions on the side to add one.";
    container.innerHTML = `
      <div class="hw-empty-state" style="grid-column: 1 / -1; padding: 44px 20px; text-align: center;">
        <div class="hw-empty-icon-wrap"><i class="fi fi-rr-check-circle"></i></div>
        <h4 class="hw-empty-text" style="font-size:18px; font-weight:600; color:#1f1d1a; margin:0 0 6px;">All clear</h4>
        <p class="hw-empty-hint" style="font-size:13.5px; color:#786e63; margin:0;">${emptyMsg}</p>
      </div>`;
    return;
  }

  container.innerHTML = tasks.map((task) => {
    const isCompleted = isTaskCompletedByMe(task);
    const isMine = isMyTask(task);
    const authorName = task.userName || "Student";
    const authorRole = task.userRole || "student";

    return `
    <div class="hw-paper-item">
      <div class="hw-paper-shadow" aria-hidden="true"></div>
      <article class="hw-task-card hw-card-${task.type} ${isCompleted ? "is-completed" : ""}" data-id="${task.id}" data-type="${task.type}">
        <div class="hw-paper-top">
          <div class="hw-paper-meta">
            ${task.type === "reminder"
              ? `<span class="hw-paper-type">Reminder</span>`
              : `<span class="hw-paper-subject">${escapeHtml(task.subject)}</span>
                 <span class="hw-paper-sep">•</span>
                 <span class="hw-paper-type">Homework</span>`
            }
          </div>
          ${isMine ? `
            <button type="button" class="hw-del-btn" data-id="${task.id}" title="Delete (Added by you)" aria-label="Delete task">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          ` : `<div style="width:20px;"></div>`}
        </div>
        <div class="hw-paper-body">
          <p class="hw-paper-desc">${escapeHtml(task.desc)}</p>
        </div>
        <div class="hw-paper-footer">
          <div class="hw-paper-info">
            <span class="hw-paper-due">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              ${escapeHtml(formatDueDisplay(task.due))}
            </span>
            <span class="hw-paper-sep">•</span>
            <span class="hw-paper-author-simple">${escapeHtml(authorName)}${isMine ? ' <span class="hw-author-you">(You)</span>' : ''}</span>
          </div>
          <button type="button" class="hw-chk-btn" data-id="${task.id}" aria-label="Toggle completed" title="${isCompleted ? 'Mark incomplete' : 'Mark completed'}">
            <span class="hw-chk-box">
              <svg viewBox="0 0 16 16" class="hw-chk-svg">
                <path d="M3 8.5 L6.5 12 L13 4" />
              </svg>
            </span>
          </button>
        </div>
      </article>
    </div>
  `}).join("");

  // Attach event listeners for checkboxes
  container.querySelectorAll(".hw-chk-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!currentUser && auth && auth.currentUser) {
        currentUser = auth.currentUser;
      }
      if (!currentUser && currentProfile && currentProfile.uid) {
        currentUser = { uid: currentProfile.uid, displayName: currentProfile.displayName };
      }
      if (!currentUser) {
        alert("Please sign in to update tasks.");
        navigateToAuth();
        return;
      }
      const id = btn.dataset.id;
      const item = currentTasks.find((t) => t.id === id);
      if (item) {
        const myUid = currentUser.uid;
        if (!item.completedBy) item.completedBy = {};
        const nextState = !item.completedBy[myUid];
        item.completedBy[myUid] = nextState;
        item.completed = nextState;

        try {
          localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
        } catch (e) {}
        renderHomeworksView();
        syncHomeHomeworkNote();

        if (db) {
          try {
            await db.collection("homeworks").doc(id).update({
              [`completedBy.${myUid}`]: nextState,
              updatedAt: new Date().toISOString()
            });
          } catch (e) {
            console.warn("Firestore task update error:", e);
          }
        }
      }
    });
  });

  // Attach delete handlers - user can ONLY delete tasks created by them
  container.querySelectorAll(".hw-del-btn").forEach((delBtn) => {
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const id = delBtn.dataset.id;
      const targetTask = currentTasks.find((t) => t.id === id);
      if (targetTask && !isMyTask(targetTask)) {
        await showCustomAlert("You can only delete reminders or homework added by you.", "Permission Denied", '<i class="fi fi-rr-lock"></i>');
        return;
      }
      const confirmed = await showCustomConfirm(
        "Delete this task permanently from the schedule?",
        "Delete Task",
        '<i class="fi fi-rr-trash"></i>',
        "Delete",
        "Cancel",
        true
      );
      if (confirmed) {
        if (!currentUser && auth && auth.currentUser) {
          currentUser = auth.currentUser;
        }
        if (!currentUser && currentProfile && currentProfile.uid) {
          currentUser = { uid: currentProfile.uid, displayName: currentProfile.displayName };
        }
        const removedTask = currentTasks.find((t) => t.id === id);
        currentTasks = currentTasks.filter((t) => t.id !== id);
        try {
          localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
        } catch (err) {}
        renderHomeworksView();
        syncHomeHomeworkNote();

        showUndoDeleteToast({
          message: `Deleted task${removedTask && removedTask.title ? ` "${removedTask.title}"` : ""}`,
          durationMs: 6000,
          onUndo: () => {
            if (removedTask && !currentTasks.some((t) => t.id === removedTask.id)) {
              currentTasks.unshift(removedTask);
            }
            try {
              localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
            } catch (err) {}
            renderHomeworksView();
            syncHomeHomeworkNote();
          },
          onCommit: async () => {
            if (!db) return;
            try {
              await db.collection("homeworks").doc(id).delete();
            } catch (e) {
              console.error("Error deleting task from server:", e);
              if (removedTask && !currentTasks.some((t) => t.id === removedTask.id)) {
                currentTasks.unshift(removedTask);
              }
              try {
                localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
              } catch (err) {}
              renderHomeworksView();
              syncHomeHomeworkNote();
              await showCustomAlert("Could not delete from server: " + (e.message || "Permission denied"), "Delete Failed", '<i class="fi fi-rr-cross-circle"></i>');
            }
          }
        });
      }
    });
  });
}

function syncHomeHomeworkNote() {
  const hwList = document.getElementById("hw-list");
  if (!hwList) return;
  renderHomeOverview();

  const isLoggedIn = !!currentUser || (currentProfile && currentProfile.profileCompleted);
  if (!isLoggedIn) {
    hwList.innerHTML = `<li style="list-style:none; padding:10px 0; color:#7d756c; font-size:13px;">
      <a href="#" id="hw-home-signin-link" style="text-decoration:underline; font-weight:700; color:#1a1816;">Sign in</a> to view homework & reminders
    </li>`;
    const link = document.getElementById("hw-home-signin-link");
    if (link) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        navigateToAuth();
      });
    }
    return;
  }

  const profile = currentProfile;
  const isTeacherOrAdmin = isSuperAdminUser(profile) || (profile && profile.role === "teacher");
  const userClass = getUserClassId(profile);
  const myGroup = getUserGroup(profile);

  let allTasks = getStoredTasks();
  if (isTeacherOrAdmin) {
    allTasks = allTasks.filter((t) => {
      const tClass = t.classId || "2ang-aff";
      const tGroup = t.group || "grp1";
      return (!currentActiveScheduleClass || tClass === currentActiveScheduleClass) &&
             (!currentActiveScheduleGroup || tGroup === currentActiveScheduleGroup);
    });
  } else {
    allTasks = allTasks.filter((t) => {
      const tClass = t.classId || "2ang-aff";
      const tGroup = t.group || "grp1";
      return tClass === userClass && tGroup === myGroup;
    });
  }

  // Sync badge on mobile quick navigation hub
  const hubHwBadge = document.getElementById("mobile-hub-hw-badge");
  if (hubHwBadge) {
    if (allTasks.length > 0) {
      hubHwBadge.textContent = allTasks.length > 99 ? "99+" : String(allTasks.length);
      hubHwBadge.classList.remove("view-hidden");
    } else {
      hubHwBadge.classList.add("view-hidden");
      hubHwBadge.textContent = "0";
    }
  }

  const tasks = allTasks.slice(0, 5); // top 5
  if (!tasks.length) {
    const grpLabel = (isTeacherOrAdmin ? currentActiveScheduleGroup : myGroup) === "grp2" ? "Group 2" : "Group 1";
    hwList.innerHTML = `<li style="list-style:none; padding:10px 0; color:#7d756c; font-size:14px;">No upcoming homework for ${grpLabel}!</li>`;
    return;
  }

  hwList.innerHTML = tasks.map((t, idx) => {
    const isCompleted = isTaskCompletedByMe(t);
    const isMine = isMyTask(t);
    const authorName = t.userName || "Student";

    return `
    <li>
      <label>
        <input type="checkbox" id="hw-home-chk-${idx}" ${isCompleted ? "checked" : ""} data-id="${t.id}" />
        <span class="custom-chk">
          <svg viewBox="0 0 20 20" class="chk-svg">
            <rect x="2" y="2" width="16" height="16" rx="2.5" class="box-stroke" />
            <path d="M4 9.5 L8 14.5 L16.5 2.5" class="tick-stroke" />
          </svg>
        </span>
        <span class="hw-text">
          ${escapeHtml(t.desc)}
          <small class="hw-note-sub">
            (${escapeHtml(formatDueDisplay(t.due) || (t.type === "reminder" ? "Reminder" : t.subject))} • by ${escapeHtml(authorName)}${isMine ? ' (You)' : ''})
          </small>
        </span>
      </label>
    </li>
  `}).join("");

  hwList.querySelectorAll("input[type=checkbox]").forEach((chk) => {
    chk.addEventListener("change", async () => {
      if (!currentUser && auth && auth.currentUser) {
        currentUser = auth.currentUser;
      }
      if (!currentUser && currentProfile && currentProfile.uid) {
        currentUser = { uid: currentProfile.uid, displayName: currentProfile.displayName };
      }
      if (!currentUser) {
        alert("Please sign in to update tasks.");
        navigateToAuth();
        return;
      }
      const id = chk.dataset.id;
      const item = currentTasks.find((t) => t.id === id);
      if (item) {
        const myUid = currentUser.uid;
        if (!item.completedBy) item.completedBy = {};
        const nextState = chk.checked;
        item.completedBy[myUid] = nextState;
        item.completed = nextState;

        try {
          localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
        } catch (e) {}
        renderHomeworksView();

        if (db) {
          try {
            await db.collection("homeworks").doc(id).update({
              [`completedBy.${myUid}`]: nextState,
              updatedAt: new Date().toISOString()
            });
          } catch (e) {
            console.warn("Firestore task update error:", e);
          }
        }
      }
    });
  });
}

function initHomeworksManager() {
  // Modal elements
  const modal = document.getElementById("task-modal");
  const modalTitle = document.getElementById("modal-task-title");
  const modalTypeInput = document.getElementById("modal-task-type");
  const modalGroupSubject = document.getElementById("modal-group-subject");
  const modalClose = document.getElementById("modal-task-close");
  const modalCancel = document.getElementById("modal-task-cancel");
  const modalForm = document.getElementById("task-modal-form");
  const modalSubject = document.getElementById("modal-task-subject");
  const modalDesc = document.getElementById("modal-task-desc");
  const modalDue = document.getElementById("modal-task-due");
  const modalSubmitText = document.getElementById("modal-submit-text");

  // Initialize Searchable Subject Dropdown
  const taskSubjectDropdownHelper = setupSearchableDropdown({
    wrapEl: document.getElementById("modal-subject-dropdown-wrap"),
    triggerEl: document.getElementById("modal-task-subject-trigger"),
    labelEl: document.getElementById("modal-task-subject-label"),
    menuEl: document.getElementById("modal-task-subject-menu"),
    searchEl: document.getElementById("modal-task-subject-search"),
    optionsEl: document.getElementById("modal-task-subject-options"),
    hiddenInput: document.getElementById("modal-task-subject"),
    getItems: () => {
      const isTeacherOrAdmin = isSuperAdminUser(currentProfile) || (currentProfile && currentProfile.role === "teacher");
      const modalTaskClass = document.getElementById("modal-task-class");
      const targetClass = (isTeacherOrAdmin && modalTaskClass && modalTaskClass.value) ? modalTaskClass.value : (currentActiveScheduleClass || getUserClassId(currentProfile));
      const subs = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
        ? window.AcademicRegistry.getSubjectsForClass(targetClass)
        : [];
      return subs.map(s => ({ id: s.id, name: s.name, code: s.code }));
    },
    placeholder: "Select Subject...",
    onSelect: (val) => {}
  });

  function openModal(type) {
    if (!currentUser && (!currentProfile || !currentProfile.profileCompleted)) {
      alert("Please sign in to add homework and study reminders.");
      navigateToAuth();
      return;
    }
    if (!modal) return;
    modalTypeInput.value = type;
    if (type === "reminder") {
      modalTitle.textContent = "Add Reminder";
      modalSubmitText.textContent = "Add Reminder";
      modalDesc.placeholder = "e.g. Bring grammar notes to Amphi 4";
      if (modalGroupSubject) modalGroupSubject.style.display = "none";
      if (modalSubject) modalSubject.removeAttribute("required");
    } else {
      modalTitle.textContent = "Add Homework";
      modalSubmitText.textContent = "Add Homework";
      modalDesc.placeholder = "e.g. Read chapters 1 & 2 of Drama";
      if (modalGroupSubject) modalGroupSubject.style.display = "";
      if (modalSubject) modalSubject.setAttribute("required", "required");
    }

    const modalGroupTargetWrap = document.getElementById("modal-group-target-wrap");
    const modalClassTargetWrap = document.getElementById("modal-class-target-wrap");
    const modalTaskClass = document.getElementById("modal-task-class");
    const modalTaskGroup = document.getElementById("modal-task-group");
    const isTeacherOrAdmin = isSuperAdminUser(currentProfile) || (currentProfile && currentProfile.role === "teacher");

    if (modalClassTargetWrap) {
      modalClassTargetWrap.style.display = isTeacherOrAdmin ? "" : "none";
    }
    if (modalGroupTargetWrap) {
      modalGroupTargetWrap.style.display = isTeacherOrAdmin ? "" : "none";
    }

    let activeModalClass = isTeacherOrAdmin ? (currentActiveScheduleClass || "2ang-aff") : getUserClassId(currentProfile);

    function updateModalGroupsForClass(cId) {
      if (!modalTaskGroup || !window.AcademicRegistry) return;
      const groups = window.AcademicRegistry.getGroupsForClass(cId);
      modalTaskGroup.innerHTML = groups.map((g) => `<option value="${g.id}">${g.name} (${g.code || g.name})</option>`).join("");
      modalTaskGroup.value = currentActiveScheduleGroup === "grp2" ? "grp2" : "grp1";
    }

    if (isTeacherOrAdmin && modalTaskClass && window.AcademicRegistry) {
      const allClasses = window.AcademicRegistry.getAllClasses();
      const available = isSuperAdminUser(currentProfile) ? allClasses : allClasses.filter(c => window.ProfileManager ? window.ProfileManager.teacherTeachesClass(currentProfile, c.id) : true);
      const classesToRender = available.length ? available : allClasses;
      modalTaskClass.innerHTML = classesToRender.map(c => `<option value="${c.id}" ${c.id === activeModalClass ? "selected" : ""}>${c.shortName || c.name}</option>`).join("");
      modalTaskClass.value = activeModalClass;
      updateModalGroupsForClass(activeModalClass);

      if (!modalTaskClass.dataset.bound) {
        modalTaskClass.dataset.bound = "true";
        modalTaskClass.addEventListener("change", (e) => {
          activeModalClass = e.target.value;
          updateModalGroupsForClass(activeModalClass);
          if (taskSubjectDropdownHelper) {
            taskSubjectDropdownHelper.setValue("");
            taskSubjectDropdownHelper.refresh();
          }
        });
      }
    } else {
      updateModalGroupsForClass(activeModalClass);
    }

    if (taskSubjectDropdownHelper) {
      taskSubjectDropdownHelper.setValue("");
      taskSubjectDropdownHelper.refresh();
    }

    modalDesc.value = "";
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (modalDue) {
      modalDue.value = tomorrow.toISOString().split("T")[0];
    }
    modal.classList.remove("view-hidden");
    setTimeout(() => modalDesc.focus(), 60);
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.add("view-hidden");
  }

  // Quick Action Buttons on notes.png
  const btnAddHw = document.getElementById("btn-quick-add-hw");
  const btnAddRem = document.getElementById("btn-quick-add-rem");

  if (btnAddHw) {
    btnAddHw.addEventListener("click", (e) => {
      e.preventDefault();
      openModal("homework");
    });
  }
  if (btnAddRem) {
    btnAddRem.addEventListener("click", (e) => {
      e.preventDefault();
      openModal("reminder");
    });
  }

  // Mobile-only Homeworks FAB & compact menu
  const fabWrap = document.getElementById("hw-mobile-fab-wrap");
  const fabBtn = document.getElementById("btn-hw-mobile-fab");
  const fabAddHw = document.getElementById("btn-fab-add-hw");
  const fabAddRem = document.getElementById("btn-fab-add-rem");

  const closeFabMenu = () => {
    if (!fabWrap || !fabBtn) return;
    fabWrap.classList.remove("is-open");
    fabBtn.setAttribute("aria-expanded", "false");
  };

  if (fabBtn && fabWrap) {
    fabBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !fabWrap.classList.contains("is-open");
      fabWrap.classList.toggle("is-open", willOpen);
      fabBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    document.addEventListener("click", (e) => {
      if (fabWrap.classList.contains("is-open") && !fabWrap.contains(e.target)) {
        closeFabMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeFabMenu();
    });
  }
  if (fabAddHw) {
    fabAddHw.addEventListener("click", (e) => {
      e.preventDefault();
      closeFabMenu();
      openModal("homework");
    });
  }
  if (fabAddRem) {
    fabAddRem.addEventListener("click", (e) => {
      e.preventDefault();
      closeFabMenu();
      openModal("reminder");
    });
  }

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modalCancel) modalCancel.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  // Form submission
  if (modalForm) {
    modalForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser && auth && auth.currentUser) {
        currentUser = auth.currentUser;
      }
      if (!currentUser && currentProfile && currentProfile.uid) {
        currentUser = { uid: currentProfile.uid, displayName: currentProfile.displayName };
      }
      if (!currentUser) {
        alert("Please sign in to save your homework and reminders.");
        closeModal();
        navigateToAuth();
        return;
      }

      const desc = modalDesc.value.trim();
      if (!desc) return;

      const type = modalTypeInput.value || "homework";
      const subject = type === "reminder" ? "" : (modalSubject.value || "General");
      const due = modalDue.value.trim() || new Date(Date.now() + 86400000).toISOString().split("T")[0];

      const myUid = currentUser.uid;
      const myName = currentProfile
        ? (currentProfile.role === "teacher"
            ? (currentProfile.displayName.startsWith("Prof") ? currentProfile.displayName : `Prof. ${currentProfile.displayName}`)
            : (currentProfile.displayName || currentUser.displayName || "Student"))
        : (currentUser.displayName || "Student");
      const myRole = currentProfile ? currentProfile.role : "student";

      const isTeacherOrAdmin = isSuperAdminUser(currentProfile) || (currentProfile && currentProfile.role === "teacher");
      const modalTaskClass = document.getElementById("modal-task-class");
      const modalTaskGroup = document.getElementById("modal-task-group");
      const assignedClass = (isTeacherOrAdmin && modalTaskClass && modalTaskClass.value) ? modalTaskClass.value : getUserClassId(currentProfile);
      const assignedGroup = (isTeacherOrAdmin && modalTaskGroup) ? modalTaskGroup.value : getUserGroup(currentProfile);

      const taskId = "task-" + Date.now();
      const newTask = {
        id: taskId,
        classId: assignedClass,
        group: assignedGroup,
        subject,
        desc,
        due,
        type,
        completed: false,
        completedBy: {},
        userId: myUid,
        userName: myName,
        userRole: myRole,
        createdAt: new Date().toISOString()
      };

      currentTasks.unshift(newTask);
      try {
        localStorage.setItem("quill_q_shared_tasks", JSON.stringify(currentTasks));
      } catch (e) {}
      renderHomeworksView();
      syncHomeHomeworkNote();
      closeModal();

      // Trigger instant notification and chime for the creator
      locallyCreatedTaskIds.add(taskId);
      triggerNewTaskNotification(newTask);

      if (db) {
        try {
          await db.collection("homeworks").doc(taskId).set(newTask);
          if (typeof broadcastPushNotification === "function") {
            broadcastPushNotification({
              title: `📝 New Homework: ${newTask.subject || "Assignment"}`,
              body: `${newTask.title || newTask.desc || ""}${newTask.due ? ` (Due: ${newTask.due})` : ""}`,
              targetView: "homeworks",
              targetGroup: newTask.group || "grp1"
            });
          }
        } catch (dbErr) {
          console.error("Error saving task to server:", dbErr);
          alert("Error saving to server: " + (dbErr.message || "Permission denied"));
        }
      }
    });
  }

  // Periodic auto-cleanup: checks every 30 seconds for expired tasks and auto-prunes
  setInterval(() => {
    const active = currentTasks.filter((t) => {
      if (isTaskDueReached(t)) {
        if (db && isMyTask(t)) {
          db.collection("homeworks").doc(t.id).delete().catch(console.warn);
        }
        return false;
      }
      return true;
    });
    if (active.length !== currentTasks.length) {
      currentTasks = active;
      try {
        localStorage.setItem("quill_q_shared_tasks", JSON.stringify(active));
      } catch (e) {}
      renderHomeworksView();
      syncHomeHomeworkNote();
    }
  }, 30000);

  // Initial render
  renderHomeworksView();
  syncHomeHomeworkNote();
}

// ===== Quick Notes Manager (Subjects View Paperclip Note) =====
let currentQuickNotes = [];
let quickNotesUnsubscribe = null;
let isFirstQuickNotesSnapshot = true;

function isNoteExpired(note) {
  if (!note || !note.expiresAt) return false;
  // Parse expiration date as end-of-day in local time
  const parts = note.expiresAt.split("-");
  if (parts.length === 3) {
    const expDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
    return new Date() > expDate;
  }
  return false;
}

function formatExpirationDate(expStr) {
  if (!expStr) return "";
  const parts = expStr.split("-");
  if (parts.length === 3) {
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return expStr;
}

function isQuickNotesDismissed(validNotes) {
  try {
    const dismissed = localStorage.getItem("quill_q_notes_dismissed");
    if (!dismissed) return false;
    const dismissedCount = localStorage.getItem("quill_q_notes_dismissed_count");
    const currentCount = validNotes ? validNotes.length : 0;
    // If user marked dismissed and no new notes have been added, keep dismissed
    if (dismissed === "true" && (!dismissedCount || parseInt(dismissedCount, 10) >= currentCount)) {
      return true;
    }
  } catch (e) {}
  return false;
}

function updateMobileQuickNotesTrigger(validNotes) {
  const triggerBtn = document.getElementById("mobile-quick-notes-trigger");
  const iconEmpty = document.getElementById("mobile-notes-icon-empty");
  const iconNote = document.getElementById("mobile-notes-icon-note");
  const badge = document.getElementById("mobile-notes-badge");
  if (!triggerBtn) return;

  const count = validNotes ? validNotes.length : 0;
  const isDismissed = isQuickNotesDismissed(validNotes);

  if (count > 0) {
    if (iconEmpty) iconEmpty.style.display = "none";
    if (iconNote) iconNote.style.display = "inline-flex";

    if (!isDismissed) {
      // Unread: show red notification badge
      triggerBtn.classList.add("has-unread-notes");
      triggerBtn.classList.remove("notes-dismissed");
      if (badge) {
        badge.textContent = count > 9 ? "9+" : count;
        badge.title = `${count} quick note${count > 1 ? "s" : ""}`;
      }
    } else {
      // Dismissed: hide red badge, keep note icon visible
      triggerBtn.classList.remove("has-unread-notes");
      triggerBtn.classList.add("notes-dismissed");
      if (badge) badge.textContent = "";
    }
    triggerBtn.classList.add("has-notes");
  } else {
    // No notes: empty plus icon, badge completely hidden
    if (iconEmpty) iconEmpty.style.display = "inline-flex";
    if (iconNote) iconNote.style.display = "none";
    if (badge) badge.textContent = "";
    triggerBtn.classList.remove("has-notes", "notes-dismissed", "has-unread-notes");
  }
}

function renderQuickNotes() {
  const container = document.getElementById("paperclip-notes-list");
  const validNotes = currentQuickNotes.filter((n) => !isNoteExpired(n));

  updateMobileQuickNotesTrigger(validNotes);

  if (!container) return;

  if (validNotes.length === 0) {
    container.innerHTML = `<div class="paperclip-empty-msg">No quick notes yet. Click "+ Add Note" to post one!</div>`;
    return;
  }

  const isSuperAdmin = currentUser && (currentUser.email === "dodchadam@gmail.com" || currentUser.email === "dotchadam@gmail.com");

  container.innerHTML = validNotes.map((note) => {
    const canDelete = isSuperAdmin || (currentUser && note.userId === currentUser.uid);
    const expLabel = formatExpirationDate(note.expiresAt);
    const authorName = note.authorName || "Student";

    return `
      <div class="paperclip-note-entry" data-note-id="${escapeHtml(note.id)}">
        <div class="paperclip-note-top">
          <p class="paperclip-note-text">${escapeHtml(note.text)}</p>
          ${canDelete ? `
            <button type="button" class="paperclip-note-btn-del" data-note-id="${escapeHtml(note.id)}" title="Delete Note" aria-label="Delete note">
              <i class="fi fi-rr-trash"></i>
            </button>
          ` : ""}
        </div>
        <div class="paperclip-note-footer">
          <span class="paperclip-note-author" title="${escapeHtml(authorName)}">By ${escapeHtml(authorName)}</span>
          <span class="paperclip-note-exp" title="Expires at end of day">
            <i class="fi fi-rr-clock"></i> Exp: ${expLabel}
          </span>
        </div>
      </div>
    `;
  }).join("");

  // Attach delete handlers with confirmation
  container.querySelectorAll(".paperclip-note-btn-del").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const noteId = btn.dataset.noteId;
      if (!noteId) return;

      const confirmed = await showCustomConfirm(
        "Are you sure you want to delete this quick note?",
        "Delete Note",
        '<i class="fi fi-rr-trash"></i>',
        "Delete",
        "Cancel",
        true
      );
      if (!confirmed) return;

      // Optimistically remove & delay Firestore delete with Undo countdown
      const removedNote = currentQuickNotes.find((n) => n.id === noteId);
      currentQuickNotes = currentQuickNotes.filter((n) => n.id !== noteId);
      renderQuickNotes();
      try {
        localStorage.setItem("quill_q_quick_notes", JSON.stringify(currentQuickNotes));
      } catch (err) {}

      showUndoDeleteToast({
        message: "Deleted quick note",
        durationMs: 6000,
        onUndo: () => {
          if (removedNote && !currentQuickNotes.some((n) => n.id === removedNote.id)) {
            currentQuickNotes.unshift(removedNote);
          }
          renderQuickNotes();
          try {
            localStorage.setItem("quill_q_quick_notes", JSON.stringify(currentQuickNotes));
          } catch (err) {}
        },
        onCommit: async () => {
          if (!db) return;
          try {
            await db.collection("quickNotes").doc(noteId).delete();
          } catch (dbErr) {
            console.warn("Could not delete quick note from Firestore:", dbErr);
          }
        }
      });
    });
  });
}

function initQuickNotesManager() {
  const btnAdd = document.getElementById("btn-add-quick-note");
  const modal = document.getElementById("quick-note-modal");
  const modalClose = document.getElementById("modal-quick-note-close");
  const modalCancel = document.getElementById("modal-quick-note-cancel");
  const form = document.getElementById("quick-note-modal-form");
  const inputContent = document.getElementById("quick-note-text");
  const inputExpires = document.getElementById("quick-note-expires");

  // Mobile drawer elements
  const mobileTrigger = document.getElementById("mobile-quick-notes-trigger");
  const mobileClose = document.getElementById("mobile-notes-close-btn");
  const mobileBackdrop = document.getElementById("mobile-notes-backdrop");
  const subjectsSideWrap = document.getElementById("subjects-side-wrap");

  function openMobileQuickNotesModal() {
    if (subjectsSideWrap) subjectsSideWrap.classList.add("mobile-drawer-open");
    if (mobileBackdrop) mobileBackdrop.classList.add("active");
    if (mobileTrigger) mobileTrigger.classList.add("is-drawer-open");
    document.body.style.overflow = "hidden";

    // Mark notes as seen/read so red notification dot dismisses and note icon shows permanently
    const validNotes = currentQuickNotes.filter((n) => !isNoteExpired(n));
    try {
      localStorage.setItem("quill_q_notes_dismissed", "true");
      localStorage.setItem("quill_q_notes_dismissed_count", String(validNotes.length));
    } catch (e) {}

    updateMobileQuickNotesTrigger(validNotes);
  }

  function closeMobileQuickNotesModal() {
    if (subjectsSideWrap) subjectsSideWrap.classList.remove("mobile-drawer-open");
    if (mobileBackdrop) mobileBackdrop.classList.remove("active");
    if (mobileTrigger) mobileTrigger.classList.remove("is-drawer-open");
    document.body.style.overflow = "";

    const validNotes = currentQuickNotes.filter((n) => !isNoteExpired(n));
    updateMobileQuickNotesTrigger(validNotes);
  }

  if (mobileTrigger) {
    mobileTrigger.addEventListener("click", () => {
      if (subjectsSideWrap && subjectsSideWrap.classList.contains("mobile-drawer-open")) {
        closeMobileQuickNotesModal();
      } else {
        openMobileQuickNotesModal();
      }
    });
  }

  if (mobileClose) mobileClose.addEventListener("click", closeMobileQuickNotesModal);
  if (mobileBackdrop) mobileBackdrop.addEventListener("click", closeMobileQuickNotesModal);

  function openQuickNoteModal() {
    if (!modal) return;
    if (inputContent) inputContent.value = "";
    if (inputExpires) {
      // Default to 3 days from now
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 3);
      inputExpires.value = defaultDate.toISOString().split("T")[0];
      // Min date is today
      inputExpires.min = new Date().toISOString().split("T")[0];
    }
    modal.classList.remove("view-hidden");
    setTimeout(() => {
      if (inputContent) inputContent.focus();
    }, 60);
  }

  function closeQuickNoteModal() {
    if (modal) modal.classList.add("view-hidden");
  }

  if (btnAdd) btnAdd.addEventListener("click", openQuickNoteModal);
  if (modalClose) modalClose.addEventListener("click", closeQuickNoteModal);
  if (modalCancel) modalCancel.addEventListener("click", closeQuickNoteModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeQuickNoteModal();
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = inputContent ? inputContent.value.trim() : "";
      const expiresAt = inputExpires ? inputExpires.value : "";

      if (!text || !expiresAt) return;

      const user = currentUser || (auth && auth.currentUser);
      if (!user) {
        showCustomAlert("Please sign in to post a quick note.", "Sign In Required");
        return;
      }

      closeQuickNoteModal();

      const myGroup = getUserGroup(currentProfile);
      const myClass = getUserClassId(currentProfile);
      const noteId = "note_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6);
      const newNote = {
        id: noteId,
        classId: myClass,
        group: myGroup,
        text: text,
        expiresAt: expiresAt,
        userId: user.uid,
        authorName: (currentProfile && currentProfile.displayName) || user.displayName || user.email.split("@")[0],
        createdAt: new Date().toISOString()
      };

      // Optimistic update
      currentQuickNotes.unshift(newNote);
      renderQuickNotes();
      try {
        localStorage.setItem("quill_q_quick_notes", JSON.stringify(currentQuickNotes));
      } catch (err) {}

      if (db) {
        try {
          await db.collection("quickNotes").doc(noteId).set(newNote);
          if (typeof broadcastPushNotification === "function") {
            broadcastPushNotification({
              title: `📌 Pinned Note from ${newNote.authorName || "Classmate"}`,
              body: newNote.text || "Check the latest pinned note",
              targetView: "home",
              targetGroup: newNote.group || "grp1"
            });
          }
        } catch (dbErr) {
          console.error("Error creating quick note:", dbErr);
          showCustomAlert("Error saving quick note: " + (dbErr.message || "Permission denied"));
        }
      }
    });
  }

  // Local storage cached load
  const cached = localStorage.getItem("quill_q_quick_notes");
  if (cached) {
    try {
      const profile = currentProfile;
      const isSuperAdmin = isSuperAdminUser(profile);
      const isTeacher = profile && profile.role === "teacher";
      const myGroup = getUserGroup(profile);
      const userClass = getUserClassId(profile);
      currentQuickNotes = JSON.parse(cached).filter((n) => {
        if (isNoteExpired(n)) return false;
        if (!isSuperAdmin && !isTeacher) {
          const noteGroup = n.group || "grp1";
          const noteClass = n.classId || "2ang-aff";
          return noteGroup === myGroup && noteClass === userClass;
        }
        return true;
      });
      renderQuickNotes();
    } catch (e) {
      currentQuickNotes = [];
    }
  }

  // Periodic expiration prune every 30s
  setInterval(() => {
    const unexpired = currentQuickNotes.filter((n) => {
      if (isNoteExpired(n)) {
        if (db && currentUser && (n.userId === currentUser.uid || currentUser.email === "dodchadam@gmail.com")) {
          db.collection("quickNotes").doc(n.id).delete().catch(console.warn);
        }
        return false;
      }
      return true;
    });

    if (unexpired.length !== currentQuickNotes.length) {
      currentQuickNotes = unexpired;
      try {
        localStorage.setItem("quill_q_quick_notes", JSON.stringify(unexpired));
      } catch (err) {}
      renderQuickNotes();
    }
  }, 30000);
}

// Lazy wrapper: only connects /quickNotes listener once user visits Subjects view
let pendingQuickNotesUser = null;
function requestQuickNotesListener(user) {
  if (!user) {
    pendingQuickNotesUser = null;
    bindQuickNotesListener(null);
    return;
  }
  pendingQuickNotesUser = user;
  const viewSubjects = document.getElementById("view-subjects");
  if (viewSubjects && !viewSubjects.classList.contains("view-hidden")) {
    bindQuickNotesListener(user);
  }
}

// Attaches real-time listener to /quickNotes collection once user opens Subjects
function bindQuickNotesListener(user) {
  if (quickNotesUnsubscribe) {
    quickNotesUnsubscribe();
    quickNotesUnsubscribe = null;
  }

  isFirstQuickNotesSnapshot = true;

  if (user && db) {
    const profile = currentProfile;
    const isSuperAdmin = isSuperAdminUser(profile);
    const isTeacher = profile && profile.role === "teacher";
    const myGroup = getUserGroup(profile);
    const userClass = getUserClassId(profile);

    try {
      let query = db.collection("quickNotes");
      if (!isSuperAdmin && !isTeacher) {
        if (userClass && userClass !== "2ang-aff") {
          query = query.where("classId", "==", userClass).where("group", "==", myGroup);
        } else {
          query = query.where("group", "==", myGroup);
        }
      }
      quickNotesUnsubscribe = query.onSnapshot((snapshot) => {
          // Detect new notes added by classmates/teachers
          if (!isFirstQuickNotesSnapshot) {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                const noteData = change.doc.data();
                const noteClass = noteData.classId || "2ang-aff";
                const noteGroup = noteData.group || "grp1";
                if (!isSuperAdmin && !isTeacher && (noteClass !== userClass || noteGroup !== myGroup)) {
                  return;
                }
                if (noteData && noteData.userId !== (currentUser ? currentUser.uid : null) && !isNoteExpired(noteData)) {
                  playNotificationChime();
                  showInAppToast({
                    type: "info",
                    badge: "Quick Note",
                    icon: '<i class="fi fi-rr-clip"></i>',
                    title: `📌 Note from ${noteData.authorName || "Classmate"}`,
                    message: noteData.text || "",
                    meta: noteData.expiresAt ? `Expires: ${formatExpirationDate(noteData.expiresAt)}` : ""
                  });
                  sendSystemNotification(`📌 New Note from ${noteData.authorName || "Classmate"}`, {
                    body: noteData.text || "Added a quick note",
                    icon: "assets/icon-192.png",
                    badge: "assets/favicon-32x32-light.png",
                    tag: "quick-note-" + change.doc.id,
                    data: { url: "./index.html", targetView: "subjects" }
                  });
                }
              }
            });
          }
          isFirstQuickNotesSnapshot = false;

          const list = [];
          snapshot.forEach((doc) => {
            const noteData = doc.data();
            const noteClass = noteData.classId || "2ang-aff";
            const noteGroup = noteData.group || "grp1";
            if (!isSuperAdmin && !isTeacher && (noteClass !== userClass || noteGroup !== myGroup)) {
              return;
            }
            list.push({ id: doc.id, ...noteData });
          });

          // Sort by creation time newest first
          list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

          const active = [];
          list.forEach((n) => {
            if (isNoteExpired(n)) {
              if (currentUser && (n.userId === currentUser.uid || currentUser.email === "dodchadam@gmail.com")) {
                db.collection("quickNotes").doc(n.id).delete().catch(console.warn);
              }
            } else {
              active.push(n);
            }
          });

          currentQuickNotes = active;
          try {
            localStorage.setItem("quill_q_quick_notes", JSON.stringify(active));
          } catch (err) {}
          renderQuickNotes();
        }, (err) => {
          console.warn("Firestore quickNotes sync warning:", err);
        });
    } catch (e) {
      console.warn("Could not attach quickNotes listener:", e);
    }
  }
}

// --- Global Real-Time Omni-Search Engine (Lazy-Loaded Server Index, Instant Filter, Unified Dropdown & Overlay) ---
let currentSearchQuery = "";
let currentSearchFilterType = "all";

const GlobalOmniSearch = {
  docsIndex: [],
  isDocsLoading: false,
  hasDocsLoaded: false,
  lastFetchTime: 0,
  CACHE_TTL_MS: 5 * 60 * 1000,
  CACHE_KEY_PREFIX: "quill_q_search_docs_v5_",

  getActiveClass() {
    return (typeof currentActiveScheduleClass !== "undefined" && currentActiveScheduleClass)
      || (typeof currentUserProfile !== "undefined" && currentUserProfile && currentUserProfile.academicClass)
      || (typeof currentProfile !== "undefined" && currentProfile && currentProfile.academicClass)
      || "2ang-aff";
  },

  async lazyLoadServerDocs(force = false, explicitClassId = null) {
    const activeClass = explicitClassId || this.getActiveClass();
    if (this.isDocsLoading && this.loadingClassId === activeClass && this._inFlightPromise) {
      return this._inFlightPromise;
    }
    const now = Date.now();
    if (!force && this.hasDocsLoaded && this.loadedClassId === activeClass && (now - this.lastFetchTime < this.CACHE_TTL_MS)) {
      return this.docsIndex;
    }

    const storageKey = this.CACHE_KEY_PREFIX + activeClass;

    // Check sessionStorage / persistent localStorage cache for 0ms instant startup (ignores TTL when offline on iOS)
    if (!force) {
      try {
        const cachedRaw = sessionStorage.getItem(storageKey) || localStorage.getItem(storageKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          const isOffline = (typeof navigator !== "undefined" && navigator.onLine === false);
          if (parsed && Array.isArray(parsed.items) && parsed.items.length && (isOffline || (now - parsed.timestamp < this.CACHE_TTL_MS))) {
            this.docsIndex = parsed.items;
            this.hasDocsLoaded = true;
            this.loadedClassId = activeClass;
            this.lastFetchTime = parsed.timestamp;
            this.updateSpinners(false);
            return this.docsIndex;
          }
        }
      } catch (e) {}
    }

    if (typeof firebase === "undefined" || !firebase.apps || !firebase.apps.length) {
      return this.docsIndex;
    }

    this.isDocsLoading = true;
    this.loadingClassId = activeClass;
    this.updateSpinners(true);

    const runFetch = async () => {

    try {
      const firestoreDb = firebase.firestore();

      // Fast path: 1-read lightweight per-class metadata index (skips 14-subject full-body scan!)
      if (!force) {
        try {
          const idxPromise = firestoreDb.collection("classDocIndex").doc(activeClass).get();
          const idxSnap = window.QuillNet && typeof window.QuillNet.withTimeout === "function"
            ? await window.QuillNet.withTimeout(idxPromise, 3500, "Search index")
            : await idxPromise;
          if (idxSnap && idxSnap.exists) {
            const idxData = idxSnap.data();
            if (idxData && idxData.version === 2 && Array.isArray(idxData.items) && idxData.items.length > 0) {
              this.docsIndex = idxData.items;
              this.hasDocsLoaded = true;
              this.loadedClassId = activeClass;
              this.lastFetchTime = Date.now();
              try {
                const serializedIdx = JSON.stringify({
                  timestamp: this.lastFetchTime,
                  items: this.docsIndex
                });
                try { sessionStorage.setItem(storageKey, serializedIdx); } catch (e) {}
                try { localStorage.setItem(storageKey, serializedIdx); } catch (e) {}
              } catch (e) {}
              return this.docsIndex;
            }
          }
        } catch (idxErr) {}
      }

      const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
        ? window.AcademicRegistry.getSubjectsForClass(activeClass)
        : [];

      const subjectList = (subjects && subjects.length) ? subjects : [
        { id: "writing", name: "Writing" },
        { id: "literary_trends", name: "Literary Trends" },
        { id: "british_history", name: "British History" },
        { id: "drama", name: "Drama" },
        { id: "novel", name: "Novel" },
        { id: "poetry", name: "Poetry" },
        { id: "financial_english_1", name: "Financial English 1" },
        { id: "linguistics", name: "Linguistics" }
      ];

      const fetchPromises = subjectList.map(async (subj) => {
        try {
          const docPath = (activeClass && activeClass !== "2ang-aff")
            ? `${activeClass}_${subj.id}`
            : subj.id;

          const snapshot = await firestoreDb.collection("subjects")
            .doc(docPath)
            .collection("documents")
            .limit(25)
            .get();

          const items = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (d.isPublished === false) return;
            items.push({
              id: docSnap.id,
              subjectId: subj.id,
              subjectName: subj.name,
              classId: activeClass,
              title: d.title || "Untitled",
              excerpt: d.excerpt || (d.text ? d.text.slice(0, 120) : ""),
              docType: d.docType === "exercise" ? "exercise" : "doc",
              renderMode: d.renderMode || null,
              coverImage: (() => {
                if (d.coverImage && typeof d.coverImage === "string" && /^https:\/\//.test(d.coverImage)) {
                  return d.coverImage;
                }
                if (d.renderMode === "html_page" && typeof d.htmlContent === "string") {
                  const m = d.htmlContent.match(/<img[^>]+src\s*=\s*["']?(https:\/\/[^\s"'<>]+)["']?/i);
                  if (m && m[1]) return m[1];
                }
                if (d.content) {
                  try {
                    const parsed = typeof d.content === "string" ? JSON.parse(d.content) : d.content;
                    const blocks = Array.isArray(parsed)
                      ? parsed
                      : (parsed && Array.isArray(parsed.pages) ? parsed.pages.flatMap((p) => p.blocks || []) : []);
                    const findImg = (arr) => {
                      if (!Array.isArray(arr)) return "";
                      for (const b of arr) {
                        if (b && b.type === "image" && b.props && typeof b.props.url === "string" && /^https:\/\//.test(b.props.url)) {
                          return b.props.url;
                        }
                        if (b && Array.isArray(b.children)) {
                          const nested = findImg(b.children);
                          if (nested) return nested;
                        }
                      }
                      return "";
                    };
                    return findImg(blocks) || null;
                  } catch (e) {}
                }
                return null;
              })(),
              authorName: d.authorName || "Faculty",
              createdAt: (d.createdAt && d.createdAt.toMillis)
                ? d.createdAt.toMillis()
                : (typeof d.createdAt === "number"
                  ? d.createdAt
                  : ((d.updatedAt && d.updatedAt.toMillis)
                    ? d.updatedAt.toMillis()
                    : (typeof d.updatedAt === "number" ? d.updatedAt : 0))),
              updatedAt: (d.updatedAt && d.updatedAt.toMillis)
                ? d.updatedAt.toMillis()
                : ((d.createdAt && d.createdAt.toMillis)
                  ? d.createdAt.toMillis()
                  : (typeof d.updatedAt === "number" ? d.updatedAt : (typeof d.createdAt === "number" ? d.createdAt : 0)))
            });
          });
          return items;
        } catch (subErr) {
          return [];
        }
      });

      const results = await Promise.all(fetchPromises);
      this.docsIndex = results.flat();
      this.hasDocsLoaded = true;
      this.loadedClassId = activeClass;
      this.lastFetchTime = Date.now();

      try {
        const serializedIdx = JSON.stringify({
          timestamp: this.lastFetchTime,
          items: this.docsIndex
        });
        try { sessionStorage.setItem(storageKey, serializedIdx); } catch (e) {}
        try { localStorage.setItem(storageKey, serializedIdx); } catch (e) {}
      } catch (e) {}

      // Best-effort populate the lightweight 1-read metadata index for future visits
      try {
        firestoreDb.collection("classDocIndex").doc(activeClass).set({
          version: 2,
          items: this.docsIndex.slice(0, 300),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => {});
      } catch (idxWriteErr) {}

    } catch (err) {
      console.warn("GlobalOmniSearch: error loading server docs", err);
    } finally {
      this.isDocsLoading = false;
      this._inFlightPromise = null;
      this.updateSpinners(false);
      this.refreshActiveResults();
      if (window.SubjectUnreadTracker) {
        SubjectUnreadTracker.refreshDOM(activeClass);
      }
    }

    return this.docsIndex;
    };

    this._inFlightPromise = runFetch();
    return this._inFlightPromise;
  },

  updateSpinners(show) {
    const spinner = document.getElementById("omni-search-spinner");
    if (spinner) spinner.classList.toggle("view-hidden", !show);
  },

  refreshActiveResults() {
    const modal = document.getElementById("omni-search-modal");
    if (modal && !modal.classList.contains("view-hidden")) {
      this.renderResults(currentSearchQuery);
    }
  },

  highlight(text, query) {
    if (!text) return "";
    const cleanText = String(text);
    if (!query) return escapeHtml(cleanText);
    const tokens = query.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return escapeHtml(cleanText);

    const pattern = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    return escapeHtml(cleanText).replace(new RegExp(`(${pattern})`, "gi"), "<mark class=\"search-match\">$1</mark>");
  },

  search(query, filterType = "all") {
    const q = (query || "").trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const activeClass = this.getActiveClass();
    const results = [];

    const getScore = (text) => {
      if (!text) return 0;
      const lower = String(text).toLowerCase();
      if (!tokens.length) return 1;
      let matchedCount = 0;
      let score = 0;
      tokens.forEach(tok => {
        const idx = lower.indexOf(tok);
        if (idx !== -1) {
          matchedCount++;
          if (idx === 0) score += 35;
          else score += 15;
        }
      });
      return matchedCount === tokens.length ? score : 0;
    };

    // 1. Subjects
    if (filterType === "all" || filterType === "subjects") {
      const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
        ? window.AcademicRegistry.getSubjectsForClass(activeClass)
        : [];
      subjects.forEach(subj => {
        const score = Math.max(
          getScore(subj.name) * 2,
          getScore(subj.code) * 1.5,
          getScore(subj.teacher),
          getScore(subj.category)
        );
        if (score > 0 || (!q && filterType === "subjects")) {
          results.push({
            type: "subject",
            id: subj.id,
            title: subj.name,
            badge: "Subject",
            desc: `${subj.code ? subj.code + " • " : ""}${subj.teacher || "Teaching Faculty"}`,
            meta: `${subj.category || "Core Subject"} • Salle ${subj.room || "15"}`,
            color: subj.color || "",
            timestamp: 0,
            score: score + 50,
            onSelect: () => {
              if (window.SubjectUnreadTracker) {
                SubjectUnreadTracker.markVisited(activeClass, subj.id);
              }
              window.location.href = `subject.html?subject=${encodeURIComponent(subj.id)}&class=${encodeURIComponent(activeClass)}`;
            }
          });
        }
      });
    }

    // 2. Server Docs & Exercises (Lazy-Loaded)
    if (filterType === "all" || filterType === "docs" || filterType === "exercises") {
      this.docsIndex.forEach(doc => {
        if (filterType === "docs" && doc.docType !== "doc") return;
        if (filterType === "exercises" && doc.docType !== "exercise") return;

        const score = Math.max(
          getScore(doc.title) * 2.5,
          getScore(doc.excerpt) * 1.2,
          getScore(doc.subjectName),
          getScore(doc.authorName)
        );
        if (score > 0 || (!q && (filterType === "docs" || filterType === "exercises"))) {
          const isEx = doc.docType === "exercise";
          const isHtml = doc.renderMode === "html_page";
          const isPdf = doc.renderMode === "pdf_doc";
          const itemType = isPdf ? "pdf" : (isHtml ? "html" : (isEx ? "exercise" : "doc"));
          const badgeLabel = isPdf ? "PDF" : (isHtml ? (isEx ? "Interactive" : "Full Page") : (isEx ? "Exercise" : "Notes"));
          const coverImg = (typeof doc.coverImage === "string" && /^https:\/\//.test(doc.coverImage)) ? doc.coverImage : "";
          const ts = doc.updatedAt || doc.createdAt || 0;
          results.push({
            type: itemType,
            id: doc.id,
            title: doc.title,
            badge: badgeLabel,
            coverImage: coverImg,
            timestamp: typeof ts === "number" ? ts : (ts && typeof ts.toMillis === "function" ? ts.toMillis() : 0),
            desc: doc.excerpt || (isEx ? "Interactive practice exercise" : "Subject lecture notes & summary"),
            meta: `${doc.subjectName} • ${doc.authorName || "Faculty"}${ts ? ` • ${formatRecentTime(ts)}` : ""}`,
            score: score + (isEx ? 45 : 40),
            onSelect: () => {
              if (window.SubjectUnreadTracker) {
                SubjectUnreadTracker.markVisited(activeClass, doc.subjectId);
              }
              const exParam = isEx ? "&type=exercise" : "";
              window.location.href = `editor.html?subject=${encodeURIComponent(doc.subjectId)}&docId=${encodeURIComponent(doc.id)}${exParam}&class=${encodeURIComponent(activeClass)}`;
            }
          });
        }
      });
    }

    // 3. Homework & Tasks
    if (filterType === "all" || filterType === "homework") {
      const tasks = Array.isArray(currentTasks) ? currentTasks : [];
      tasks.forEach(task => {
        const score = Math.max(
          getScore(task.title) * 2,
          getScore(task.desc),
          getScore(task.subject)
        );
        if (score > 0 || (!q && filterType === "homework")) {
          const isDone = task.status === "completed" || task.status === "done";
          results.push({
            type: "homework",
            id: task.id,
            title: task.title,
            badge: isDone ? "Done" : (task.due ? "Due " + task.due : "Homework"),
            desc: task.desc || "Class assignment & reminders",
            meta: `${task.subject || "General"} • ${isDone ? "Completed" : "Pending"}`,
            score: score + 35,
            onSelect: () => {
              switchView("homeworks");
              highlightHomeworkItem(task.id);
            }
          });
        }
      });
    }

    const sortSelect = document.getElementById("omni-search-sort");
    const sortMode = sortSelect ? sortSelect.value : "relevance";
    if (sortMode === "newest") {
      results.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0) || b.score - a.score);
    } else if (sortMode === "oldest") {
      results.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0) || b.score - a.score);
    } else if (sortMode === "az") {
      results.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    } else {
      results.sort((a, b) => b.score - a.score);
    }
    return results;
  },

  renderResults(query) {
    const listEl = document.getElementById("omni-search-results-list");
    const countEl = document.getElementById("omni-search-count");
    const clearBtn = document.getElementById("omni-search-clear-btn");
    const q = (query || "").trim();
    if (clearBtn) clearBtn.classList.toggle("view-hidden", !q);
    if (!listEl) return;

    const results = this.search(q, currentSearchFilterType);

    // Empty query on "All" -> show recent docs cleanly, or a minimal prompt if none loaded yet
    if (!q && currentSearchFilterType === "all") {
      const activeClass = currentActiveScheduleClass || "2ang-aff";
      const recentDocs = (Array.isArray(this.docsIndex) ? this.docsIndex : [])
        .filter((d) => !d.classId || d.classId === activeClass)
        .sort((a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0))
        .slice(0, 6);

      if (recentDocs.length > 0) {
        if (countEl) countEl.textContent = "Recent";
        listEl.innerHTML = recentDocs.map((doc, idx) => {
          const isEx = doc.docType === "exercise";
          const isHtml = doc.renderMode === "html_page";
          const isPdf = doc.renderMode === "pdf_doc";
          const icon = isPdf ? "fi-rr-file-pdf" : (isHtml ? "fi-rr-globe" : (isEx ? "fi-rr-edit" : "fi-rr-document"));
          const itemType = isPdf ? "pdf" : (isHtml ? "html" : (isEx ? "exercise" : "doc"));
          const coverImg = (typeof doc.coverImage === "string" && /^https:\/\//.test(doc.coverImage)) ? doc.coverImage : "";
          const docTime = doc.createdAt || doc.updatedAt || 0;
          return `
            <div class="search-result-item ${idx === 0 ? "is-selected" : ""}" data-recent-idx="${idx}" tabindex="0" role="button">
              <div class="search-result-icon icon-${itemType}${coverImg ? " has-thumb" : ""}">
                ${coverImg
                  ? `<img src="${escapeHtml(coverImg)}" alt="" class="search-result-thumb" loading="lazy" decoding="async" />`
                  : `<i class="fi ${icon}"></i>`}
              </div>
              <div class="search-result-content">
                <div class="search-result-header">
                  <span class="search-result-title">${escapeHtml(doc.title || "Untitled")}</span>
                </div>
                <div class="search-result-meta">${escapeHtml(doc.subjectName || "Subject")}${docTime ? ` · ${escapeHtml(formatRecentTime(docTime))}` : ""}</div>
              </div>
              <i class="fi fi-rr-angle-small-right search-result-arrow"></i>
            </div>
          `;
        }).join("");

        listEl.querySelectorAll(".search-result-item").forEach((itemEl) => {
          const idx = parseInt(itemEl.dataset.recentIdx, 10);
          const doc = recentDocs[idx];
          if (doc) {
            itemEl.addEventListener("click", () => {
              closeOmniSearch();
              if (window.SubjectUnreadTracker) {
                SubjectUnreadTracker.markVisited(activeClass, doc.subjectId);
              }
              const exParam = doc.docType === "exercise" ? "&type=exercise" : "";
              window.location.href = `editor.html?subject=${encodeURIComponent(doc.subjectId)}&docId=${encodeURIComponent(doc.id)}${exParam}&class=${encodeURIComponent(activeClass)}`;
            });
          }
        });
        return;
      }

      if (countEl) countEl.textContent = "";
      listEl.innerHTML = `
        <div class="search-empty-state">
          <div class="search-empty-text">Type to search docs, exercises, subjects, or homework.</div>
        </div>
      `;
      return;
    }

    // Zero matches state
    if (!results.length) {
      if (countEl) countEl.textContent = "0 results";
      listEl.innerHTML = `
        <div class="search-empty-state">
          <div class="search-empty-title">No results found</div>
          <div class="search-empty-text">${q ? `Nothing matched "${escapeHtml(q)}". Try a different keyword.` : "No items in this category yet."}</div>
        </div>
      `;
      return;
    }

    if (countEl) {
      countEl.textContent = `${results.length} result${results.length === 1 ? "" : "s"}`;
    }

    const typeIcons = {
      doc: "fi-rr-document",
      exercise: "fi-rr-edit",
      html: "fi-rr-globe",
      pdf: "fi-rr-file-pdf",
      subject: "fi-rr-books",
      homework: "fi-rr-list-check",
      schedule: "fi-rr-calendar-clock"
    };

    listEl.innerHTML = results.slice(0, 30).map((item, idx) => {
      const hasThumb = Boolean(item.coverImage);
      const customStyle = (!hasThumb && item.type === "subject" && item.color)
        ? `style="background: ${escapeHtml(item.color)}22; color: ${escapeHtml(item.color)};"`
        : "";
      return `
      <div class="search-result-item ${idx === 0 ? "is-selected" : ""}" data-index="${idx}" tabindex="0" role="button">
        <div class="search-result-icon icon-${item.type}${hasThumb ? " has-thumb" : ""}" ${customStyle}>
          ${hasThumb
            ? `<img src="${escapeHtml(item.coverImage)}" alt="" class="search-result-thumb" loading="lazy" decoding="async" />`
            : `<i class="fi ${typeIcons[item.type] || "fi-rr-search"}"></i>`}
        </div>
        <div class="search-result-content">
          <div class="search-result-header">
            <span class="search-result-title">${this.highlight(item.title, q)}</span>
            <span class="search-result-badge badge-${item.type}">${escapeHtml(item.badge)}</span>
          </div>
          <div class="search-result-meta">${escapeHtml(item.meta || item.desc || "")}</div>
        </div>
        <i class="fi fi-rr-angle-small-right search-result-arrow"></i>
      </div>
    `;
    }).join("");

    listEl.querySelectorAll(".search-result-item").forEach(itemEl => {
      const idx = parseInt(itemEl.dataset.index, 10);
      const match = results[idx];
      if (match) {
        itemEl.addEventListener("click", () => {
          closeOmniSearch();
          match.onSelect();
        });
      }
    });
  }
};

function setSearchFilterType(type) {
  currentSearchFilterType = type || "all";
  const typeSelect = document.getElementById("omni-search-type-select");
  if (typeSelect && typeSelect.value !== currentSearchFilterType) {
    typeSelect.value = currentSearchFilterType;
  }
  GlobalOmniSearch.refreshActiveResults();
}

(function bindOmniSearchSelects() {
  const attach = () => {
    const typeSel = document.getElementById("omni-search-type-select");
    if (typeSel && !typeSel.dataset.bound) {
      typeSel.dataset.bound = "1";
      typeSel.addEventListener("change", () => setSearchFilterType(typeSel.value));
    }
    const sortSel = document.getElementById("omni-search-sort");
    if (sortSel && !sortSel.dataset.bound) {
      sortSel.dataset.bound = "1";
      sortSel.addEventListener("change", () => GlobalOmniSearch.refreshActiveResults());
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attach);
  else attach();
})();

function openOmniSearch() {
  const modal = document.getElementById("omni-search-modal");
  const input = document.getElementById("omni-search-input");
  if (!modal) return;
  modal.classList.remove("view-hidden");
  document.body.style.overflow = "hidden";
  GlobalOmniSearch.renderResults(input ? input.value : "");
  GlobalOmniSearch.lazyLoadServerDocs();
  if (input) {
    setTimeout(() => {
      try {
        input.focus();
        input.select();
      } catch (err) {}
    }, 30);
  }
}

function closeOmniSearch() {
  const modal = document.getElementById("omni-search-modal");
  if (!modal) return;
  modal.classList.add("view-hidden");
  document.body.style.overflow = "";
}

function closeAllSearch() {
  closeOmniSearch();
}

function highlightHomeworkItem(taskId) {
  setTimeout(() => {
    const card = document.querySelector(`[data-task-id="${taskId}"]`) || document.getElementById(`hw-task-${taskId}`);
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.classList.add("item-pulse-highlight");
      setTimeout(() => card.classList.remove("item-pulse-highlight"), 2500);
    }
  }, 120);
}

function reapplySearchFilter() {
  GlobalOmniSearch.refreshActiveResults();
}

function initSearch() {
  const desktopSearchBtn = document.getElementById("desktop-search-pill-btn");
  const mobileSearchBtn = document.getElementById("mobile-search-toggle-btn");
  const omniModal = document.getElementById("omni-search-modal");
  const omniDialog = document.getElementById("omni-search-dialog");
  const omniInput = document.getElementById("omni-search-input");
  const omniClearBtn = document.getElementById("omni-search-clear-btn");
  const omniCloseBtn = document.getElementById("omni-search-close-btn");

  let debounceTimer = null;

  const onSearchQueryChanged = (val) => {
    currentSearchQuery = val || "";
    if (omniClearBtn) {
      omniClearBtn.classList.toggle("view-hidden", !currentSearchQuery);
    }
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      GlobalOmniSearch.renderResults(currentSearchQuery);
    }, 90);
  };

  // --- Filter Pills Binding ---
  document.querySelectorAll(".search-filter-pill").forEach(pill => {
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      const type = pill.dataset.type || "all";
      setSearchFilterType(type);
    });
  });

  // --- Trigger buttons ---
  if (desktopSearchBtn) {
    desktopSearchBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openOmniSearch();
    });
  }

  if (mobileSearchBtn) {
    mobileSearchBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openOmniSearch();
    });
  }

  if (omniCloseBtn) {
    omniCloseBtn.addEventListener("click", (e) => {
      e.preventDefault();
      closeOmniSearch();
    });
  }

  if (omniClearBtn) {
    omniClearBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (omniInput) {
        omniInput.value = "";
        onSearchQueryChanged("");
        omniInput.focus();
      }
    });
  }

  // Prevent dialog click from closing modal, close when clicking backdrop overlay
  if (omniDialog) {
    omniDialog.addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }
  if (omniModal) {
    omniModal.addEventListener("click", (e) => {
      if (e.target === omniModal) {
        closeOmniSearch();
      }
    });
  }

  // Input listeners
  if (omniInput) {
    omniInput.addEventListener("input", (e) => {
      onSearchQueryChanged(e.target.value);
    });

    omniInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeOmniSearch();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = omniModal ? Array.from(omniModal.querySelectorAll(".search-result-item")) : [];
        if (!items.length) return;
        const curIdx = items.findIndex(it => it.classList.contains("is-selected"));
        let nextIdx = 0;
        if (e.key === "ArrowDown") {
          nextIdx = curIdx < items.length - 1 ? curIdx + 1 : 0;
        } else {
          nextIdx = curIdx > 0 ? curIdx - 1 : items.length - 1;
        }
        items.forEach((it, i) => it.classList.toggle("is-selected", i === nextIdx));
        if (items[nextIdx]) {
          items[nextIdx].scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = omniModal ? omniModal.querySelector(".search-result-item.is-selected") : null;
        if (selected) {
          selected.click();
        }
      }
    });
  }

  // Global Keyboard Shortcuts (Ctrl+K, Cmd+K, and Escape)
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (omniModal && !omniModal.classList.contains("view-hidden")) {
        closeOmniSearch();
      } else {
        openOmniSearch();
      }
    } else if (e.key === "Escape") {
      if (omniModal && !omniModal.classList.contains("view-hidden")) {
        closeOmniSearch();
      }
    }
  });
}

// --- Firebase & User Profile Management ---
var firebaseConfig = window.firebaseConfig || {
  projectId: "quill-q-dodch",
  appId: "1:648049411331:web:880ce305ebe145df9e9536",
  storageBucket: "quill-q-dodch.firebasestorage.app",
  apiKey: "AIzaSyBhOd39WoozsZBCrCRjQt1D23uoTJqqZgk",
  authDomain: "quill-q-dodch.firebaseapp.com",
  messagingSenderId: "648049411331",
  projectNumber: "648049411331",
  vapidKey: "BFYzADoTQ1yCuaWyT00HXmt06FFxJ1xgW8Af7xrskV3-i51JYoL6idPnTnPqZAMRuyMl6D5tYebZ5ZWGmGcIyYw",
  pushEndpoint: "https://quill-push-dispatcher.dodchadam.workers.dev"
};
window.firebaseConfig = firebaseConfig;

let auth = null;
let db = null;
let currentUser = null;
let currentProfile = null;

function navigateToDashboard() {
  const profile = currentProfile;
  const isSuperAdmin = isSuperAdminUser(profile);
  const isApproved = profile && (profile.status === "approved" || isSuperAdmin);

  // Hard barrier: if not approved and not super admin, route immediately to pending page
  if (profile && !isApproved) {
    navigateToPendingApproval(profile);
    return;
  }

  document.documentElement.classList.add("authed-start");
  const landingPage = document.getElementById("landing-page");
  const authPage = document.getElementById("auth-page");
  const pendingPage = document.getElementById("pending-approval-page");
  const dashboardApp = document.getElementById("dashboard-app");

  if (landingPage) landingPage.classList.add("landing-hidden");
  if (authPage) authPage.classList.add("landing-hidden");
  if (pendingPage) pendingPage.classList.add("view-hidden");
  if (dashboardApp) {
    dashboardApp.classList.remove("dashboard-hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      checkTimelineMarquees();
      updateTodayStatus();

      // Auto-switch to view specified in URL query param (e.g. ?view=chat, ?view=homeworks, ?view=approvals)
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const targetViewParam = urlParams.get("view") || urlParams.get("targetView");
        if (targetViewParam && typeof switchView === "function") {
          const navItem = document.getElementById(`nav-${targetViewParam}`);
          if (navItem) {
            document.querySelectorAll(".nav-item").forEach((i) => i.classList.remove("active"));
            navItem.classList.add("active");
          }
          switchView(targetViewParam);
        }
        if (urlParams.get("search") === "1" && typeof openOmniSearch === "function") {
          setTimeout(() => openOmniSearch(), 80);
        }
      } catch (e) {}
    }, 50);
  }
}

function navigateToLanding() {
  document.documentElement.classList.remove("authed-start");
  const landingPage = document.getElementById("landing-page");
  const authPage = document.getElementById("auth-page");
  const pendingPage = document.getElementById("pending-approval-page");
  const dashboardApp = document.getElementById("dashboard-app");

  if (authPage) authPage.classList.add("landing-hidden");
  if (pendingPage) pendingPage.classList.add("view-hidden");
  if (dashboardApp) dashboardApp.classList.add("dashboard-hidden");
  if (landingPage) {
    landingPage.classList.remove("landing-hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function navigateToAuth() {
  document.documentElement.classList.remove("authed-start");
  const landingPage = document.getElementById("landing-page");
  const authPage = document.getElementById("auth-page");
  const pendingPage = document.getElementById("pending-approval-page");
  const dashboardApp = document.getElementById("dashboard-app");

  if (landingPage) landingPage.classList.add("landing-hidden");
  if (pendingPage) pendingPage.classList.add("view-hidden");
  if (dashboardApp) dashboardApp.classList.add("dashboard-hidden");
  if (authPage) {
    authPage.classList.remove("landing-hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Show Step 1 (Sign in) by default unless user is already in onboarding
  const stepSignin = document.getElementById("auth-step-signin");
  const stepOnboarding = document.getElementById("auth-step-onboarding");
  if (stepSignin) stepSignin.classList.remove("view-hidden");
  if (stepOnboarding) stepOnboarding.classList.add("view-hidden");
}

function navigateToPendingApproval(profile) {
  document.documentElement.classList.remove("authed-start");
  const landingPage = document.getElementById("landing-page");
  const authPage = document.getElementById("auth-page");
  const pendingPage = document.getElementById("pending-approval-page");
  const dashboardApp = document.getElementById("dashboard-app");

  if (landingPage) landingPage.classList.add("landing-hidden");
  if (authPage) authPage.classList.add("landing-hidden");
  if (dashboardApp) dashboardApp.classList.add("dashboard-hidden");

  if (pendingPage) {
    pendingPage.classList.remove("view-hidden");
    const pName = document.getElementById("pending-user-name");
    const pFullName = document.getElementById("pending-user-fullname");
    const pRoleBadge = document.getElementById("pending-user-role-badge");
    const pAvatar = document.getElementById("pending-user-avatar");

    const displayName = profile ? (profile.displayName || profile.firstName || "there") : "there";
    const firstName = displayName.split(" ")[0];
    const roleText = (profile && profile.role === "teacher") ? "Teacher" : "Student";
    const academicText = profile ? (profile.academicDetail || "English Business Grp 1") : "English Business Grp 1";
    const status = (profile && profile.status) || "pending";

    const pIcon = document.getElementById("pending-status-icon");
    const pTitle = document.getElementById("pending-status-title");
    const pSub = document.getElementById("pending-status-subtitle");
    const pPill = document.getElementById("pending-status-pill");
    const pNote = document.getElementById("pending-status-note");

    if (status === "revoked") {
      if (pIcon) { pIcon.style.color = "#dc2626"; pIcon.innerHTML = '<i class="fi fi-rr-ban"></i>'; }
      if (pTitle) pTitle.textContent = "Access Revoked";
      if (pSub) pSub.innerHTML = `Hi <strong id="pending-user-name">${escapeHtml(firstName)}</strong>, your access to Quill-Q has been revoked by the administrator. This may have occurred due to a violation of workspace rules or guidelines.`;
      if (pPill) {
        pPill.style.color = "#dc2626";
        pPill.style.background = "#fee2e2";
        pPill.style.borderColor = "#fecaca";
        pPill.innerHTML = '<i class="fi fi-rr-ban" style="font-size: 11px;"></i> Access Revoked';
      }
      if (pNote) pNote.textContent = "If you believe this was a mistake or would like to appeal, please contact the administrator.";
    } else if (status === "declined") {
      if (pIcon) { pIcon.style.color = "#dc2626"; pIcon.innerHTML = '<i class="fi fi-rr-cross-circle"></i>'; }
      if (pTitle) pTitle.textContent = "Registration Declined";
      if (pSub) pSub.innerHTML = `Hi <strong id="pending-user-name">${escapeHtml(firstName)}</strong>, your registration request was not approved by the administrator.`;
      if (pPill) {
        pPill.style.color = "#dc2626";
        pPill.style.background = "#fee2e2";
        pPill.style.borderColor = "#fecaca";
        pPill.innerHTML = '<i class="fi fi-rr-cross-circle" style="font-size: 11px;"></i> Declined';
      }
      if (pNote) pNote.textContent = "Please reach out to your teacher or administrator for assistance.";
    } else {
      if (pIcon) { pIcon.style.color = "#e89838"; pIcon.innerHTML = '<i class="fi fi-rr-time-quarter-to"></i>'; }
      if (pTitle) pTitle.textContent = "Approval in Progress!";
      if (pSub) pSub.innerHTML = `Welcome to Quill-Q, <strong id="pending-user-name">${escapeHtml(firstName)}</strong>! Your profile has been submitted and is currently waiting for admin approval from <strong>Adam</strong>.`;
      if (pPill) {
        pPill.style.color = "#d97706";
        pPill.style.background = "#fef3c7";
        pPill.style.borderColor = "#fde68a";
        pPill.innerHTML = '<i class="fi fi-rr-clock" style="font-size: 11px;"></i> Pending Review';
      }
      if (pNote) pNote.textContent = "Once the admin approves your account, you'll get immediate access to all lectures, docs, and homework sync.";
    }

    if (pFullName) pFullName.textContent = displayName;
    if (pRoleBadge) pRoleBadge.textContent = `${roleText} • ${academicText}`;
    if (pAvatar && profile && profile.photoURL) pAvatar.src = profile.photoURL;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function applyProfileToUI(profile) {
  const homeAvatar = document.getElementById("home-greeting-avatar");
  const homeName = document.getElementById("home-greeting-name");
  const homeRoleIcon = document.getElementById("home-user-role-icon");
  const homeRoleText = document.getElementById("home-user-role-text");
  const homeRoleAcademic = document.getElementById("home-user-academic");
  const sideAvatar = document.getElementById("sidebar-user-avatar");
  const sideName = document.getElementById("sidebar-user-name");
  const sideRole = document.getElementById("sidebar-user-role");
  const btnGetStarted = document.getElementById("btn-get-started");

  if (!profile) {
    if (homeAvatar) {
      homeAvatar.src = "assets/avatar.jpg";
      homeAvatar.alt = "Default avatar";
    }
    if (homeName) homeName.textContent = "Student";
    if (homeRoleIcon) homeRoleIcon.innerHTML = '<i class="fi fi-sr-graduation-cap"></i>';
    if (homeRoleText) homeRoleText.textContent = "Student";
    if (homeRoleAcademic) homeRoleAcademic.textContent = "English Business Grp 1";
    if (sideAvatar) {
      sideAvatar.src = "assets/avatar.jpg";
      sideAvatar.alt = "Default avatar";
    }
    const mobileTopAvatar = document.getElementById("mobile-top-avatar");
    if (mobileTopAvatar) {
      mobileTopAvatar.src = "assets/avatar.jpg";
      mobileTopAvatar.alt = "Default avatar";
    }
    if (sideName) sideName.textContent = "Student";
    if (sideRole) sideRole.textContent = "Student • English Business Grp 1";
    if (btnGetStarted) btnGetStarted.textContent = "Get Started";
    const navAdmin = document.getElementById("nav-admin");
    if (navAdmin) navAdmin.classList.add("view-hidden");
    const navApprovals = document.getElementById("nav-approvals");
    const hubApprovals = document.getElementById("mobile-hub-card-approvals");
    if (navApprovals) navApprovals.classList.add("view-hidden");
    if (hubApprovals) hubApprovals.classList.add("view-hidden");
    if (typeof bindTeacherApprovalsListener === "function") {
      bindTeacherApprovalsListener(null, null);
    }
    const adminCta = document.getElementById("profile-admin-cta");
    if (adminCta) adminCta.classList.add("view-hidden");
    return;
  }

  const isAdmin = isSuperAdminUser(profile);
  const isTeacher = profile.role === "teacher";
  const roleDisplay = isAdmin ? "Admin" : (isTeacher ? "Teacher" : "Student");
  const academicDisplay = isAdmin ? "Administrator" : (profile.academicDetail || (isTeacher ? "Teaching Faculty" : "English Business Grp 1"));
  const displayName = (profile.displayName || (profile.firstName ? `${profile.firstName} ${profile.surname || ""}`.trim() : "") || (isAdmin ? "Adam" : (isTeacher ? "Professor" : "Student"))).trim();
  const firstName = profile.firstName || displayName.split(" ")[0] || displayName;
  const greetingName = isAdmin ? displayName : (isTeacher ? (displayName.startsWith("Prof") ? displayName : `Prof. ${displayName}`) : firstName);
  const avatarUrl = profile.photoURL || "assets/avatar.jpg";

  // Keep public classmate directory synced (strictly NO email)
  if (currentUser && profile && profile.status === "approved") {
    syncPublicMemberProfile(currentUser, profile);
  }

  // Update Home Greeting
  if (homeAvatar) {
    homeAvatar.src = avatarUrl;
    homeAvatar.alt = displayName;
  }
  if (homeName) homeName.textContent = greetingName;
  if (homeRoleIcon) {
    homeRoleIcon.innerHTML = isAdmin ? '<i class="fi fi-sr-shield-check"></i>' : (isTeacher ? '<i class="fi fi-sr-chalkboard-user"></i>' : '<i class="fi fi-sr-graduation-cap"></i>');
  }
  if (homeRoleText) homeRoleText.textContent = roleDisplay;
  if (homeRoleAcademic) homeRoleAcademic.textContent = academicDisplay;

  // Update Sidebar User Card
  if (sideAvatar) {
    sideAvatar.src = avatarUrl;
    sideAvatar.alt = displayName;
  }
  const mobileTopAvatarActive = document.getElementById("mobile-top-avatar");
  if (mobileTopAvatarActive) {
    mobileTopAvatarActive.src = avatarUrl;
    mobileTopAvatarActive.alt = displayName;
  }
  if (sideName) sideName.textContent = displayName;
  if (sideRole) sideRole.textContent = `${roleDisplay} • ${academicDisplay}`;

  // Update Teacher Student Approvals / Student Classmates nav item & live notifications listener
  const navApprovals = document.getElementById("nav-approvals");
  const hubApprovals = document.getElementById("mobile-hub-card-approvals");
  const isApprovedStudent = !(isAdmin || isTeacher) && profile.status === "approved";
  const setApprovalsLabel = (label) => {
    if (navApprovals) {
      const sp = navApprovals.querySelector(":scope > span:last-child");
      if (sp) sp.textContent = label;
    }
    if (hubApprovals) {
      const title = hubApprovals.querySelector(".mobile-hub-title");
      if (title) title.textContent = label;
    }
  };
  if (navApprovals) {
    if ((isAdmin || isTeacher) && (profile.status === "approved" || isAdmin)) {
      navApprovals.classList.remove("view-hidden");
      if (hubApprovals) hubApprovals.classList.remove("view-hidden");
      setApprovalsLabel("My Students");
      if (typeof bindTeacherApprovalsListener === "function") {
        bindTeacherApprovalsListener(currentUser, profile);
      }
    } else if (isApprovedStudent) {
      navApprovals.classList.remove("view-hidden");
      if (hubApprovals) hubApprovals.classList.remove("view-hidden");
      setApprovalsLabel("Classmates");
      if (typeof bindTeacherApprovalsListener === "function") {
        bindTeacherApprovalsListener(null, null);
      }
    } else {
      navApprovals.classList.add("view-hidden");
      if (hubApprovals) hubApprovals.classList.add("view-hidden");
      if (typeof bindTeacherApprovalsListener === "function") {
        bindTeacherApprovalsListener(null, null);
      }
    }
  } else {
    if (typeof bindTeacherApprovalsListener === "function") {
      bindTeacherApprovalsListener(null, null);
    }
  }

  // Update Profile page & Admin dashboard if present
  renderProfileView();

  // Update Landing button text
  if (btnGetStarted) btnGetStarted.textContent = "Enter Dashboard →";
}

function initFirebaseAuthAndProfile() {
  // 1. Initialize Firebase if available
  if (typeof firebase !== "undefined") {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      auth = firebase.auth();
      db = firebase.firestore();
      if (db && typeof window !== "undefined" && !window._firestoreSettingsApplied) {
        window._firestoreSettingsApplied = true;
        try {
          db.settings({
            experimentalAutoDetectLongPolling: true,
            merge: true
          });
        } catch (sErr) {
          console.warn("Firestore settings warning:", sErr);
        }
      }
      if (db && typeof window !== "undefined" && !window._firestorePersistenceInitialized) {
        window._firestorePersistenceInitialized = true;
        try {
          db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
            if (err.code === "failed-precondition") {
              console.log("Firestore persistence: active in primary tab.");
            } else if (err.code === "unimplemented") {
              console.log("Firestore persistence: browser does not support persistence.");
            }
          });
        } catch (pErr) {}
      }
      if (window.AcademicRegistry && typeof window.AcademicRegistry.bindFirestoreAcademicStructure === "function") {
        window.AcademicRegistry.bindFirestoreAcademicStructure(db);
      }
    } catch (e) {
      console.warn("Firebase initialization warning:", e);
    }
  }

  // 2. Load cached profile immediately
  const cachedProfileStr = localStorage.getItem("quill_q_profile");
  if (cachedProfileStr) {
    try {
      currentProfile = JSON.parse(cachedProfileStr);
      if (isSuperAdminUser(currentProfile)) {
        currentProfile.role = "admin";
        currentProfile.status = "approved";
        currentProfile.academicDetail = "Super Admin";
        localStorage.setItem("quill_q_profile", JSON.stringify(currentProfile));
        if (db && currentProfile.uid) {
          try {
            db.collection("users").doc(currentProfile.uid).update({
              role: "admin",
              status: "approved",
              academicDetail: "Super Admin"
            }).catch(() => {});
          } catch (e) {}
        }
      }
      applyProfileToUI(currentProfile);
      if (currentProfile && currentProfile.uid) {
        if (!currentUser) {
          currentUser = {
            uid: currentProfile.uid,
            displayName: currentProfile.displayName || currentProfile.fullName || "Student",
            email: currentProfile.email || "",
            photoURL: currentProfile.photoURL || "assets/avatar.jpg"
          };
        }
        bindUserTasks(currentUser);
        bindServerSchedule(currentUser);
        bindServerChat(currentUser);
      }
      if (currentProfile && currentProfile.profileCompleted) {
        if (isSuperAdminUser(currentProfile) || currentProfile.status === "approved") {
          navigateToDashboard();
        } else {
          navigateToPendingApproval(currentProfile);
        }
      }
    } catch (e) {
      console.warn("Failed parsing cached profile", e);
    }
  }

  // DOM Elements
  const btnGetStarted = document.getElementById("btn-get-started");
  const btnAuthBack = document.getElementById("btn-auth-back");
  const btnGoogleSignin = document.getElementById("btn-google-signin");
  const stepSignin = document.getElementById("auth-step-signin");
  const stepOnboarding = document.getElementById("auth-step-onboarding");

  const onboardingForm = document.getElementById("onboarding-form");
  const onboardingPreviewAvatar = document.getElementById("onboarding-preview-avatar");
  const onboardingAvatarInitial = document.getElementById("onboarding-avatar-initial");
  const onboardingAvatarBadge = document.getElementById("onboarding-avatar-badge");
  const rowStudentName = document.getElementById("row-student-name");
  const groupTeacherName = document.getElementById("group-teacher-name");
  const onboardingTeacherSelect = document.getElementById("onboarding-teacher-select");
  const onboardingName = document.getElementById("onboarding-name");
  const onboardingSurname = document.getElementById("onboarding-surname");
  const onboardingGender = document.getElementById("onboarding-gender");
  const onboardingGroupAcademic = document.getElementById("onboarding-group-academic");
  const onboardingAcademicSelect = document.getElementById("onboarding-academic-select");
  const onboardingGroupTeacherSubject = document.getElementById("onboarding-group-teacher-subject");
  const onboardingTeacherSubjectVal = document.getElementById("onboarding-teacher-subject-val");
  const roleLabelStudent = document.getElementById("role-label-student");
  const roleLabelTeacher = document.getElementById("role-label-teacher");
  const roleSelectedVal = document.getElementById("role-selected-val");
  const btnSubmitOnboarding = document.getElementById("btn-submit-onboarding");
  const btnSubmitOnboardingText = document.getElementById("btn-submit-onboarding-text");
  const btnSidebarLogout = document.getElementById("btn-sidebar-logout");
  const btnProfileLogout = document.getElementById("btn-profile-logout");
  if (btnProfileLogout && btnSidebarLogout && !btnProfileLogout.dataset.bound) {
    btnProfileLogout.dataset.bound = "true";
    btnProfileLogout.addEventListener("click", () => btnSidebarLogout.click());
  }

  const onboardingSubjectDropdownHelper = setupSearchableDropdown({
    wrapEl: document.getElementById("onboarding-subject-dropdown-wrap"),
    triggerEl: document.getElementById("onboarding-teacher-subject-trigger"),
    labelEl: document.getElementById("onboarding-teacher-subject-label"),
    menuEl: document.getElementById("onboarding-teacher-subject-menu"),
    searchEl: document.getElementById("onboarding-teacher-subject-search"),
    optionsEl: document.getElementById("onboarding-teacher-subject-options"),
    hiddenInput: document.getElementById("onboarding-teacher-subject-val"),
    getItems: () => {
      const selectedClassIds = (window.ProfileManager && typeof window.ProfileManager.getSelectedTeacherClasses === "function")
        ? window.ProfileManager.getSelectedTeacherClasses()
        : ["2ang-aff"];
      const uniqueSubs = [];
      const seen = new Set();
      selectedClassIds.forEach((cId) => {
        const subs = window.AcademicRegistry ? window.AcademicRegistry.getSubjectsForClass(cId) : [];
        subs.forEach((s) => {
          if (!seen.has(s.name.toLowerCase())) {
            seen.add(s.name.toLowerCase());
            uniqueSubs.push({ id: s.id, name: s.name, code: s.code });
          }
        });
      });
      return uniqueSubs;
    },
    placeholder: "Select from curriculum subjects...",
    onSelect: (val) => {}
  });

  window.onTeacherSelectedClassesChanged = () => {
    if (onboardingSubjectDropdownHelper) {
      onboardingSubjectDropdownHelper.refresh();
    }
  };

  const SCHEDULE_TEACHERS = [
    { name: "نسرين بن الصادق", subject: "Writing", gender: "Female" },
    { name: "عيادي روضة", subject: "British History", gender: "Female" },
    { name: "غربي إيمان", subject: "Financial English 1", gender: "Female" },
    { name: "بن شهيدة مريم", subject: "Drama / Poetry / Novel", gender: "Female" },
    { name: "شنيس علي صلاح", subject: "Entrepreneurial Skills (Droit)", gender: "Male" },
    { name: "الشرقي سهلة", subject: "Commercial English 1", gender: "Female" },
    { name: "رانية الإدريس", subject: "Introduction to Linguistics", gender: "Female" },
    { name: "عنيف حافظ", subject: "Literary Trends", gender: "Male" },
    { name: "كعمون وسيم", subject: "US History", gender: "Male" },
    { name: "العفاس نجلاء", subject: "Grammar in Context", gender: "Female" },
    { name: "بن علي حافظ", subject: "Other Languages (French)", gender: "Male" },
    { name: "مريم الهماصي", subject: "Other Languages (Arabic)", gender: "Female" },
    { name: "غمامي سناء", subject: "Drama / Poetry / Novel", gender: "Female" },
    { name: "كلثوم بالوافي", subject: "Drama / Poetry / Novel", gender: "Female" },
    { name: "غربي أحمد عبد العزيز", subject: "Financial English 1", gender: "Male" },
    { name: "الغندري أحلام", subject: "Entrepreneurial Skills", gender: "Female" }
  ];

  function showOnboardingStep(user) {
    if (stepSignin) stepSignin.classList.add("view-hidden");
    if (stepOnboarding) stepOnboarding.classList.remove("view-hidden");

    if (user) {
      const initialChar = (user.displayName || "Q").trim().charAt(0).toUpperCase() || "Q";
      if (onboardingAvatarInitial) onboardingAvatarInitial.textContent = initialChar;

      if (onboardingPreviewAvatar) {
        if (user.photoURL) {
          onboardingPreviewAvatar.style.display = "block";
          onboardingPreviewAvatar.src = user.photoURL;
        } else {
          onboardingPreviewAvatar.src = "assets/avatar.jpg";
        }
      }

      if (user.displayName) {
        const parts = user.displayName.trim().split(" ");
        const first = parts[0] || "";
        const sur = parts.slice(1).join(" ") || "";
        if (onboardingName && !onboardingName.value) onboardingName.value = first;
        if (onboardingSurname && !onboardingSurname.value) onboardingSurname.value = sur;
      }
    }

    if (window.ProfileManager && typeof window.ProfileManager.populateOnboardingAcademicSelectors === "function") {
      window.ProfileManager.populateOnboardingAcademicSelectors();
    }

    selectRole("student");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function syncTeacherDetails() {
    if (!onboardingTeacherSelect) return;
    const selectedName = onboardingTeacherSelect.value;
    const matchedTeacher = SCHEDULE_TEACHERS.find((t) => t.name === selectedName);
    if (matchedTeacher) {
      if (onboardingTeacherSubjectVal) {
        onboardingTeacherSubjectVal.value = matchedTeacher.subject;
      }
      if (onboardingGender) {
        onboardingGender.value = matchedTeacher.gender;
      }
    }
  }

  function selectRole(role) {
    const isTeacher = role === "teacher";
    if (roleSelectedVal) roleSelectedVal.value = role;

    const rowStudentAcademic = document.getElementById("row-student-academic");
    const teacherSection = document.getElementById("onboarding-group-teacher-section");
    const onboardingClassSelect = document.getElementById("onboarding-class-select");
    const onboardingGroupSelect = document.getElementById("onboarding-group-select");

    if (isTeacher) {
      if (roleLabelTeacher) roleLabelTeacher.classList.add("selected");
      if (roleLabelStudent) roleLabelStudent.classList.remove("selected");
      if (onboardingAvatarBadge) onboardingAvatarBadge.innerHTML = '<i class="fi fi-sr-chalkboard-user"></i>';

      // For teacher: show First Name & Surname inputs, show Teacher section (Subject & Multi-Classes chips), hide student class/group dropdowns
      if (rowStudentName) rowStudentName.classList.remove("view-hidden");
      if (groupTeacherName) groupTeacherName.classList.add("view-hidden");
      if (rowStudentAcademic) rowStudentAcademic.classList.add("view-hidden");
      if (onboardingGroupAcademic) onboardingGroupAcademic.classList.add("view-hidden");
      if (teacherSection) teacherSection.classList.remove("view-hidden");
      if (onboardingGroupTeacherSubject) onboardingGroupTeacherSubject.classList.add("view-hidden");

      if (onboardingClassSelect) onboardingClassSelect.disabled = true;
      if (onboardingGroupSelect) onboardingGroupSelect.disabled = true;
      if (onboardingTeacherSubjectVal) {
        onboardingTeacherSubjectVal.required = true;
        onboardingTeacherSubjectVal.disabled = false;
      }
      if (onboardingName) {
        onboardingName.required = true;
        onboardingName.disabled = false;
      }
      if (onboardingSurname) {
        onboardingSurname.required = false;
        onboardingSurname.disabled = false;
      }
      if (onboardingTeacherSelect) {
        onboardingTeacherSelect.required = false;
        onboardingTeacherSelect.disabled = true;
      }
      if (onboardingSubjectDropdownHelper) {
        onboardingSubjectDropdownHelper.refresh();
      }
    } else {
      if (roleLabelStudent) roleLabelStudent.classList.add("selected");
      if (roleLabelTeacher) roleLabelTeacher.classList.remove("selected");
      if (onboardingAvatarBadge) onboardingAvatarBadge.innerHTML = '<i class="fi fi-sr-graduation-cap"></i>';

      // For student: show First Name & Surname inputs, show student class/group dropdowns, hide teacher section
      if (rowStudentName) rowStudentName.classList.remove("view-hidden");
      if (groupTeacherName) groupTeacherName.classList.add("view-hidden");
      if (rowStudentAcademic) rowStudentAcademic.classList.remove("view-hidden");
      if (onboardingGroupAcademic) onboardingGroupAcademic.classList.remove("view-hidden");
      if (teacherSection) teacherSection.classList.add("view-hidden");
      if (onboardingGroupTeacherSubject) onboardingGroupTeacherSubject.classList.add("view-hidden");

      if (onboardingClassSelect) onboardingClassSelect.disabled = false;
      if (onboardingGroupSelect) onboardingGroupSelect.disabled = false;
      if (onboardingTeacherSubjectVal) {
        onboardingTeacherSubjectVal.required = false;
        onboardingTeacherSubjectVal.disabled = true;
      }
      if (onboardingName) {
        onboardingName.required = true;
        onboardingName.disabled = false;
      }
      if (onboardingSurname) {
        onboardingSurname.required = false;
        onboardingSurname.disabled = false;
      }
      if (onboardingTeacherSelect) {
        onboardingTeacherSelect.required = false;
        onboardingTeacherSelect.disabled = true;
      }
    }
  }

  // Role card clicking
  if (roleLabelStudent) {
    roleLabelStudent.addEventListener("click", () => selectRole("student"));
  }
  if (roleLabelTeacher) {
    roleLabelTeacher.addEventListener("click", () => selectRole("teacher"));
  }

  // Back button on Auth Page
  if (btnAuthBack) {
    btnAuthBack.addEventListener("click", navigateToLanding);
  }

  // "Get Started" Click Handler
  if (btnGetStarted) {
    btnGetStarted.addEventListener("click", () => {
      if (currentProfile && currentProfile.profileCompleted) {
        if (isSuperAdminUser(currentProfile) || currentProfile.status === "approved") {
          navigateToDashboard();
        } else {
          navigateToPendingApproval(currentProfile);
        }
        return;
      }

      if (currentUser && (!currentProfile || !currentProfile.profileCompleted)) {
        navigateToAuth();
        showOnboardingStep(currentUser);
        return;
      }

      // Not authenticated -> show the Auth page with Google Sign In
      navigateToAuth();
    });
  }

  // Detect In-App Browsers (Messenger, Instagram, WhatsApp, TikTok) and show Open in Browser helper
  function detectInAppBrowserName() {
    const ua = navigator.userAgent || "";
    if (/FBAN|FBAV|Messenger/i.test(ua)) return "Messenger";
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/WhatsApp/i.test(ua)) return "WhatsApp";
    if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) return "TikTok";
    if (/Snapchat/i.test(ua)) return "Snapchat";
    return null;
  }

  function injectInAppBrowserBanner() {
    const inAppName = detectInAppBrowserName();
    if (!inAppName || !stepSignin || document.getElementById("inapp-browser-banner")) return;

    const isAndroid = /Android/i.test(navigator.userAgent || "");
    const currentUrl = window.location.href;
    const externalHref = (isAndroid && currentUrl.startsWith("https://"))
      ? `intent://${currentUrl.replace(/^https:\/\//, "")}#Intent;scheme=https;action=android.intent.action.VIEW;end`
      : currentUrl;

    const banner = document.createElement("div");
    banner.id = "inapp-browser-banner";
    banner.style.cssText = "margin-bottom: 16px; padding: 12px 14px; background: #fff3bf; border: 2px solid #1a1816; border-radius: 12px; box-shadow: 3px 3px 0 #1a1816; text-align: left; font-size: 0.9rem; color: #1a1816;";
    banner.innerHTML = `
      <div style="font-weight: 700; margin-bottom: 4px;">⚠️ Opened inside ${inAppName}</div>
      <div style="font-size: 0.84rem; line-height: 1.35; margin-bottom: 10px;">
        ${inAppName}'s pop-up browser often blocks Google Sign-In and keeps loading. Open in <strong>${isAndroid ? "Chrome" : "Safari"}</strong> for instant access:
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${isAndroid ? `<a href="${externalHref}" style="padding: 7px 12px; background: #f6cf7c; border: 2px solid #1a1816; border-radius: 9px; font-weight: 700; color: #1a1816; text-decoration: none; font-size: 0.84rem;">Open in Chrome ↗</a>` : ""}
        <button type="button" id="btn-copy-app-link" style="padding: 7px 12px; background: #ffffff; border: 2px solid #1a1816; border-radius: 9px; font-weight: 700; color: #1a1816; cursor: pointer; font-size: 0.84rem;">
          ${isAndroid ? "Copy Link" : "Copy Link for Safari"}
        </button>
      </div>
    `;
    const signinBtn = document.getElementById("btn-google-signin");
    if (signinBtn && signinBtn.parentNode === stepSignin) {
      stepSignin.insertBefore(banner, signinBtn);
    } else {
      stepSignin.appendChild(banner);
    }

    const copyBtn = document.getElementById("btn-copy-app-link");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(currentUrl);
          copyBtn.textContent = "Link Copied! ✓";
        } catch (e) {
          window.prompt("Copy this link and open in Chrome/Safari:", currentUrl);
        }
      });
    }
  }

  injectInAppBrowserBanner();

  // Handle redirect sign-in completion if popup fell back to redirect
  if (auth && typeof auth.getRedirectResult === "function") {
    auth.getRedirectResult().then(async (result) => {
      if (result && result.user) {
        currentUser = result.user;
        if (db) {
          try {
            const snap = await db.collection("users").doc(result.user.uid).get({ source: "server" });
            if (snap.exists && snap.data() && snap.data().profileCompleted) {
              const profileData = snap.data();
              currentProfile = profileData;
              localStorage.setItem("quill_q_profile", JSON.stringify(profileData));
              applyProfileToUI(profileData);
              bindUserStatusWatcher(result.user);
              if (profileData.status === "approved" || isSuperAdminUser(profileData)) {
                bindUserTasks(result.user);
                navigateToDashboard();
              } else {
                try { sessionStorage.clear(); } catch (e) {}
                navigateToPendingApproval(profileData);
              }
              return;
            }
          } catch (e) {}
        }
        navigateToAuth();
        showOnboardingStep(result.user);
      }
    }).catch((err) => {
      console.warn("Redirect sign-in note:", err);
    });
  }

  // Google Sign-In button
  if (btnGoogleSignin) {
    btnGoogleSignin.addEventListener("click", async () => {
      if (!auth) {
        alert("Firebase is initializing. Please try again in a few moments.");
        return;
      }

      const googleBtnText = document.getElementById("google-btn-text");
      const originalText = googleBtnText ? googleBtnText.textContent : "Continue with Google";

      try {
        if (googleBtnText) googleBtnText.textContent = "Connecting to Google...";
        btnGoogleSignin.disabled = true;

        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });

        let result;
        try {
          result = await auth.signInWithPopup(provider);
        } catch (popupErr) {
          const fallbackCodes = [
            "auth/popup-blocked",
            "auth/operation-not-supported-in-this-environment",
            "auth/web-storage-unsupported",
            "auth/cancelled-popup-request"
          ];
          if (fallbackCodes.includes(popupErr.code)) {
            if (googleBtnText) googleBtnText.textContent = "Redirecting to Google...";
            await auth.signInWithRedirect(provider);
            return;
          }
          throw popupErr;
        }

        const user = result.user;
        currentUser = user;

        // Check if user already exists with completed profile (ALWAYS from server, never stale IndexedDB cache)
        let profileData = null;
        if (db) {
          try {
            const userDoc = await db.collection("users").doc(user.uid).get({ source: "server" });
            if (userDoc.exists) {
              profileData = userDoc.data();
            }
          } catch (docErr) {
            console.warn("Firestore lookup error:", docErr);
          }
        }

        if (profileData && profileData.profileCompleted) {
          currentProfile = profileData;
          localStorage.setItem("quill_q_profile", JSON.stringify(profileData));
          applyProfileToUI(profileData);
          bindUserStatusWatcher(user);

          const isAdmin = isSuperAdminUser(profileData);
          const isApproved = profileData.status === "approved" || isAdmin;

          if (isApproved) {
            bindUserTasks(user);
            navigateToDashboard();
          } else {
            try { sessionStorage.clear(); } catch (e) {}
            bindUserTasks(null);
            navigateToPendingApproval(profileData);
          }
        } else {
          // New user -> reveal Role selection and profile creation form right on page!
          showOnboardingStep(user);
        }
      } catch (err) {
        console.error("Google sign-in error:", err);
        if (err.code !== "auth/popup-closed-by-user") {
          alert("Could not complete Google sign-in: " + (err.message || "Unknown error"));
        }
      } finally {
        if (googleBtnText) googleBtnText.textContent = originalText;
        btnGoogleSignin.disabled = false;
      }
    });
  }

  // Handle Onboarding Profile Form Submission
  if (onboardingForm) {
    onboardingForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!currentUser && auth && auth.currentUser) {
        currentUser = auth.currentUser;
      }

      if (!currentUser) {
        alert("Session expired. Please sign in with Google again.");
        navigateToAuth();
        return;
      }

      const userEmail = (currentUser.email || "").toLowerCase().trim();
      const isAdminAccount = userEmail === "dodchadam@gmail.com" || userEmail === "dotchadam@gmail.com";
      const selectedRole = isAdminAccount ? "admin" : (roleSelectedVal ? roleSelectedVal.value : "student");
      firstName = onboardingName ? onboardingName.value.trim() : "";
      surname = onboardingSurname ? onboardingSurname.value.trim() : "";
      fullName = (firstName && surname) ? `${firstName} ${surname}` : (firstName || surname || currentUser.displayName || (isAdminAccount ? "Adam" : (selectedRole === "teacher" ? "Professor" : "Student")));

      const gender = onboardingGender ? onboardingGender.value : "Male";
      let academicDetail = "";
      let userGroup = "grp1";
      let userClassId = "2ang-aff";
      let userClassName = "2nd Year Business English";
      let userGroupName = "Group 1";
      let teachingClasses = [];
      let teachingSubjects = [];

      const onboardingClassSelect = document.getElementById("onboarding-class-select");
      const onboardingGroupSelect = document.getElementById("onboarding-group-select");

      if (isAdminAccount) {
        academicDetail = "Super Admin";
        userGroup = "grp1";
        userClassId = "2ang-aff";
        userClassName = "2nd Year Business English";
        userGroupName = "Group 1";
        teachingClasses = window.AcademicRegistry ? window.AcademicRegistry.getAllClasses().map(c => c.id) : ["2ang-aff", "2ang-trad"];
      } else if (selectedRole === "teacher") {
        const subjectVal = (onboardingTeacherSubjectVal && onboardingTeacherSubjectVal.value.trim()) || "Teaching Faculty";
        teachingClasses = (window.ProfileManager && window.ProfileManager.getSelectedTeacherClasses()) || ["2ang-aff"];
        teachingSubjects = [subjectVal];
        const classCount = teachingClasses.length;
        academicDetail = `${subjectVal} • ${classCount} ${classCount === 1 ? "Class" : "Classes"}`;
        userGroup = "grp1";
        userClassId = teachingClasses[0] || "2ang-aff";
        const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(userClassId) : null;
        userClassName = clsObj ? clsObj.name : "Class";
      } else {
        // Student
        userClassId = (onboardingClassSelect && onboardingClassSelect.value) || "2ang-aff";
        const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(userClassId) : null;
        userClassName = clsObj ? clsObj.name : "2nd Year Business English";
        const classCode = clsObj ? clsObj.code : "2ANG-AFF";

        userGroup = (onboardingGroupSelect && onboardingGroupSelect.value) || "grp1";
        const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function") ? window.AcademicRegistry.getGroup(userClassId, userGroup) : null;
        userGroupName = grpObj ? grpObj.name : (userGroup === "grp2" ? "Group 2" : "Group 1");

        academicDetail = `${classCode} (${userGroupName})`;
      }

      const userStatus = isAdminAccount ? "approved" : "pending";

      const profilePayload = {
        uid: currentUser.uid,
        displayName: fullName,
        firstName: firstName,
        surname: surname,
        email: userEmail,
        photoURL: currentUser.photoURL || "assets/avatar.jpg",
        role: selectedRole,
        gender: gender,
        classId: userClassId,
        className: userClassName,
        group: userGroup,
        groupName: userGroupName,
        teachingClasses: teachingClasses,
        teachingSubjects: teachingSubjects,
        academicDetail: academicDetail,
        status: userStatus,
        profileCompleted: true,
        updatedAt: new Date().toISOString()
      };

      try {
        if (btnSubmitOnboardingText) btnSubmitOnboardingText.textContent = "Setting up account...";
        if (btnSubmitOnboarding) btnSubmitOnboarding.disabled = true;

        if (db) {
          try {
            await db.collection("users").doc(currentUser.uid).set(profilePayload, { merge: true });
          } catch (dbErr) {
            console.warn("Firestore save warning (cached locally):", dbErr);
          }
        }

        if (userStatus === "pending" && typeof broadcastPushNotification === "function") {
          const isTeacherReg = profilePayload.role === "teacher";
          const roleLabel = isTeacherReg ? "Teacher" : "Student";
          const academicInfo = isTeacherReg
            ? "Teaching Faculty"
            : `${profilePayload.className || "Class"} (${profilePayload.groupName || (profilePayload.group === "grp2" ? "Group 2" : "Group 1")})`;
          broadcastPushNotification({
            title: `🎓 New ${roleLabel} Registration Request`,
            body: `${profilePayload.displayName || "Someone"} requested approval for ${academicInfo}. Tap to review.`,
            targetView: "approvals",
            targetRole: isTeacherReg ? "admin" : "teacher",
            tag: `approval-request-${currentUser.uid}`
          });
        }

        currentProfile = profilePayload;
        localStorage.setItem("quill_q_profile", JSON.stringify(profilePayload));
        applyProfileToUI(profilePayload);

        if (userStatus === "approved" || isAdminAccount) {
          bindUserTasks(currentUser);
          navigateToDashboard();
        } else {
          bindUserTasks(null);
          navigateToPendingApproval(profilePayload);
        }
      } catch (saveErr) {
        console.error("Error saving profile:", saveErr);
        currentProfile = profilePayload;
        localStorage.setItem("quill_q_profile", JSON.stringify(profilePayload));
        applyProfileToUI(profilePayload);
        if (userStatus === "approved" || isAdminAccount) {
          bindUserTasks(currentUser);
          navigateToDashboard();
        } else {
          bindUserTasks(null);
          navigateToPendingApproval(profilePayload);
        }
      } finally {
        if (btnSubmitOnboardingText) btnSubmitOnboardingText.textContent = "Create Account & Enter Dashboard";
        if (btnSubmitOnboarding) btnSubmitOnboarding.disabled = false;
      }
    });

    if (btnSubmitOnboarding) {
      btnSubmitOnboarding.addEventListener("click", () => {
        if (typeof onboardingForm.requestSubmit === "function") {
          onboardingForm.requestSubmit();
        }
      });
    }
  }

  // Pending Approval page buttons (Check status & Sign out)
  const btnPendingRefresh = document.getElementById("btn-pending-refresh");
  if (btnPendingRefresh) {
    btnPendingRefresh.addEventListener("click", async () => {
      if (!currentUser && auth && auth.currentUser) {
        currentUser = auth.currentUser;
      }
      if (!currentUser) {
        navigateToAuth();
        return;
      }
      if (db) {
        btnPendingRefresh.disabled = true;
        btnPendingRefresh.innerHTML = "<span>Checking...</span>";
        try {
          const snap = await db.collection("users").doc(currentUser.uid).get();
          if (snap.exists && snap.data()) {
            const data = snap.data();
            currentProfile = data;
            localStorage.setItem("quill_q_profile", JSON.stringify(data));
            applyProfileToUI(data);

            if (data.status === "approved" || isSuperAdminUser(data)) {
              bindUserTasks(currentUser);
              await showCustomAlert("Congratulations! Your account has been approved by the admin.", "Approved", '<i class="fi fi-rr-badge-check"></i>');
              navigateToDashboard();
              return;
            } else if (data.status === "revoked") {
              await showCustomAlert("Your account access has been revoked by the administrator.", "Access Revoked", '<i class="fi fi-rr-ban"></i>');
            } else if (data.status === "declined") {
              await showCustomAlert("Your account registration request has not been approved. Please contact the administrator.", "Registration Status", '<i class="fi fi-rr-cross-circle"></i>');
            } else {
              await showCustomAlert("Your profile is still awaiting review by the administrator.", "Pending Review", '<i class="fi fi-rr-time-quarter-to"></i>');
            }
          }
        } catch (e) {
          console.warn("Status check error", e);
        } finally {
          btnPendingRefresh.disabled = false;
          btnPendingRefresh.innerHTML = '<span>Check Status</span> <i class="fi fi-rr-refresh" style="font-size: 14px;"></i>';
        }
      }
    });
  }

  const btnPendingSignout = document.getElementById("btn-pending-signout");
  if (btnPendingSignout) {
    btnPendingSignout.addEventListener("click", async () => {
      if (auth) {
        try { await auth.signOut(); } catch (e) {}
      }
      currentUser = null;
      currentProfile = null;
      localStorage.removeItem("quill_q_profile");
      applyProfileToUI(null);
      navigateToLanding();
    });
  }

  // Sidebar Logout
  if (btnSidebarLogout) {
    btnSidebarLogout.addEventListener("click", async () => {
      const confirmed = await showCustomConfirm(
        "Are you sure you want to sign out of Quill-Q?",
        "Sign Out",
        '<i class="fi fi-rr-sign-out-alt"></i>',
        "Sign Out",
        "Cancel",
        false
      );
      if (confirmed) {
        if (auth) {
          try {
            await auth.signOut();
          } catch (e) {
            console.warn("Sign out error", e);
          }
        }
        currentUser = null;
        currentProfile = null;
        localStorage.removeItem("quill_q_profile");
        bindUserTasks(null);
        bindServerSchedule(null);
        bindServerChat(null);
        applyProfileToUI(null);
        navigateToLanding();
      }
    });
  }

  // Real-time account status watcher: kicks revoked/declined users out immediately
  // and brings them right back in if an admin restores/approves their account
  let userStatusUnsub = null;
  let lastApprovedState = null;
  function bindUserStatusWatcher(user) {
    if (userStatusUnsub) {
      try { userStatusUnsub(); } catch (e) {}
      userStatusUnsub = null;
    }
    lastApprovedState = null;
    if (!user || !db) return;
    userStatusUnsub = db.collection("users").doc(user.uid).onSnapshot((snap) => {
      if (!snap.exists) return;
      const data = snap.data();
      if (!data) return;
      currentProfile = data;
      try { localStorage.setItem("quill_q_profile", JSON.stringify(data)); } catch (e) {}
      const isAdmin = isSuperAdminUser(data);
      const isApproved = data.status === "approved" || isAdmin;
      const prevApproved = lastApprovedState;
      lastApprovedState = isApproved;
      if (!isApproved) {
        try { sessionStorage.clear(); } catch (e) {}
        if (window.GlobalOmniSearch) {
          window.GlobalOmniSearch.docsIndex = [];
          window.GlobalOmniSearch.hasDocsLoaded = false;
        }
        const recentEl = document.getElementById("home-recently-added-list");
        if (recentEl) recentEl.innerHTML = "";
        bindUserTasks(null);
        bindServerSchedule(null);
        bindServerChat(null);
        requestQuickNotesListener(null);
        navigateToPendingApproval(data);
      } else {
        const pendingPage = document.getElementById("pending-approval-page");
        const isOnPendingPage = Boolean(pendingPage && !pendingPage.classList.contains("view-hidden"));
        if ((prevApproved === false || isOnPendingPage) && data.profileCompleted) {
          applyProfileToUI(data);
          bindUserTasks(user);
          bindServerSchedule(user);
          bindServerChat(user);
          requestQuickNotesListener(user);
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            registerDeviceFCMToken().catch(console.warn);
          }
          navigateToDashboard();
          renderSubjectsView();
        }
      }
    }, (err) => {
      console.warn("User status watcher error:", err);
    });
  }

  // Firebase Auth State Listener
  if (auth) {
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        currentUser = user;
        let profile = currentProfile;
        if (db) {
          try {
            const snap = await Promise.race([
              db.collection("users").doc(user.uid).get({ source: "server" }),
              new Promise((_, reject) => setTimeout(() => reject(new Error("Profile fetch timeout")), 8000))
            ]);
            if (snap.exists && snap.data()) {
              profile = snap.data();
              currentProfile = profile;
              localStorage.setItem("quill_q_profile", JSON.stringify(profile));
            }
          } catch (err) {
            console.warn("Auth state profile fetch error:", err);
          }
        }

        if (user) {
          bindUserStatusWatcher(user);
        }
        if (profile && profile.profileCompleted) {
          applyProfileToUI(profile);
          const isAdmin = isSuperAdminUser(profile);
          const isApproved = profile.status === "approved" || isAdmin;

          if (isApproved) {
            bindUserTasks(user);
            bindServerSchedule(user);
            bindServerChat(user);
            requestQuickNotesListener(user);
            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              registerDeviceFCMToken().catch(console.warn);
            }
            navigateToDashboard();
            renderSubjectsView();
          } else {
            bindUserTasks(null);
            bindServerSchedule(null);
            bindServerChat(null);
            requestQuickNotesListener(null);
            navigateToPendingApproval(profile);
          }
        }
      } else {
        bindUserStatusWatcher(null);
        currentUser = null;
        currentProfile = null;
        localStorage.removeItem("quill_q_profile");
        bindUserTasks(null);
        bindServerSchedule(null);
        bindServerChat(null);
        requestQuickNotesListener(null);
        applyProfileToUI(null);
      }
    });
  }

  // Live real-time updates when academic classes or subjects change
  if (window.AcademicRegistry && typeof window.AcademicRegistry.onAcademicStructureChange === "function") {
    window.AcademicRegistry.onAcademicStructureChange(() => {
      renderSubjectsView();
    });
  }
}

// ===== Profile View & Admin Dashboard Management =====
let adminUsersListener = null;
let currentAdminTab = "pending";
let cachedAdminUsers = [];

function isSuperAdminUser(profile) {
  if (!profile) return false;
  const email = (profile.email || "").toLowerCase().trim();
  return profile.role === "admin" || email === "dodchadam@gmail.com" || email === "dotchadam@gmail.com";
}

function renderProfileView() {
  const pAvatar = document.getElementById("profile-page-avatar");
  const pBadge = document.getElementById("profile-page-badge");
  const pFullName = document.getElementById("profile-page-fullname");
  const pRolePill = document.getElementById("profile-page-role-pill");
  const pEmail = document.getElementById("profile-page-email");
  const pRoleText = document.getElementById("profile-page-role-text");
  const pAcademicText = document.getElementById("profile-page-academic-text");
  const pStatusText = document.getElementById("profile-page-status-text");
  const adminPanel = document.getElementById("admin-management-panel");

  const profile = currentProfile;
  if (!profile) return;

  const isAdmin = isSuperAdminUser(profile);
  const isTeacher = profile.role === "teacher";
  const displayName = profile.displayName || profile.firstName || (isAdmin ? "Adam" : "Student");

  if (pAvatar) pAvatar.src = profile.photoURL || "assets/avatar.jpg";
  if (pBadge) {
    pBadge.innerHTML = isAdmin ? '<i class="fi fi-sr-shield-check"></i>' : (isTeacher ? '<i class="fi fi-sr-chalkboard-user"></i>' : '<i class="fi fi-sr-graduation-cap"></i>');
  }
  if (pFullName) pFullName.textContent = displayName;
  if (pEmail) pEmail.textContent = profile.email || "No email";
  if (pRolePill) {
    const roleClass = isAdmin ? "role-admin" : (isTeacher ? "role-teacher" : "role-student");
    const roleIcon = isAdmin ? "fi-sr-shield-check" : (isTeacher ? "fi-sr-graduation-cap" : "fi-sr-user");
    const roleLabel = isAdmin ? "Admin" : (isTeacher ? "Teacher" : "Student");
    pRolePill.className = `mp-role-pill ${roleClass}`;
    pRolePill.style.background = "";
    pRolePill.innerHTML = `<i class="fi ${roleIcon}" aria-hidden="true"></i><span>${roleLabel}</span>`;
  }
  if (pRoleText) pRoleText.textContent = isAdmin ? "Administrator" : (isTeacher ? "Teacher" : "Student");
  if (pAcademicText) pAcademicText.textContent = isAdmin ? "Super Admin" : (profile.academicDetail || "English Business Grp 1");
  const pAcademicPill = document.getElementById("profile-page-academic-pill");
  if (pAcademicPill) {
    const acadIcon = pAcademicPill.querySelector("i");
    if (acadIcon) acadIcon.className = isAdmin ? "fi fi-rr-crown" : "fi fi-rr-graduation-cap";
  }
  if (pStatusText) {
    const isApproved = profile.status === "approved" || isAdmin;
    pStatusText.textContent = isApproved ? "Approved" : "Pending Approval";
    pStatusText.style.color = isApproved ? "#166534" : "#b45309";
  }

  // Admin Portal entry points: visible strictly to dotchadam@gmail.com / admin role
  const adminHeroBtn = document.getElementById("profile-admin-btn-wrap");
  const adminHeaderBtn = document.getElementById("profile-header-admin-btn-wrap");
  const adminCta = document.getElementById("profile-admin-cta");

  if (adminHeroBtn) {
    if (isAdmin) adminHeroBtn.classList.remove("view-hidden");
    else adminHeroBtn.classList.add("view-hidden");
  }
  if (adminHeaderBtn) {
    if (isAdmin) adminHeaderBtn.classList.remove("view-hidden");
    else adminHeaderBtn.classList.add("view-hidden");
  }
  if (adminCta) {
    if (isAdmin) adminCta.classList.remove("view-hidden");
    else adminCta.classList.add("view-hidden");
  }

  if (adminPanel) {
    if (isAdmin) {
      adminPanel.classList.remove("view-hidden");
      initAdminDashboard();
    } else {
      adminPanel.classList.add("view-hidden");
    }
  }
}

let teacherApprovalsFilterClass = "all";
let teacherApprovalsFilterGroup = "all";
let teacherApprovalsUnsubscribe = null;
let isFirstApprovalsSnapshot = true;

function updateTeacherApprovalsBadgeUI(count) {
  const badge = document.getElementById("nav-approvals-badge");
  const hubBadge = document.getElementById("mobile-hub-approvals-badge");
  const mobileDot = document.getElementById("mobile-approvals-dot");
  if (badge) {
    if (count > 0) {
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.classList.remove("view-hidden");
      badge.classList.add("badge-live-pulse");
    } else {
      badge.classList.add("view-hidden");
      badge.classList.remove("badge-live-pulse");
      badge.textContent = "0";
    }
  }
  if (hubBadge) {
    if (count > 0) {
      hubBadge.textContent = count > 99 ? "99+" : String(count);
      hubBadge.classList.remove("view-hidden");
      hubBadge.classList.add("badge-live-pulse");
    } else {
      hubBadge.classList.add("view-hidden");
      hubBadge.classList.remove("badge-live-pulse");
      hubBadge.textContent = "0";
    }
  }
  if (mobileDot) {
    if (count > 0) {
      mobileDot.classList.remove("view-hidden");
    } else {
      mobileDot.classList.add("view-hidden");
    }
  }
}

async function updateTeacherApprovalsBadge(profile) {
  if (!profile || !db) return;
  if (!isSuperAdminUser(profile) && profile.role !== "teacher") {
    updateTeacherApprovalsBadgeUI(0);
    return;
  }
  try {
    const pending = window.ProfileManager ? await window.ProfileManager.fetchTeacherPendingStudents(db, profile) : [];
    updateTeacherApprovalsBadgeUI(pending.length);
  } catch (e) {
    console.warn("Approvals badge error:", e);
  }
}

function bindTeacherApprovalsListener(user, profile) {
  if (teacherApprovalsUnsubscribe) {
    try { teacherApprovalsUnsubscribe(); } catch (e) {}
    teacherApprovalsUnsubscribe = null;
  }

  if (!user || !profile || !db) {
    updateTeacherApprovalsBadgeUI(0);
    return;
  }

  const isTeacher = profile.role === "teacher";
  const isAdmin = isSuperAdminUser(profile);

  if (!isAdmin && !isTeacher) {
    updateTeacherApprovalsBadgeUI(0);
    return;
  }

  isFirstApprovalsSnapshot = true;

  try {
    teacherApprovalsUnsubscribe = db.collection("users")
      .where("status", "==", "pending")
      .onSnapshot((snapshot) => {
        const pendingForMe = [];

        snapshot.forEach((doc) => {
          const student = { id: doc.id, ...doc.data() };
          if (isSuperAdminUser(student)) return;

          if (isAdmin) {
            pendingForMe.push(student);
          } else if (isTeacher) {
            const teacherClasses = Array.isArray(profile.teachingClasses) && profile.teachingClasses.length > 0
              ? profile.teachingClasses
              : (profile.classId ? [profile.classId] : ["business_2"]);
            const studentClass = student.classId || "business_2";
            if (student.role !== "teacher" && teacherClasses.includes(studentClass)) {
              pendingForMe.push(student);
            }
          }
        });

        updateTeacherApprovalsBadgeUI(pendingForMe.length);

        // Notify on live real-time additions (brand new registrations)
        if (!isFirstApprovalsSnapshot && snapshot.docChanges) {
          snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
              const uData = change.doc.data();
              if (uData && uData.status === "pending" && !isSuperAdminUser(uData)) {
                const isRelevant = isAdmin || (
                  isTeacher &&
                  uData.role !== "teacher" &&
                  (Array.isArray(profile.teachingClasses) && profile.teachingClasses.length > 0
                    ? profile.teachingClasses.includes(uData.classId || "business_2")
                    : (profile.classId || "business_2") === (uData.classId || "business_2"))
                );

                if (isRelevant) {
                  // 1. Play audible chime
                  playNotificationChime();

                  // 2. Class & student display names
                  const studentName = uData.displayName || uData.firstName || "A student";
                  const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(uData.classId) : null;
                  const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function") ? window.AcademicRegistry.getGroup(uData.classId, uData.group) : null;
                  const classDisplayName = clsObj ? clsObj.name : (uData.className || "Class");
                  const groupDisplayName = grpObj ? grpObj.name : (uData.group === "grp2" ? "Group 2" : "Group 1");

                  // 3. In-App Toast
                  showInAppToast({
                    type: "approval",
                    targetView: "approvals",
                    title: "🎓 New Approval Request",
                    message: `${studentName} requested approval for ${classDisplayName} (${groupDisplayName}). Tap to review.`
                  });

                  // 4. System / Browser Desktop Notification
                  sendSystemNotification("🎓 New Student Approval Request", {
                    body: `${studentName} requested approval for ${classDisplayName} (${groupDisplayName}). Tap to review.`,
                    tag: `approval-${change.doc.id}`
                  }, () => {
                    const items = document.querySelectorAll(".nav-item");
                    items.forEach((i) => i.classList.remove("active"));
                    const navAppr = document.getElementById("nav-approvals");
                    if (navAppr) navAppr.classList.add("active");
                    switchView("approvals");
                  });
                }
              }
            }
          });
        }

        isFirstApprovalsSnapshot = false;

        // If currently on the Approvals tab, refresh its data in real time
        const activeNav = document.querySelector(".nav-item.active");
        if (activeNav && activeNav.dataset.page === "approvals") {
          renderTeacherApprovalsView();
        }
      }, (err) => {
        console.warn("Teacher approvals live listener error:", err);
      });
  } catch (err) {
    console.error("bindTeacherApprovalsListener error:", err);
  }
}

// Sync current user's non-private fields to /publicMembers (NO email ever written!)
async function syncPublicMemberProfile(user, profile) {
  if (!user || !user.uid || !profile || !db) return;
  try {
    const displayName = (profile.displayName || (profile.firstName ? `${profile.firstName} ${profile.surname || ""}`.trim() : "") || user.displayName || "Student").trim();
    const classId = getUserClassId(profile);
    const group = getUserGroup(profile);
    await db.collection("publicMembers").doc(user.uid).set({
      uid: user.uid,
      displayName,
      photoURL: profile.photoURL || user.photoURL || "",
      role: profile.role || "student",
      classId,
      group,
      status: profile.status || "pending",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  } catch (e) {}
}

let activeRosterTab = "enrolled";

function updateRosterTabUI() {
  const tabsBar = document.getElementById("roster-tabs-bar");
  const toolbarEl = tabsBar ? tabsBar.closest(".roster-toolbar") : null;
  const enrolledBtn = document.getElementById("roster-tab-enrolled");
  const pendingBtn = document.getElementById("roster-tab-pending");
  const enrolledCard = document.getElementById("roster-card-enrolled");
  const pendingCard = document.getElementById("roster-card-pending");
  if (!tabsBar || !enrolledCard || !pendingCard) return;

  const isTeacherOrAdmin = currentProfile && (isSuperAdminUser(currentProfile) || currentProfile.role === "teacher");
  if (!isTeacherOrAdmin) {
    tabsBar.style.display = "none";
    if (toolbarEl) toolbarEl.classList.add("is-classmates-mode");
    pendingCard.style.display = "none";
    enrolledCard.style.display = "";
    return;
  }

  tabsBar.style.display = "inline-flex";
  if (toolbarEl) toolbarEl.classList.remove("is-classmates-mode");
  const showPending = activeRosterTab === "pending";
  enrolledCard.style.display = showPending ? "none" : "";
  pendingCard.style.display = showPending ? "" : "none";
  if (enrolledBtn) {
    enrolledBtn.classList.toggle("active", !showPending);
    enrolledBtn.setAttribute("aria-selected", String(!showPending));
  }
  if (pendingBtn) {
    pendingBtn.classList.toggle("active", showPending);
    pendingBtn.setAttribute("aria-selected", String(showPending));
  }
  syncRosterTabIndicator(false);
}

function syncRosterTabIndicator(instant = false) {
  const bar = document.getElementById("roster-tabs-bar");
  if (!bar) return;
  let ind = bar.querySelector(".roster-tab-indicator");
  if (!ind) {
    ind = document.createElement("span");
    ind.className = "roster-tab-indicator";
    ind.setAttribute("aria-hidden", "true");
    bar.prepend(ind);
    bar.classList.add("has-sliding-indicator");
  }
  const activeBtn = bar.querySelector(".roster-tab-btn.active");
  if (!activeBtn || activeBtn.offsetWidth === 0) return;
  const x = activeBtn.offsetLeft;
  const w = activeBtn.offsetWidth;
  if (instant) {
    ind.style.transition = "none";
    ind.style.transform = `translateX(${x}px)`;
    ind.style.width = `${w}px`;
    ind.getBoundingClientRect();
    ind.style.transition = "";
  } else {
    ind.style.transform = `translateX(${x}px)`;
    ind.style.width = `${w}px`;
  }
}

window.addEventListener("resize", () => syncRosterTabIndicator(true));

function bindRosterTabs() {
  const tabsBar = document.getElementById("roster-tabs-bar");
  if (tabsBar && !tabsBar.dataset.bound) {
    tabsBar.dataset.bound = "true";
    tabsBar.querySelectorAll(".roster-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRosterTab = btn.getAttribute("data-roster-tab") || "enrolled";
        updateRosterTabUI();
        applyRosterSearchFilter();
      });
    });
  }
  updateRosterTabUI();
}

function bindRosterSearchFilter() {
  const input = document.getElementById("roster-search-input");
  const clearBtn = document.getElementById("roster-search-clear");
  if (!input) return;
  if (!input.dataset.bound) {
    input.dataset.bound = "true";
    input.addEventListener("input", () => applyRosterSearchFilter());
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        input.value = "";
        input.focus();
        applyRosterSearchFilter();
      });
    }
  }
  applyRosterSearchFilter();
}

const ROSTER_CHUNK_SIZE = 12;
let rosterVisibleLimit = ROSTER_CHUNK_SIZE;
let rosterAllEnrolledItems = [];
let rosterEnrolledRenderer = null;

function buildRosterCardHtml(item, isTeacherView) {
  const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(item.classId) : null;
  const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function")
    ? window.AcademicRegistry.getGroup(item.classId, item.group)
    : null;
  const classDisplayName = clsObj ? (clsObj.shortName || clsObj.name) : (item.className || "Class");
  const groupDisplayName = grpObj ? grpObj.name : (item.groupName || (item.group === "grp2" ? "Group 2" : "Group 1"));
  const displayName = item.displayName || item.firstName || (isTeacherView ? "Student" : "Classmate");
  const initials = displayName.trim().charAt(0).toUpperCase();
  const uid = item.uid || item.id || "";
  const isMe = !isTeacherView && currentUser && uid === currentUser.uid;
  const roleTag = (!isTeacherView && item.role === "admin")
    ? `<span class="student-tag student-tag-role-admin">Admin</span>`
    : ((!isTeacherView && item.role === "teacher") ? `<span class="student-tag student-tag-role-teacher">Teacher</span>` : "");
  const subText = isTeacherView
    ? escapeHtml(item.email || "")
    : "Tap to view profile &amp; hearts";
  const subCls = isTeacherView ? "student-roster-email" : "student-roster-email classmate-tap-hint";

  return `
    <div class="student-roster-card is-clickable-profile" data-uid="${escapeHtml(uid)}" data-name="${escapeHtml(displayName)}" data-avatar="${escapeHtml(item.photoURL || "")}" data-role="${escapeHtml(item.role || "student")}" role="button" tabindex="0">
      <div class="student-roster-top">
        <div class="student-roster-avatar">
          ${item.photoURL ? `<img src="${escapeHtml(item.photoURL)}" alt="Avatar" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.parentElement.textContent='${escapeHtml(initials)}';" />` : initials}
        </div>
        <div class="student-roster-info">
          <h4 class="student-roster-name">${escapeHtml(displayName)}${isMe ? ' <span class="classmate-you-tag">(You)</span>' : ""}</h4>
          <p class="${subCls}">${subText}</p>
        </div>
      </div>
      <div class="student-roster-tags">
        <span class="student-tag student-tag-class">${escapeHtml(classDisplayName)}</span>
        <span class="student-tag student-tag-group">${escapeHtml(groupDisplayName)}</span>
        ${roleTag}
      </div>
    </div>`;
}

function renderRosterEnrolledChunk(appendOnly = false) {
  const listEl = document.getElementById("teacher-enrolled-students-list");
  if (!listEl || !rosterEnrolledRenderer) return;
  const input = document.getElementById("roster-search-input");
  const clearBtn = document.getElementById("roster-search-clear");
  const q = input ? input.value.trim().toLowerCase() : "";
  if (clearBtn) clearBtn.classList.toggle("view-hidden", q.length === 0);

  const isTeacherView = rosterEnrolledRenderer.isTeacherView;
  if (input) input.placeholder = isTeacherView ? "Search name or email..." : "Search by name...";

  const matches = !q
    ? rosterAllEnrolledItems
    : rosterAllEnrolledItems.filter((item) => {
        const name = String(item.displayName || item.firstName || "").toLowerCase();
        const email = isTeacherView ? String(item.email || "").toLowerCase() : "";
        return name.includes(q) || (isTeacherView && email.includes(q));
      });

  const countEl = document.getElementById("teacher-enrolled-count");
  if (countEl) countEl.textContent = String(matches.length);
  const tabCountEl = document.getElementById("roster-tab-enrolled-count");
  if (tabCountEl) tabCountEl.textContent = String(matches.length);

  if (matches.length === 0) {
    listEl.innerHTML = `<div class="approvals-empty-box"><p class="approvals-empty-sub">${q ? "No matching names found." : (isTeacherView ? "No enrolled students yet for the selected class." : "No classmates visible yet. As classmates sign in, they will appear here!")}</p></div>`;
    renderRosterShowMoreBtn(listEl, 0);
    return;
  }

  const slice = matches.slice(0, rosterVisibleLimit);
  const remaining = Math.max(0, matches.length - slice.length);

  const bindCards = (scope) => {
    scope.querySelectorAll(".student-roster-card.is-clickable-profile:not([data-profile-bound])").forEach((card) => {
      card.dataset.profileBound = "true";
      card.addEventListener("click", () => {
        openMemberProfileModal({
          uid: card.getAttribute("data-uid"),
          name: card.getAttribute("data-name"),
          avatar: card.getAttribute("data-avatar"),
          role: card.getAttribute("data-role")
        });
      });
    });
  };

  if (appendOnly) {
    const existingCount = listEl.querySelectorAll(".student-roster-card").length;
    const toAppend = slice.slice(existingCount);
    if (toAppend.length > 0) {
      const temp = document.createElement("div");
      temp.innerHTML = toAppend.map((it) => buildRosterCardHtml(it, isTeacherView)).join("");
      while (temp.firstChild) listEl.appendChild(temp.firstChild);
      bindCards(listEl);
    }
  } else {
    listEl.innerHTML = slice.map((it) => buildRosterCardHtml(it, isTeacherView)).join("");
    bindCards(listEl);
  }

  renderRosterShowMoreBtn(listEl, remaining);
}

function buildRosterSkeletonCards(count = 6) {
  return Array.from({ length: count }, () => `
    <div class="student-roster-card roster-skeleton-card" aria-hidden="true">
      <div class="student-roster-top">
        <div class="roster-skel roster-skel-avatar"></div>
        <div class="student-roster-info">
          <div class="roster-skel roster-skel-name"></div>
          <div class="roster-skel roster-skel-sub"></div>
        </div>
      </div>
      <div class="student-roster-tags">
        <div class="roster-skel roster-skel-tag"></div>
        <div class="roster-skel roster-skel-tag is-short"></div>
      </div>
    </div>`).join("");
}

function setRosterCountsLoading(isLoading) {
  ["teacher-pending-count", "teacher-enrolled-count", "roster-tab-enrolled-count", "roster-tab-pending-count"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isLoading) {
      el.classList.add("is-roster-count-skel");
      el.textContent = "—";
    } else {
      el.classList.remove("is-roster-count-skel");
    }
  });
}

function renderRosterShowMoreBtn(listEl, hiddenCount) {
  if (!listEl || !listEl.parentElement) return;
  let btnWrap = listEl.parentElement.querySelector(".roster-show-more-wrap");
  if (hiddenCount <= 0) {
    if (btnWrap) btnWrap.remove();
    return;
  }
  if (!btnWrap) {
    btnWrap = document.createElement("div");
    btnWrap.className = "roster-show-more-wrap";
    btnWrap.innerHTML = `<button type="button" class="roster-show-more-btn" id="btn-roster-show-more"></button>`;
    listEl.insertAdjacentElement("afterend", btnWrap);
    btnWrap.querySelector("button").addEventListener("click", () => {
      rosterVisibleLimit += ROSTER_CHUNK_SIZE;
      renderRosterEnrolledChunk(true);
    });
  }
  const nextBatch = Math.min(ROSTER_CHUNK_SIZE, hiddenCount);
  const btn = btnWrap.querySelector("button");
  if (btn) btn.textContent = `Show ${nextBatch} more (${hiddenCount} left)`;
}

function applyRosterSearchFilter() {
  const input = document.getElementById("roster-search-input");
  const clearBtn = document.getElementById("roster-search-clear");
  const viewEl = document.getElementById("view-approvals");
  if (!input || !viewEl) return;

  const q = input.value.trim().toLowerCase();
  if (clearBtn) clearBtn.classList.toggle("view-hidden", q.length === 0);

  const isTeacherOrAdmin = currentProfile && (isSuperAdminUser(currentProfile) || currentProfile.role === "teacher");
  input.placeholder = isTeacherOrAdmin ? "Search name or email..." : "Search by name...";

  if (rosterEnrolledRenderer) {
    renderRosterEnrolledChunk(false);
  }

  const listEl = document.getElementById("teacher-pending-students-list");
  if (listEl) {
    const cards = Array.from(listEl.querySelectorAll(".student-roster-card"));
    let matched = 0;
    cards.forEach((card) => {
      const nameEl = card.querySelector(".student-roster-name");
      const rawName = (card.getAttribute("data-name") || (nameEl ? nameEl.textContent : "")).toLowerCase();
      const emailEl = isTeacherOrAdmin ? card.querySelector(".student-roster-email") : null;
      const rawEmail = emailEl ? emailEl.textContent.toLowerCase() : "";
      const match = !q || rawName.includes(q) || (isTeacherOrAdmin && rawEmail.includes(q));
      card.style.display = match ? "" : "none";
      if (match) matched += 1;
    });
    const oldEmpty = listEl.querySelector(".roster-search-empty");
    if (q && cards.length > 0 && matched === 0) {
      if (!oldEmpty) {
        const emptyDiv = document.createElement("div");
        emptyDiv.className = "approvals-empty-box roster-search-empty";
        emptyDiv.innerHTML = `<p class="approvals-empty-sub">No matching names found.</p>`;
        listEl.appendChild(emptyDiv);
      }
    } else if (oldEmpty) {
      oldEmpty.remove();
    }
    const countEl = document.getElementById("teacher-pending-count");
    if (countEl && cards.length > 0) countEl.textContent = String(matched);
    const tabCountEl = document.getElementById("roster-tab-pending-count");
    if (tabCountEl && countEl) {
      tabCountEl.textContent = countEl.textContent;
      tabCountEl.classList.toggle("has-items", (parseInt(countEl.textContent, 10) || 0) > 0);
    }
  }
}

async function renderClassmatesView() {
  const profile = currentProfile;
  if (!profile) return;
  const userClass = getUserClassId(profile);
  const myUid = (currentUser && currentUser.uid) ? currentUser.uid : "";

  const viewEl = document.getElementById("view-approvals");
  if (!viewEl) return;
  const titleEl = viewEl.querySelector(".approvals-view-title");
  const subEl = viewEl.querySelector(".approvals-view-subtitle");
  const filterBar = document.getElementById("teacher-approval-class-dropdown-wrap") || viewEl.querySelector(".approvals-class-dropdown-wrap");
  const sectionCards = viewEl.querySelectorAll(".approvals-section-card");
  const pendingCard = sectionCards[0];
  const enrolledCard = sectionCards[1];
  const enrolledCountEl = document.getElementById("teacher-enrolled-count");
  const enrolledListEl = document.getElementById("teacher-enrolled-students-list");
  const btnRefresh = document.getElementById("btn-refresh-teacher-approvals");
  rosterVisibleLimit = ROSTER_CHUNK_SIZE;
  bindRosterTabs();

  if (titleEl) titleEl.textContent = "Classmates";
  if (subEl) subEl.textContent = "Connect with your classmates and send a heart on their profile.";
  if (filterBar) filterBar.style.display = "none";
  if (pendingCard) pendingCard.style.display = "none";
  if (enrolledCard) {
    const secTitle = enrolledCard.querySelector(".approvals-section-title");
    if (secTitle) secTitle.innerHTML = `Classmates (<span id="teacher-enrolled-count">0</span>)`;
    const secPill = enrolledCard.querySelector(".approvals-status-pill");
    if (secPill) secPill.textContent = "Your Class";
  }
  if (btnRefresh && !btnRefresh.dataset.boundClassmates) {
    btnRefresh.dataset.boundClassmates = "true";
    btnRefresh.addEventListener("click", () => {
      const p = currentProfile;
      if (p && !(isSuperAdminUser(p) || p.role === "teacher")) renderClassmatesView();
    });
  }

  // Keep own public profile synced silently (no email)
  if (currentUser) syncPublicMemberProfile(currentUser, profile);

  if (enrolledListEl) {
    enrolledListEl.innerHTML = buildRosterSkeletonCards(6);
  }
  setRosterCountsLoading(true);

  try {
    let members = [];
    try {
      const snap = await db.collection("publicMembers")
        .where("classId", "==", userClass)
        .get();
      snap.forEach((doc) => {
        const d = doc.data() || {};
        if (d.status === "approved" || d.role === "teacher" || d.role === "admin") {
          members.push({
            uid: doc.id,
            displayName: d.displayName || "Classmate",
            photoURL: d.photoURL || "",
            role: d.role || "student",
            classId: d.classId || userClass,
            group: d.group || "grp1"
          });
        }
      });
    } catch (err) {
      console.warn("Classmates publicMembers read error:", err);
    }

    // Sort: current user first, then teachers/admins, then alphabetically
    members.sort((a, b) => {
      if (a.uid === myUid) return -1;
      if (b.uid === myUid) return 1;
      const roleOrder = { admin: 0, teacher: 1, student: 2 };
      const ra = roleOrder[a.role] ?? 2;
      const rb = roleOrder[b.role] ?? 2;
      if (ra !== rb) return ra - rb;
      return String(a.displayName || "").localeCompare(String(b.displayName || ""));
    });

    setRosterCountsLoading(false);
    const countTarget = document.getElementById("teacher-enrolled-count");
    if (countTarget) countTarget.textContent = String(members.length);

    if (!enrolledListEl) return;
    if (members.length === 0) {
      enrolledListEl.innerHTML = `
        <div class="approvals-empty-box">
          <p class="approvals-empty-sub">No classmates visible yet. As classmates sign in, they will appear here!</p>
        </div>`;
      return;
    }

    rosterVisibleLimit = ROSTER_CHUNK_SIZE;
    rosterAllEnrolledItems = members;
    rosterEnrolledRenderer = { isTeacherView: false };
    bindRosterSearchFilter();
  } catch (err) {
    console.error("renderClassmatesView error:", err);
    if (enrolledListEl) {
      enrolledListEl.innerHTML = `<div style="padding: 20px; color: #b91c1c;">Could not load classmates right now.</div>`;
    }
  }
}

async function renderTeacherApprovalsView() {
  const profile = currentProfile;
  if (!profile) return;
  const isTeacherOrAdmin = isSuperAdminUser(profile) || profile.role === "teacher";
  if (!isTeacherOrAdmin) {
    if (profile.status === "approved") renderClassmatesView();
    return;
  }

  // Restore teacher/admin header & pending card if switched from a student session
  const viewEl = document.getElementById("view-approvals");
  if (viewEl) {
    const titleEl = viewEl.querySelector(".approvals-view-title");
    const subEl = viewEl.querySelector(".approvals-view-subtitle");
    const filterBar = document.getElementById("teacher-approval-class-dropdown-wrap") || viewEl.querySelector(".approvals-class-dropdown-wrap");
    const sectionCards = viewEl.querySelectorAll(".approvals-section-card");
    if (titleEl) titleEl.textContent = "My Students";
    if (subEl) subEl.textContent = "Review and approve student registrations for the classes you manage.";
    if (filterBar) filterBar.style.display = "";
    if (sectionCards[0]) sectionCards[0].style.display = "";
    if (sectionCards[1]) {
      const secTitle = sectionCards[1].querySelector(".approvals-section-title");
      if (secTitle) secTitle.innerHTML = `Enrolled Students (<span id="teacher-enrolled-count">0</span>)`;
      const secPill = sectionCards[1].querySelector(".approvals-status-pill");
      if (secPill) secPill.textContent = "Active Roster";
    }
  }

  const tabsContainer = document.getElementById("teacher-approval-class-tabs");
  const pendingCountEl = document.getElementById("teacher-pending-count");
  const pendingListEl = document.getElementById("teacher-pending-students-list");
  const enrolledCountEl = document.getElementById("teacher-enrolled-count");
  const enrolledListEl = document.getElementById("teacher-enrolled-students-list");
  const btnRefresh = document.getElementById("btn-refresh-teacher-approvals");
  rosterVisibleLimit = ROSTER_CHUNK_SIZE;
  bindRosterTabs();

  if (btnRefresh && !btnRefresh.dataset.bound) {
    btnRefresh.dataset.bound = "true";
    btnRefresh.addEventListener("click", () => renderTeacherApprovalsView());
  }

  // Populate Class & Group Filter Dropdowns
  const classSelectEl = document.getElementById("teacher-approval-class-select");
  const groupSelectEl = document.getElementById("teacher-approval-group-select");
  if (classSelectEl && window.AcademicRegistry) {
    const allClasses = window.AcademicRegistry.getAllClasses();
    const classes = isSuperAdminUser(profile) ? allClasses : allClasses.filter(c => window.ProfileManager ? window.ProfileManager.teacherTeachesClass(profile, c.id) : true);
    const sig = classes.map(c => c.id).join("|");
    if (classSelectEl.dataset.sig !== sig) {
      let optsHtml = `<option value="all">All Classes</option>`;
      classes.forEach(c => {
        optsHtml += `<option value="${escapeHtml(c.id)}">${escapeHtml(c.shortName || c.name)}</option>`;
      });
      classSelectEl.innerHTML = optsHtml;
      classSelectEl.dataset.sig = sig;
    }
    classSelectEl.value = teacherApprovalsFilterClass || "all";
    if (!classSelectEl.dataset.bound) {
      classSelectEl.dataset.bound = "true";
      classSelectEl.addEventListener("change", (e) => {
        teacherApprovalsFilterClass = e.target.value || "all";
        teacherApprovalsFilterGroup = "all";
        renderTeacherApprovalsView();
      });
    }

    if (groupSelectEl && typeof window.AcademicRegistry.getGroupsForClass === "function") {
      const targetClasses = teacherApprovalsFilterClass === "all" ? classes : classes.filter(c => c.id === teacherApprovalsFilterClass);
      const groupMap = new Map();
      targetClasses.forEach(c => {
        (window.AcademicRegistry.getGroupsForClass(c.id) || []).forEach(g => {
          if (!groupMap.has(g.id)) groupMap.set(g.id, g.name);
        });
      });
      const groupEntries = Array.from(groupMap.entries());
      const grpSig = groupEntries.map(([id, name]) => `${id}:${name}`).join("|");
      if (groupSelectEl.dataset.sig !== grpSig) {
        let gOpts = `<option value="all">All Groups</option>`;
        groupEntries.forEach(([id, name]) => {
          gOpts += `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`;
        });
        groupSelectEl.innerHTML = gOpts;
        groupSelectEl.dataset.sig = grpSig;
      }
      if (teacherApprovalsFilterGroup !== "all" && !groupMap.has(teacherApprovalsFilterGroup)) {
        teacherApprovalsFilterGroup = "all";
      }
      groupSelectEl.value = teacherApprovalsFilterGroup;
      if (!groupSelectEl.dataset.bound) {
        groupSelectEl.dataset.bound = "true";
        groupSelectEl.addEventListener("change", (e) => {
          teacherApprovalsFilterGroup = e.target.value || "all";
          renderTeacherApprovalsView();
        });
      }
    }
  }

  setRosterCountsLoading(true);
  if (pendingListEl) {
    pendingListEl.innerHTML = buildRosterSkeletonCards(3);
  }
  if (enrolledListEl) {
    enrolledListEl.innerHTML = buildRosterSkeletonCards(6);
  }

  try {
    const pendingStudents = window.ProfileManager ? await window.ProfileManager.fetchTeacherPendingStudents(db, profile) : [];
    const enrolledStudents = window.ProfileManager ? await window.ProfileManager.fetchTeacherEnrolledStudents(db, profile) : [];
    setRosterCountsLoading(false);

    // Filter by selected class & group, and sort by group then name
    const matchesFilter = (s) => {
      const classOk = teacherApprovalsFilterClass === "all" || s.classId === teacherApprovalsFilterClass;
      const sGroup = s.group || "grp1";
      const groupOk = teacherApprovalsFilterGroup === "all" || sGroup === teacherApprovalsFilterGroup;
      return classOk && groupOk;
    };
    const sortStudents = (a, b) => {
      const gCmp = String(a.group || "grp1").localeCompare(String(b.group || "grp1"));
      if (gCmp !== 0) return gCmp;
      return String(a.displayName || "").localeCompare(String(b.displayName || ""));
    };
    const filteredPending = pendingStudents.filter(matchesFilter).sort(sortStudents);
    const filteredEnrolled = enrolledStudents.filter(matchesFilter).sort(sortStudents);

    // Update counts & badges
    if (pendingCountEl) pendingCountEl.textContent = String(filteredPending.length);
    if (enrolledCountEl) enrolledCountEl.textContent = String(filteredEnrolled.length);
    updateTeacherApprovalsBadge(profile);

    // Render Pending List
    if (pendingListEl) {
      if (filteredPending.length === 0) {
        pendingListEl.innerHTML = `
          <div class="approvals-empty-box">
            <p class="approvals-empty-title">No pending student registrations</p>
            <p class="approvals-empty-sub">New registrations for your classes will appear here for review.</p>
          </div>
        `;
      } else {
        pendingListEl.innerHTML = filteredPending.map(student => {
          const clsObj = window.AcademicRegistry ? window.AcademicRegistry.getClassById(student.classId) : null;
          const grpObj = (window.AcademicRegistry && typeof window.AcademicRegistry.getGroup === "function") ? window.AcademicRegistry.getGroup(student.classId, student.group) : null;
          const classDisplayName = clsObj ? (clsObj.shortName || clsObj.name) : (student.className || "Class");
          const groupDisplayName = grpObj ? grpObj.name : (student.groupName || (student.group === "grp2" ? "Group 2" : "Group 1"));
          const initials = (student.displayName || student.firstName || "S").trim().charAt(0).toUpperCase();
          const fullName = student.displayName || `${student.firstName || ""} ${student.surname || ""}`.trim() || "Student";

          return `
            <div class="student-roster-card pending-student-card">
              <div class="student-roster-top">
                <div class="student-roster-avatar is-pending">
                  ${student.photoURL ? `<img src="${escapeHtml(student.photoURL)}" alt="Avatar" loading="lazy" decoding="async" />` : initials}
                </div>
                <div class="student-roster-info">
                  <h4 class="student-roster-name">${escapeHtml(fullName)}</h4>
                  <p class="student-roster-email">${escapeHtml(student.email || "")}</p>
                </div>
              </div>
              <div class="student-roster-tags">
                <span class="student-tag student-tag-class">${escapeHtml(classDisplayName)}</span>
                <span class="student-tag student-tag-group">${escapeHtml(groupDisplayName)}</span>
              </div>
              <div class="student-pending-actions">
                <button type="button" class="btn-approve-student" data-id="${student.id}" data-name="${escapeHtml(fullName)}">Approve</button>
                <button type="button" class="btn-decline-student" data-id="${student.id}" data-name="${escapeHtml(fullName)}">Decline</button>
              </div>
            </div>
          `;
        }).join("");

        // Bind Approve buttons
        pendingListEl.querySelectorAll(".btn-approve-student").forEach(btn => {
          btn.addEventListener("click", async () => {
            const studentId = btn.dataset.id;
            const studentName = btn.dataset.name;
            btn.disabled = true;
            btn.innerHTML = `<span>Approving...</span>`;
            try {
              if (window.ProfileManager) {
                await window.ProfileManager.approveStudent(db, studentId, currentProfile);
              }
              await showCustomAlert(`${studentName} has been approved and enrolled in class!`, "Student Approved", '<i class="fi fi-rr-badge-check"></i>');
              renderTeacherApprovalsView();
            } catch (err) {
              console.error("Approve student error:", err);
              await showCustomAlert("Could not approve student: " + (err.message || "Permission denied"), "Error", '<i class="fi fi-rr-cross-circle"></i>');
              btn.disabled = false;
              btn.innerHTML = `<span>Approve</span> <span>✓</span>`;
            }
          });
        });

        // Bind Decline buttons
        pendingListEl.querySelectorAll(".btn-decline-student").forEach(btn => {
          btn.addEventListener("click", async () => {
            const studentId = btn.dataset.id;
            const studentName = btn.dataset.name;
            const confirmed = await showCustomConfirm(
              `Decline registration request from ${studentName}?`,
              "Decline Student",
              '<i class="fi fi-rr-cross-circle"></i>',
              "Decline",
              "Cancel",
              true
            );
            if (!confirmed) return;
            btn.disabled = true;
            try {
              if (window.ProfileManager) {
                await window.ProfileManager.declineStudent(db, studentId, currentProfile);
              }
              renderTeacherApprovalsView();
            } catch (err) {
              console.error("Decline student error:", err);
              await showCustomAlert("Could not decline student: " + (err.message || "Permission denied"), "Error");
              btn.disabled = false;
            }
          });
        });
      }
    }

    // Render Enrolled List
    // Silently backfill /publicMembers (NO email!) so students can browse classmates
    if (db && Array.isArray(enrolledStudents) && enrolledStudents.length > 0) {
      enrolledStudents.forEach((st) => {
        if (!st || !st.id) return;
        db.collection("publicMembers").doc(st.id).set({
          uid: st.id,
          displayName: st.displayName || st.firstName || "Student",
          photoURL: st.photoURL || "",
          role: st.role || "student",
          classId: st.classId || "2ang-aff",
          group: st.group || "grp1",
          status: "approved",
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => {});
      });
    }
    if (enrolledListEl) {
      rosterVisibleLimit = ROSTER_CHUNK_SIZE;
      rosterAllEnrolledItems = filteredEnrolled;
      rosterEnrolledRenderer = { isTeacherView: true };
    }
    bindRosterSearchFilter();
  } catch (err) {
    console.error("renderTeacherApprovalsView error:", err);
    if (pendingListEl) pendingListEl.innerHTML = `<div style="padding: 20px; color: #b91c1c;">Could not load pending students: ${escapeHtml(err.message)}</div>`;
  }
}

function initAdminDashboard() {
  const tabPending = document.getElementById("tab-admin-pending");
  const tabApproved = document.getElementById("tab-admin-approved");
  const btnRefresh = document.getElementById("btn-refresh-admin-users");

  if (tabPending && !tabPending.dataset.bound) {
    tabPending.dataset.bound = "true";
    tabPending.addEventListener("click", () => {
      currentAdminTab = "pending";
      tabPending.style.background = "#e89838";
      if (tabApproved) tabApproved.style.background = "#f4efe4";
      renderAdminUsersList();
    });
  }

  if (tabApproved && !tabApproved.dataset.bound) {
    tabApproved.dataset.bound = "true";
    tabApproved.addEventListener("click", () => {
      currentAdminTab = "approved";
      tabApproved.style.background = "#e89838";
      if (tabPending) tabPending.style.background = "#f4efe4";
      renderAdminUsersList();
    });
  }

  if (btnRefresh && !btnRefresh.dataset.bound) {
    btnRefresh.dataset.bound = "true";
    btnRefresh.addEventListener("click", () => {
      fetchAdminUsers();
    });
  }

  fetchAdminUsers();
}

function fetchAdminUsers() {
  if (!db) return;
  const listEl = document.getElementById("admin-users-list");
  if (listEl) {
    listEl.innerHTML = `
      <div style="text-align: center; padding: 24px; color: #7a7063;">
        <div style="font-size: 22px; margin-bottom: 6px;"><i class="fi fi-rr-refresh" style="display:inline-block; animation: spin 1s infinite linear;"></i></div>
        <div>Fetching member registrations...</div>
      </div>`;
  }

  if (adminUsersListener) {
    try { adminUsersListener(); } catch (e) {}
  }

  try {
    adminUsersListener = db.collection("users").onSnapshot((snapshot) => {
      const users = [];
      snapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      cachedAdminUsers = users;
      updateAdminCounts();
      renderAdminUsersList();
    }, (err) => {
      console.warn("Admin users fetch error:", err);
      if (listEl) {
        listEl.innerHTML = `<div style="text-align:center; padding:18px; color:#dc2626;">Could not fetch members: ${err.message}</div>`;
      }
    });
  } catch (err) {
    console.error("Admin listener init error:", err);
  }
}

function updateAdminCounts() {
  const pendingCountEl = document.getElementById("admin-pending-count");
  const approvedCountEl = document.getElementById("admin-approved-count");

  const pending = cachedAdminUsers.filter((u) => u.status === "pending" && !isSuperAdminUser(u));
  const approved = cachedAdminUsers.filter((u) => u.status === "approved" || isSuperAdminUser(u));

  if (pendingCountEl) pendingCountEl.textContent = pending.length;
  if (approvedCountEl) approvedCountEl.textContent = approved.length;
}

function renderAdminUsersList() {
  const listEl = document.getElementById("admin-users-list");
  if (!listEl) return;

  const users = cachedAdminUsers.filter((u) => {
    if (currentAdminTab === "pending") {
      return u.status === "pending" && !isSuperAdminUser(u);
    } else {
      return u.status === "approved" || isSuperAdminUser(u);
    }
  });

  if (!users.length) {
    listEl.innerHTML = `
      <div style="text-align: center; padding: 30px; background: #faf6ed; border-radius: 14px; border: 2px dashed #ded6c5;">
        <div style="font-size: 24px; margin-bottom: 6px; color: #1a1816;"><i class="fi fi-rr-check-circle"></i></div>
        <strong style="color: #1a1816; font-size: 15px;">No ${currentAdminTab} users</strong>
        <p style="color: #7a7063; font-size: 13.5px; margin: 4px 0 0;">All registrations have been processed.</p>
      </div>`;
    return;
  }

  listEl.innerHTML = users.map((user) => {
    const isTeacher = user.role === "teacher";
    const isAdmin = isSuperAdminUser(user);
    const roleBadge = isAdmin ? "Admin" : (isTeacher ? "Teacher" : "Student");
    const academicDetail = user.academicDetail || (isTeacher ? "Teaching Faculty" : "English Business Grp 1");
    const name = user.displayName || user.firstName || "Member";
    const status = user.status || "pending";
    const avatar = user.photoURL || "assets/avatar.jpg";

    return `
      <div class="admin-user-row" data-id="${user.id}">
        <div class="admin-user-meta">
          <img src="${avatar}" class="admin-user-avatar" alt="${escapeHtml(name)}" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />
          <div>
            <div class="admin-user-title">
              <span>${escapeHtml(name)}</span>
              <span class="user-role-badge" style="font-size: 10px; padding: 1px 6px; border-radius: 6px; border: 1px solid #1a1816; background: ${isAdmin ? '#e89838' : (isTeacher ? '#a9c6ec' : '#d1fae5')};">
                ${roleBadge}
              </span>
              <span class="${status === 'approved' ? 'status-badge-approved' : 'status-badge-pending'}">
                ● ${status === 'approved' ? 'Approved' : 'Pending'}
              </span>
            </div>
            <div class="admin-user-sub">
              <span>${escapeHtml(user.email || 'No email')}</span> • <span>${escapeHtml(academicDetail)}</span>
            </div>
          </div>
        </div>

        <div class="admin-user-actions">
          ${status === 'pending' ? `
            <button type="button" class="btn-admin-approve" data-id="${user.id}" data-name="${escapeHtml(name)}" title="Approve member">
              Approve ✓
            </button>
            <button type="button" class="btn-admin-decline" data-id="${user.id}" data-name="${escapeHtml(name)}" title="Decline member">
              Decline ✕
            </button>
          ` : `
            ${!isAdmin ? `
              <button type="button" class="btn-admin-decline" data-id="${user.id}" data-action="revoke" data-name="${escapeHtml(name)}" title="Revoke approval">
                Revoke Access
              </button>
            ` : `<span style="font-size: 12px; font-weight: 700; color: #b45309;">Super Admin</span>`}
          `}
        </div>
      </div>
    `;
  }).join("");

  // Attach button events
  listEl.querySelectorAll(".btn-admin-approve").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.dataset.id;
      const userName = btn.dataset.name;
      const confirmed = await showCustomConfirm(
        `Approve ${userName} to join Quill-Q? They will immediately receive access to timetable & homework.`,
        "Approve Member",
        '<i class="fi fi-rr-check"></i>',
        "Approve",
        "Cancel",
        false
      );
      if (confirmed) {
        try {
          await db.collection("users").doc(uid).update({
            status: "approved",
            approvedAt: new Date().toISOString()
          });
          await showCustomAlert(`${userName} has been approved successfully!`, "Success", '<i class="fi fi-rr-badge-check"></i>');
        } catch (e) {
          await showCustomAlert("Could not approve user: " + (e.message || "Permission denied"), "Error", '<i class="fi fi-rr-cross-circle"></i>');
        }
      }
    });
  });

  listEl.querySelectorAll(".btn-admin-decline").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.dataset.id;
      const userName = btn.dataset.name;
      const isRevoke = btn.dataset.action === "revoke";
      const actionPrompt = isRevoke
        ? `Revoke access for ${userName}? They will be placed back into pending approval.`
        : `Decline registration for ${userName}?`;
      
      const confirmed = await showCustomConfirm(
        actionPrompt,
        isRevoke ? "Revoke Access" : "Decline Member",
        '<i class="fi fi-rr-exclamation"></i>',
        isRevoke ? "Revoke" : "Decline",
        "Cancel",
        true
      );
      if (confirmed) {
        try {
          await db.collection("users").doc(uid).update({
            status: "declined",
            declinedAt: new Date().toISOString()
          });
          await showCustomAlert(`Access status updated for ${userName}.`, "Updated", '<i class="fi fi-rr-info"></i>');
        } catch (e) {
          await showCustomAlert("Could not update user: " + (e.message || "Permission denied"), "Error", '<i class="fi fi-rr-cross-circle"></i>');
        }
      }
    });
  });
}

// Navigate to Home view inside Dashboard
function navigateToHome() {
  const items = document.querySelectorAll(".nav-item");
  items.forEach((i) => i.classList.remove("active"));
  const navHome = document.getElementById("nav-home") || document.querySelector('.nav-item[data-page="home"]');
  if (navHome) {
    navHome.classList.add("active");
  }
  switchView("home");

  // Close mobile sidebar if open
  const sidebar = document.querySelector(".sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  if (sidebar) sidebar.classList.remove("mobile-open");
  if (sidebarBackdrop) sidebarBackdrop.classList.remove("active");

  const mainEl = document.querySelector(".main");
  if (mainEl) mainEl.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Brand Logo Click Handler: Go Home if logged in, otherwise go to Welcome/Landing
function handleBrandLogoClick() {
  const dashboardApp = document.getElementById("dashboard-app");
  const isDashboardVisible = dashboardApp && !dashboardApp.classList.contains("dashboard-hidden");
  const isLoggedIn = (currentUser || currentProfile) && isDashboardVisible;

  if (isLoggedIn) {
    navigateToHome();
  } else {
    navigateToLanding();
  }
}

// --- Page Navigation (Brand Logo -> Home if logged in, Landing if not) ---
function initPageNavigation() {
  const sidebarBrand = document.querySelector(".sidebar .brand");
  if (sidebarBrand) {
    sidebarBrand.style.cursor = "pointer";
    sidebarBrand.addEventListener("click", (e) => {
      e.preventDefault();
      handleBrandLogoClick();
    });
  }

  const mobileBarBrand = document.getElementById("mobile-bar-brand") || document.querySelector(".mobile-bar-brand");
  if (mobileBarBrand) {
    mobileBarBrand.style.cursor = "pointer";
    mobileBarBrand.addEventListener("click", (e) => {
      e.preventDefault();
      handleBrandLogoClick();
    });
  }
}

// Sync default day with actual current day
function syncDefaultDay() {
  const todayKey = getDayKey();
  if (TIMETABLE[todayKey] && TIMETABLE[todayKey].items && TIMETABLE[todayKey].items.length > 0) {
    currentSelectedDay = todayKey;
  } else {
    currentSelectedDay = "Mon";
  }

  // Update week cards active class
  const dayCards = document.querySelectorAll(".week-paper-card");
  dayCards.forEach((c) => {
    c.classList.toggle("active-day", c.dataset.day === currentSelectedDay);
  });
}

// =========================================================
// ===== QUILL-Q CHAT SYSTEM (REAL-TIME, SEEN, DATES) =====
let currentChatGroup = "grp1";

function switchChatGroup(group) {
  currentChatGroup = group === "grp2" ? "grp2" : "grp1";
  updateChatGroupUIState();
  if (currentUser) {
    bindServerChat(currentUser);
  }
}

function updateChatGroupUIState() {
  const btnChatGrp1 = document.getElementById("btn-chat-grp1");
  const btnChatGrp2 = document.getElementById("btn-chat-grp2");
  const switcher = document.querySelector(".chat-group-switcher");
  const profile = currentProfile;
  const canSwitch = isSuperAdminUser(profile) || (profile && profile.role === "teacher");

  if (switcher) {
    switcher.style.display = canSwitch ? "inline-flex" : "none";
  }
  if (btnChatGrp1) btnChatGrp1.classList.toggle("active", currentChatGroup === "grp1");
  if (btnChatGrp2) btnChatGrp2.classList.toggle("active", currentChatGroup === "grp2");
}

let chatMessagesUnsubscribe = null;
let chatMessagesCache = [];
let chatSoundMuted = false;
let chatUnreadCount = 0;
let lastSeenMessageTimestamp = 0;
let isChatViewActive = false;
const locallyMarkedSeenIds = new Set();
let chatBatchLimit = 15; // Load only the latest 15 messages initially to minimize Firestore reads & server load
let oldestChatDoc = null; // Earliest DocumentSnapshot loaded for cursor-based pagination
let hasMoreOldMessages = false;
let isLoadingOlderMessages = false;

// Format Chat Message Time (e.g., 10:45 AM)
function formatChatTime(date) {
  if (!date || isNaN(date.getTime())) return "";
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? "0" + minutes : minutes;
  return `${hours}:${minutesStr} ${ampm}`;
}

// Format Date Header Label (e.g. Today, Yesterday, or Friday, Oct 24)
function formatChatDateLabel(date) {
  if (!date || isNaN(date.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today - target) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

// Get standard date key (YYYY-MM-DD) for grouping messages by day
function getChatDateKey(date) {
  if (!date || isNaN(date.getTime())) return "unknown";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Escape HTML utility for safe chat rendering
function escapeChatHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Render Chat Messages stream with date dividers, seen indicators, and lazy-loading top button
const CHAT_REACTIONS = [
  { id: "bow", src: "assets/reactions/bow.png?v=2", label: "Slay" },
  { id: "nails", src: "assets/reactions/nails.png?v=2", label: "Period" },
  { id: "heart", src: "assets/reactions/heart.png?v=2", label: "Heart" },
  { id: "laugh", src: "assets/reactions/laugh.png?v=2", label: "Laugh" },
  { id: "shock", src: "assets/reactions/shock.png?v=2", label: "Shocked" },
  { id: "sad", src: "assets/reactions/sad.png?v=2", label: "Sad" }
];
const CHAT_REACTIONS_MAP = Object.fromEntries(CHAT_REACTIONS.map((r) => [r.id, r]));
let activeReactionPickerMsgId = null;
let editingChatMsgId = null;

function buildReactionsHtml(msg, myUid) {
  const reactionsObj = msg && msg.reactions && typeof msg.reactions === "object" ? msg.reactions : null;
  if (!reactionsObj) return "";

  const counts = {};
  const names = {};
  let myReactionId = null;

  Object.keys(reactionsObj).forEach((uid) => {
    const entry = reactionsObj[uid];
    const rId = entry && typeof entry === "object" ? entry.id : entry;
    if (!rId || !CHAT_REACTIONS_MAP[rId]) return;
    counts[rId] = (counts[rId] || 0) + 1;
    if (!names[rId]) names[rId] = [];
    if (entry && entry.name) names[rId].push(entry.name);
    if (uid === myUid) myReactionId = rId;
  });

  const ids = Object.keys(counts);
  if (ids.length === 0) return "";

  const pills = ids
    .sort((a, b) => counts[b] - counts[a])
    .map((rId) => {
      const meta = CHAT_REACTIONS_MAP[rId];
      const mine = myReactionId === rId;
      const tip = names[rId].length > 0 ? `${meta.label}: ${names[rId].join(", ")}` : meta.label;
      return `
        <button type="button" class="chat-reaction-pill${mine ? " is-mine" : ""}" data-msg-id="${msg.id}" data-reaction-id="${rId}" title="${escapeChatHTML(tip)}" aria-label="${escapeChatHTML(tip)}">
          <img src="${meta.src}" alt="${escapeChatHTML(meta.label)}" class="chat-reaction-pill-img" loading="lazy" />
          <span class="chat-reaction-pill-count">${counts[rId]}</span>
        </button>
      `;
    })
    .join("");

  return `<div class="chat-reactions-row">${pills}</div>`;
}

function buildReactionPickerHtml(msgId, canEdit, canUnsend, isPinned, myReactionId) {
  const canPin = canPinChatMessages();
  const items = CHAT_REACTIONS.map(
    (r) => {
      const selected = myReactionId === r.id;
      return `
      <button type="button" class="chat-reaction-opt${selected ? " is-selected" : ""}" data-msg-id="${msgId}" data-reaction-id="${r.id}" title="${escapeChatHTML(selected ? `${r.label} (click to remove)` : r.label)}" aria-label="React ${escapeChatHTML(r.label)}" aria-pressed="${selected ? "true" : "false"}">
        <img src="${r.src}" alt="${escapeChatHTML(r.label)}" class="chat-reaction-opt-img" />
      </button>
    `;
    }
  ).join("");
  const actions = (canPin || canEdit || canUnsend)
    ? `
      <span class="chat-picker-divider" aria-hidden="true"></span>
      ${canPin ? `<button type="button" class="chat-picker-action-btn${isPinned ? " is-pinned-active" : ""}" data-action="pin" data-msg-id="${msgId}" title="${isPinned ? "Unpin message" : "Pin message (max 3)"}" aria-label="${isPinned ? "Unpin" : "Pin"}"><i class="fi fi-rr-thumbtack"></i></button>` : ""}
      ${canEdit ? `<button type="button" class="chat-picker-action-btn" data-action="edit" data-msg-id="${msgId}" title="Edit message" aria-label="Edit message"><i class="fi fi-rr-pencil"></i></button>` : ""}
      ${canUnsend ? `<button type="button" class="chat-picker-action-btn is-danger" data-action="unsend" data-msg-id="${msgId}" title="Unsend message" aria-label="Unsend message"><i class="fi fi-rr-trash"></i></button>` : ""}
    `
    : "";
  return `<div class="chat-reaction-picker" data-picker-for="${msgId}">${items}${actions}</div>`;
}

async function saveEditedChatMessage(msgId, newText) {
  const trimmed = String(newText || "").trim();
  if (!trimmed || !db) return;
  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg) return;
  if (trimmed === (msg.text || "").trim()) {
    editingChatMsgId = null;
    renderChatMessages(true);
    return;
  }

  const prevText = msg.text;
  const prevEdited = msg.edited;
  msg.text = trimmed;
  msg.edited = true;
  editingChatMsgId = null;
  try {
    localStorage.setItem("quill_q_chat_cache_" + getActiveChatChannelId(), JSON.stringify(chatMessagesCache));
  } catch (e) {}
  renderChatMessages(true);

  try {
    const activeChannel = getActiveChatChannelId();
    await db.collection("chats").doc(activeChannel).collection("messages").doc(msgId).update({
      text: trimmed,
      edited: true,
      editedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    console.warn("Failed editing chat message:", err);
    msg.text = prevText;
    msg.edited = prevEdited;
    renderChatMessages(true);
    if (typeof showCustomAlert === "function") {
      showCustomAlert("Could not edit message: " + (err.message || "Permission denied"), "Edit Failed", '<i class="fi fi-rr-cross-circle"></i>');
    }
  }
}

async function unsendChatMessage(msgId) {
  if (!db || !msgId) return;
  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg) return;

  const confirmed = await showCustomConfirm(
    "Unsend this message for everyone in the chat?",
    "Unsend Message?",
    '<i class="fi fi-rr-trash"></i>',
    "Unsend",
    "Cancel",
    true
  );
  if (!confirmed) return;

  const activeChannel = getActiveChatChannelId();
  const removedIndex = chatMessagesCache.findIndex((m) => m.id === msgId);
  const removedMsg = msg;

  activeReactionPickerMsgId = null;
  if (editingChatMsgId === msgId) editingChatMsgId = null;
  chatMessagesCache = chatMessagesCache.filter((m) => m.id !== msgId);
  try {
    localStorage.setItem("quill_q_chat_cache_" + activeChannel, JSON.stringify(chatMessagesCache));
  } catch (e) {}
  renderChatMessages(true);

  showUndoDeleteToast({
    message: "Message unsent",
    durationMs: 6000,
    onUndo: () => {
      if (!chatMessagesCache.some((m) => m.id === removedMsg.id)) {
        const idx = Math.max(0, Math.min(removedIndex, chatMessagesCache.length));
        chatMessagesCache.splice(idx, 0, removedMsg);
      }
      try {
        localStorage.setItem("quill_q_chat_cache_" + activeChannel, JSON.stringify(chatMessagesCache));
      } catch (e) {}
      renderChatMessages(true);
    },
    onCommit: async () => {
      try {
        await db.collection("chats").doc(activeChannel).collection("messages").doc(msgId).delete();
      } catch (err) {
        console.warn("Failed unsending chat message:", err);
        if (!chatMessagesCache.some((m) => m.id === removedMsg.id)) {
          chatMessagesCache.push(removedMsg);
        }
        renderChatMessages(true);
        if (typeof showCustomAlert === "function") {
          showCustomAlert("Could not unsend message: " + (err.message || "Permission denied"), "Unsend Failed", '<i class="fi fi-rr-cross-circle"></i>');
        }
      }
    }
  });
}

async function toggleChatReaction(msgId, reactionId) {
  if (!db || !msgId || !CHAT_REACTIONS_MAP[reactionId]) return;
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  if (!myUid) return;

  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg) return;

  const myName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
  const myAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";
  const myRole = (currentProfile && currentProfile.role) || "student";
  if (!msg.reactions || typeof msg.reactions !== "object") msg.reactions = {};

  const prev = msg.reactions[myUid];
  const prevId = prev && typeof prev === "object" ? prev.id : prev;
  const removing = prevId === reactionId;

  // Optimistic local update
  if (removing) {
    delete msg.reactions[myUid];
  } else {
    msg.reactions[myUid] = { id: reactionId, name: myName, avatar: myAvatar, role: myRole, at: Date.now() };
    playChatReactPop();
  }

  activeReactionPickerMsgId = null;
  try {
    localStorage.setItem("quill_q_chat_cache_" + getActiveChatChannelId(), JSON.stringify(chatMessagesCache));
  } catch (e) {}
  renderChatMessages(true);

  try {
    const activeChannel = getActiveChatChannelId();
    const ref = db.collection("chats").doc(activeChannel).collection("messages").doc(msgId);
    await ref.update({
      [`reactions.${myUid}`]: removing
        ? firebase.firestore.FieldValue.delete()
        : { id: reactionId, name: myName, avatar: myAvatar, role: myRole, at: Date.now() }
    });
  } catch (err) {
    console.warn("Failed updating reaction:", err);
  }
}

function playChatSendPop() {
  if (chatSoundMuted) return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.085);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch (e) {}
}

function playChatReactPop() {
  if (chatSoundMuted) return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.075);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch (e) {}
}

let chatTypingUnsubscribe = null;
let chatTypingLastSentAt = 0;
let chatTypingIdleTimer = null;
let chatTypingCleanupTimer = null;
let activeTypersMap = new Map();

function renderTypingIndicator() {
  const bar = document.getElementById("chat-typing-indicator");
  const textEl = document.getElementById("chat-typing-text");
  if (!bar || !textEl) return;

  const now = Date.now();
  const names = [];
  activeTypersMap.forEach((entry, uid) => {
    if (entry && now - entry.at < 8000) {
      names.push(entry.name || "Someone");
    } else {
      activeTypersMap.delete(uid);
    }
  });

  if (names.length === 0) {
    bar.classList.add("view-hidden");
    return;
  }

  let label = "";
  if (names.length === 1) {
    label = `${names[0]} is typing...`;
  } else if (names.length === 2) {
    label = `${names[0]} and ${names[1]} are typing...`;
  } else {
    label = `${names[0]}, ${names[1]} and ${names.length - 2} more are typing...`;
  }
  textEl.textContent = label;
  bar.classList.remove("view-hidden");
}

function notifyChatTyping() {
  if (!db) return;
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  if (!myUid) return;

  const now = Date.now();
  const activeChannel = getActiveChatChannelId();
  const myName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Someone";

  if (now - chatTypingLastSentAt > 2500) {
    chatTypingLastSentAt = now;
    db.collection("chats").doc(activeChannel).collection("typing").doc(myUid).set({
      name: myName,
      at: now
    }).catch(() => {});
  }

  clearTimeout(chatTypingIdleTimer);
  chatTypingIdleTimer = setTimeout(() => {
    stopChatTyping();
  }, 4000);
}

function stopChatTyping() {
  clearTimeout(chatTypingIdleTimer);
  chatTypingIdleTimer = null;
  chatTypingLastSentAt = 0;
  if (!db) return;
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  if (!myUid) return;
  const activeChannel = getActiveChatChannelId();
  db.collection("chats").doc(activeChannel).collection("typing").doc(myUid).delete().catch(() => {});
}

function startChatTypingListener(activeChannel, myUid) {
  if (chatTypingUnsubscribe) {
    try { chatTypingUnsubscribe(); } catch (e) {}
    chatTypingUnsubscribe = null;
  }
  if (chatTypingCleanupTimer) {
    clearInterval(chatTypingCleanupTimer);
    chatTypingCleanupTimer = null;
  }
  activeTypersMap.clear();
  renderTypingIndicator();

  if (!db || !activeChannel) return;

  chatTypingUnsubscribe = db
    .collection("chats")
    .doc(activeChannel)
    .collection("typing")
    .onSnapshot(
      (snapshot) => {
        activeTypersMap.clear();
        const now = Date.now();
        snapshot.forEach((docSnap) => {
          if (docSnap.id === myUid) return;
          const d = docSnap.data();
          if (d && d.at && now - d.at < 8000) {
            activeTypersMap.set(docSnap.id, { name: d.name || "Someone", at: d.at });
          }
        });
        renderTypingIndicator();
      },
      () => {}
    );

  chatTypingCleanupTimer = setInterval(renderTypingIndicator, 2500);
}

function openReactionsModal(msgId, initialFilter = "all") {
  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg || !msg.reactions || typeof msg.reactions !== "object") return;
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";

  let modal = document.getElementById("chat-reactions-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "chat-reactions-modal";
    modal.className = "task-modal-backdrop view-hidden";
    modal.style.zIndex = "99997";
    modal.innerHTML = `
      <div class="task-modal-card chat-reactions-modal-card" role="dialog" aria-modal="true" aria-label="Message reactions">
        <div class="chat-reactions-modal-header">
          <h4 class="chat-reactions-modal-title">Reactions</h4>
          <button type="button" class="draft-limit-close" id="chat-reactions-modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="chat-reactions-tabs" id="chat-reactions-tabs"></div>
        <div class="chat-reactions-list" id="chat-reactions-list"></div>
      </div>
    `;
    document.body.appendChild(modal);
    const closeFn = () => modal.classList.add("view-hidden");
    modal.querySelector("#chat-reactions-modal-close").addEventListener("click", closeFn);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeFn();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("view-hidden")) closeFn();
    });
  }

  const tabsEl = modal.querySelector("#chat-reactions-tabs");
  const listEl = modal.querySelector("#chat-reactions-list");
  let activeFilter = initialFilter;

  const renderModal = () => {
    const reactionsObj = msg.reactions || {};
    const entries = [];
    const counts = {};

      Object.keys(reactionsObj).forEach((uid) => {
      const e = reactionsObj[uid];
      const rId = e && typeof e === "object" ? e.id : e;
      if (!rId || !CHAT_REACTIONS_MAP[rId]) return;
      counts[rId] = (counts[rId] || 0) + 1;

      // Resolve reactor avatar & role (works for both new AND existing reactions!)
      let avatar = (e && e.avatar) || "";
      let role = (e && e.role) || "";
      if ((!avatar || !role) && msg.seenBy && msg.seenBy[uid] && typeof msg.seenBy[uid] === "object") {
        if (!avatar) avatar = msg.seenBy[uid].avatar || "";
        if (!role) role = msg.seenBy[uid].role || "";
      }
      if (!avatar) {
        const fromCache = chatMessagesCache.find((m) => m.userId === uid && m.userAvatar);
        if (fromCache) {
          avatar = fromCache.userAvatar;
          if (!role) role = fromCache.userRole || "";
        }
      }
      if (!avatar && uid === myUid && currentProfile && currentProfile.photoURL) {
        avatar = currentProfile.photoURL;
      }
      if (!role && uid === myUid && currentProfile && currentProfile.role) {
        role = currentProfile.role;
      }

      entries.push({
        uid,
        id: rId,
        name: (e && e.name) || "Classmate",
        avatar: avatar || "assets/avatar.jpg",
        role: role || "student",
        at: (e && e.at) || 0
      });
    });

    if (entries.length === 0) {
      modal.classList.add("view-hidden");
      return;
    }

    const reactionTypes = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    if (reactionTypes.length === 1) {
      activeFilter = reactionTypes[0];
    } else if (activeFilter !== "all" && !counts[activeFilter]) {
      activeFilter = "all";
    }

    let tabsHtml = reactionTypes.length > 1
      ? `<button type="button" class="chat-react-tab${activeFilter === "all" ? " active" : ""}" data-filter="all">All <span>${entries.length}</span></button>`
      : "";
    reactionTypes.forEach((rId) => {
        const meta = CHAT_REACTIONS_MAP[rId];
        tabsHtml += `
          <button type="button" class="chat-react-tab${activeFilter === rId ? " active" : ""}" data-filter="${rId}">
            <img src="${meta.src}" alt="${escapeChatHTML(meta.label)}" />
            <span>${counts[rId]}</span>
          </button>
        `;
      });
    tabsEl.innerHTML = tabsHtml;
    tabsEl.querySelectorAll(".chat-react-tab").forEach((t) => {
      t.addEventListener("click", () => {
        activeFilter = t.getAttribute("data-filter");
        renderModal();
      });
    });

    const filtered = activeFilter === "all" ? entries : entries.filter((e) => e.id === activeFilter);
    filtered.sort((a, b) => (b.uid === myUid ? 1 : 0) - (a.uid === myUid ? 1 : 0) || b.at - a.at);

    listEl.innerHTML = filtered
      .map((item) => {
        const meta = CHAT_REACTIONS_MAP[item.id];
        const isMe = item.uid === myUid;
        const presence = getUserPresenceStatus(item.uid);
        return `
          <div class="chat-reactions-person is-clickable-profile${isMe ? " is-me" : ""}" data-uid="${escapeChatHTML(item.uid)}" data-name="${escapeChatHTML(item.name)}" data-avatar="${escapeChatHTML(item.avatar)}" data-role="${escapeChatHTML(item.role)}" role="button" tabindex="0">
            <div class="chat-reactions-person-left">
              <div class="chat-seen-avatar-wrap">
                <img src="${escapeChatHTML(item.avatar)}" alt="${escapeChatHTML(item.name)}" class="chat-reactions-person-avatar" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />
                ${presence.online ? `<span class="chat-presence-dot" title="Online now"></span>` : ""}
              </div>
              <span class="chat-reactions-person-name">${escapeChatHTML(isMe ? `${item.name} (You)` : item.name)}</span>
            </div>
            <div class="chat-reactions-person-right">
              <img src="${meta.src}" alt="${escapeChatHTML(meta.label)}" class="chat-reactions-person-sticker" />
              ${isMe ? `<button type="button" class="chat-reactions-remove-btn" data-reaction-id="${item.id}">Remove</button>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll(".chat-reactions-person.is-clickable-profile").forEach((rowEl) => {
      rowEl.addEventListener("click", (e) => {
        if (e.target.closest(".chat-reactions-remove-btn")) return;
        openMemberProfileModal({
          uid: rowEl.getAttribute("data-uid"),
          name: rowEl.getAttribute("data-name"),
          avatar: rowEl.getAttribute("data-avatar"),
          role: rowEl.getAttribute("data-role")
        });
      });
    });

    const rmBtn = listEl.querySelector(".chat-reactions-remove-btn");
    if (rmBtn) {
      rmBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const rId = rmBtn.getAttribute("data-reaction-id");
        await toggleChatReaction(msgId, rId);
        renderModal();
      });
    }
  };

  renderModal();
  modal.classList.remove("view-hidden");
}

const CHAT_IMG_LIMIT = 10;
const CHAT_IMG_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const CHAT_IMG_MAX_DIM = 1024;
const CHAT_IMG_MAX_BYTES = 350 * 1024;
let chatImgCooldownInterval = null;
let chatImgUploading = false;

function isPrivilegedChatUser() {
  return typeof isSuperAdminUser === "function" && isSuperAdminUser(currentProfile, currentUser);
}

function getChatImgRateKey() {
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "anon";
  return `quill_q_chat_img_rate_${myUid}`;
}

function getChatImgTimestamps() {
  try {
    const raw = localStorage.getItem(getChatImgRateKey());
    const arr = raw ? JSON.parse(raw) : [];
    const cutoff = Date.now() - CHAT_IMG_WINDOW_MS;
    return Array.isArray(arr) ? arr.filter((t) => typeof t === "number" && t > cutoff) : [];
  } catch (e) {
    return [];
  }
}

function recordChatImgSent() {
  const arr = getChatImgTimestamps();
  arr.push(Date.now());
  try {
    localStorage.setItem(getChatImgRateKey(), JSON.stringify(arr));
  } catch (e) {}
}

function getChatImgCooldownMs() {
  if (isPrivilegedChatUser()) return 0;
  const arr = getChatImgTimestamps();
  if (arr.length < CHAT_IMG_LIMIT) return 0;
  arr.sort((a, b) => a - b);
  const oldestInWindow = arr[arr.length - CHAT_IMG_LIMIT];
  return Math.max(0, (oldestInWindow + CHAT_IMG_WINDOW_MS) - Date.now());
}

function formatCooldownMMSS(ms) {
  const totalSec = Math.max(1, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updateChatImgButtonUI() {
  const btn = document.getElementById("btn-chat-image");
  const badge = document.getElementById("chat-img-cooldown-badge");
  if (!btn) return;

  const remainingMs = getChatImgCooldownMs();
  if (chatImgUploading) {
    btn.disabled = true;
    btn.classList.add("is-cooldown");
    if (badge) {
      badge.textContent = "...";
      badge.classList.remove("view-hidden");
    }
    return;
  }

  if (remainingMs > 0) {
    btn.disabled = true;
    btn.classList.add("is-cooldown");
    const label = formatCooldownMMSS(remainingMs);
    btn.title = `Image limit reached (${CHAT_IMG_LIMIT} per 24h). Next image in ${label}.`;
    if (badge) {
      badge.textContent = label;
      badge.classList.remove("view-hidden");
    }
    if (!chatImgCooldownInterval) {
      chatImgCooldownInterval = setInterval(() => {
        if (getChatImgCooldownMs() <= 0) {
          clearInterval(chatImgCooldownInterval);
          chatImgCooldownInterval = null;
        }
        updateChatImgButtonUI();
      }, 1000);
    }
  } else {
    btn.disabled = false;
    btn.classList.remove("is-cooldown");
    btn.title = isPrivilegedChatUser()
      ? "Share compressed image (unlimited for admin)"
      : `Share compressed image (max ${CHAT_IMG_LIMIT} per 24h)`;
    if (badge) badge.classList.add("view-hidden");
    if (chatImgCooldownInterval) {
      clearInterval(chatImgCooldownInterval);
      chatImgCooldownInterval = null;
    }
  }
}

async function compressChatImage(file) {
  const img = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => { URL.revokeObjectURL(url); resolve(i); };
    i.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Invalid image file")); };
    i.src = url;
  });

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > CHAT_IMG_MAX_DIM || h > CHAT_IMG_MAX_DIM) {
    const scale = Math.min(CHAT_IMG_MAX_DIM / w, CHAT_IMG_MAX_DIM / h);
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q));
  let blob = await toBlob("image/webp", 0.76);
  if (!blob || blob.size > CHAT_IMG_MAX_BYTES) {
    blob = await toBlob("image/webp", 0.6);
  }
  if (!blob) {
    blob = await toBlob("image/jpeg", 0.72);
  }
  if (!blob) throw new Error("Could not compress image.");
  if (blob.size > CHAT_IMG_MAX_BYTES) {
    throw new Error("Image is still too large after compression (max 350 KB).");
  }
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return { blob, filename: `chat_${Date.now()}.${ext}` };
}

function openChatImageLightbox(url) {
  let lb = document.getElementById("chat-image-lightbox");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "chat-image-lightbox";
    lb.className = "chat-image-lightbox view-hidden";
    lb.innerHTML = `
      <button type="button" class="chat-lightbox-close" aria-label="Close image">&times;</button>
      <img src="" alt="Shared image" class="chat-lightbox-img" />
    `;
    document.body.appendChild(lb);
    const close = () => lb.classList.add("view-hidden");
    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.closest(".chat-lightbox-close")) close();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lb.classList.contains("view-hidden")) close();
    });
  }
  lb.querySelector(".chat-lightbox-img").src = url;
  lb.classList.remove("view-hidden");
}

async function sendChatImageFile(file) {
  if (!file || !file.type || !file.type.startsWith("image/")) {
    showInAppToast({ title: "Invalid File", message: "Please select an image file.", type: "chat" });
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    showInAppToast({ title: "Too Large", message: "Please choose an image under 12 MB.", type: "chat" });
    return;
  }

  const remainingMs = getChatImgCooldownMs();
  if (remainingMs > 0) {
    showInAppToast({
      title: "Image Limit Reached",
      message: `Limit: ${CHAT_IMG_LIMIT} images every 24 hours. Try again in ${formatCooldownMMSS(remainingMs)}.`,
      type: "chat"
    });
    updateChatImgButtonUI();
    return;
  }

  chatImgUploading = true;
  updateChatImgButtonUI();

  try {
    const { blob, filename } = await compressChatImage(file);
    const baseEndpoint = ((typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
      || "https://quill-push-dispatcher.dodchadam.workers.dev").replace(/\/+$/, "");
    const uploadUrl = `${baseEndpoint}/upload`;

    const fd = new FormData();
    fd.append("file", blob, filename);
    const res = await fetch(uploadUrl, { method: "POST", body: fd });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    const uploaded = await res.json();
    if (!uploaded || !uploaded.url) throw new Error("Upload did not return a URL.");

    const activeChannel = getActiveChatChannelId();
    const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
    const senderName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
    const senderAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";
    const senderRole = (currentProfile && currentProfile.role) || "student";
    const captionEl = document.getElementById("chat-text-input");
    const caption = typeof captionOverride === "string"
      ? captionOverride
      : (captionEl && captionEl.value ? captionEl.value.trim() : "");

    const payload = {
      userId: myUid,
      userName: senderName,
      userAvatar: senderAvatar,
      userRole: senderRole,
      text: caption,
      imageUrl: uploaded.url,
      seenBy: {},
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (db) {
      await db.collection("chats").doc(activeChannel).collection("messages").add(payload);
    }
    if (captionEl && caption) {
      captionEl.value = "";
      captionEl.style.height = "auto";
    }
    if (!isPrivilegedChatUser()) {
      recordChatImgSent();
    }
    playChatSendPop();

    if (typeof broadcastPushNotification === "function") {
      const groupLabel = "Class Chat";
      broadcastPushNotification({
        title: `📷 ${senderName} (${groupLabel})`,
        body: caption || "Sent a photo",
        targetView: "chat",
        targetGroup: null,
        tag: `chat-msg-${Date.now()}`
      });
    }
  } catch (err) {
    console.error("Chat image send failed:", err);
    showInAppToast({
      title: "Image Upload Failed",
      message: err.message || "Could not send image.",
      type: "chat"
    });
  } finally {
    chatImgUploading = false;
    updateChatImgButtonUI();
  }
}

let pendingChatImages = []; // [{ id, blob, filename, previewUrl }]
let pendingChatPdfs = []; // [{ id, file, name, size }]

function renderPendingChatImages() {
  const tray = document.getElementById("chat-pending-images");
  if (!tray) return;
  if (pendingChatImages.length === 0 && pendingChatPdfs.length === 0) {
    tray.classList.add("view-hidden");
    tray.innerHTML = "";
    return;
  }
  tray.classList.remove("view-hidden");
  const imgHtml = pendingChatImages
    .map(
      (item) => `
        <div class="chat-pending-thumb" data-pending-id="${item.id}">
          <img src="${item.previewUrl}" alt="Pending upload" />
          <button type="button" class="chat-pending-remove" data-pending-id="${item.id}" data-kind="img" title="Remove image" aria-label="Remove image">&times;</button>
        </div>
      `
    )
    .join("");
  const pdfHtml = pendingChatPdfs
    .map(
      (item) => `
        <div class="chat-pending-pdf" data-pending-id="${item.id}">
          <i class="fi fi-sr-file-pdf"></i>
          <div class="chat-pending-pdf-info">
            <span class="chat-pending-pdf-name">${escapeChatHTML(item.name)}</span>
            <span class="chat-pending-pdf-size">${formatFileSizeShort(item.size)} • 24h</span>
          </div>
          <button type="button" class="chat-pending-remove" data-pending-id="${item.id}" data-kind="pdf" title="Remove PDF" aria-label="Remove PDF">&times;</button>
        </div>
      `
    )
    .join("");
  tray.innerHTML = imgHtml + pdfHtml;
  tray.querySelectorAll(".chat-pending-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const pid = btn.getAttribute("data-pending-id");
      const kind = btn.getAttribute("data-kind");
      if (kind === "pdf") {
        pendingChatPdfs = pendingChatPdfs.filter((p) => p.id !== pid);
      } else {
        const found = pendingChatImages.find((p) => p.id === pid);
        if (found && found.previewUrl) {
          try { URL.revokeObjectURL(found.previewUrl); } catch (err) {}
        }
        pendingChatImages = pendingChatImages.filter((p) => p.id !== pid);
      }
      renderPendingChatImages();
    });
  });
}

function stageChatPdfFile(file) {
  if (!file) return;
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  if (!isPdf) {
    showInAppToast({ title: "Invalid File", message: "Please select a PDF file (.pdf).", type: "chat" });
    return;
  }
  if (file.size > CHAT_PDF_MAX_BYTES) {
    showInAppToast({ title: "PDF Too Large", message: "PDF files must be 5 MB or smaller.", type: "chat" });
    return;
  }
  if (!isPrivilegedChatUser()) {
    const used = getChatPdfTimestamps().length + pendingChatPdfs.length;
    if (used >= CHAT_PDF_LIMIT) {
      showInAppToast({
        title: "PDF Limit Reached",
        message: `Limit: ${CHAT_PDF_LIMIT} PDFs every 24 hours.`,
        type: "chat"
      });
      return;
    }
  }
  pendingChatPdfs.push({
    id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    file,
    name: (file.name || "document.pdf").slice(0, 140),
    size: file.size || 0
  });
  renderPendingChatImages();
  const input = document.getElementById("chat-text-input");
  if (input) input.focus();
}

async function flushPendingChatPdfs(captionText) {
  if (pendingChatPdfs.length === 0) return false;
  const items = pendingChatPdfs.slice();
  const caption = String(captionText || "").trim();
  const captionEl = document.getElementById("chat-text-input");

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    await sendChatPdfFile(item.file, i === 0 ? caption : "");
    pendingChatPdfs = pendingChatPdfs.filter((p) => p.id !== item.id);
    renderPendingChatImages();
  }
  if (captionEl && caption) {
    captionEl.value = "";
    captionEl.style.height = "auto";
  }
  return true;
}

async function stageChatImageFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) return;

  const remMs = getChatImgCooldownMs();
  if (remMs > 0) {
    showInAppToast({
      title: "Image Limit Reached",
      message: `Limit: ${CHAT_IMG_LIMIT} images every 24 hours. Try again in ${formatCooldownMMSS(remMs)}.`,
      type: "chat"
    });
    updateChatImgButtonUI();
    return;
  }

  const used = isPrivilegedChatUser() ? 0 : getChatImgTimestamps().length;
  const slotsLeft = isPrivilegedChatUser() ? 5 : Math.max(0, CHAT_IMG_LIMIT - used - pendingChatImages.length);

  if (slotsLeft <= 0) {
    showInAppToast({
      title: "Image Limit Reached",
      message: `You can only queue up to ${isPrivilegedChatUser() ? 5 : (CHAT_IMG_LIMIT - used)} more image(s) right now.`,
      type: "chat"
    });
    return;
  }

  const toProcess = files.slice(0, slotsLeft);
  if (files.length > slotsLeft) {
    showInAppToast({
      title: "Some Images Skipped",
      message: `Only added ${slotsLeft} image(s) to stay within the ${isPrivilegedChatUser() ? "5-per-send" : "10 per 24h"} limit.`,
      type: "chat"
    });
  }

  for (const file of toProcess) {
    if (!file || !file.type || !file.type.startsWith("image/")) continue;
    if (file.size > 12 * 1024 * 1024) {
      showInAppToast({ title: "Too Large", message: "Skipped an image over 12 MB.", type: "chat" });
      continue;
    }
    try {
      const { blob, filename } = await compressChatImage(file);
      const previewUrl = URL.createObjectURL(blob);
      pendingChatImages.push({
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        blob,
        filename,
        previewUrl
      });
    } catch (err) {
      showInAppToast({ title: "Compression Failed", message: err.message || "Could not prepare image.", type: "chat" });
    }
  }

  renderPendingChatImages();
  const input = document.getElementById("chat-text-input");
  if (input) input.focus();
}

async function flushPendingChatImages(captionText) {
  if (pendingChatImages.length === 0) return false;
  if (chatImgUploading) return true;

  const items = pendingChatImages.slice();
  const caption = String(captionText || "").trim();
  const captionEl = document.getElementById("chat-text-input");

  chatImgUploading = true;
  updateChatImgButtonUI();

  try {
    const baseEndpoint = ((typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
      || "https://quill-push-dispatcher.dodchadam.workers.dev").replace(/\/+$/, "");
    const uploadUrl = `${baseEndpoint}/upload`;

    const activeChannel = getActiveChatChannelId();
    const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
    const senderName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
    const senderAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";
    const senderRole = (currentProfile && currentProfile.role) || "student";

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const fd = new FormData();
      fd.append("file", item.blob, item.filename);
      const res = await fetch(uploadUrl, { method: "POST", body: fd });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      const uploaded = await res.json();
      if (!uploaded || !uploaded.url) throw new Error("Upload did not return a URL.");

      const payload = {
        userId: myUid,
        userName: senderName,
        userAvatar: senderAvatar,
        userRole: senderRole,
        // Attach caption to the first photo when sending multiple
        text: i === 0 ? caption : "",
        imageUrl: uploaded.url,
        seenBy: {},
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (db) {
        await db.collection("chats").doc(activeChannel).collection("messages").add(payload);
      }
      if (!isPrivilegedChatUser()) {
        recordChatImgSent();
      }
      if (item.previewUrl) {
        try { URL.revokeObjectURL(item.previewUrl); } catch (err) {}
      }
      pendingChatImages = pendingChatImages.filter((p) => p.id !== item.id);
    }

    if (captionEl && caption) {
      captionEl.value = "";
      captionEl.style.height = "auto";
    }
    stopChatTyping();
    renderPendingChatImages();
    playChatSendPop();

    if (typeof broadcastPushNotification === "function") {
      const groupLabel = "Class Chat";
      broadcastPushNotification({
        title: `📷 ${senderName} (${groupLabel})`,
        body: caption || (items.length > 1 ? `Sent ${items.length} photos` : "Sent a photo"),
        targetView: "chat",
        targetGroup: null,
        tag: `chat-msg-${Date.now()}`
      });
    }
  } catch (err) {
    console.error("Chat image send failed:", err);
    renderPendingChatImages();
    showInAppToast({
      title: "Image Upload Failed",
      message: err.message || "Could not send image.",
      type: "chat"
    });
  } finally {
    chatImgUploading = false;
    updateChatImgButtonUI();
  }
  return true;
}

const CHAT_PDF_LIMIT = 3;
const CHAT_PDF_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const CHAT_PDF_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const CHAT_MAX_PINS = 3;
let chatPdfUploading = false;
const cleanedExpiredPdfIds = new Set();

function canPinChatMessages() {
  if (typeof isSuperAdminUser === "function" && isSuperAdminUser(currentProfile, currentUser)) {
    return true;
  }
  const role = currentProfile && currentProfile.role ? String(currentProfile.role).toLowerCase() : "";
  return role === "admin" || role === "teacher";
}

function getChatPdfRateKey() {
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "anon";
  return `quill_q_chat_pdf_rate_${myUid}`;
}

function getChatPdfTimestamps() {
  try {
    const raw = localStorage.getItem(getChatPdfRateKey());
    const arr = raw ? JSON.parse(raw) : [];
    const cutoff = Date.now() - CHAT_PDF_WINDOW_MS;
    return Array.isArray(arr) ? arr.filter((t) => typeof t === "number" && t > cutoff) : [];
  } catch (e) {
    return [];
  }
}

function recordChatPdfSent() {
  const arr = getChatPdfTimestamps();
  arr.push(Date.now());
  try {
    localStorage.setItem(getChatPdfRateKey(), JSON.stringify(arr));
  } catch (e) {}
}

function formatFileSizeShort(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function cleanupExpiredPdfMessage(msg) {
  if (!msg || !msg.pdfExpiresAt || !msg.pdfUrl || cleanedExpiredPdfIds.has(msg.id)) return;
  if (Date.now() < msg.pdfExpiresAt) return;
  cleanedExpiredPdfIds.add(msg.id);
  msg.pdfExpired = true;
  msg.pdfUrl = "";
  if (db && msg.id) {
    const activeChannel = getActiveChatChannelId();
    db.collection("chats").doc(activeChannel).collection("messages").doc(msg.id).update({
      pdfUrl: firebase.firestore.FieldValue.delete(),
      pdfExpired: true
    }).catch(() => {});
  }
}

async function sendChatPdfFile(file, captionOverride) {
  if (!file) return;
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  if (!isPdf) {
    showInAppToast({ title: "Invalid File", message: "Please select a PDF file (.pdf).", type: "chat" });
    return;
  }
  if (file.size > CHAT_PDF_MAX_BYTES) {
    showInAppToast({ title: "PDF Too Large", message: "PDF files must be 5 MB or smaller.", type: "chat" });
    return;
  }
  if (!isPrivilegedChatUser()) {
    const used = getChatPdfTimestamps();
    if (used.length >= CHAT_PDF_LIMIT) {
      used.sort((a, b) => a - b);
      const remMs = Math.max(0, (used[used.length - CHAT_PDF_LIMIT] + CHAT_PDF_WINDOW_MS) - Date.now());
      showInAppToast({
        title: "PDF Limit Reached",
        message: `Limit: ${CHAT_PDF_LIMIT} PDFs every 24 hours. Try again in ${formatCooldownMMSS(remMs)}.`,
        type: "chat"
      });
      return;
    }
  }
  if (chatPdfUploading) return;

  const btnPdf = document.getElementById("btn-chat-pdf");
  chatPdfUploading = true;
  if (btnPdf) btnPdf.disabled = true;

  try {
    const baseEndpoint = ((typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
      || "https://quill-push-dispatcher.dodchadam.workers.dev").replace(/\/+$/, "");
    const uploadUrl = `${baseEndpoint}/upload`;

    const fd = new FormData();
    fd.append("file", file, file.name || `document_${Date.now()}.pdf`);
    const res = await fetch(uploadUrl, { method: "POST", body: fd });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    const uploaded = await res.json();
    if (!uploaded || !uploaded.url) throw new Error("Upload did not return a URL.");

    const activeChannel = getActiveChatChannelId();
    const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
    const senderName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
    const senderAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";
    const senderRole = (currentProfile && currentProfile.role) || "student";
    const captionEl = document.getElementById("chat-text-input");
    const caption = typeof captionOverride === "string"
      ? captionOverride
      : (captionEl && captionEl.value ? captionEl.value.trim() : "");

    const payload = {
      userId: myUid,
      userName: senderName,
      userAvatar: senderAvatar,
      userRole: senderRole,
      text: caption,
      pdfUrl: uploaded.url,
      pdfName: (file.name || "document.pdf").slice(0, 140),
      pdfSize: file.size || 0,
      pdfExpiresAt: Date.now() + CHAT_PDF_WINDOW_MS,
      pdfExpired: false,
      seenBy: {},
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (db) {
      await db.collection("chats").doc(activeChannel).collection("messages").add(payload);
    }
    if (captionEl && caption) {
      captionEl.value = "";
      captionEl.style.height = "auto";
    }
    if (!isPrivilegedChatUser()) {
      recordChatPdfSent();
    }
    playChatSendPop();
    showInAppToast({
      title: "PDF Shared",
      message: "This PDF will automatically expire after 24 hours.",
      type: "chat"
    });

    if (typeof broadcastPushNotification === "function") {
      const groupLabel = "Class Chat";
      broadcastPushNotification({
        title: `📄 ${senderName} (${groupLabel})`,
        body: caption || `Shared PDF: ${payload.pdfName}`,
        targetView: "chat",
        targetGroup: null,
        tag: `chat-msg-${Date.now()}`
      });
    }
  } catch (err) {
    console.error("Chat PDF send failed:", err);
    showInAppToast({ title: "PDF Upload Failed", message: err.message || "Could not send PDF.", type: "chat" });
  } finally {
    chatPdfUploading = false;
    if (btnPdf) btnPdf.disabled = false;
  }
}

async function togglePinChatMessage(msgId) {
  if (!db || !msgId || !canPinChatMessages()) return;
  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg) return;

  const isPinned = Boolean(msg.pinned);
  if (!isPinned) {
    const pinnedCount = chatMessagesCache.filter((m) => m.pinned).length;
    if (pinnedCount >= CHAT_MAX_PINS) {
      showInAppToast({
        title: `Pin Limit Reached (${pinnedCount}/${CHAT_MAX_PINS})`,
        message: `Maximum of ${CHAT_MAX_PINS} pinned messages allowed. Unpin one first.`,
        type: "chat"
      });
      return;
    }
  }

  const nextPinned = !isPinned;
  msg.pinned = nextPinned;
  msg.pinnedAt = nextPinned ? Date.now() : 0;
  activeReactionPickerMsgId = null;
  renderChatMessages(true);

  try {
    const activeChannel = getActiveChatChannelId();
    await db.collection("chats").doc(activeChannel).collection("messages").doc(msgId).update({
      pinned: nextPinned,
      pinnedAt: nextPinned ? Date.now() : firebase.firestore.FieldValue.delete()
    });
    // Add Messenger-style system notice in the chat timeline
    const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
    const myName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Someone";
    await db.collection("chats").doc(activeChannel).collection("messages").add({
      type: "system",
      systemKind: nextPinned ? "pin" : "unpin",
      userId: myUid,
      userName: myName,
      text: nextPinned ? `${myName} pinned a message` : `${myName} unpinned a message`,
      targetMsgId: msgId,
      seenBy: {},
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(() => {});
    showInAppToast({
      title: nextPinned ? "Message Pinned" : "Message Unpinned",
      message: nextPinned ? "Pinned to the top of this chat." : "Removed from pinned messages.",
      type: "chat"
    });
  } catch (err) {
    msg.pinned = isPinned;
    renderChatMessages(true);
    console.warn("Failed updating pin:", err);
  }
}

let chatPinsExpanded = false;

function renderPinnedMessagesBar() {
  const bar = document.getElementById("chat-pinned-bar");
  if (!bar) return;

  const pinned = chatMessagesCache
    .filter((m) => m.pinned)
    .sort((a, b) => (b.pinnedAt || 0) - (a.pinnedAt || 0))
    .slice(0, CHAT_MAX_PINS);

  if (pinned.length === 0) {
    chatPinsExpanded = false;
    bar.classList.add("view-hidden");
    bar.innerHTML = "";
    return;
  }

  const canPin = canPinChatMessages();
  const visibleItems = chatPinsExpanded ? pinned : [pinned[0]];

  const formatPreview = (m) => {
    const safeThumb = (m.imageUrl && typeof m.imageUrl === "string" && /^https:\/\//.test(m.imageUrl))
      ? `<img src="${escapeChatHTML(m.imageUrl)}" alt="" class="chat-pinned-thumb" loading="lazy" />`
      : "";
    if (m.text) {
      return `${safeThumb}${escapeChatHTML(m.text.slice(0, 90))}`;
    }
    if (m.pdfName) {
      return `${safeThumb}📄 ${escapeChatHTML(m.pdfName)}`;
    }
    if (safeThumb) {
      return `${safeThumb}Photo`;
    }
    return "Message";
  };

  bar.classList.remove("view-hidden");
  bar.classList.toggle("is-expanded", chatPinsExpanded);
  bar.innerHTML = `
    <div class="chat-pinned-list">
      ${visibleItems
        .map((m, idx) => `
          <div class="chat-pinned-item" data-pin-msg-id="${m.id}">
            ${idx === 0 ? `<i class="fi fi-sr-thumbtack chat-pinned-inline-icon"></i>` : `<span class="chat-pinned-dot" aria-hidden="true"></span>`}
            <button type="button" class="chat-pinned-jump" data-pin-msg-id="${m.id}">
              <span class="chat-pinned-author">${escapeChatHTML(m.userName || "Member")}:</span>
              <span class="chat-pinned-text">${formatPreview(m)}</span>
            </button>
            ${idx === 0 && pinned.length > 1 ? `
              <button type="button" class="chat-pinned-toggle" id="btn-chat-pins-toggle" title="${chatPinsExpanded ? "Collapse pinned messages" : `Show ${pinned.length - 1} more pinned message(s)`}">
                <span>${chatPinsExpanded ? "Hide" : `+${pinned.length - 1}`}</span>
                <i class="fi ${chatPinsExpanded ? "fi-rr-angle-small-up" : "fi-rr-angle-small-down"}"></i>
              </button>
            ` : ""}
            ${canPin ? `<button type="button" class="chat-pinned-unpin" data-unpin-msg-id="${m.id}" title="Unpin message" aria-label="Unpin">&times;</button>` : ""}
          </div>
        `)
        .join("")}
    </div>
  `;

  const toggleBtn = bar.querySelector("#btn-chat-pins-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      chatPinsExpanded = !chatPinsExpanded;
      renderPinnedMessagesBar();
    });
  }

  const jumpBtns = bar.querySelectorAll(".chat-pinned-jump");
  jumpBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      // When collapsed and multiple pins exist, clicking anywhere on the bar expands to show all
      if (!chatPinsExpanded && pinned.length > 1) {
        chatPinsExpanded = true;
        renderPinnedMessagesBar();
        return;
      }
      const targetId = btn.getAttribute("data-pin-msg-id");
      const row = document.querySelector(`.chat-msg-row[data-id="${targetId}"]`);
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        row.classList.remove("is-pin-highlight");
        void row.offsetWidth;
        row.classList.add("is-pin-highlight");
        setTimeout(() => row.classList.remove("is-pin-highlight"), 1500);
      }
    });
  });

  bar.querySelectorAll(".chat-pinned-unpin").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePinChatMessage(btn.getAttribute("data-unpin-msg-id"));
    });
  });
}

let latestAnimatedChatMsgId = null;

function renderChatMessages(preserveScroll = false) {
  const container = document.getElementById("chat-messages-container");
  if (!container) return;

  const previousScrollHeight = container.scrollHeight;
  const previousScrollTop = container.scrollTop;

  if (!chatMessagesCache || chatMessagesCache.length === 0) {
    container.innerHTML = `
      <div class="chat-empty-state" id="chat-empty-state">
        <div class="chat-empty-illustration">💬</div>
        <h3>Welcome to the Class Chat!</h3>
        <p>Say hello to your classmates or ask a question about today's subjects.</p>
      </div>
    `;
    return;
  }

  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  let html = "";

  // 1. Lazy Loading Bar at top of messages container if earlier messages exist
  if (hasMoreOldMessages) {
    html += `
      <div class="chat-load-more-wrap" id="chat-load-more-wrap">
        <button type="button" class="btn-chat-load-more" id="btn-chat-load-more" ${isLoadingOlderMessages ? "disabled" : ""}>
          <i class="${isLoadingOlderMessages ? "fi fi-rr-spinner" : "fi fi-rr-time-past"}"></i>
          <span>${isLoadingOlderMessages ? "Loading older messages..." : "Load previous messages"}</span>
        </button>
      </div>
    `;
  }

  let lastDateKey = null;

  chatMessagesCache.forEach((msg) => {
    let msgDate = null;
    if (msg.createdAt && typeof msg.createdAt.toDate === "function") {
      msgDate = msg.createdAt.toDate();
    } else if (msg.createdAt && msg.createdAt.seconds) {
      msgDate = new Date(msg.createdAt.seconds * 1000);
    } else if (typeof msg.createdAt === "number") {
      msgDate = new Date(msg.createdAt);
    } else {
      msgDate = new Date();
    }

    const dateKey = getChatDateKey(msgDate);
    if (dateKey !== lastDateKey) {
      const dateLabel = formatChatDateLabel(msgDate);
      html += `
        <div class="chat-date-divider" role="separator" aria-label="${dateLabel}">
          <span class="chat-date-pill">${dateLabel}</span>
        </div>
      `;
      lastDateKey = dateKey;
    }

    // Render Messenger-style centered system notices (e.g. pin / unpin updates)
    if (msg.type === "system") {
      const iconHtml = msg.systemKind === "pin" ? `<i class="fi fi-sr-thumbtack"></i>` : `<i class="fi fi-rr-thumbtack"></i>`;
      const jumpAttr = msg.targetMsgId ? ` data-jump-msg-id="${escapeChatHTML(msg.targetMsgId)}" role="button" tabindex="0"` : "";
      html += `
        <div class="chat-system-msg${msg.targetMsgId ? " is-clickable" : ""}" data-id="${msg.id}"${jumpAttr}>
          ${iconHtml}
          <span>${escapeChatHTML(msg.text || "Updated chat")}</span>
        </div>
      `;
      return;
    }

    const isMine = myUid && msg.userId === myUid;
    const timeFormatted = formatChatTime(msgDate);

    // Extract Seen By list (readers excluding author)
    const seenByRaw = msg.seenBy || {};
    const readersList = [];
    Object.keys(seenByRaw).forEach((uid) => {
      if (uid === msg.userId) return; // don't list author viewing their own message
      const val = seenByRaw[uid];
      if (typeof val === "object" && val !== null) {
        readersList.push({
          uid: uid,
          name: val.name || "Classmate",
          avatar: val.avatar || "assets/avatar.jpg",
          role: val.role || "student",
          time: val.at ? new Date(val.at) : null
        });
      } else if (typeof val === "number") {
        readersList.push({
          uid: uid,
          name: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.displayName || "You") : "You") : "Classmate",
          avatar: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.photoURL || "assets/avatar.jpg") : "assets/avatar.jpg") : "assets/avatar.jpg",
          role: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.role || "student") : "student") : "student",
          time: new Date(val)
        });
      }
    });

    // Sort viewers by most recently seen
    readersList.sort((a, b) => (b.time ? b.time.getTime() : 0) - (a.time ? a.time.getTime() : 0));

    // Mini Avatars Cluster for Seen By
    let seenAvatarsHtml = "";
    if (readersList.length > 0) {
      const maxVisible = 2;
      const topReaders = readersList.slice(0, maxVisible);
      const remainingCount = readersList.length - topReaders.length;
      const avatarImgs = topReaders.map((r) => {
        const safeAvatar = (r.avatar && typeof r.avatar === "string" && r.avatar.trim().length > 5) ? r.avatar : "assets/avatar.jpg";
        return `<img src="${safeAvatar}" alt="${escapeChatHTML(r.name)}" class="chat-seen-mini-img" title="Seen by ${escapeChatHTML(r.name)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />`;
      }).join("");

      const countBadge = remainingCount > 0 ? `<span class="chat-seen-count-tag">+${remainingCount}</span>` : "";
      const countLabel = readersList.length === 1 ? "1 person" : `${readersList.length} people`;

      seenAvatarsHtml = `
        <div class="chat-seen-avatars-wrap" data-msg-id="${msg.id}" title="Seen by ${countLabel} (click to view)">
          ${avatarImgs}
          ${countBadge}
        </div>
      `;
    }

    const senderName = escapeChatHTML(msg.userName || "Student");
    const role = (msg.userRole || "student").toLowerCase();
    let roleBadgeHtml = "";
    if (role === "admin") {
      roleBadgeHtml = `<span class="chat-sender-badge badge-admin">Admin</span>`;
    } else if (role === "teacher") {
      roleBadgeHtml = `<span class="chat-sender-badge badge-teacher">Teacher</span>`;
    } else {
      roleBadgeHtml = `<span class="chat-sender-badge badge-student">Student</span>`;
    }

    const avatarSrc = (msg.userAvatar && typeof msg.userAvatar === "string" && msg.userAvatar.trim().length > 5) ? msg.userAvatar : "assets/avatar.jpg";
    const textEscaped = escapeChatHTML(msg.text || "");
    const safeImgUrl = (msg.imageUrl && typeof msg.imageUrl === "string" && /^https:\/\//.test(msg.imageUrl)) ? msg.imageUrl : "";
    const imageHtml = safeImgUrl
      ? `<img src="${escapeChatHTML(safeImgUrl)}" alt="Shared photo" class="chat-msg-image" loading="lazy" data-lightbox-url="${escapeChatHTML(safeImgUrl)}" />`
      : "";
    cleanupExpiredPdfMessage(msg);
    const hasPdfMeta = Boolean(msg.pdfName || msg.pdfUrl || msg.pdfExpired);
    const isPdfExpired = Boolean(msg.pdfExpired || (msg.pdfExpiresAt && Date.now() >= msg.pdfExpiresAt));
    const safePdfUrl = (!isPdfExpired && msg.pdfUrl && typeof msg.pdfUrl === "string" && /^https:\/\//.test(msg.pdfUrl)) ? msg.pdfUrl : "";
    let pdfHtml = "";
    if (hasPdfMeta) {
      if (isPdfExpired || !safePdfUrl) {
        pdfHtml = `
          <div class="chat-pdf-card is-expired">
            <i class="fi fi-rr-file-pdf"></i>
            <div class="chat-pdf-info">
              <div class="chat-pdf-name">${escapeChatHTML(msg.pdfName || "PDF Document")}</div>
              <div class="chat-pdf-meta">Expired &amp; removed after 24h</div>
            </div>
          </div>
        `;
      } else {
        const remMs = msg.pdfExpiresAt ? Math.max(0, msg.pdfExpiresAt - Date.now()) : CHAT_PDF_WINDOW_MS;
        pdfHtml = `
          <a href="${escapeChatHTML(safePdfUrl)}" target="_blank" rel="noopener noreferrer" class="chat-pdf-card" data-pdf-link="1">
            <i class="fi fi-sr-file-pdf"></i>
            <div class="chat-pdf-info">
              <div class="chat-pdf-name">${escapeChatHTML(msg.pdfName || "PDF Document")}</div>
              <div class="chat-pdf-meta">${formatFileSizeShort(msg.pdfSize)} • Expires in ${formatCooldownMMSS(remMs)}</div>
            </div>
            <i class="fi fi-rr-download chat-pdf-dl"></i>
          </a>
        `;
      }
    }
    const editedTagHtml = msg.edited ? `<span class="chat-msg-edited">(edited)</span>` : "";
    const isAdminUser = typeof isSuperAdminUser === "function"
      ? isSuperAdminUser(currentProfile, currentUser)
      : (currentProfile && String(currentProfile.role || "").toLowerCase() === "admin");
    const canEditMsg = isMine;
    const canUnsendMsg = isMine || isAdminUser;
    const isEditingThis = editingChatMsgId === msg.id;
    const reactionsHtml = buildReactionsHtml(msg, myUid);
    const isPickerOpen = activeReactionPickerMsgId === msg.id && !isEditingThis;
    const myReactEntry = msg.reactions && myUid ? msg.reactions[myUid] : null;
    const myReactionId = myReactEntry && typeof myReactEntry === "object" ? myReactEntry.id : myReactEntry;
    const pickerHtml = isPickerOpen ? buildReactionPickerHtml(msg.id, canEditMsg, canUnsendMsg, Boolean(msg.pinned), myReactionId) : "";
    const reactTriggerHtml = !isEditingThis ? `
      <button type="button" class="chat-react-trigger${safeImgUrl || hasPdfMeta || canUnsendMsg ? " always-visible" : ""}" data-msg-id="${msg.id}" title="Options (React / Pin / Edit / Unsend)" aria-label="Message options">
        <i class="fi ${safeImgUrl || hasPdfMeta ? "fi-rr-menu-dots-vertical" : "fi-rr-smile-plus"}"></i>
      </button>
    ` : "";
    const bubbleInnerHtml = isEditingThis
      ? `
        <div class="chat-edit-box" data-edit-msg-id="${msg.id}">
          <textarea class="chat-edit-input" rows="1" maxlength="1000">${textEscaped}</textarea>
          <div class="chat-edit-actions">
            <button type="button" class="chat-edit-btn chat-edit-cancel" data-msg-id="${msg.id}">Cancel</button>
            <button type="button" class="chat-edit-btn chat-edit-save" data-msg-id="${msg.id}">Save</button>
          </div>
        </div>
      `
      : `<div class="chat-msg-bubble${safeImgUrl ? " has-image" : ""}${hasPdfMeta ? " has-pdf" : ""}" data-msg-id="${msg.id}">${imageHtml}${pdfHtml}${textEscaped ? `<span class="chat-msg-text">${textEscaped}</span>` : ""}</div>`;

    const isNewAnim = latestAnimatedChatMsgId && msg.id === latestAnimatedChatMsgId;
    const animCls = isNewAnim ? " is-new-pop" : "";
    if (isMine) {
      html += `
        <div class="chat-msg-row msg-mine${animCls}" data-id="${msg.id}">
          <div class="chat-msg-content">
            ${pickerHtml}
            <div class="chat-bubble-wrap">
              ${reactTriggerHtml}
              ${bubbleInnerHtml}
            </div>
            ${reactionsHtml}
            <div class="chat-msg-meta">
              ${editedTagHtml}
              <span class="chat-msg-time">${timeFormatted}</span>
              ${seenAvatarsHtml}
            </div>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="chat-msg-row msg-other${animCls}" data-id="${msg.id}">
          <img src="${avatarSrc}" alt="${senderName}" class="chat-msg-avatar is-clickable-profile" data-uid="${escapeChatHTML(msg.userId || "")}" data-name="${senderName}" data-avatar="${escapeChatHTML(avatarSrc)}" data-role="${escapeChatHTML(role)}" title="View profile" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />
          <div class="chat-msg-content">
            <div class="chat-msg-sender">
              <span>${senderName}</span>
              ${roleBadgeHtml}
            </div>
            ${pickerHtml}
            <div class="chat-bubble-wrap">
              ${bubbleInnerHtml}
              ${reactTriggerHtml}
            </div>
            ${reactionsHtml}
            <div class="chat-msg-meta">
              ${editedTagHtml}
              <span class="chat-msg-time">${timeFormatted}</span>
              ${seenAvatarsHtml}
            </div>
          </div>
        </div>
      `;
    }
  });

  container.innerHTML = html;
  if (latestAnimatedChatMsgId) {
    const clearId = latestAnimatedChatMsgId;
    setTimeout(() => {
      if (latestAnimatedChatMsgId === clearId) latestAnimatedChatMsgId = null;
    }, 360);
  }
  renderPinnedMessagesBar();

  // Bind click event to "Load previous messages" button
  const loadMoreBtn = document.getElementById("btn-chat-load-more");
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", (e) => {
      e.preventDefault();
      loadOlderChatMessages();
    });
  }

  // Click Messenger-style pin/unpin system notice to jump to that message
  container.querySelectorAll(".chat-system-msg.is-clickable").forEach((el) => {
    el.addEventListener("click", () => {
      const targetId = el.getAttribute("data-jump-msg-id");
      const row = document.querySelector(`.chat-msg-row[data-id="${targetId}"]`);
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        row.classList.remove("is-pin-highlight");
        void row.offsetWidth;
        row.classList.add("is-pin-highlight");
        setTimeout(() => row.classList.remove("is-pin-highlight"), 1500);
      }
    });
  });

  // Click image inside chat bubble to open full-screen lightbox
  container.querySelectorAll(".chat-msg-image").forEach((imgEl) => {
    imgEl.addEventListener("click", (e) => {
      e.stopPropagation();
      const url = imgEl.getAttribute("data-lightbox-url");
      if (url) openChatImageLightbox(url);
    });
  });

  // Click any sender avatar in chat to open their profile modal
  container.querySelectorAll(".chat-msg-avatar.is-clickable-profile").forEach((imgEl) => {
    imgEl.addEventListener("click", (e) => {
      e.stopPropagation();
      openMemberProfileModal({
        uid: imgEl.getAttribute("data-uid"),
        name: imgEl.getAttribute("data-name"),
        avatar: imgEl.getAttribute("data-avatar"),
        role: imgEl.getAttribute("data-role")
      });
    });
  });

  // Bind click event to all seen-avatars clusters
  container.querySelectorAll(".chat-seen-avatars-wrap").forEach((cluster) => {
    cluster.addEventListener("click", (e) => {
      e.stopPropagation();
      const msgId = cluster.getAttribute("data-msg-id");
      openSeenByModal(msgId);
    });
  });

  // Smart-position open reaction picker: if the message top is scrolled out of view or tall,
  // flip the picker BELOW the bubble so users never have to scroll up to see reactions!
  const openPicker = container.querySelector(".chat-reaction-picker");
  if (openPicker) {
    requestAnimationFrame(() => {
      const cRect = container.getBoundingClientRect();
      const wrap = openPicker.closest(".chat-msg-content");
      const bubbleWrap = wrap ? wrap.querySelector(".chat-bubble-wrap") : null;
      if (bubbleWrap && wrap) {
        const bRect = bubbleWrap.getBoundingClientRect();
        const pickerH = openPicker.offsetHeight || 48;
        const spaceAbove = bRect.top - cRect.top;
        const spaceBelow = cRect.bottom - bRect.bottom;
        const isTopClipped = spaceAbove < pickerH + 12;
        const isTallAndBottomVisible = bRect.height > 180 && spaceBelow >= pickerH + 12;
        if (isTopClipped || isTallAndBottomVisible) {
          openPicker.classList.add("is-below-bubble");
          bubbleWrap.insertAdjacentElement("afterend", openPicker);
        } else {
          openPicker.classList.remove("is-below-bubble");
        }
      }
      try {
        openPicker.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } catch (e) {}
    });
  }

  // Bind reaction trigger buttons (smile+ icon) & bubble tap to open picker
  container.querySelectorAll(".chat-react-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const msgId = btn.getAttribute("data-msg-id");
      activeReactionPickerMsgId = activeReactionPickerMsgId === msgId ? null : msgId;
      renderChatMessages(true);
    });
  });

  // Clicking a message bubble on touch/mobile toggles the reaction picker cleanly
  container.querySelectorAll(".chat-msg-bubble").forEach((bubble) => {
    bubble.addEventListener("click", (e) => {
      if (window.getSelection && String(window.getSelection()).trim().length > 0) return;
      e.stopPropagation();
      const msgId = bubble.getAttribute("data-msg-id");
      if (!msgId) return;
      activeReactionPickerMsgId = activeReactionPickerMsgId === msgId ? null : msgId;
      renderChatMessages(true);
    });
  });

  // Bind reaction picker choices
  container.querySelectorAll(".chat-reaction-opt").forEach((opt) => {
    opt.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleChatReaction(opt.getAttribute("data-msg-id"), opt.getAttribute("data-reaction-id"));
    });
  });

  // Bind existing reaction pills (tap to see WHO reacted, with option to remove yours)
  container.querySelectorAll(".chat-reaction-pill").forEach((pill) => {
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      openReactionsModal(pill.getAttribute("data-msg-id"), pill.getAttribute("data-reaction-id"));
    });
  });

  // Bind Edit & Unsend buttons inside the floating picker
  container.querySelectorAll(".chat-picker-action-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const action = btn.getAttribute("data-action");
      const msgId = btn.getAttribute("data-msg-id");
      if (action === "edit") {
        activeReactionPickerMsgId = null;
        editingChatMsgId = msgId;
        renderChatMessages(true);
        const input = container.querySelector(`.chat-edit-box[data-edit-msg-id="${msgId}"] .chat-edit-input`);
        if (input) {
          input.style.height = "auto";
          input.style.height = Math.min(input.scrollHeight, 140) + "px";
          input.focus();
          const len = input.value.length;
          try { input.setSelectionRange(len, len); } catch (err) {}
        }
      } else if (action === "unsend") {
        unsendChatMessage(msgId);
      } else if (action === "pin") {
        togglePinChatMessage(msgId);
      }
    });
  });

  // Bind inline edit box controls
  container.querySelectorAll(".chat-edit-box").forEach((box) => {
    const msgId = box.getAttribute("data-edit-msg-id");
    const input = box.querySelector(".chat-edit-input");
    const cancelBtn = box.querySelector(".chat-edit-cancel");
    const saveBtn = box.querySelector(".chat-edit-save");

    box.addEventListener("click", (e) => e.stopPropagation());

    if (input) {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 140) + "px";
      input.addEventListener("input", () => {
        input.style.height = "auto";
        input.style.height = Math.min(input.scrollHeight, 140) + "px";
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          saveEditedChatMessage(msgId, input.value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          editingChatMsgId = null;
          renderChatMessages(true);
        }
      });
    }
    if (cancelBtn) {
      cancelBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        editingChatMsgId = null;
        renderChatMessages(true);
      });
    }
    if (saveBtn && input) {
      saveBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        saveEditedChatMessage(msgId, input.value);
      });
    }
  });

  // Dismiss reaction picker when clicking empty chat area
  if (!container.dataset.reactionDismissBound) {
    container.dataset.reactionDismissBound = "1";
    container.addEventListener("click", () => {
      if (activeReactionPickerMsgId !== null) {
        activeReactionPickerMsgId = null;
        renderChatMessages(true);
      }
    });
  }

  // Preserve scroll position if loading older messages above, otherwise scroll to latest bottom
  if (preserveScroll) {
    const scrollDiff = container.scrollHeight - previousScrollHeight;
    container.scrollTop = previousScrollTop + scrollDiff;
  } else {
    container.scrollTop = container.scrollHeight;
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }
}

// Get active class-namespaced chat channel ID
function getActiveChatChannelId() {
  const profile = currentProfile;
  const userClass = getUserClassId(profile);
  // Unified class chat: all groups in the same class share the class's single channel
  if (!userClass || userClass === "2ang-aff") {
    return "grp1";
  }
  return `${userClass}_grp1`;
}

// Lazy Load Older Messages from Firestore (Cursor pagination using startAt / endBefore)
async function loadOlderChatMessages() {
  if (isLoadingOlderMessages || !hasMoreOldMessages || !oldestChatDoc || !db) return;

  isLoadingOlderMessages = true;
  renderChatMessages(true);

  try {
    const channelId = getActiveChatChannelId();
    const olderQuery = db
      .collection("chats")
      .doc(channelId)
      .collection("messages")
      .orderBy("createdAt", "desc")
      .startAfter(oldestChatDoc)
      .limit(chatBatchLimit);

    const snapshot = await olderQuery.get();

    if (snapshot.empty) {
      hasMoreOldMessages = false;
    } else {
      const olderMessages = [];
      snapshot.forEach((doc) => {
        olderMessages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      // Update oldest document cursor
      oldestChatDoc = snapshot.docs[snapshot.docs.length - 1];

      // Since olderQuery was ordered descending, reverse to chronological ascending order
      olderMessages.reverse();

      // Filter out duplicates (if any) and prepend to cache
      const existingIds = new Set(chatMessagesCache.map((m) => m.id));
      const filteredOlder = olderMessages.filter((m) => !existingIds.has(m.id));

      if (filteredOlder.length > 0) {
        chatMessagesCache = [...filteredOlder, ...chatMessagesCache];
        try {
          localStorage.setItem("quill_q_chat_cache", JSON.stringify(chatMessagesCache.slice(-50)));
        } catch (e) {}
      }

      // If fetched less than the limit, no more older messages remain
      hasMoreOldMessages = snapshot.docs.length >= chatBatchLimit;
    }
  } catch (err) {
    console.warn("Failed loading older chat messages:", err);
    showInAppToast({
      title: "Chat Error",
      message: "Could not load previous messages.",
      type: "warning"
    });
  } finally {
    isLoadingOlderMessages = false;
    renderChatMessages(true);
  }
}

// Open Seen By Modal dialog listing all viewers
let chatPresenceUnsubscribe = null;
let chatPresenceHeartbeatTimer = null;
const chatPresenceMap = new Map();

function formatLastSeenShort(ms) {
  if (!ms) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Active just now";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `Last seen ${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Last seen ${h}h ago`;
  const d = Math.floor(h / 24);
  return `Last seen ${d}d ago`;
}

function getUserPresenceStatus(uid) {
  const entry = chatPresenceMap.get(uid);
  if (!entry) return { online: false, label: "" };
  const isOnline = Boolean(entry.online && entry.lastSeen && (Date.now() - entry.lastSeen) < 2 * 60 * 1000);
  return {
    online: isOnline,
    label: isOnline ? "Online now" : formatLastSeenShort(entry.lastSeen)
  };
}

function writeChatPresence(activeChannel, myUid, isOnline) {
  if (!db || !activeChannel || !myUid) return;
  db.collection("chats").doc(activeChannel).collection("presence").doc(myUid).set({
    online: Boolean(isOnline),
    lastSeen: Date.now()
  }, { merge: true }).catch(() => {});
}

function startChatPresenceListener(activeChannel, myUid) {
  if (chatPresenceUnsubscribe) {
    try { chatPresenceUnsubscribe(); } catch (e) {}
    chatPresenceUnsubscribe = null;
  }
  if (chatPresenceHeartbeatTimer) {
    clearInterval(chatPresenceHeartbeatTimer);
    chatPresenceHeartbeatTimer = null;
  }
  chatPresenceMap.clear();
  if (!db || !activeChannel || !myUid) return;

  // Announce presence immediately & heartbeat every 45s while tab is visible
  writeChatPresence(activeChannel, myUid, !document.hidden);
  chatPresenceHeartbeatTimer = setInterval(() => {
    if (!document.hidden) {
      writeChatPresence(activeChannel, myUid, true);
    }
  }, 45000);

  if (!window._quillPresenceBound) {
    window._quillPresenceBound = true;
    document.addEventListener("visibilitychange", () => {
      const uid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
      if (uid) writeChatPresence(getActiveChatChannelId(), uid, !document.hidden);
    });
    window.addEventListener("pagehide", () => {
      const uid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
      if (uid) writeChatPresence(getActiveChatChannelId(), uid, false);
    });
  }

  chatPresenceUnsubscribe = db
    .collection("chats")
    .doc(activeChannel)
    .collection("presence")
    .onSnapshot(
      (snapshot) => {
        chatPresenceMap.clear();
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (d) {
            chatPresenceMap.set(docSnap.id, {
              online: Boolean(d.online),
              lastSeen: typeof d.lastSeen === "number" ? d.lastSeen : 0
            });
          }
        });
        updateChatHeaderOnlineCount();
      },
      () => {}
    );
}

function formatDurationCompact(ms) {
  if (!ms || ms < 60000) {
    const s = Math.floor((ms || 0) / 1000);
    return s > 0 ? `${s}s` : "0m";
  }
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function buildProfileInsightsHtml() {
  return `
    <div class="mp-section">
      <div class="mp-section-header">
        <i class="fi fi-sr-paw"></i>
        <span>Study &amp; Mochi Progress</span>
      </div>
      <div class="mp-stats-grid">
        <div class="mp-stat-card tint-blue">
          <div class="mp-stat-icon"><i class="fi fi-rr-book-open-cover"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Total Read Time</div>
            <div class="mp-stat-value js-mp-read-time"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-peach">
          <div class="mp-stat-icon"><i class="fi fi-rr-utensils"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Meals Fed</div>
            <div class="mp-stat-value js-mp-fed-count"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-amber">
          <div class="mp-stat-icon"><i class="fi fi-rr-star"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Chonk Level</div>
            <div class="mp-stat-value js-mp-chonk-level"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-mint">
          <div class="mp-stat-icon"><i class="fi fi-rr-gift"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Treats</div>
            <div class="mp-stat-value js-mp-treats-count"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
      </div>
      <div class="mp-mochi-meter-card js-mp-meter-card">
        <div class="mp-mochi-meter-top">
          <span class="mp-mochi-meter-label"><i class="fi fi-sr-paw"></i> Mochi Fullness</span>
          <span class="mp-mochi-meter-pct js-mp-fullness-pct"><span class="mp-skel mp-skel-pct"></span></span>
        </div>
        <div class="mp-mochi-track"><div class="mp-mochi-fill is-loading js-mp-fullness-fill"></div></div>
        <div class="mp-mochi-extra js-mp-socks-badge"><span class="mp-skel mp-skel-pill"></span></div>
      </div>
    </div>

    <div class="mp-section">
      <div class="mp-section-header">
        <i class="fi fi-sr-document"></i>
        <span>Published Docs &amp; Exercises</span>
        <span class="mp-section-count js-mp-pub-count"></span>
      </div>
      <div class="mp-published-list js-mp-pub-list">
        <div class="mp-skeleton-card" aria-hidden="true">
          <div class="mp-skel mp-skel-icon"></div>
          <div class="mp-skel-lines">
            <div class="mp-skel mp-skel-title"></div>
            <div class="mp-skel mp-skel-meta"></div>
          </div>
        </div>
        <div class="mp-skeleton-card" aria-hidden="true">
          <div class="mp-skel mp-skel-icon"></div>
          <div class="mp-skel-lines">
            <div class="mp-skel mp-skel-title is-short"></div>
            <div class="mp-skel mp-skel-meta"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function hydrateProfileInsights(rootEl, uid, displayName) {
  if (!rootEl || !uid || !db) return;

  const readTimeEl = rootEl.querySelector(".js-mp-read-time");
  const fedEl = rootEl.querySelector(".js-mp-fed-count");
  const chonkEl = rootEl.querySelector(".js-mp-chonk-level");
  const treatsEl = rootEl.querySelector(".js-mp-treats-count");
  const meterCard = rootEl.querySelector(".js-mp-meter-card");
  const fullnessPct = rootEl.querySelector(".js-mp-fullness-pct");
  const fullnessFill = rootEl.querySelector(".js-mp-fullness-fill");
  const socksBadge = rootEl.querySelector(".js-mp-socks-badge");

  try {
    const petSnap = await db.collection("users").doc(uid).collection("pet").doc("mochi").get();
    if (petSnap.exists) {
      const p = petSnap.data() || {};
      const fullness = Math.max(0, Math.min(100, Math.round(Number(p.fullness || 0))));
      if (readTimeEl) readTimeEl.textContent = formatDurationCompact(Number(p.totalStudyMs || 0));
      if (fedEl) fedEl.textContent = `${Number(p.fed || 0)}×`;
      if (chonkEl) chonkEl.textContent = `Lv ${Number(p.chonk || 0)}`;
      if (treatsEl) treatsEl.textContent = `${Number(p.treats || 0)}`;
      if (meterCard && fullnessPct && fullnessFill) {
        fullnessPct.textContent = `${fullness}%`;
        fullnessFill.classList.remove("is-loading");
        fullnessFill.style.width = `${fullness}%`;
      }
      if (socksBadge) {
        socksBadge.innerHTML = p.hasBed
          ? `<span class="mp-socks-pill"><i class="fi fi-sr-badge-check"></i> Red Socks Bed Unlocked</span>`
          : `<span class="mp-socks-pill is-locked"><i class="fi fi-rr-lock"></i> Red Socks Bed (${formatDurationCompact(Number(p.bedStudyMs || 0))} / 30m)</span>`;
      }
    } else {
      if (readTimeEl) readTimeEl.textContent = "0m";
      if (fedEl) fedEl.textContent = "0×";
      if (chonkEl) chonkEl.textContent = "Lv 0";
      if (treatsEl) treatsEl.textContent = "0";
      if (meterCard) meterCard.classList.add("view-hidden");
    }
  } catch (err) {
    if (readTimeEl) readTimeEl.textContent = "Private";
    if (fedEl) fedEl.textContent = "—";
    if (chonkEl) chonkEl.textContent = "—";
    if (treatsEl) treatsEl.textContent = "—";
    if (meterCard) meterCard.classList.add("view-hidden");
  }

  const pubListEl = rootEl.querySelector(".js-mp-pub-list");
  const pubCountEl = rootEl.querySelector(".js-mp-pub-count");
  if (!pubListEl) return;

  const MP_PAGE_SIZE = 5;
  const userClass = typeof getUserClassId === "function" ? getUserClassId(currentProfile) : "2ang-aff";
  const pathMap = new Map();
  const registerSubject = (id, name, clsId) => {
    if (!id) return;
    const cleanId = String(id);
    const label = name || (typeof SUBJECTS_REGISTRY === "object" && SUBJECTS_REGISTRY[cleanId]?.name) || cleanId;
    const c = clsId || userClass || "2ang-aff";
    pathMap.set(cleanId, { subjId: cleanId, subjName: label, docPath: cleanId, clsId: c });
    if (c && c !== "2ang-aff" && !cleanId.includes("_")) {
      const prefixed = `${c}_${cleanId}`;
      pathMap.set(prefixed, { subjId: cleanId, subjName: label, docPath: prefixed, clsId: c });
    }
  };

  const reg = window.AcademicRegistry;
  if (reg) {
    if (typeof reg.getSubjectsForClass === "function") {
      (reg.getSubjectsForClass(userClass) || []).forEach((s) => registerSubject(s.id || s, s.name, userClass));
    }
    if (typeof reg.getClasses === "function" && isPrivilegedChatUser()) {
      (reg.getClasses() || []).forEach((cls) => {
        (cls.subjects || []).forEach((s) => registerSubject(s.id || s, s.name, cls.id));
      });
    }
  }
  if (typeof SUBJECTS_REGISTRY === "object" && SUBJECTS_REGISTRY) {
    Object.keys(SUBJECTS_REGISTRY).forEach((k) => registerSubject(k, SUBJECTS_REGISTRY[k]?.name, userClass));
  }

  const subjectStates = Array.from(pathMap.values()).map((meta) => ({ ...meta, cursor: null, exhausted: false }));
  const loadedById = new Map();
  const loadedItems = [];
  let isLoadingMore = false;
  let hasAnyMore = true;

  const loadNextBatch = async () => {
    if (isLoadingMore || !hasAnyMore) return;
    isLoadingMore = true;
    let added = 0;
    for (let i = 0; i < subjectStates.length; i++) {
      const st = subjectStates[i];
      if (st.exhausted) continue;
      if (added >= MP_PAGE_SIZE) break;
      try {
        let q = db.collection("subjects").doc(st.docPath).collection("documents")
          .where("authorId", "==", uid)
          .limit(MP_PAGE_SIZE + 1);
        if (st.cursor) q = q.startAfter(st.cursor);
        const snap = await q.get();
        const docs = snap.docs || [];
        if (docs.length === 0) { st.exhausted = true; continue; }
        const takeCount = Math.min(docs.length, MP_PAGE_SIZE - added);
        for (let k = 0; k < takeCount; k++) {
          const docSnap = docs[k];
          st.cursor = docSnap;
          const d = docSnap.data() || {};
          if (d.isPublished === false || loadedById.has(docSnap.id)) continue;
          const item = {
            id: docSnap.id,
            title: d.title || "Untitled Document",
            subjectId: d.subjectId || st.subjId,
            subjectName: d.subjectName || st.subjName,
            classId: d.classId || st.clsId || "2ang-aff",
            docType: d.docType || "document"
          };
          loadedById.set(docSnap.id, item);
          loadedItems.push(item);
          added++;
        }
        if (takeCount === docs.length && docs.length <= MP_PAGE_SIZE) st.exhausted = true;
      } catch (e) {
        st.exhausted = true;
      }
    }
    hasAnyMore = subjectStates.some((st) => !st.exhausted);
    isLoadingMore = false;
  };

  const renderPubList = () => {
    if (pubCountEl) {
      pubCountEl.textContent = loadedItems.length === 0
        ? (hasAnyMore ? "..." : "0")
        : (hasAnyMore ? `${loadedItems.length}+` : String(loadedItems.length));
    }
    if (loadedItems.length === 0 && !hasAnyMore) {
      pubListEl.innerHTML = `<div class="mp-published-empty"><i class="fi fi-rr-document"></i><div>No published docs or exercises yet.</div></div>`;
      return;
    }
    const cardsHtml = loadedItems.map((d) => {
      const isEx = d.docType === "exercise";
      const cParam = d.classId ? `&class=${encodeURIComponent(d.classId)}` : "";
      const href = `editor.html?subject=${encodeURIComponent(d.subjectId)}${cParam}&docId=${encodeURIComponent(d.id)}`;
      return `
        <a href="${href}" class="mp-pub-card">
          <div class="mp-pub-icon${isEx ? " is-exercise" : ""}"><i class="fi ${isEx ? "fi-rr-edit" : "fi-rr-file-edit"}"></i></div>
          <div class="mp-pub-info">
            <div class="mp-pub-title">${escapeChatHTML(d.title)}</div>
            <div class="mp-pub-meta">${escapeChatHTML(d.subjectName)} • ${isEx ? "Exercise" : "Notes"}</div>
          </div>
          <i class="fi fi-rr-angle-small-right mp-pub-arrow"></i>
        </a>`;
    }).join("");
    const btnHtml = hasAnyMore ? `<button type="button" class="mp-view-more-btn js-mp-view-more">View More</button>` : "";
    pubListEl.innerHTML = cardsHtml + btnHtml;
    const moreBtn = pubListEl.querySelector(".js-mp-view-more");
    if (moreBtn) {
      moreBtn.addEventListener("click", async () => {
        moreBtn.disabled = true;
        moreBtn.textContent = "Loading...";
        await loadNextBatch();
        renderPubList();
      });
    }
  };

  await loadNextBatch();
  renderPubList();
}

function renderOwnProfileInsights() {
  const mount = document.getElementById("own-profile-insights-mount");
  if (!mount) return;
  const uid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  if (!uid) return;
  const name = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "You";
  mount.innerHTML = buildProfileInsightsHtml();
  hydrateProfileInsights(mount, uid, name);

  // Hydrate own Hearts & private 30-day Visitors pills in My Profile hero
  const likesWrap = document.getElementById("profile-page-likes-text");
  const visitsWrap = document.getElementById("profile-page-visits-text");
  if (db) {
    if (likesWrap) {
      db.collection("profileLikes").doc(uid).collection("likes").get()
        .then((snap) => {
          let total = 0;
          snap.forEach((doc) => {
            if ((doc.data() || {}).status === "liked") total += 1;
          });
          const sp = likesWrap.querySelector(".profile-pill-count");
          if (total > 0) {
            likesWrap.classList.remove("is-zero");
            if (sp) {
              sp.textContent = String(total);
              sp.style.display = "";
            }
          } else {
            likesWrap.classList.add("is-zero");
            if (sp) {
              sp.textContent = "";
              sp.style.display = "none";
            }
          }
        })
        .catch(() => {
          const sp = likesWrap.querySelector(".profile-pill-count");
          likesWrap.classList.add("is-zero");
          if (sp) {
            sp.textContent = "";
            sp.style.display = "none";
          }
        });
    }
    if (visitsWrap) {
      const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      db.collection("profileVisits").doc(uid).collection("visitors").get()
        .then((snap) => {
          let count = 0;
          snap.forEach((doc) => {
            const d = doc.data() || {};
            const ts = (d.lastVisitAt && d.lastVisitAt.toMillis)
              ? d.lastVisitAt.toMillis()
              : (typeof d.lastVisitAt === "number" ? d.lastVisitAt : 0);
            if (ts >= cutoff) count += 1;
          });
          const sp = visitsWrap.querySelector(".profile-pill-count");
          if (sp) sp.textContent = String(count);
        })
        .catch(() => {
          const sp = visitsWrap.querySelector(".profile-pill-count");
          if (sp) sp.textContent = "0";
        });
    }
  }
}

function updateChatHeaderOnlineCount() {
  const subEl = document.getElementById("chat-header-subtitle-text");
  if (!subEl) return;

  const now = Date.now();
  let onlineCount = 0;
  chatPresenceMap.forEach((entry) => {
    if (entry && entry.online && entry.lastSeen && (now - entry.lastSeen) < 2 * 60 * 1000) {
      onlineCount++;
    }
  });

  if (onlineCount > 0) {
    subEl.classList.add("is-live-online");
    subEl.innerHTML = `<span class="chat-online-dot-hdr" aria-hidden="true"></span>${onlineCount} online now`;
  } else {
    subEl.classList.remove("is-live-online");
    subEl.textContent = "Class chat • real-time";
  }
}

function triggerProfilePinkLights() {
  let layer = document.getElementById("mp-pink-lights");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "mp-pink-lights";
    layer.className = "mp-pink-lights";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
  }

  // Reset cleanly for crisp repeat playback
  layer.innerHTML = `<div class="mp-top-blush-sheen"></div><div class="mp-heart-rain" id="mp-heart-rain"></div>`;
  const rain = layer.querySelector("#mp-heart-rain");
  const colors = ["#fb7185", "#f472b6", "#fda4af", "#ff6b9d", "#f9a8d4"];
  const totalHearts = 22;

  for (let i = 0; i < totalHearts; i++) {
    const h = document.createElement("span");
    h.className = "mp-rain-heart";
    const size = 9 + Math.round(Math.random() * 10);
    const leftPct = 4 + Math.random() * 92;
    const delayMs = Math.round(Math.random() * 750);
    const durMs = 1750 + Math.round(Math.random() * 1050);
    const swayPx = Math.round((Math.random() - 0.5) * 44);
    const rotDeg = Math.round((Math.random() - 0.5) * 42);
    const peakOp = (0.48 + Math.random() * 0.36).toFixed(2);
    const color = colors[i % colors.length];

    h.style.left = `${leftPct.toFixed(1)}%`;
    h.style.width = `${size}px`;
    h.style.height = `${size}px`;
    h.style.color = color;
    h.style.setProperty("--rain-sway", `${swayPx}px`);
    h.style.setProperty("--rain-rot", `${rotDeg}deg`);
    h.style.setProperty("--rain-op", peakOp);
    h.style.animationDelay = `${delayMs}ms`;
    h.style.animationDuration = `${durMs}ms`;
    h.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    rain.appendChild(h);
  }

  layer.classList.remove("is-active");
  void layer.offsetWidth;
  layer.classList.add("is-active");
  if (layer._hideTimer) clearTimeout(layer._hideTimer);
  layer._hideTimer = setTimeout(() => {
    layer.classList.remove("is-active");
    layer.innerHTML = "";
  }, 3600);
}

function spawnHeartBurst(btnEl) {
  if (!btnEl) return;
  const burst = btnEl.querySelector("#mp-like-burst");
  if (!burst) return;
  burst.innerHTML = "";
  const angles = [-70, -40, -15, 15, 45, 75, 110, -110];
  angles.forEach((deg, idx) => {
    const p = document.createElement("span");
    p.className = "mp-mini-heart";
    const rad = (deg * Math.PI) / 180;
    const dist = 26 + (idx % 3) * 10;
    p.style.setProperty("--hx", `${Math.round(Math.cos(rad) * dist)}px`);
    p.style.setProperty("--hy", `${Math.round(Math.sin(rad) * dist) - 18}px`);
    p.style.setProperty("--hrot", `${(deg > 0 ? 1 : -1) * (12 + (idx % 3) * 8)}deg`);
    p.style.animationDelay = `${idx * 25}ms`;
    burst.appendChild(p);
  });
}

async function initMemberProfileVisits(screen, targetUid) {
  const pillEl = screen.querySelector("#mp-visitors-pill");
  const countEl = screen.querySelector("#mp-visitors-count");
  if (!db || !targetUid) return;
  const myUid = (currentUser && currentUser.uid) ? currentUser.uid : "";
  const isOwner = !!myUid && myUid === targetUid;

  // Hide visitor pill from anyone who is not the profile owner
  if (pillEl) pillEl.style.display = isOwner ? "inline-flex" : "none";

  try {
    if (!isOwner) {
      // Silently record visit for the owner's 30-day count (timestamp only, no PII)
      if (myUid) {
        await db.collection("profileVisits").doc(targetUid).collection("visitors").doc(myUid).set({
          lastVisitAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      }
      return;
    }
    if (!countEl) return;
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    const cutoff = Date.now() - THIRTY_DAYS_MS;
    const snap = await db.collection("profileVisits").doc(targetUid).collection("visitors").get();
    let count = 0;
    snap.forEach((doc) => {
      const d = doc.data() || {};
      const ts = (d.lastVisitAt && d.lastVisitAt.toMillis)
        ? d.lastVisitAt.toMillis()
        : (typeof d.lastVisitAt === "number" ? d.lastVisitAt : 0);
      if (ts >= cutoff) count += 1;
    });
    countEl.textContent = String(count);
  } catch (e) {
    if (countEl) countEl.textContent = "0";
  }
}

async function initMemberProfileLikes(screen, targetUid) {
  const btn = screen.querySelector("#mp-like-btn");
  const countEl = screen.querySelector("#mp-like-count");
  const hintEl = screen.querySelector("#mp-like-hint");
  if (!btn || !countEl || !hintEl || !db || !targetUid) return;

  const myUid = (currentUser && currentUser.uid) ? currentUser.uid : "";
  const isSelf = !!myUid && myUid === targetUid;
  const FIVE_MIN_MS = 5 * 60 * 1000;
  const MAX_TOGGLES = 4;

  let totalLikes = 0;
  let myStatus = "none"; // "none" | "liked" | "unliked"
  let myLikedAtMs = 0;
  let myUnlikedAtMs = 0;
  let myToggleCount = 0;
  let busy = false;

  const toMs = (v) => (v && v.toMillis) ? v.toMillis() : (typeof v === "number" ? v : 0);

  const renderState = () => {
    const showCount = totalLikes > 0;
    countEl.textContent = showCount ? String(totalLikes) : "";
    countEl.style.display = showCount ? "" : "none";
    btn.classList.toggle("is-zero", !showCount);
    btn.classList.remove("is-liked", "is-locked", "is-unliked");
    if (isSelf) {
      btn.disabled = true;
      btn.classList.add("is-liked", "is-locked");
      hintEl.textContent = totalLikes > 0 ? (totalLikes === 1 ? "1 heart" : `${totalLikes} hearts`) : "";
      return;
    }
    if (!myUid) {
      btn.disabled = true;
      hintEl.textContent = "";
      return;
    }
    if (myStatus === "liked") {
      btn.classList.add("is-liked");
      const elapsed = myLikedAtMs ? (Date.now() - myLikedAtMs) : 0;
      const remainingMs = FIVE_MIN_MS - elapsed;
      if (myLikedAtMs && remainingMs > 0 && myToggleCount < MAX_TOGGLES) {
        btn.disabled = false;
        const minsLeft = Math.max(1, Math.ceil(remainingMs / 60000));
        hintEl.textContent = `Undo (${minsLeft}m left)`;
      } else {
        btn.disabled = true;
        btn.classList.add("is-locked");
        hintEl.textContent = "Liked";
      }
    } else if (myStatus === "unliked") {
      if (myToggleCount >= MAX_TOGGLES) {
        btn.disabled = true;
        btn.classList.add("is-unliked");
        hintEl.textContent = "Limit reached";
        return;
      }
      const elapsedSinceUnlike = myUnlikedAtMs ? (Date.now() - myUnlikedAtMs) : 0;
      const cooldownLeft = FIVE_MIN_MS - elapsedSinceUnlike;
      if (cooldownLeft > 0) {
        btn.disabled = true;
        btn.classList.add("is-unliked");
        const minsLeft = Math.max(1, Math.ceil(cooldownLeft / 60000));
        hintEl.textContent = `Like again in ${minsLeft}m`;
      } else {
        btn.disabled = false;
        hintEl.textContent = "";
      }
    } else {
      btn.disabled = false;
      hintEl.textContent = "";
    }
  };

  try {
    const snap = await db.collection("profileLikes").doc(targetUid).collection("likes").get();
    snap.forEach((doc) => {
      const d = doc.data() || {};
      if (d.status === "liked") totalLikes += 1;
      if (doc.id === myUid) {
        myStatus = d.status === "unliked" ? "unliked" : "liked";
        myLikedAtMs = toMs(d.likedAt) || toMs(d.createdAt);
        myUnlikedAtMs = toMs(d.unlikedAt);
        myToggleCount = typeof d.toggleCount === "number" ? d.toggleCount : 1;
      }
    });
  } catch (e) {
    console.warn("profileLikes load error:", e);
  }
  renderState();

  btn.onclick = async () => {
    if (busy || btn.disabled || isSelf || !myUid) return;
    busy = true;
    const likeRef = db.collection("profileLikes").doc(targetUid).collection("likes").doc(myUid);

    try {
      if (myStatus === "none") {
        // First-time like
        myStatus = "liked";
        myLikedAtMs = Date.now();
        myToggleCount = 1;
        totalLikes += 1;
        renderState();
        btn.classList.remove("is-popping");
        void btn.offsetWidth;
        btn.classList.add("is-popping");
        spawnHeartBurst(btn);
        triggerProfilePinkLights();

        const myName = (currentProfile && (currentProfile.displayName || currentProfile.firstName)) || (currentUser && currentUser.displayName) || "Student";
        await likeRef.set({
          likerUid: myUid,
          likerName: myName,
          status: "liked",
          toggleCount: 1,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          likedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } else if (myStatus === "liked") {
        // Undo allowed ONLY within 5 minutes of latest like
        const elapsed = Date.now() - myLikedAtMs;
        if (elapsed >= FIVE_MIN_MS || myToggleCount >= MAX_TOGGLES) {
          btn.disabled = true;
          btn.classList.add("is-locked");
          hintEl.textContent = "Liked";
          return;
        }
        myStatus = "unliked";
        myUnlikedAtMs = Date.now();
        myToggleCount += 1;
        totalLikes = Math.max(0, totalLikes - 1);
        renderState();
        await likeRef.update({
          status: "unliked",
          toggleCount: myToggleCount,
          unlikedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } else if (myStatus === "unliked") {
        // Re-like allowed ONLY after 5-minute cooldown since unliking
        const cooldownLeft = FIVE_MIN_MS - (Date.now() - myUnlikedAtMs);
        if (cooldownLeft > 0 || myToggleCount >= MAX_TOGGLES) {
          renderState();
          return;
        }
        myStatus = "liked";
        myLikedAtMs = Date.now();
        myToggleCount += 1;
        totalLikes += 1;
        renderState();
        btn.classList.remove("is-popping");
        void btn.offsetWidth;
        btn.classList.add("is-popping");
        spawnHeartBurst(btn);
        triggerProfilePinkLights();

        await likeRef.update({
          status: "liked",
          toggleCount: myToggleCount,
          likedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    } catch (err) {
      console.warn("profileLike action error:", err);
      if (err && String(err.message || "").toLowerCase().includes("permission")) {
        hintEl.textContent = "Action locked";
        btn.disabled = true;
      }
    } finally {
      busy = false;
    }
  };
}

async function openMemberProfileModal({ uid, name, avatar, role }) {
  if (!uid) return;
  let screen = document.getElementById("member-profile-modal");
  if (!screen) {
    screen = document.createElement("div");
    screen.id = "member-profile-modal";
    screen.className = "member-profile-fullscreen view-hidden";
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-modal", "true");
    screen.setAttribute("aria-label", "Member profile");
    screen.innerHTML = `
      <div class="mp-topbar">
        <button type="button" class="mp-back-btn" id="member-profile-close" aria-label="Back">
          <i class="fi fi-rr-arrow-left"></i>
          <span>Back</span>
        </button>
        <div class="mp-topbar-title">Profile</div>
        <div class="mp-topbar-spacer"></div>
      </div>
      <div class="mp-scroll-body">
        <div class="mp-container" id="member-profile-body"></div>
      </div>
    `;
    document.body.appendChild(screen);
    const closeFn = () => {
      screen.classList.add("view-hidden");
      document.body.classList.remove("mp-open");
    };
    screen.querySelector("#member-profile-close").addEventListener("click", closeFn);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !screen.classList.contains("view-hidden")) closeFn();
    });
  }

  const bodyEl = screen.querySelector("#member-profile-body");
  const safeAvatar = (avatar && typeof avatar === "string" && avatar.trim().length > 5) ? avatar : "assets/avatar.jpg";
  const displayName = name || "Classmate";
  const roleKey = String(role || "student").toLowerCase();
  const roleLabel = roleKey.charAt(0).toUpperCase() + roleKey.slice(1);
  const presence = getUserPresenceStatus(uid);
  const presenceLabel = presence.label || "Checking...";

  bodyEl.innerHTML = `
    <div class="mp-hero-card">
      <div class="mp-hero-banner"></div>
      <div class="mp-hero-content">
        <div class="mp-avatar-wrap">
          <img src="${escapeChatHTML(safeAvatar)}" alt="${escapeChatHTML(displayName)}" class="mp-avatar" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />
          ${presence.online ? `<span class="chat-presence-dot mp-online-dot" title="Online now"></span>` : ""}
        </div>
        <div class="mp-hero-info">
          <h2 class="mp-name">${escapeChatHTML(displayName)}</h2>
          <div class="mp-badges">
            <span class="mp-role-pill role-${escapeChatHTML(roleKey)}"><i class="fi ${roleKey === "admin" ? "fi-sr-shield-check" : (roleKey === "teacher" ? "fi-sr-graduation-cap" : "fi-sr-user")}"></i>${escapeChatHTML(roleLabel)}</span>
            <span class="mp-presence-pill${presence.online ? " is-online" : ""}" id="mp-presence-pill">
              <span class="mp-presence-dot-inline"></span><span id="mp-presence-text">${escapeChatHTML(presenceLabel)}</span>
            </span>
          </div>
        </div>
        <div class="mp-hero-actions">
          <span class="mp-visitors-pill" id="mp-visitors-pill" style="display: none;" title="Unique profile visitors in the last 30 days" aria-label="Unique profile visitors in the last 30 days">
            <i class="fi fi-rr-eye" aria-hidden="true"></i><span id="mp-visitors-count">—</span>
          </span>
          <div class="mp-like-wrap" id="mp-like-wrap">
            <button type="button" class="mp-like-btn is-zero" id="mp-like-btn" disabled aria-label="Like profile">
              <span class="mp-like-heart-wrap" aria-hidden="true">
                <svg class="mp-like-heart-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                <span class="mp-like-burst" id="mp-like-burst"></span>
              </span>
              <span class="mp-like-count" id="mp-like-count" style="display: none;"></span>
            </button>
            <span class="mp-like-hint" id="mp-like-hint"></span>
          </div>
        </div>
      </div>
    </div>

    <div class="mp-section">
      <div class="mp-section-header">
        <i class="fi fi-sr-paw"></i>
        <span>Study &amp; Mochi Progress</span>
      </div>
      <div class="mp-stats-grid" id="mp-stats-grid">
        <div class="mp-stat-card tint-blue">
          <div class="mp-stat-icon"><i class="fi fi-rr-book-open-cover"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Total Read Time</div>
            <div class="mp-stat-value" id="mp-read-time"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-peach">
          <div class="mp-stat-icon"><i class="fi fi-rr-utensils"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Meals Fed</div>
            <div class="mp-stat-value" id="mp-fed-count"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-amber">
          <div class="mp-stat-icon"><i class="fi fi-rr-star"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Chonk Level</div>
            <div class="mp-stat-value" id="mp-chonk-level"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
        <div class="mp-stat-card tint-mint">
          <div class="mp-stat-icon"><i class="fi fi-rr-gift"></i></div>
          <div class="mp-stat-data">
            <div class="mp-stat-label">Treats</div>
            <div class="mp-stat-value" id="mp-treats-count"><span class="mp-skel mp-skel-stat"></span></div>
          </div>
        </div>
      </div>
      <div class="mp-mochi-meter-card" id="mp-mochi-meter-card">
        <div class="mp-mochi-meter-top">
          <span class="mp-mochi-meter-label"><i class="fi fi-sr-paw"></i> Mochi Fullness</span>
          <span class="mp-mochi-meter-pct" id="mp-fullness-pct"><span class="mp-skel mp-skel-pct"></span></span>
        </div>
        <div class="mp-mochi-track"><div class="mp-mochi-fill is-loading" id="mp-fullness-fill"></div></div>
        <div class="mp-mochi-extra" id="mp-socks-badge"><span class="mp-skel mp-skel-pill"></span></div>
      </div>
    </div>

    <div class="mp-section">
      <div class="mp-section-header">
        <i class="fi fi-sr-document"></i>
        <span>Published Docs &amp; Exercises</span>
        <span class="mp-section-count" id="mp-pub-count"></span>
      </div>
      <div class="mp-published-list" id="mp-published-list">
        <div class="mp-skeleton-card" aria-hidden="true">
          <div class="mp-skel mp-skel-icon"></div>
          <div class="mp-skel-lines">
            <div class="mp-skel mp-skel-title"></div>
            <div class="mp-skel mp-skel-meta"></div>
          </div>
        </div>
        <div class="mp-skeleton-card" aria-hidden="true">
          <div class="mp-skel mp-skel-icon"></div>
          <div class="mp-skel-lines">
            <div class="mp-skel mp-skel-title is-short"></div>
            <div class="mp-skel mp-skel-meta"></div>
          </div>
        </div>
        <div class="mp-skeleton-card" aria-hidden="true">
          <div class="mp-skel mp-skel-icon"></div>
          <div class="mp-skel-lines">
            <div class="mp-skel mp-skel-title is-mid"></div>
            <div class="mp-skel mp-skel-meta"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  screen.classList.remove("view-hidden");
  document.body.classList.add("mp-open");

  // 0. If presence isn't cached yet (e.g. opened from My Students before Chat), fetch it directly
  if (db && !presence.label) {
    const pPill = bodyEl.querySelector("#mp-presence-pill");
    const pText = bodyEl.querySelector("#mp-presence-text");
    const pDot = bodyEl.querySelector(".mp-avatar-wrap");
    db.collection("chats").doc(getActiveChatChannelId()).collection("presence").doc(uid).get()
      .then((snap) => {
        if (snap && snap.exists) {
          const d = snap.data() || {};
          chatPresenceMap.set(uid, {
            online: Boolean(d.online),
            lastSeen: typeof d.lastSeen === "number" ? d.lastSeen : 0
          });
          const live = getUserPresenceStatus(uid);
          if (pText) pText.textContent = live.label || "Last seen recently";
          if (pPill) pPill.classList.toggle("is-online", live.online);
          if (live.online && pDot && !pDot.querySelector(".mp-online-dot")) {
            const dot = document.createElement("span");
            dot.className = "chat-presence-dot mp-online-dot";
            dot.title = "Online now";
            pDot.appendChild(dot);
          }
        } else {
          if (pText) pText.textContent = "Last seen unavailable";
        }
      })
      .catch(() => {
        if (pText) pText.textContent = "Last seen unavailable";
      });
  }

  // 0. Load & wire Profile Heart Likes + 30-day anonymous visitor count
  initMemberProfileLikes(screen, uid);
  initMemberProfileVisits(screen, uid);

  // 1. Fetch Read Time & Mochi Pet Progress
  const readTimeEl = bodyEl.querySelector("#mp-read-time");
  const fedEl = bodyEl.querySelector("#mp-fed-count");
  const chonkEl = bodyEl.querySelector("#mp-chonk-level");
  const treatsEl = bodyEl.querySelector("#mp-treats-count");
  const meterCard = bodyEl.querySelector("#mp-mochi-meter-card");
  const fullnessPct = bodyEl.querySelector("#mp-fullness-pct");
  const fullnessFill = bodyEl.querySelector("#mp-fullness-fill");
  const socksBadge = bodyEl.querySelector("#mp-socks-badge");

  if (db) {
    try {
      const petSnap = await db.collection("users").doc(uid).collection("pet").doc("mochi").get();
      if (petSnap.exists) {
        const p = petSnap.data() || {};
        const totalMs = Number(p.totalStudyMs || 0);
        const fed = Number(p.fed || 0);
        const chonk = Number(p.chonk || 0);
        const treats = Number(p.treats || 0);
        const fullness = Math.max(0, Math.min(100, Math.round(Number(p.fullness || 0))));

        if (readTimeEl) readTimeEl.textContent = formatDurationCompact(totalMs);
        if (fedEl) fedEl.textContent = `${fed}×`;
        if (chonkEl) chonkEl.textContent = `Lv ${chonk}`;
        if (treatsEl) treatsEl.textContent = `${treats}`;

        if (meterCard && fullnessPct && fullnessFill) {
          fullnessPct.textContent = `${fullness}%`;
          fullnessFill.classList.remove("is-loading");
          fullnessFill.style.width = `${fullness}%`;
        }
        if (socksBadge) {
          socksBadge.innerHTML = p.hasBed
            ? `<span class="mp-socks-pill"><i class="fi fi-sr-badge-check"></i> Red Socks Bed Unlocked</span>`
            : `<span class="mp-socks-pill is-locked"><i class="fi fi-rr-lock"></i> Red Socks Bed (${formatDurationCompact(Number(p.bedStudyMs || 0))} / 30m)</span>`;
        }
      } else {
        if (readTimeEl) readTimeEl.textContent = "0m";
        if (fedEl) fedEl.textContent = "0×";
        if (chonkEl) chonkEl.textContent = "Lv 0";
        if (treatsEl) treatsEl.textContent = "0";
        if (meterCard) meterCard.classList.add("view-hidden");
      }
    } catch (err) {
      if (readTimeEl) readTimeEl.textContent = "Private";
      if (fedEl) fedEl.textContent = "—";
      if (chonkEl) chonkEl.textContent = "—";
      if (treatsEl) treatsEl.textContent = "—";
      if (meterCard) meterCard.classList.add("view-hidden");
    }
  }

  // 2. Truly lazy-load Published Docs & Exercises (only fetches small batches on "View More")
  const pubListEl = bodyEl.querySelector("#mp-published-list");
  const pubCountEl = bodyEl.querySelector("#mp-pub-count");
  if (db && pubListEl) {
    try {
      const MP_PAGE_SIZE = 5;
      const userClass = typeof getUserClassId === "function" ? getUserClassId(currentProfile) : "2ang-aff";
      const pathMap = new Map();

      const registerSubject = (id, name, clsId) => {
        if (!id) return;
        const cleanId = String(id);
        const label = name || (typeof SUBJECTS_REGISTRY === "object" && SUBJECTS_REGISTRY[cleanId]?.name) || cleanId;
        const c = clsId || userClass || "2ang-aff";
        pathMap.set(cleanId, { subjId: cleanId, subjName: label, docPath: cleanId, clsId: c });
        if (c && c !== "2ang-aff" && !cleanId.includes("_")) {
          const prefixed = `${c}_${cleanId}`;
          pathMap.set(prefixed, { subjId: cleanId, subjName: label, docPath: prefixed, clsId: c });
        }
      };

      const reg = window.AcademicRegistry;
      if (reg) {
        if (typeof reg.getSubjectsForClass === "function") {
          (reg.getSubjectsForClass(userClass) || []).forEach((s) => registerSubject(s.id || s, s.name, userClass));
        }
        if (typeof reg.getClasses === "function" && isPrivilegedChatUser()) {
          (reg.getClasses() || []).forEach((cls) => {
            (cls.subjects || []).forEach((s) => registerSubject(s.id || s, s.name, cls.id));
          });
        }
      }
      if (typeof SUBJECTS_REGISTRY === "object" && SUBJECTS_REGISTRY) {
        Object.keys(SUBJECTS_REGISTRY).forEach((k) => registerSubject(k, SUBJECTS_REGISTRY[k]?.name, userClass));
      }

      const subjectStates = Array.from(pathMap.values()).map((meta) => ({
        ...meta,
        cursor: null,
        exhausted: false
      }));

      const loadedById = new Map();
      const loadedItems = [];
      let isLoadingMore = false;
      let hasAnyMore = true;

      const loadNextBatch = async () => {
        if (isLoadingMore || !hasAnyMore) return;
        isLoadingMore = true;

        let addedInBatch = 0;
        // Pull small sequential/capped chunks per subject until we have MP_PAGE_SIZE new items
        for (let i = 0; i < subjectStates.length; i++) {
          const st = subjectStates[i];
          if (st.exhausted) continue;
          if (addedInBatch >= MP_PAGE_SIZE) break;

          try {
            let q = db.collection("subjects").doc(st.docPath).collection("documents")
              .where("authorId", "==", uid)
              .limit(MP_PAGE_SIZE + 1);
            if (st.cursor) {
              q = q.startAfter(st.cursor);
            }
            const snap = await q.get();
            const docs = snap.docs || [];

            if (docs.length === 0) {
              st.exhausted = true;
              continue;
            }

            const takeCount = Math.min(docs.length, MP_PAGE_SIZE - addedInBatch);
            for (let k = 0; k < takeCount; k++) {
              const docSnap = docs[k];
              st.cursor = docSnap;
              const d = docSnap.data() || {};
              if (d.isPublished === false || loadedById.has(docSnap.id)) continue;
              const item = {
                id: docSnap.id,
                title: d.title || "Untitled Document",
                subjectId: d.subjectId || st.subjId,
                subjectName: d.subjectName || st.subjName,
                classId: d.classId || st.clsId || "2ang-aff",
                docType: d.docType || "document",
                createdAt: d.createdAt || d.updatedAt || null
              };
              loadedById.set(docSnap.id, item);
              loadedItems.push(item);
              addedInBatch++;
            }

            if (takeCount === docs.length && docs.length <= MP_PAGE_SIZE) {
              st.exhausted = true;
            }
          } catch (e) {
            st.exhausted = true;
          }
        }

        hasAnyMore = subjectStates.some((st) => !st.exhausted);
        isLoadingMore = false;
      };

      const renderPubList = () => {
        if (pubCountEl) {
          pubCountEl.textContent = loadedItems.length === 0
            ? (hasAnyMore ? "..." : "0")
            : (hasAnyMore ? `${loadedItems.length}+` : String(loadedItems.length));
        }

        if (loadedItems.length === 0 && !hasAnyMore) {
          pubListEl.innerHTML = `
            <div class="mp-published-empty">
              <i class="fi fi-rr-document"></i>
              <div>No published docs or exercises yet.</div>
            </div>
          `;
          return;
        }

        const cardsHtml = loadedItems
          .map((d) => {
            const isEx = d.docType === "exercise";
            const cParam = d.classId ? `&class=${encodeURIComponent(d.classId)}` : "";
            const href = `editor.html?subject=${encodeURIComponent(d.subjectId)}${cParam}&docId=${encodeURIComponent(d.id)}`;
            return `
              <a href="${href}" class="mp-pub-card">
                <div class="mp-pub-icon${isEx ? " is-exercise" : ""}">
                  <i class="fi ${isEx ? "fi-rr-edit" : "fi-rr-file-edit"}"></i>
                </div>
                <div class="mp-pub-info">
                  <div class="mp-pub-title">${escapeChatHTML(d.title)}</div>
                  <div class="mp-pub-meta">${escapeChatHTML(d.subjectName)} • ${isEx ? "Exercise" : "Notes"}</div>
                </div>
                <i class="fi fi-rr-angle-small-right mp-pub-arrow"></i>
              </a>
            `;
          })
          .join("");

        const btnHtml = hasAnyMore
          ? `<button type="button" class="mp-view-more-btn" id="mp-btn-view-more"${isLoadingMore ? " disabled" : ""}>${isLoadingMore ? "Loading..." : "View More"}</button>`
          : "";

        pubListEl.innerHTML = cardsHtml + btnHtml;

        const moreBtn = pubListEl.querySelector("#mp-btn-view-more");
        if (moreBtn) {
          moreBtn.addEventListener("click", async () => {
            moreBtn.disabled = true;
            moreBtn.textContent = "Loading...";
            await loadNextBatch();
            renderPubList();
          });
        }
      };

      await loadNextBatch();
      renderPubList();
    } catch (err) {
      pubListEl.innerHTML = `<div class="mp-published-empty">Could not load published items.</div>`;
    }
  }
}

function openSeenByModal(msgId) {
  const modal = document.getElementById("chat-seen-modal");
  const listEl = document.getElementById("chat-seen-list");
  if (!modal || !listEl) return;

  const msg = chatMessagesCache.find((m) => m.id === msgId);
  if (!msg) return;

  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  const seenByRaw = msg.seenBy || {};
  const readersList = [];

  Object.keys(seenByRaw).forEach((uid) => {
    if (uid === msg.userId) return;
    const val = seenByRaw[uid];
    if (typeof val === "object" && val !== null) {
      readersList.push({
        uid: uid,
        name: val.name || "Classmate",
        avatar: val.avatar || "assets/avatar.jpg",
        role: val.role || "student",
        time: val.at ? new Date(val.at) : null
      });
    } else if (typeof val === "number") {
      readersList.push({
        uid: uid,
        name: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.displayName || "You") : "You") : "Classmate",
        avatar: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.photoURL || "assets/avatar.jpg") : "assets/avatar.jpg") : "assets/avatar.jpg",
        role: (myUid && uid === myUid) ? (currentProfile ? (currentProfile.role || "student") : "student") : "student",
        time: new Date(val)
      });
    }
  });

  readersList.sort((a, b) => (b.time ? b.time.getTime() : 0) - (a.time ? a.time.getTime() : 0));

  if (readersList.length === 0) {
    listEl.innerHTML = `<li style="text-align:center; padding: 20px; color:#8c8276; font-size:14px;">Delivered • Not seen yet</li>`;
  } else {
    listEl.innerHTML = readersList.map((r) => {
      const timeStr = r.time ? formatChatTime(r.time) : "Just now";
      const dateStr = r.time ? formatChatDateLabel(r.time) : "Today";
      const displayTime = dateStr === "Today" ? timeStr : `${dateStr}, ${timeStr}`;
      const roleCapitalized = (r.role || "Student").charAt(0).toUpperCase() + (r.role || "Student").slice(1);
      const safeAvatar = (r.avatar && typeof r.avatar === "string" && r.avatar.trim().length > 5) ? r.avatar : "assets/avatar.jpg";
      const presence = getUserPresenceStatus(r.uid);
      const presenceHtml = presence.label
        ? `<span class="chat-seen-presence${presence.online ? " is-online" : ""}"> • ${presence.label}</span>`
        : "";

      return `
        <li class="chat-seen-item is-clickable-profile" data-uid="${escapeChatHTML(r.uid)}" data-name="${escapeChatHTML(r.name)}" data-avatar="${escapeChatHTML(safeAvatar)}" data-role="${escapeChatHTML(r.role || "student")}" title="View ${escapeChatHTML(r.name)}'s profile">
          <div class="chat-seen-user-left">
            <div class="chat-seen-avatar-wrap">
              <img src="${safeAvatar}" alt="${escapeChatHTML(r.name)}" class="chat-seen-user-avatar" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/avatar.jpg';" />
              ${presence.online ? `<span class="chat-presence-dot" title="Online now" aria-label="Online"></span>` : ""}
            </div>
            <div>
              <div class="chat-seen-user-name">${escapeChatHTML(r.name)}</div>
              <div style="font-size:11px; color:#8c8276; font-weight:600;">${roleCapitalized}${presenceHtml}</div>
            </div>
          </div>
          <div class="chat-seen-time-tag">${displayTime}</div>
        </li>
      `;
    }).join("");

    listEl.querySelectorAll(".chat-seen-item.is-clickable-profile").forEach((item) => {
      item.addEventListener("click", () => {
        openMemberProfileModal({
          uid: item.getAttribute("data-uid"),
          name: item.getAttribute("data-name"),
          avatar: item.getAttribute("data-avatar"),
          role: item.getAttribute("data-role")
        });
      });
    });
  }

  modal.classList.remove("view-hidden");
}

function closeSeenByModal() {
  const modal = document.getElementById("chat-seen-modal");
  if (modal) {
    modal.classList.add("view-hidden");
  }
}

// Mark recent messages from other users as seen by current user
function markMessagesAsSeen() {
  if (!db) return;
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || "";
  if (!myUid) return;

  const myName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
  const myAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";
  const myRole = (currentProfile && currentProfile.role) || "student";

  const unreadMessages = chatMessagesCache.filter((msg) => {
    if (msg.userId === myUid) return false;
    if (locallyMarkedSeenIds.has(msg.id)) return false;
    const seenBy = msg.seenBy || {};
    return !seenBy[myUid];
  });

  if (unreadMessages.length === 0) {
    updateChatBadge(0);
    return;
  }

  const batch = db.batch();
  const nowMs = Date.now();
  const seenPayload = {
    at: nowMs,
    name: myName,
    avatar: myAvatar,
    role: myRole
  };
  let count = 0;

  unreadMessages.slice(-25).forEach((msg) => {
    locallyMarkedSeenIds.add(msg.id);
    // Also update locally in cache immediately
    if (!msg.seenBy) msg.seenBy = {};
    msg.seenBy[myUid] = seenPayload;

    const activeChannel = getActiveChatChannelId();
    const ref = db.collection("chats").doc(activeChannel).collection("messages").doc(msg.id);
    batch.update(ref, {
      [`seenBy.${myUid}`]: seenPayload
    });
    count++;
  });

  try {
    localStorage.setItem("quill_q_chat_cache_" + getActiveChatChannelId(), JSON.stringify(chatMessagesCache));
  } catch (e) {}

  if (count > 0) {
    batch.commit().catch((err) => {
      console.warn("Failed marking messages as seen:", err);
    });
  }

  updateChatBadge(0);
}

// Update Chat Badge on Sidebar and Mobile Hub
function updateChatBadge(count) {
  chatUnreadCount = Math.max(0, count);
  const badge = document.getElementById("nav-chat-badge");
  const hubBadge = document.getElementById("mobile-hub-chat-badge");

  if (badge) {
    if (chatUnreadCount > 0) {
      badge.textContent = chatUnreadCount > 99 ? "99+" : String(chatUnreadCount);
      badge.classList.remove("view-hidden");
    } else {
      badge.classList.add("view-hidden");
      badge.textContent = "0";
    }
  }

  if (hubBadge) {
    if (chatUnreadCount > 0) {
      hubBadge.textContent = chatUnreadCount > 99 ? "99+" : String(chatUnreadCount);
      hubBadge.classList.remove("view-hidden");
    } else {
      hubBadge.classList.add("view-hidden");
      hubBadge.textContent = "0";
    }
  }
}

let chatFullConnected = false;
let chatDotUnsubscribe = null;
let chatDeferredUser = null;
let chatDeferredProfile = null;
let chatDeferredApproved = false;

function getChatLastSeenKey(channelId) {
  return `quill_q_chat_last_seen_${channelId}`;
}

function markChatSeenTimestamp(channelId) {
  try {
    localStorage.setItem(getChatLastSeenKey(channelId), String(Date.now()));
  } catch (e) {}
}

function startLightweightChatDotWatcher(activeChannel, myUid) {
  if (chatDotUnsubscribe) {
    try { chatDotUnsubscribe(); } catch (e) {}
    chatDotUnsubscribe = null;
  }
  if (!db || !activeChannel || !myUid) return;

  // Ultra-lightweight: reads ONLY the single newest message (1 read!) just to drive the unread dot
  chatDotUnsubscribe = db
    .collection("chats")
    .doc(activeChannel)
    .collection("messages")
    .orderBy("createdAt", "desc")
    .limit(1)
    .onSnapshot(
      (snapshot) => {
        if (chatFullConnected) return;
        if (snapshot.empty) {
          updateChatBadge(0);
          return;
        }
        const docSnap = snapshot.docs[0];
        const msg = docSnap.data() || {};
        if (msg.type === "system" || msg.userId === myUid) {
          updateChatBadge(0);
          return;
        }
        const seenBy = msg.seenBy || {};
        if (seenBy[myUid]) {
          updateChatBadge(0);
          return;
        }
        let msgTimeMs = 0;
        if (msg.createdAt && typeof msg.createdAt.toMillis === "function") {
          msgTimeMs = msg.createdAt.toMillis();
        } else if (msg.createdAt) {
          msgTimeMs = new Date(msg.createdAt).getTime() || 0;
        }
        let lastSeenMs = 0;
        try {
          lastSeenMs = Number(localStorage.getItem(getChatLastSeenKey(activeChannel)) || 0);
        } catch (e) {}

        if (msgTimeMs > lastSeenMs) {
          updateChatBadge(1);
        } else {
          updateChatBadge(0);
        }
      },
      () => {}
    );
}

function connectFullChatStream() {
  if (chatFullConnected) return;
  if (!chatDeferredUser || !chatDeferredApproved || !db) return;

  chatFullConnected = true;
  if (chatDotUnsubscribe) {
    try { chatDotUnsubscribe(); } catch (e) {}
    chatDotUnsubscribe = null;
  }

  const activeChannel = getActiveChatChannelId();
  const myUid = (chatDeferredProfile && chatDeferredProfile.uid) || (chatDeferredUser && chatDeferredUser.uid) || "";

  // Restore cached messages & render DOM ONLY once user opens Chat
  try {
    const localCached = JSON.parse(localStorage.getItem("quill_q_chat_cache_" + activeChannel) || "[]");
    chatMessagesCache = Array.isArray(localCached) ? localCached : [];
  } catch (e) {
    chatMessagesCache = [];
  }
  renderChatMessages();

  // Start typing & presence listeners lazily ONLY when Chat is actually opened
  startChatTypingListener(activeChannel, myUid);
  startChatPresenceListener(activeChannel, myUid);
  markChatSeenTimestamp(activeChannel);

  const query = db
    .collection("chats")
    .doc(activeChannel)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limitToLast(chatBatchLimit);

  let initialLoad = true;

  chatMessagesUnsubscribe = query.onSnapshot(
    (snapshot) => {
      const messages = [];
      snapshot.forEach((doc) => {
        messages.push({ id: doc.id, ...doc.data() });
      });

      if (snapshot.docs.length > 0) {
        const containerEl = document.getElementById("chat-messages-container");
        const prevLastMsg = chatMessagesCache.length > 0 ? chatMessagesCache[chatMessagesCache.length - 1] : null;
        const prevLastId = prevLastMsg ? prevLastMsg.id : null;
        const newLastMsg = messages[messages.length - 1];
        const newLastId = newLastMsg ? newLastMsg.id : null;
        const hasNewBottomMsg = Boolean(newLastId && newLastId !== prevLastId);
        const isMyNewMsg = Boolean(hasNewBottomMsg && newLastMsg.userId === myUid);
        const isNearBottom = containerEl
          ? (containerEl.scrollHeight - containerEl.scrollTop - containerEl.clientHeight) < 160
          : true;

        oldestChatDoc = snapshot.docs[0];
        if (initialLoad) {
          hasMoreOldMessages = snapshot.docs.length >= chatBatchLimit;
        }
        chatMessagesCache = messages;
        try {
          localStorage.setItem("quill_q_chat_cache_" + activeChannel, JSON.stringify(chatMessagesCache));
        } catch (e) {}

        // Scroll to bottom on initial load, when YOU send a message, or when near bottom & a new message arrives
        if (!initialLoad && hasNewBottomMsg && newLastId) {
          latestAnimatedChatMsgId = newLastId;
        }
        const shouldScrollBottom = initialLoad || isMyNewMsg || (hasNewBottomMsg && isNearBottom);
        renderChatMessages(!shouldScrollBottom);
      } else {
        // Don't wipe cached chat messages when offline (Firestore emits empty fromCache snapshot on iOS)
        const isOfflineEmpty = (snapshot.metadata && snapshot.metadata.fromCache) || (typeof navigator !== "undefined" && navigator.onLine === false);
        if (!isOfflineEmpty || chatMessagesCache.length === 0) {
          chatMessagesCache = [];
          hasMoreOldMessages = false;
          oldestChatDoc = null;
          renderChatMessages();
        }
      }

      const unread = messages.filter((msg) => {
        if (msg.userId === myUid || msg.type === "system") return false;
        const seenBy = msg.seenBy || {};
        return !seenBy[myUid];
      });

      if (isChatViewActive) {
        markMessagesAsSeen();
        markChatSeenTimestamp(activeChannel);
      } else {
        updateChatBadge(unread.length);
      }

      if (!initialLoad && snapshot.docChanges) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            const newMsg = change.doc.data();
            if (newMsg && newMsg.userId !== myUid && newMsg.type !== "system") {
              if (!chatSoundMuted) {
                const msgBody = newMsg.text || (newMsg.imageUrl ? "Sent a photo" : (newMsg.pdfName ? `Sent ${newMsg.pdfName}` : "Sent a message"));
                const msgTag = "chat-msg-" + (change.doc.id || "");
                // Only dedupe Firestore chat messages by unique doc ID so rapid identical texts ("ok", "hi") always alert
                if (change.doc.id && markNotificationSeen(msgTag, 10000)) return;
                markNotificationSeen(`body:${msgBody.trim().toLowerCase()}`, 4000);
                playNotificationChime();
                if (!isChatViewActive) {
                  showInAppToast({
                    title: `${newMsg.userName || "Classmate"} (Class Chat)`,
                    message: msgBody,
                    type: "chat"
                  });
                }
                if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
                  sendSystemNotification(`${newMsg.userName || "Classmate"} (Class Chat)`, {
                    body: msgBody,
                    icon: "assets/icon-192.png",
                    badge: "assets/favicon-32x32-light.png",
                    tag: msgTag || ("chat-msg-" + Date.now()),
                    data: { url: "./index.html", targetView: "chat" }
                  }, () => {
                    window.focus();
                    const navChat = document.getElementById("nav-chat");
                    if (navChat) navChat.click();
                  });
                }
              }
            }
          }
        });
      }

      initialLoad = false;
    },
    (err) => {
      console.warn("Chat listener snapshot error:", err);
    }
  );
}

function showChatMediaTipOnce() {
  const tip = document.getElementById("chat-media-tip");
  if (!tip) return;
  try {
    if (localStorage.getItem("quill_q_chat_media_tip_seen") === "1") return;
  } catch (e) {
    return;
  }
  tip.classList.remove("view-hidden");
  const dismiss = () => {
    tip.classList.add("view-hidden");
    try { localStorage.setItem("quill_q_chat_media_tip_seen", "1"); } catch (e) {}
  };
  const okBtn = document.getElementById("btn-chat-media-tip-ok");
  if (okBtn && !okBtn.dataset.bound) {
    okBtn.dataset.bound = "1";
    okBtn.addEventListener("click", dismiss);
  }
  const btnImg = document.getElementById("btn-chat-image");
  const btnPdf = document.getElementById("btn-chat-pdf");
  if (btnImg) btnImg.addEventListener("click", dismiss, { once: true });
  if (btnPdf) btnPdf.addEventListener("click", dismiss, { once: true });
}

function syncChatNewFeatureSpotlight() {
  let seen = false;
  try {
    seen = localStorage.getItem("quill_q_chat_v2_seen") === "1";
  } catch (e) {}

  document.querySelectorAll('.card-nav-chat, [data-target-page="chat"], #nav-chat, [data-view="chat"]').forEach((el) => {
    if (!seen) {
      el.classList.add("has-chat-new-spotlight");
      if (!el.querySelector(".chat-new-feature-badge")) {
        const b = document.createElement("span");
        b.className = "chat-new-feature-badge";
        b.textContent = "NEW";
        el.appendChild(b);
      }
    } else {
      el.classList.remove("has-chat-new-spotlight");
      const old = el.querySelector(".chat-new-feature-badge");
      if (old) old.remove();
    }
  });
}

function dismissChatNewFeatureSpotlight() {
  try {
    localStorage.setItem("quill_q_chat_v2_seen", "1");
  } catch (e) {}
  syncChatNewFeatureSpotlight();
}

// Handler when user opens Chat view
function onChatViewOpened() {
  isChatViewActive = true;
  dismissChatNewFeatureSpotlight();
  if (!chatFullConnected) {
    connectFullChatStream();
  } else {
    markMessagesAsSeen();
    markChatSeenTimestamp(getActiveChatChannelId());
  }
  showChatMediaTipOnce();
  const container = document.getElementById("chat-messages-container");
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
  const input = document.getElementById("chat-text-input");
  if (input) {
    setTimeout(() => input.focus(), 80);
  }
}

// Send a new message to Firestore
async function sendChatMessage(text) {
  if (!text || !text.trim()) return;
  const cleanText = text.trim();
  const myUid = (currentProfile && currentProfile.uid) || (currentUser && currentUser.uid) || (auth && auth.currentUser && auth.currentUser.uid) || "";
  
  if (!myUid) {
    showInAppToast({
      title: "Cannot send message",
      message: "Please sign in to join the class chat.",
      type: "warning"
    });
    return;
  }

  const senderName = (currentProfile && (currentProfile.displayName || currentProfile.fullName)) || (currentUser && currentUser.displayName) || "Student";
  const userRole = (currentProfile && currentProfile.role) || "student";
  const userAvatar = (currentProfile && currentProfile.photoURL) || (currentUser && currentUser.photoURL) || "assets/avatar.jpg";

  const localMsgId = "local-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7);
  const nowMs = Date.now();

  const messageDoc = {
    text: cleanText,
    userId: myUid,
    userName: senderName,
    userRole: userRole,
    userAvatar: userAvatar,
    createdAt: new Date(nowMs),
    seenBy: {
      [myUid]: nowMs
    }
  };

  // 1. Optimistic Local Append: Show message immediately in the UI
  const optimisticMsg = {
    id: localMsgId,
    ...messageDoc
  };
  chatMessagesCache.push(optimisticMsg);
  const activeChannel = getActiveChatChannelId();
  try {
    localStorage.setItem("quill_q_chat_cache_" + activeChannel, JSON.stringify(chatMessagesCache.slice(-60)));
  } catch (e) {}
  renderChatMessages();

  // Clear text input immediately
  const input = document.getElementById("chat-text-input");
  if (input) {
    input.value = "";
    input.style.height = "auto";
  }

  // 2. Server Persistence: write to Firestore
  if (db) {
    try {
      const serverPayload = {
        ...messageDoc,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      const docRef = await db.collection("chats").doc(activeChannel).collection("messages").add(serverPayload);
      stopChatTyping();
      playChatSendPop();
      // Replace temporary local ID with server doc ID
      const idx = chatMessagesCache.findIndex((m) => m.id === localMsgId);
      if (idx !== -1) {
        chatMessagesCache[idx].id = docRef.id;
      }

      // Broadcast background push notification to all class devices
      if (typeof broadcastPushNotification === "function") {
        broadcastPushNotification({
          title: `💬 ${senderName} (Class Chat)`,
          body: cleanText,
          targetView: "chat",
          targetGroup: null,
          url: "./index.html",
          tag: "chat-msg-" + docRef.id
        });
      }
    } catch (err) {
      console.warn("Failed syncing chat message to server:", err);
      // Message is kept locally in cache so user does not lose their chat
    }
  }
}

// Real-Time Chat Listener
function bindServerChat(user) {
  if (chatMessagesUnsubscribe) {
    try { chatMessagesUnsubscribe(); } catch (e) {}
    chatMessagesUnsubscribe = null;
  }

  const profile = currentProfile;
  const isSuperAdmin = isSuperAdminUser(profile);
  const isTeacher = profile && profile.role === "teacher";
  const isApproved = profile && (profile.status === "approved" || isSuperAdmin);

  // If regular student, strictly lock chat group to assigned group
  if (!isSuperAdmin && !isTeacher) {
    currentChatGroup = getUserGroup(profile);
  }

  // Bind group switcher chips in class chat header
  const btnChatGrp1 = document.getElementById("btn-chat-grp1");
  const btnChatGrp2 = document.getElementById("btn-chat-grp2");
  if (btnChatGrp1 && !btnChatGrp1.dataset.bound) {
    btnChatGrp1.dataset.bound = "true";
    btnChatGrp1.addEventListener("click", () => switchChatGroup("grp1"));
  }
  if (btnChatGrp2 && !btnChatGrp2.dataset.bound) {
    btnChatGrp2.dataset.bound = "true";
    btnChatGrp2.addEventListener("click", () => switchChatGroup("grp2"));
  }
  updateChatGroupUIState();

  const activeChannel = getActiveChatChannelId();
  chatDeferredUser = user;
  chatDeferredProfile = profile;
  chatDeferredApproved = isApproved;
  chatFullConnected = false;

  if (chatDotUnsubscribe) {
    try { chatDotUnsubscribe(); } catch (e) {}
    chatDotUnsubscribe = null;
  }

  if (!user || !isApproved || !db) {
    updateChatBadge(0);
    return;
  }

  const myUid = (profile && profile.uid) || (user && user.uid) || "";

  // Performance: if user is already viewing Chat, connect fully; otherwise use ONLY the 1-read dot watcher!
  if (isChatViewActive) {
    connectFullChatStream();
  } else {
    startLightweightChatDotWatcher(activeChannel, myUid);
  }
  return;

  // Query only the couple latest messages (e.g. 15 messages) to save server reads and memory
  const query = db
    .collection("chats")
    .doc(activeChannel)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limitToLast(chatBatchLimit);

  let initialLoad = true;

  chatMessagesUnsubscribe = query.onSnapshot(
    (snapshot) => {
      const messages = [];
      snapshot.forEach((doc) => {
        messages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      if (snapshot.docs.length > 0) {
        // Store oldest document snapshot from the active stream for cursor pagination
        oldestChatDoc = snapshot.docs[0];
        // If we received a full initial batch equal to the limit, assume older messages exist
        if (initialLoad) {
          hasMoreOldMessages = snapshot.docs.length >= chatBatchLimit;
        }

        chatMessagesCache = messages;
        try {
          localStorage.setItem("quill_q_chat_cache_" + activeChannel, JSON.stringify(chatMessagesCache));
        } catch (e) {}
        renderChatMessages();
      } else {
        hasMoreOldMessages = false;
        chatMessagesCache = [];
        renderChatMessages();
      }

      // Check current page
      const mainEl = document.querySelector(".main");
      const currentPage = mainEl ? mainEl.getAttribute("data-current-page") : "home";
      isChatViewActive = currentPage === "chat";

      // Calculate unread count
      const unread = chatMessagesCache.filter((m) => {
        if (m.userId === myUid) return false;
        const seenBy = m.seenBy || {};
        return !seenBy[myUid];
      });

      if (isChatViewActive) {
        markMessagesAsSeen();
      } else {
        updateChatBadge(unread.length);
      }

      // Notify on brand new incoming messages (not initial batch)
      if (!initialLoad && snapshot.docChanges) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            const newMsg = change.doc.data();
            if (newMsg && newMsg.userId !== myUid && newMsg.type !== "system") {
              // Respect chat mute preference for ALL chat notifications (chime, toast, AND system/push notification)
              if (!chatSoundMuted) {
                playNotificationChime();

                // In-App Toast Alert if user is on any other view (Home, Schedule, Subjects, Homeworks)
                if (!isChatViewActive) {
                  showInAppToast({
                    title: `${newMsg.userName || "Classmate"} (Class Chat)`,
                    message: newMsg.text || "Sent a message",
                    type: "chat"
                  });
                }

                // System / Browser Notification (plays when backgrounded or active)
                if (typeof Notification !== "undefined" && Notification.permission === "granted") {
                  if (document.hidden || !isChatViewActive) {
                    sendSystemNotification(`${newMsg.userName || "Classmate"} (Class Chat)`, {
                      body: newMsg.text || "Sent a message",
                      icon: "assets/icon-192.png",
                      badge: "assets/favicon-32x32-light.png",
                      tag: "chat-msg-" + (change.doc.id || Date.now()),
                      data: {
                        url: "./index.html",
                        targetView: "chat"
                      }
                    }, () => {
                      window.focus();
                      const navChat = document.getElementById("nav-chat");
                      if (navChat) navChat.click();
                    });
                  }
                }
              }
            }
          }
        });
      }

      initialLoad = false;
    },
    (err) => {
      console.warn("Chat listener snapshot error:", err);
    }
  );
}

// Initialize Chat Form & Controls
function initChatManager() {
  const form = document.getElementById("chat-message-form");
  const textarea = document.getElementById("chat-text-input");
  const btnSound = document.getElementById("btn-chat-toggle-sound");
  const soundIcon = document.getElementById("chat-sound-icon");
  const soundText = document.getElementById("chat-sound-text");

  // Helper: sync mute preference to Cache API (for background Service Worker) & Firestore fcmTokens
  async function syncChatMutePreference(muted) {
    try {
      if (typeof caches !== "undefined") {
        const cache = await caches.open("quill-q-prefs");
        await cache.put(
          "/__quill_chat_mute__",
          new Response(muted ? "true" : "false", { headers: { "Content-Type": "text/plain" } })
        );
      }
    } catch (e) {}

    try {
      if (db && currentUser && currentUser.uid) {
        const tokensSnap = await db.collection("users").doc(currentUser.uid).collection("fcmTokens").get();
        const updates = [];
        tokensSnap.forEach((docSnap) => {
          updates.push(docSnap.ref.set({ chatMuted: Boolean(muted) }, { merge: true }));
        });
        if (updates.length > 0) await Promise.all(updates);
      }
    } catch (e) {}
  }

  function updateChatNotifNotice() {
    const notice = document.getElementById("chat-notif-off-notice");
    if (!notice) return;

    if (chatSoundMuted) {
      notice.classList.remove("view-hidden");
      notice.innerHTML = `
        <i class="fi fi-rr-bell-slash"></i>
        <span>Chat notifications are muted.</span>
        <button type="button" class="chat-notif-notice-btn" id="btn-chat-notice-unmute">Unmute</button>
      `;
      const btn = notice.querySelector("#btn-chat-notice-unmute");
      if (btn) {
        btn.addEventListener("click", () => {
          chatSoundMuted = false;
          try { localStorage.setItem("quill_q_chat_mute", "false"); } catch (e) {}
          applyChatMuteUI(false);
          syncChatMutePreference(false);
          updateChatNotifNotice();
        });
      }
      return;
    }

    if (typeof Notification !== "undefined" && Notification.permission !== "granted") {
      notice.classList.remove("view-hidden");
      if (Notification.permission === "denied") {
        notice.innerHTML = `
          <i class="fi fi-rr-bell-slash"></i>
          <span>Browser notifications are blocked in your settings.</span>
        `;
      } else {
        notice.innerHTML = `
          <i class="fi fi-rr-bell-ring"></i>
          <span>Notifications are off. You may miss new messages.</span>
          <button type="button" class="chat-notif-notice-btn" id="btn-chat-notice-enable">Enable</button>
        `;
        const btn = notice.querySelector("#btn-chat-notice-enable");
        if (btn) {
          btn.addEventListener("click", async () => {
            try {
              await Notification.requestPermission();
            } catch (e) {}
            updateChatNotifNotice();
          });
        }
      }
      return;
    }

    notice.classList.add("view-hidden");
    notice.innerHTML = "";
  }

  function applyChatMuteUI(muted) {
    if (soundIcon) soundIcon.className = muted ? "fi fi-rr-bell-slash" : "fi fi-rr-bell";
    if (soundText) soundText.textContent = muted ? "Unmute" : "Mute";
    if (btnSound) {
      btnSound.classList.toggle("is-muted", Boolean(muted));
      btnSound.title = muted ? "Chat notifications muted (click to unmute)" : "Mute chat notifications";
      btnSound.setAttribute("aria-pressed", String(Boolean(muted)));
    }
    updateChatNotifNotice();
  }

  // Load sound & notification mute preference
  try {
    chatSoundMuted = localStorage.getItem("quill_q_chat_mute") === "true";
    applyChatMuteUI(chatSoundMuted);
    syncChatMutePreference(chatSoundMuted);
  } catch (e) {}

  if (btnSound) {
    btnSound.addEventListener("click", () => {
      chatSoundMuted = !chatSoundMuted;
      try { localStorage.setItem("quill_q_chat_mute", String(chatSoundMuted)); } catch (e) {}
      applyChatMuteUI(chatSoundMuted);
      syncChatMutePreference(chatSoundMuted);
      if (typeof showInAppToast === "function") {
        showInAppToast({
          title: chatSoundMuted ? "Chat Muted" : "Chat Unmuted",
          message: chatSoundMuted
            ? "You won't receive chat notifications or sounds."
            : "Chat notifications and sounds are back on.",
          type: "chat"
        });
      }
    });
  }

  if (textarea) {
    // Auto resize height as user types & broadcast typing status
    textarea.addEventListener("input", () => {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 100) + "px";
      if (textarea.value && textarea.value.trim().length > 0) {
        notifyChatTyping();
      } else {
        stopChatTyping();
      }
    });
    textarea.addEventListener("blur", () => {
      stopChatTyping();
    });
    window.addEventListener("pagehide", stopChatTyping);

    // Paste images directly from clipboard (screenshots, copied images) into chat staging
    textarea.addEventListener("paste", (e) => {
      const cd = e.clipboardData || window.clipboardData;
      if (!cd) return;
      const pastedImages = [];
      if (cd.items && cd.items.length > 0) {
        for (let i = 0; i < cd.items.length; i++) {
          const item = cd.items[i];
          if (item.kind === "file" && item.type && item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) pastedImages.push(file);
          }
        }
      } else if (cd.files && cd.files.length > 0) {
        for (let i = 0; i < cd.files.length; i++) {
          const file = cd.files[i];
          if (file && file.type && file.type.startsWith("image/")) {
            pastedImages.push(file);
          }
        }
      }
      if (pastedImages.length > 0) {
        const hasText = cd.types && Array.from(cd.types).includes("text/plain") && cd.getData("text/plain").trim().length > 0;
        if (!hasText) e.preventDefault();
        stageChatImageFiles(pastedImages);
      }
    });

    // Enter to submit (Shift+Enter for newline) — sends staged images & PDFs with caption!
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const text = textarea.value;
        if (pendingChatImages.length > 0 || pendingChatPdfs.length > 0) {
          (async () => {
            let captionUsed = false;
            if (pendingChatImages.length > 0) {
              await flushPendingChatImages(text);
              captionUsed = true;
            }
            if (pendingChatPdfs.length > 0) {
              await flushPendingChatPdfs(captionUsed ? "" : text);
            }
          })();
        } else if (text && text.trim()) {
          sendChatMessage(text);
        }
      }
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = textarea ? textarea.value : "";
      if (pendingChatImages.length > 0 || pendingChatPdfs.length > 0) {
        (async () => {
          let captionUsed = false;
          if (pendingChatImages.length > 0) {
            await flushPendingChatImages(text);
            captionUsed = true;
          }
          if (pendingChatPdfs.length > 0) {
            await flushPendingChatPdfs(captionUsed ? "" : text);
          }
        })();
      } else if (text && text.trim()) {
        sendChatMessage(text);
      }
    });
  }

  // Compressed Image Sharing (max 10 per 24h)
  const btnImg = document.getElementById("btn-chat-image");
  const imgInput = document.getElementById("chat-image-input");
  updateChatImgButtonUI();
  if (btnImg && imgInput) {
    btnImg.addEventListener("click", () => {
      const rem = getChatImgCooldownMs();
      if (rem > 0) {
        showInAppToast({
          title: "Image Limit Reached",
          message: `Limit: ${CHAT_IMG_LIMIT} images every 24 hours. Try again in ${formatCooldownMMSS(rem)}.`,
          type: "chat"
        });
        return;
      }
      imgInput.value = "";
      imgInput.click();
    });
    imgInput.addEventListener("change", () => {
      if (imgInput.files && imgInput.files.length > 0) {
        stageChatImageFiles(imgInput.files);
      }
    });
  }

  // PDF Sharing (max 5 MB, 3 per 24h, auto-deleted after 24h)
  const btnPdf = document.getElementById("btn-chat-pdf");
  const pdfInput = document.getElementById("chat-pdf-input");
  if (btnPdf && pdfInput) {
    btnPdf.addEventListener("click", () => {
      pdfInput.value = "";
      pdfInput.click();
    });
    pdfInput.addEventListener("change", () => {
      const file = pdfInput.files && pdfInput.files[0];
      if (file) stageChatPdfFile(file);
    });
  }

  // Seen By Modal Close Handlers
  const seenModal = document.getElementById("chat-seen-modal");
  const seenCloseBtn = document.getElementById("chat-seen-modal-close");
  if (seenCloseBtn) {
    seenCloseBtn.addEventListener("click", closeSeenByModal);
  }
  if (seenModal) {
    seenModal.addEventListener("click", (e) => {
      if (e.target === seenModal) closeSeenByModal();
    });
  }
}

const yieldToMain = () => {
  if (typeof window !== "undefined" && window.scheduler && typeof window.scheduler.yield === "function") {
    return window.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
};

document.addEventListener("DOMContentLoaded", async () => {
  // Phase 1: Critical layout & primary render (immediate synchronous paint)
  initPageNavigation();
  initFirebaseAuthAndProfile();
  syncDefaultDay();
  updateTodayStatus();
  renderDetailedSchedule(currentSelectedDay);
  renderSchedule();
  renderDate();
  initNav();
  initMobileHomeHub();

  // Yield to main thread so UI renders immediately without blocking FCP / INP
  await yieldToMain();

  // Phase 2: Secondary managers & event listeners
  initHomeworksManager();
  initQuickNotesManager();
  initChatManager();
  syncChatNewFeatureSpotlight();
  initNotificationCenter();
  initSearch();
  initSubjectFilters();

  await yieldToMain();

  // Phase 3: Background services & worker registration
  unlockAudioOnMobile();
  registerServiceWorker();

  // Refresh dynamic status, schedule, and time every 30 seconds
  setInterval(() => {
    updateTodayStatus();
    renderSchedule();
    renderDate();
  }, 30000);
});


