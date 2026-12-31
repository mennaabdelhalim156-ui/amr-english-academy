// ===================================
// 1. الصفوف الدراسية
// ===================================

const grades = {
    "ابتدائي": [
        "الأول الابتدائي",
        "الثاني الابتدائي",
        "الثالث الابتدائي",
        "الرابع الابتدائي",
        "الخامس الابتدائي",
        "السادس الابتدائي"
    ],

    "إعدادي": [
        "الأول الإعدادي",
        "الثاني الإعدادي",
        "الثالث الإعدادي"
    ],

    "ثانوي": [
        "الأول الثانوي",
        "الثاني الثانوي",
        "الثالث الثانوي"
    ]
};

const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];


// ===================================
// 1b. أدوات أمان: التخزين والأزرار والشاشة
// ===================================

// لو المتصفح مانع التخزين (زي بعض تطبيقات الأندرويد)، بنشتغل في الذاكرة
// بدل ما البرنامج كله يقف.
const memoryStore = {};
let storageWorks = true;
let storageWarned = false;

function storageGet(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
    }
}

function storageSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        memoryStore[key] = value;
        storageWorks = false;
        warnNoStorage();
    }
}

function warnNoStorage() {
    if (storageWarned) return;
    storageWarned = true;
    showAppError("المتصفح مش بيحفظ البيانات على الجهاز، فبياناتك هتضيع لما تقفل التطبيق");
}

// ربط زرار بحدث من غير ما البرنامج كله يقف لو الزرار مش موجود
function on(id, event, handler) {
    const element = document.getElementById(id);
    if (!element) return null;
    element.addEventListener(event, handler);
    return element;
}

function listen(element, event, handler) {
    if (!element) return;
    element.addEventListener(event, handler);
}

function showAppError(message) {
    let bar = document.getElementById("appErrorBar");

    if (!bar) {
        bar = document.createElement("div");
        bar.id = "appErrorBar";
        bar.className = "app-error";
        document.body.appendChild(bar);
    }

    bar.textContent = "⚠️ " + message;
}

// التنقل جوه التطبيق بالكود مش باللينكات، عشان يشتغل على أي موبايل
function setActiveNav(id) {
    const items = document.querySelectorAll(".bottom-nav .nav-item");

    for (let i = 0; i < items.length; i++) {
        if (items[i].getAttribute("data-target") === id) {
            items[i].classList.add("active");
        } else {
            items[i].classList.remove("active");
        }
    }
}

function goTo(id) {
    const target = document.getElementById(id);

    if (!target) return;

    try {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
        target.scrollIntoView();
    }

    setActiveNav(id);
}

function wireNavigation() {
    const links = document.querySelectorAll("[data-target]");

    for (let i = 0; i < links.length; i++) {
        links[i].addEventListener("click", function (event) {
            event.preventDefault();
            goTo(this.getAttribute("data-target"));
        });
    }
}

window.addEventListener("error", function (event) {
    showAppError("حصل خطأ في التطبيق. اقفله وافتحه تاني، ولو كرر قول لمستر عمرو يحدّثه.");
});


// ===================================
// 2. تحميل البيانات من الموبايل
// ===================================

const GROUPS_KEY = "amrGroups";
const STUDENTS_KEY = "amrStudents";
const MONTH_KEY = "amrMonth";
const ATTENDANCE_KEY = "amrAttendance";

let groups = [];
let students = [];
let attendance = {};

let selectedMonth = storageGet(MONTH_KEY) || monthKey(new Date());

let attendanceDate = "";

let editGroupId = null;
let editStudentId = null;
let sheetGroupId = null;

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function monthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

function monthLabel(key) {
    const parts = (key || "").split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    if (!year || !month) return "هذا الشهر";

    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        month: "long",
        year: "numeric"
    }).format(new Date(year, month - 1, 1));
}

function monthShortLabel(key) {
    const parts = (key || "").split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    if (!year || !month) return "الشهر";

    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        month: "long"
    }).format(new Date(year, month - 1, 1));
}

function formatMoney(value) {
    const number = Number(value) || 0;
    return number.toLocaleString("en-US") + " جنيه";
}

