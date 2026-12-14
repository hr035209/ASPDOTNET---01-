// @ts-nocheck
(function () {
    "use strict";

    var bar = document.getElementById("bulkBar");
    var grid = document.getElementById("contentCards");
    var toggle = document.querySelector("[data-select-toggle]");
    var modalEl = document.getElementById("bulkDelModal");

    if (!bar || !grid || !toggle || !modalEl) {
        return;
    }

    var countEl = document.getElementById("bulkCount");
    var allBtn = document.getElementById("bulkAll");
    var cancelBtn = document.getElementById("bulkCancel");
    var deleteBtn = document.getElementById("bulkDelete");
    var confirmBtn = document.getElementById("bulkDelConfirm");
    var errorBox = document.getElementById("bulkDelError");
    var selecting = false;

    function cards() {
        return Array.prototype.slice.call(grid.querySelectorAll(".content-card"));
    }

    function visible(card) {
        return card.style.display !== "none";
    }

    function chosen() {
        return cards().filter(function (c) {
            return c.classList.contains("selected") && visible(c);
        });
    }

    function refresh() {
        var n = chosen().length;
        countEl.textContent = n + " selected";

        var shown = cards().filter(visible);
        allBtn.textContent = shown.length > 0 && n === shown.length ? "Clear all" : "Select all";
    }

    function setMode(on) {
        selecting = on;
        grid.classList.toggle("selecting", on);
        bar.classList.toggle("d-none", !on);
        toggle.classList.toggle("active", on);

        cards().forEach(function (card) {
            var box = card.querySelector(".sel-box");

            if (on && !box) {
                box = document.createElement("span");
                box.className = "sel-box";
                box.textContent = "✓";
                card.appendChild(box);
            }

            if (!on) {
                card.classList.remove("selected");
            }
        });

        refresh();
    }

    toggle.addEventListener("click", function () {
        setMode(!selecting);
    });

    cancelBtn.addEventListener("click", function () {
        setMode(false);
    });

    allBtn.addEventListener("click", function () {
        var shown = cards().filter(visible);
        var all = shown.length > 0 && chosen().length === shown.length;

        shown.forEach(function (card) {
            card.classList.toggle("selected", !all);
        });

        refresh();
    });

    // While selecting, a click on a box picks / drops it instead of opening it.
    document.addEventListener("click", function (event) {
        if (!selecting) {
            return;
        }

        var card = event.target.closest("#contentCards .content-card");

        if (!card || event.target.closest(".cc-actions")) {
            return;
        }

        event.stopPropagation();
        event.preventDefault();
        card.classList.toggle("selected");
        refresh();
    }, true);

    // A search or filter change can hide picked boxes; keep the count honest.
    var search = document.getElementById("homeSearch");

    if (search) {
        search.addEventListener("input", function () { setTimeout(refresh, 0); });
    }

    document.addEventListener("click", function (event) {
        if (selecting && event.target.closest(".group-chip, .rem-chip:not(#bulkAll):not(#bulkCancel)")) {
            setTimeout(refresh, 0);
        }
    });

    deleteBtn.addEventListener("click", function () {
        var n = chosen().length;

        if (n === 0) {
            countEl.textContent = "Select at least one box";
            return;
        }

        errorBox.classList.add("d-none");
        document.getElementById("bulkDelCount").textContent =
            n + (n === 1 ? " box" : " boxes");
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });

    confirmBtn.addEventListener("click", function () {
        var ids = chosen().map(function (c) { return c.getAttribute("data-id"); });
        var body = new URLSearchParams();
        var tokenInput = modalEl.querySelector("input[name='__RequestVerificationToken']");

        ids.forEach(function (id) { body.append("ids", id); });
        body.append("__RequestVerificationToken", tokenInput ? tokenInput.value : "");

        confirmBtn.disabled = true;

        fetch(bar.getAttribute("data-delete-url"), {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            credentials: "same-origin",
            body: body.toString()
        }).then(function (r) { return r.json(); }).then(function (res) {
            if (res.ok) {
                window.location.reload();
            } else {
                errorBox.textContent = res.message || "Could not delete.";
                errorBox.classList.remove("d-none");
                confirmBtn.disabled = false;
            }
        }).catch(function () {
            errorBox.textContent = "Could not delete. Please try again.";
            errorBox.classList.remove("d-none");
            confirmBtn.disabled = false;
        });
    });
})();