// @ts-nocheck
(function () {
    "use strict";

    var dataEl = document.getElementById("reminderData");
    var items = [];

    try {
        items = dataEl ? JSON.parse(dataEl.textContent) : [];
    } catch (e) {
        items = [];
    }

    items.forEach(function (r) {
        r.time = new Date(r.at).getTime();
    });

    function byId(id) {
        for (var i = 0; i < items.length; i++) {
            if (items[i].id === id) { return items[i]; }
        }
        return null;
    }

    function pad(n) { return n < 10 ? "0" + n : "" + n; }

    function dateKey(d) {
        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }

    // ---------- time helpers ----------
    function statusOf(time, now) {
        var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();

        if (time < start) { return "past"; }
        if (time >= end) { return "upcoming"; }
        return "present";
    }

    // Past = already over, Present = any time today, Upcoming = still to come (later today included).
    function statusesOf(time, now) {
        var list = [];
        var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();

        if (time < now.getTime()) { list.push("past"); }
        if (time >= start && time < end) { list.push("present"); }
        if (time > now.getTime()) { list.push("upcoming"); }

        return list;
    }

    function span(ms) {
        var minutes = Math.floor(ms / 60000);
        var days = Math.floor(minutes / 1440);
        var hours = Math.floor((minutes % 1440) / 60);
        var mins = minutes % 60;
        var parts = [];

        if (days > 0) { parts.push(days + "d"); }
        if (days > 0 || hours > 0) { parts.push(hours + "h"); }
        if (days === 0) { parts.push(mins + "m"); }

        return minutes < 1 ? "less than a minute" : parts.join(" ");
    }

    function countdown(time, now) {
        var diff = time - now.getTime();

        if (diff > 0) {
            return {
                cls: diff < 3 * 3600000 ? "soon" : "future",
                text: "Starts in " + span(diff)
            };
        }

        if (statusOf(time, now) === "past") {
            return { cls: "past", text: "Passed " + span(-diff) + " ago" };
        }

        return { cls: "now", text: "Started " + span(-diff) + " ago" };
    }

    function fmt(time) {
        return new Date(time).toLocaleString(undefined, {
            weekday: "short", day: "numeric", month: "short", year: "numeric",
            hour: "2-digit", minute: "2-digit"
        });
    }

    function fmtTime(time) {
        return new Date(time).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined) { node.textContent = text; }
        return node;
    }

    // ---------- middle layout: cards ----------
    var grid = document.getElementById("contentCards");
    var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll(".rem-card")) : [];
    var searchBox = document.getElementById("homeSearch");
    var emptyBox = document.getElementById("searchEmpty");
    var statusChips = document.querySelectorAll("#remStatus .rem-chip");
    var groupChips = document.querySelectorAll("#groupChips .group-chip");
    var activeStatus = "";
    var activeGroup = "";
    var findDate = "";
    var lastSelKey = "";
    var findInput = document.getElementById("remFind");
    var findClear = document.getElementById("remFindClear");

    function refreshCards() {
        var now = new Date();

        cards.forEach(function (card) {
            var item = byId(parseInt(card.getAttribute("data-id"), 10));

            if (!item) { return; }

            var when = card.querySelector(".rem-when");
            var count = card.querySelector(".rem-count");
            var c = countdown(item.time, now);

            if (when) { when.textContent = fmt(item.time); }

            if (count) {
                count.textContent = c.text;
                count.className = "rem-count " + c.cls;
            }

            card.setAttribute("data-status", statusesOf(item.time, now).join(" "));
        });
    }

    function applyFilters() {
        var query = searchBox ? searchBox.value.trim().toLowerCase() : "";
        var visible = 0;

        cards.forEach(function (card) {
            var okText = card.textContent.toLowerCase().indexOf(query) !== -1;
            var okGroup = !activeGroup || (card.getAttribute("data-group") || "") === activeGroup;
            var okStatus = !activeStatus || (" " + (card.getAttribute("data-status") || "") + " ").indexOf(" " + activeStatus + " ") !== -1;
            var item = byId(parseInt(card.getAttribute("data-id"), 10));
            var okDate = !findDate || (item && dateKey(new Date(item.time)) === findDate);
            var show = okText && okGroup && okStatus && okDate;

            card.style.display = show ? "" : "none";

            if (show) { visible++; }
        });

        if (emptyBox) {
            emptyBox.classList.toggle("d-none", visible > 0 || cards.length === 0);
        }
    }

    if (grid) {
        refreshCards();
        applyFilters();

        statusChips.forEach(function (chip) {
            chip.addEventListener("click", function () {
                activeStatus = chip.getAttribute("data-status") || "";
                statusChips.forEach(function (o) { o.classList.toggle("active", o === chip); });
                applyFilters();
            });
        });

        groupChips.forEach(function (chip) {
            chip.addEventListener("click", function () {
                activeGroup = chip.getAttribute("data-group") || "";
                groupChips.forEach(function (o) { o.classList.toggle("active", o === chip); });
                applyFilters();
            });
        });

        if (searchBox) { searchBox.addEventListener("input", applyFilters); }

        grid.addEventListener("click", function (event) {
            if (event.target.closest("[data-rem-action], [data-home-pdf]")) { return; }

            var card = event.target.closest(".content-card");

            if (card) { card.classList.toggle("expanded"); }
        });

        document.querySelectorAll(".cc-media img").forEach(function (img) {
            function hide() { img.style.display = "none"; }
            img.addEventListener("error", hide);
            if (img.complete && img.naturalWidth === 0) { hide(); }
        });
    }

    // ---------- calendar (dots on event days; a chosen date filters the cards) ----------
    var lastDetail = null;

    function setFindDate(key) {
        findDate = key;

        if (findInput) { findInput.value = key; }

        if (grid) { applyFilters(); }
    }

    function renderCalendar(detail) {
        if (!detail) { return; }

        lastDetail = detail;

        var daysWith = {};

        items.forEach(function (r) {
            var d = new Date(r.time);

            if (d.getFullYear() === detail.year && d.getMonth() === detail.month) {
                daysWith[d.getDate()] = (daysWith[d.getDate()] || 0) + 1;
            }
        });

        document.querySelectorAll("#calGrid .day").forEach(function (cell) {
            var day = parseInt(cell.getAttribute("data-day"), 10);

            if (daysWith[day]) {
                cell.classList.add("has-event");
                cell.title = daysWith[day] + " event(s)";
            }
        });

        var key = detail.selected ? dateKey(detail.selected) : "";

        if (key !== lastSelKey) {
            lastSelKey = key;
            setFindDate(key);
        }
    }

    document.addEventListener("home-calendar-render", function (e) {
        renderCalendar(e.detail);
    });

    if (findInput) {
        findInput.addEventListener("change", function () {
            lastSelKey = "";
            setFindDate(findInput.value || "");
        });
    }

    if (findClear) {
        findClear.addEventListener("click", function () {
            lastSelKey = "";
            setFindDate("");
        });
    }

    // The calendar script may already have drawn the first month.
    var firstGrid = document.getElementById("calGrid");
    if (firstGrid && firstGrid.children.length > 0 && !lastDetail) {
        var nowDate = new Date();
        renderCalendar({ year: nowDate.getFullYear(), month: nowDate.getMonth(), selected: null });
    }

    // ---------- admin: add / edit / delete ----------
    var modalEl = document.getElementById("remModal");

    if (modalEl) {
        var form = document.getElementById("remForm");
        var errorBox = document.getElementById("remError");
        var catModalEl = document.getElementById("remCatModal");
        var catForm = document.getElementById("remCatForm");
        var catError = document.getElementById("remCatError");
        var delModalEl = document.getElementById("remDelModal");
        var delError = document.getElementById("remDelError");
        var delId = 0;

        function modal(node) { return bootstrap.Modal.getOrCreateInstance(node); }

        function token(scope) {
            var input = scope.querySelector("input[name='__RequestVerificationToken']");
            return input ? input.value : "";
        }

        function showError(box, text) {
            box.textContent = text;
            box.classList.remove("d-none");
        }

        function toLocalInput(time) {
            var d = new Date(time);
            return dateKey(d) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
        }

        function post(url, data, scope) {
            var body = new URLSearchParams();

            Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
            body.append("__RequestVerificationToken", token(scope));

            return fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                credentials: "same-origin",
                body: body.toString()
            }).then(function (r) { return r.json(); });
        }

        function openForm(item, date) {
            errorBox.classList.add("d-none");
            document.getElementById("remModalTitle").textContent = item ? "Edit reminder" : "Add reminder";
            document.getElementById("remId").value = item ? item.id : "0";
            document.getElementById("remTitle").value = item ? item.title : "";
            document.getElementById("remDetails").value = item ? item.details : "";
            document.getElementById("remImage").value = item ? item.image : "";
            document.getElementById("remCategory").value = item ? item.category : "";
            document.getElementById("remAt").value = item
                ? toLocalInput(item.time)
                : (date ? date + "T09:00" : "");
            modal(modalEl).show();
        }

        document.addEventListener("click", function (event) {
            var btn = event.target.closest("[data-rem-action]");

            if (!btn) { return; }

            event.stopPropagation();

            var action = btn.getAttribute("data-rem-action");
            var item = byId(parseInt(btn.getAttribute("data-id"), 10));

            if (action === "add") {
                openForm(null, btn.getAttribute("data-date") || findDate);
            } else if (action === "edit" && item) {
                openForm(item, null);
            } else if (action === "delete" && item) {
                delId = item.id;
                delError.classList.add("d-none");
                document.getElementById("remDelTitle").textContent = item.title;
                modal(delModalEl).show();
            } else if (action === "add-category") {
                catError.classList.add("d-none");
                document.getElementById("remCatName").value = "";
                modal(catModalEl).show();
            }
        }, true);

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            var title = document.getElementById("remTitle").value.trim();
            var at = document.getElementById("remAt").value;

            if (!title) { showError(errorBox, "Title is required."); return; }
            if (!at) { showError(errorBox, "Choose the event date and time."); return; }

            var when = new Date(at);

            if (isNaN(when.getTime())) { showError(errorBox, "Choose a valid date and time."); return; }

            post(modalEl.getAttribute("data-save-url"), {
                id: document.getElementById("remId").value,
                title: title,
                details: document.getElementById("remDetails").value,
                imageUrl: document.getElementById("remImage").value,
                category: document.getElementById("remCategory").value,
                eventAtUtc: when.toISOString()
            }, form).then(function (res) {
                if (res.ok) { window.location.reload(); }
                else { showError(errorBox, res.message || "Could not save."); }
            }).catch(function () {
                showError(errorBox, "Could not save. Please try again.");
            });
        });

        catForm.addEventListener("submit", function (event) {
            event.preventDefault();

            var name = document.getElementById("remCatName").value.trim();

            if (!name) { showError(catError, "Category name is required."); return; }

            post(modalEl.getAttribute("data-category-url"), { name: name }, catForm).then(function (res) {
                if (res.ok) { window.location.reload(); }
                else { showError(catError, res.message || "Could not add."); }
            }).catch(function () {
                showError(catError, "Could not add. Please try again.");
            });
        });

        document.getElementById("remDelConfirm").addEventListener("click", function () {
            post(modalEl.getAttribute("data-delete-url"), { id: delId }, delModalEl).then(function (res) {
                if (res.ok) { window.location.reload(); }
                else { showError(delError, res.message || "Could not delete."); }
            }).catch(function () {
                showError(delError, "Could not delete. Please try again.");
            });
        });
    }

    // ---------- keep the countdowns alive ----------
    setInterval(function () {
        refreshCards();
        if (grid) { applyFilters(); }
        if (lastDetail) { renderCalendar(lastDetail); }
    }, 15000);
})();