function formatTime(value) {
    if (!value) return "بدون وقت";

    const parts = value.split(":");
    let hour = Number(parts[0]);
    const minute = parts[1] || "00";

    const suffix = hour < 12 ? "ص" : "م";
    hour = hour % 12;
    if (hour === 0) hour = 12;

    return hour + ":" + minute + " " + suffix;
}

function loadData() {
    try {
        groups = JSON.parse(storageGet(GROUPS_KEY) || "[]");
        students = JSON.parse(storageGet(STUDENTS_KEY) || "[]");
        attendance = JSON.parse(storageGet(ATTENDANCE_KEY) || "{}");
    } catch (error) {
        groups = [];
        students = [];
        attendance = {};
    }

    if (!attendance || typeof attendance !== "object" || Array.isArray(attendance)) {
        attendance = {};
    }

    Object.keys(attendance).forEach(function (date) {
        const day = attendance[date];

        if (!day || typeof day !== "object" || Array.isArray(day)) {
            delete attendance[date];
            return;
        }

        Object.keys(day).forEach(function (studentId) {
            if (day[studentId] !== "present" && day[studentId] !== "absent") {
                delete day[studentId];
            }
        });

        if (Object.keys(day).length === 0) delete attendance[date];
    });

    attendanceDate = todayKey();

    if (!Array.isArray(groups)) groups = [];
    if (!Array.isArray(students)) students = [];

    groups = groups.map(function (group) {
        return {
            id: group.id || uid(),
            name: group.name || "مجموعة",
            stage: group.stage || "",
            grade: group.grade || "",
            day: group.day || "",
            time: group.time || "",
            fee: Number(group.fee) || 0
        };
    });

    students = students.map(function (student) {
        const clean = {
            id: student.id || uid(),
            name: student.name || "",
            phone: student.phone || "",
            groupId: student.groupId || null,
            payments: (student.payments && typeof student.payments === "object")
                ? student.payments
                : {}
        };

        // الدفع القديم كان شهر واحد بس
        if (typeof student.paid === "boolean") {
            if (clean.payments[selectedMonth] === undefined) {
                clean.payments[selectedMonth] = student.paid;
            }
        }

        // المجموعات القديمة كانت أرقام ثابتة، بنحوّلها لمجموعات حقيقية
        if (!clean.groupId && typeof student.group === "string" && student.group.trim()) {
            let group = groups.find(function (item) {
                return item.name === student.group.trim();
            });

            if (!group) {
                group = {
                    id: uid(),
                    name: student.group.trim(),
                    stage: student.stage || "",
                    grade: student.grade || "",
                    day: "",
                    time: student.time || "",
                    fee: Number(student.fee) || 0
                };
                groups.push(group);
            }

            clean.groupId = group.id;
        }

        return clean;
    });

    saveGroups();
    saveStudents();
}

function saveGroups() {
    storageSet(GROUPS_KEY, JSON.stringify(groups));
}

function saveStudents() {
    storageSet(STUDENTS_KEY, JSON.stringify(students));
}

function saveAttendance() {
    storageSet(ATTENDANCE_KEY, JSON.stringify(attendance));
}

function groupById(id) {
    return groups.find(function (group) {
        return group.id === id;
    }) || null;
}

function groupStudents(id) {
    return students.filter(function (student) {
        return student.groupId === id;
    });
}

function unassignedStudents() {
    return students.filter(function (student) {
        return !student.groupId || !groupById(student.groupId);
    });
}

function studentFee(student) {
    const group = groupById(student.groupId);
    return group ? group.fee : 0;
}

function isPaid(student) {
    return student.payments[selectedMonth] === true;
}


// ===================================
// 2b. الحضور والغياب
// ===================================

function dateKey(date) {
    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");
}

function todayKey() {
    return dateKey(new Date());
}

function attendanceDay(date) {
    return attendance[date] || {};
}

function attendanceOf(date, studentId) {
    const day = attendance[date];
    return day && day[studentId] ? day[studentId] : "";
}

function setAttendance(date, studentId, state) {
    if (!attendance[date]) attendance[date] = {};

    if (attendance[date][studentId] === state) {
        delete attendance[date][studentId];
    } else {
        attendance[date][studentId] = state;
    }

    if (Object.keys(attendance[date]).length === 0) delete attendance[date];

    saveAttendance();
}


// ===================================
// 3. عناصر الصفحة
// ===================================

const studentForm = document.getElementById("studentForm");

const studentsList = document.getElementById("studentsList");

const searchInput = document.getElementById("searchStudent");

const filterStage = document.getElementById("filterStage");

const filterGrade = document.getElementById("filterGrade");

const filterGroup = document.getElementById("filterGroup");

const monthPicker = document.getElementById("monthPicker");

const groupForm = document.getElementById("groupForm");

const groupStageInput = document.getElementById("groupStage");

const groupGradeInput = document.getElementById("groupGrade");

const groupsList = document.getElementById("groupsList");

const addGroupBtn = document.getElementById("addGroupBtn");

const studentSheet = document.getElementById("studentSheet");

const studentGroupSelect = document.getElementById("studentGroup");

const studentGroupHint = document.getElementById("studentGroupHint");

const attendanceDateInput = document.getElementById("attendanceDate");

const attendanceList = document.getElementById("attendanceList");


// ===================================
// 4. المرحلة والصف
// ===================================

function fillGradeSelect(select, stage, selected) {
    select.innerHTML = "";

    const first = document.createElement("option");
    first.value = "";
    first.textContent = stage ? "اختر الصف الدراسي" : "اختر المرحلة أولاً";
    select.appendChild(first);

    select.disabled = !stage;

    if (stage && grades[stage]) {
        grades[stage].forEach(function (grade) {
            const option = document.createElement("option");
            option.value = grade;
            option.textContent = grade;
            if (grade === selected) option.selected = true;
            select.appendChild(option);
        });
    }
}

listen(groupStageInput, "change", function () {
    fillGradeSelect(groupGradeInput, this.value, "");
});

listen(filterStage, "change", function () {
    fillGradeSelect(filterGrade, this.value, "");
    renderStudents();
});


// ===================================
// 5. المجموعات: إضافة وتعديل وحذف
// ===================================

function openGroupForm(group) {
    editGroupId = group ? group.id : null;

    groupForm.hidden = false;

    document.getElementById("groupName").value = group ? group.name : "";

    groupStageInput.value = group ? group.stage : "";

    fillGradeSelect(groupGradeInput, group ? group.stage : "", group ? group.grade : "");

    document.getElementById("groupDay").value = group ? group.day : "";

    document.getElementById("groupTime").value = group ? group.time : "";

    document.getElementById("groupFee").value = group ? group.fee : "";

    groupForm.querySelector("button[type='submit']").textContent =
        group ? "حفظ التعديل" : "+ حفظ المجموعة";

    addGroupBtn.textContent = group ? "تعديل المجموعة" : "+ إضافة مجموعة";

    groupForm.scrollIntoView({ behavior: "smooth", block: "center" });

    document.getElementById("groupName").focus();
}

function closeGroupForm() {
    editGroupId = null;

    groupForm.hidden = true;

    groupForm.reset();

    fillGradeSelect(groupGradeInput, "", "");

    addGroupBtn.textContent = "+ إضافة مجموعة";
}

addGroupBtn.addEventListener("click", function () {
    if (groupForm.hidden) {
        openGroupForm(null);
    } else {
        closeGroupForm();
    }
});

on("cancelGroupBtn", "click", closeGroupForm);

listen(groupForm, "submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("groupName").value.trim();
    const stage = groupStageInput.value;
    const grade = groupGradeInput.value;
    const day = document.getElementById("groupDay").value;
    const time = document.getElementById("groupTime").value;
    const fee = Number(document.getElementById("groupFee").value);

    if (!name || !stage || !grade || !day || !time || !fee) {
        alert("من فضلك أكمل بيانات المجموعة");
        return;
    }

    if (editGroupId !== null) {
        const group = groupById(editGroupId);

        if (group) {
            group.name = name;
            group.stage = stage;
            group.grade = grade;
            group.day = day;
            group.time = time;
            group.fee = fee;
        }
    } else {
        groups.push({
            id: uid(),
            name: name,
            stage: stage,
            grade: grade,
            day: day,
            time: time,
            fee: fee
        });
    }

    saveGroups();

    closeGroupForm();

    renderAll();

    alert("تم حفظ المجموعة بنجاح");
});

function deleteGroup(id) {
    const group = groupById(id);

    if (!group) return;

    const count = groupStudents(id).length;

    const message = count
        ? "المجموعة فيها " + count + " طالب. لو مسحتها هيفضلوا بدون مجموعة. متأكد؟"
        : "هل أنت متأكد من حذف المجموعة؟";

    if (!confirm(message)) return;

    students.forEach(function (student) {
        if (student.groupId === id) student.groupId = null;
    });

    groups = groups.filter(function (item) {
        return item.id !== id;
    });

    saveGroups();
    saveStudents();

    renderAll();
}


// ===================================
// 6. عرض المجموعات
// ===================================

function sortedGroups() {
    return groups.slice().sort(function (a, b) {
        const dayA = days.indexOf(a.day);
        const dayB = days.indexOf(b.day);

        if (dayA !== dayB) return (dayA < 0 ? 99 : dayA) - (dayB < 0 ? 99 : dayB);

        return (a.time || "").localeCompare(b.time || "");
    });
}

function makeChip(text, kind) {
    const chip = document.createElement("span");
    chip.className = "chip" + (kind ? " " + kind : "");
    chip.textContent = text;
    return chip;
}

function renderGroups() {
    groupsList.innerHTML = "";

    document.getElementById("groupCount").textContent = groups.length + " مجموعة";

    const list = sortedGroups();

    if (list.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش مجموعات. دوس «+ إضافة مجموعة» وابدأ.";
        groupsList.appendChild(empty);
        return;
    }

    list.forEach(function (group) {
        const card = document.createElement("div");
        card.className = "group-card";

        const head = document.createElement("div");
        head.className = "group-head";

        const title = document.createElement("h3");
        title.textContent = group.name;

        const gradeTag = document.createElement("span");
        gradeTag.className = "tag";
        gradeTag.textContent = [group.stage, group.grade].filter(Boolean).join(" - ");

        head.append(title, gradeTag);

        const meta = document.createElement("p");
        meta.className = "group-meta";
        meta.textContent = "📅 " + (group.day || "بدون يوم") + " · " + formatTime(group.time) +
            " · الاشتراك: " + formatMoney(group.fee);

        const members = groupStudents(group.id);
        const paid = members.filter(isPaid).length;

        const stats = document.createElement("div");
        stats.className = "group-stats";
        stats.append(
            makeChip("👥 " + members.length + " طالب"),
            makeChip("✅ دفعوا " + paid, "green"),
            makeChip("⏳ " + (members.length - paid), members.length - paid ? "red" : "")
        );

        const actions = document.createElement("div");
        actions.className = "group-actions";

        const editBtn = document.createElement("button");
        editBtn.className = "edit-btn";
        editBtn.textContent = "تعديل";
        editBtn.onclick = function () {
            openGroupForm(group);
        };

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "حذف";
        deleteBtn.onclick = function () {
            deleteGroup(group.id);
        };

        actions.append(editBtn, deleteBtn);

        card.append(head, meta, stats, actions);

        groupsList.appendChild(card);
    });
}

// ===================================
// 9. بيانات الطالب
// ===================================

function fillStudentGroupSelect(selectedId) {
    studentGroupSelect.innerHTML = "";

    const none = document.createElement("option");
    none.value = "";
    none.textContent = "بدون مجموعة";
    studentGroupSelect.appendChild(none);

    groups.forEach(function (group) {
        const option = document.createElement("option");
        option.value = group.id;
        option.textContent = group.name + " (" + group.day + " · " + formatTime(group.time) + ")";
        studentGroupSelect.appendChild(option);
    });

    studentGroupSelect.value = selectedId || "";
}

function updateGroupHint() {
    const group = groupById(studentGroupSelect.value);

    studentGroupHint.textContent = group
        ? "الاشتراك بيتحدد من المجموعة: " + formatMoney(group.fee)
        : "اختار مجموعة عشان الاشتراك يتحسب لوحده.";
}

listen(studentGroupSelect, "change", updateGroupHint);

function openStudentSheet(id, presetGroupId) {
    const student = id ? students.find(function (item) {
        return item.id === id;
    }) : null;

    editStudentId = student ? student.id : null;

    document.getElementById("studentSheetTitle").textContent =
        student ? "تعديل بيانات الطالب" : "إضافة طالب";

    document.getElementById("studentName").value = student ? student.name : "";

    document.getElementById("studentPhone").value = student ? student.phone : "";

    fillStudentGroupSelect(student ? student.groupId : (presetGroupId || ""));

    updateGroupHint();

    studentSheet.hidden = false;

    document.getElementById("studentName").focus();
}

function closeStudentSheet() {
    studentSheet.hidden = true;
    editStudentId = null;
    studentForm.reset();
}

on("studentSheetClose", "click", closeStudentSheet);

listen(studentSheet, "click", function (event) {
    if (event.target === studentSheet) closeStudentSheet();
});

listen(studentForm, "submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("studentName").value.trim();
    const phone = document.getElementById("studentPhone").value.trim();
    const groupId = studentGroupSelect.value || null;

    if (!name) {
        alert("من فضلك اكتب اسم الطالب");
        return;
    }

    if (editStudentId !== null) {
        const student = students.find(function (item) {
            return item.id === editStudentId;
        });

        if (student) {
            student.name = name;
            student.phone = phone;
            student.groupId = groupId;
        }
    } else {
        students.push({
            id: uid(),
            name: name,
            phone: phone,
            groupId: groupId,
            payments: {}
        });
    }

    saveStudents();

    closeStudentSheet();

    renderAll();

    alert("تم حفظ بيانات الطالب بنجاح");
});

function deleteStudent(id) {
    const student = students.find(function (item) {
        return item.id === id;
    });

    if (!student) return;

    if (!confirm("هل أنت متأكد من حذف " + student.name + "؟")) return;

    students = students.filter(function (item) {
        return item.id !== id;
    });

    Object.keys(attendance).forEach(function (date) {
        if (attendance[date][id]) delete attendance[date][id];
        if (Object.keys(attendance[date]).length === 0) delete attendance[date];
    });

    saveStudents();
    saveAttendance();

    renderAll();
}

function togglePayment(id) {
    const student = students.find(function (item) {
        return item.id === id;
    });

    if (!student) return;

    const scroll = window.scrollY;

    student.payments[selectedMonth] = !isPaid(student);

    saveStudents();

    renderAll();

    window.scrollTo(0, scroll);
}


// ===================================
// 10. عرض الطلاب والبحث
// ===================================

function studentRow(student, group) {
    const row = document.createElement("div");
    row.className = "register-row";

    const who = document.createElement("div");
    who.className = "who";

    const name = document.createElement("h4");
    name.textContent = student.name;

    const phone = document.createElement("small");
    phone.textContent = student.phone || "بدون رقم";

    const gradeLine = document.createElement("small");
    gradeLine.textContent = group
        ? "الصف: " + (group.grade || group.stage || "غير محدد")
        : "الصف: غير محدد";

    who.append(name, phone, gradeLine);

    const actions = document.createElement("div");
    actions.className = "row-actions";

    if (group) {
        const payBtn = document.createElement("button");
        payBtn.className = isPaid(student) ? "paid" : "unpaid";
        payBtn.textContent = isPaid(student) ? "مدفوع" : "لم يدفع";
        payBtn.onclick = function () {
            togglePayment(student.id);
        };
        actions.appendChild(payBtn);
    }

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "تعديل";
    editBtn.onclick = function () {
        openStudentSheet(student.id, group ? group.id : "");
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "حذف";
    deleteBtn.onclick = function () {
        deleteStudent(student.id);
    };

    actions.append(editBtn, deleteBtn);

    row.append(who, actions);

    return row;
}

function groupBlock(group, members) {
    const block = document.createElement("div");
    block.className = "group-card";

    const head = document.createElement("div");
    head.className = "group-head";

    const title = document.createElement("h3");
    title.textContent = group.name;

    const gradeTag = document.createElement("span");
    gradeTag.className = "tag";
    gradeTag.textContent = [group.stage, group.grade].filter(Boolean).join(" - ");

    head.append(title, gradeTag);

    const meta = document.createElement("p");
    meta.className = "group-meta";
    meta.textContent = "📅 " + (group.day || "بدون يوم") + " · " + formatTime(group.time);

    const paid = members.filter(isPaid).length;

    const stats = document.createElement("div");
    stats.className = "group-stats";
    stats.append(
        makeChip("👥 " + members.length + " طالب"),
        makeChip("✅ دفعوا " + paid + " في " + monthShortLabel(selectedMonth), "green"),
        makeChip("⏳ " + (members.length - paid), members.length - paid ? "red" : "")
    );

    block.append(head, meta, stats);

    if (members.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش طلاب في المجموعة دي.";
        block.appendChild(empty);
        return block;
    }

    members.forEach(function (student) {
        block.appendChild(studentRow(student, group));
    });

    return block;
}

function unassignedBlock(members) {
    const block = document.createElement("div");
    block.className = "group-card";

    const head = document.createElement("div");
    head.className = "group-head";

    const title = document.createElement("h3");
    title.textContent = "طلاب بدون مجموعة";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = members.length + " طالب";

    head.append(title, tag);

    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = "دول لسه مش في أي مجموعة. اختار لهم مجموعة عشان يبقوا في الحساب.";

    block.append(head, hint);

    members.forEach(function (student) {
        const row = document.createElement("div");
        row.className = "register-row";

        const who = document.createElement("div");
        who.className = "who";

        const name = document.createElement("h4");
        name.textContent = student.name;

        const phone = document.createElement("small");
        phone.textContent = student.phone || "بدون رقم";

        const gradeLine = document.createElement("small");
        gradeLine.textContent = "الصف: غير محدد";

        who.append(name, phone, gradeLine);

        const actions = document.createElement("div");
        actions.className = "row-actions";

        const picker = document.createElement("select");
        picker.className = "assign-select";

        const first = document.createElement("option");
        first.value = "";
        first.textContent = "اختار مجموعة";
        picker.appendChild(first);

        groups.forEach(function (group) {
            const option = document.createElement("option");
            option.value = group.id;
            option.textContent = group.name;
            picker.appendChild(option);
        });

        picker.onchange = function () {
            assignGroup(student.id, this.value);
        };

        const editBtn = document.createElement("button");
        editBtn.className = "edit-btn";
        editBtn.textContent = "تعديل";
        editBtn.onclick = function () {
            openStudentSheet(student.id, "");
        };

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "حذف";
        deleteBtn.onclick = function () {
            deleteStudent(student.id);
        };

        actions.append(picker, editBtn, deleteBtn);

        row.append(who, actions);

        block.appendChild(row);
    });

    return block;
}

function renderStudents() {
    studentsList.innerHTML = "";

    const search = searchInput.value.trim().toLowerCase();
    const stage = filterStage.value;
    const grade = filterGrade.value;
    const groupFilter = filterGroup.value;
    const filtering = Boolean(search || stage || grade || groupFilter);

    function matches(student) {
        const name = (student.name || "").toLowerCase();
        const phone = (student.phone || "").toLowerCase();
        const group = groupById(student.groupId);

        return (
            (!search || name.includes(search) || phone.includes(search)) &&
            (!stage || (group && group.stage === stage)) &&
            (!grade || (group && group.grade === grade)) &&
            (!groupFilter ||
                (groupFilter === "__none__" ? !group : student.groupId === groupFilter))
        );
    }

    const filtered = students.filter(matches);

    document.getElementById("studentCount").textContent = filtered.length + " طالب";

    if (students.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش طلاب. دوس «+ إضافة طالب» وابدأ.";
        studentsList.appendChild(empty);
        return;
    }

    let shown = 0;

    sortedGroups().forEach(function (group) {
        const members = filtered.filter(function (student) {
            return student.groupId === group.id;
        });

        if (filtering && members.length === 0) return;

        shown += members.length;

        studentsList.appendChild(groupBlock(group, members));
    });

    const unassigned = filtered.filter(function (student) {
        return !groupById(student.groupId);
    });

    if (unassigned.length > 0) {
        shown += unassigned.length;
        studentsList.appendChild(unassignedBlock(unassigned));
    }

    if (filtering && shown === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لا يوجد طلاب في هذا التصنيف";
        studentsList.appendChild(empty);
    }
}

on("addStudentBtn", "click", function () {
    openStudentSheet(null, "");
});

listen(searchInput, "input", renderStudents);

listen(filterGrade, "change", renderStudents);

listen(filterGroup, "change", renderStudents);


// ===================================
// 11. الإحصائيات والاشتراكات
// ===================================

function renderStats() {
    const paid = students.filter(isPaid).length;
    const income = students.reduce(function (sum, student) {
        return isPaid(student) ? sum + studentFee(student) : sum;
    }, 0);

    document.getElementById("totalStudents").textContent = students.length;

    document.getElementById("paidStudents").textContent = paid;

    document.getElementById("unpaidStudents").textContent = students.length - paid;

    document.getElementById("monthIncome").textContent = formatMoney(income);
}

function renderPayments() {
    document.getElementById("paymentsMonth").textContent = monthLabel(selectedMonth);

    let expected = 0;
    let collected = 0;

    students.forEach(function (student) {
        const fee = studentFee(student);
        expected += fee;
        if (isPaid(student)) collected += fee;
    });

    document.getElementById("expectedTotal").textContent = formatMoney(expected);

    document.getElementById("collectedTotal").textContent = formatMoney(collected);

    document.getElementById("remainingTotal").textContent = formatMoney(expected - collected);

    const unpaidList = document.getElementById("unpaidList");
    unpaidList.innerHTML = "";

    const due = students.filter(function (student) {
        return !isPaid(student);
    });

    if (students.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش طلاب في الحساب.";
        unpaidList.appendChild(empty);
        return;
    }

    if (due.length === 0) {
        const done = document.createElement("p");
        done.className = "empty";
        done.textContent = "كل الطلاب دفعوا " + monthLabel(selectedMonth) + " 🎉";
        unpaidList.appendChild(done);
        return;
    }

    const title = document.createElement("p");
    title.className = "hint";
    title.textContent = "لم يدفعوا " + monthLabel(selectedMonth) + ":";
    unpaidList.appendChild(title);

    due.forEach(function (student) {
        const group = groupById(student.groupId);

        const row = document.createElement("div");
        row.className = "register-row";

        const who = document.createElement("div");
        who.className = "who";

        const name = document.createElement("h4");
        name.textContent = student.name;

        const info = document.createElement("small");
        info.textContent = group
            ? group.name + " · " + formatMoney(group.fee)
            : "بدون مجموعة";

        who.append(name, info);

        const actions = document.createElement("div");
        actions.className = "row-actions";

        const payBtn = document.createElement("button");
        payBtn.className = "paid";
        payBtn.textContent = "تم الدفع";
        payBtn.onclick = function () {
            togglePayment(student.id);
        };

        actions.appendChild(payBtn);

        row.append(who, actions);

        unpaidList.appendChild(row);
    });
}


// ===================================
// 12. الشهر
// ===================================

listen(monthPicker, "change", function () {
    if (!this.value) return;

    selectedMonth = this.value;

    storageSet(MONTH_KEY, selectedMonth);

    renderAll();
});


// ===================================
// 13. النسخة الاحتياطية
// ===================================

function exportBackup() {
    const data = {
        app: "Amr English Academy",
        version: 3,
        exportedAt: new Date().toISOString(),
        groups: groups,
        students: students,
        attendance: attendance
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);

    const today = new Date();
    const stamp = today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    const link = document.createElement("a");
    link.href = url;
    link.download = "amr-academy-" + stamp + ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1500);
}

on("exportBtn", "click", exportBackup);

on("importBtn", "click", function () {
    document.getElementById("importFile").click();
});

on("importFile", "change", function () {
    const file = this.files && this.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {
        let data = null;

        try {
            data = JSON.parse(reader.result);
        } catch (error) {
            alert("الملف مش صالح. اختار ملف النسخة الاحتياطية.");
            return;
        }

        if (!data || !Array.isArray(data.students) || !Array.isArray(data.groups)) {
            alert("الملف مش نسخة احتياطية من البرنامج.");
            return;
        }

        if (!confirm("هيتم استبدال البيانات الحالية بـ " + data.students.length +
            " طالب و " + data.groups.length + " مجموعة. متأكد؟")) {
            return;
        }

        groups = data.groups;

        students = data.students;

        attendance = (data.attendance && typeof data.attendance === "object" &&
            !Array.isArray(data.attendance)) ? data.attendance : {};

        saveGroups();

        saveStudents();

        saveAttendance();

        loadData();

        renderAll();

        alert("تم استعادة النسخة الاحتياطية");
    };

    reader.readAsText(file);

    this.value = "";
});


// ===================================
// 13b. شاشة الحضور والغياب
// ===================================

function attendanceMark(studentId, state, active) {
    const btn = document.createElement("button");

    btn.type = "button";
    btn.className = "att-mark " + (state === "present" ? "check" : "cross") + (active ? " on" : "");
    btn.textContent = state === "present" ? "✓" : "✗";
    btn.setAttribute("aria-label", state === "present" ? "حاضر" : "غائب");

    btn.onclick = function () {
        setAttendance(attendanceDate, studentId, state);
        renderAttendance();
    };

    return btn;
}

function attendanceRow(student) {
    const state = attendanceOf(attendanceDate, student.id);

    const row = document.createElement("div");
    row.className = "register-row";

    const who = document.createElement("div");
    who.className = "who";

    const name = document.createElement("h4");
    name.textContent = student.name;

    who.appendChild(name);

    const actions = document.createElement("div");
    actions.className = "row-actions att-actions";

    actions.append(
        attendanceMark(student.id, "present", state === "present"),
        attendanceMark(student.id, "absent", state === "absent")
    );

    row.append(who, actions);

    return row;
}

function attendanceBlock(group, members) {
    const block = document.createElement("div");
    block.className = "group-card";

    const head = document.createElement("div");
    head.className = "group-head";

    const title = document.createElement("h3");
    title.textContent = group ? group.name : "طلاب بدون مجموعة";

    head.appendChild(title);

    block.appendChild(head);

    if (group) {
        const meta = document.createElement("p");
        meta.className = "group-meta";
        meta.textContent = "📅 " + (group.day || "بدون يوم") + " · " + formatTime(group.time);
        block.appendChild(meta);
    }

    members.forEach(function (student) {
        block.appendChild(attendanceRow(student));
    });

    return block;
}

function renderAttendance() {
    if (!attendanceDateInput || !attendanceList) return;

    attendanceDateInput.value = attendanceDate;

    attendanceList.innerHTML = "";

    if (students.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش طلاب. ضيف الطلاب الأول عشان تسجل حضورهم.";
        attendanceList.appendChild(empty);
        return;
    }

    let shown = 0;

    sortedGroups().forEach(function (group) {
        const members = groupStudents(group.id);

        if (members.length === 0) return;

        shown += members.length;

        attendanceList.appendChild(attendanceBlock(group, members));
    });

    const unassigned = unassignedStudents();

    if (unassigned.length > 0) {
        shown += unassigned.length;
        attendanceList.appendChild(attendanceBlock(null, unassigned));
    }

    if (shown === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "لسه مفيش طلاب. ضيف الطلاب الأول عشان تسجل حضورهم.";
        attendanceList.appendChild(empty);
    }
}

listen(attendanceDateInput, "change", function () {
    if (!this.value) {
        this.value = attendanceDate;
        return;
    }

    attendanceDate = this.value;

    renderAttendance();
});

on("attTodayBtn", "click", function () {
    attendanceDate = todayKey();
    renderAttendance();
});


// ===================================
// 14. تحديث الشاشة
// ===================================

function renderGroupFilter() {
    const current = filterGroup.value;

    filterGroup.innerHTML = "";

    const all = document.createElement("option");
    all.value = "";
    all.textContent = "كل المجموعات";
    filterGroup.appendChild(all);

    sortedGroups().forEach(function (group) {
        const option = document.createElement("option");
        option.value = group.id;
        option.textContent = group.name;
        filterGroup.appendChild(option);
    });

    const none = document.createElement("option");
    none.value = "__none__";
    none.textContent = "بدون مجموعة";
    filterGroup.appendChild(none);

    filterGroup.value = current;
}

function renderAll() {
    monthPicker.value = selectedMonth;

    renderGroupFilter();

    renderGroups();

    renderStudents();

    renderAttendance();

    renderStats();

    renderPayments();
}


// ===================================
// 15. تشغيل التطبيق
// ===================================

wireNavigation();

try {
    loadData();
    renderAll();
} catch (error) {
    showAppError("البيانات المحفوظة فيها مشكلة، فالتطبيق فتح من غيرها.");
}

if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
    });
}
