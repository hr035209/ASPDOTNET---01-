(function () {
    "use strict";

    var grid = document.getElementById("calGrid");
    var monthSelect = document.getElementById("calMonth");
    var yearInput = document.getElementById("calYear");
    var dateInput = document.getElementById("calDate");
    var selectedInfo = document.getElementById("calSelected");
    var prev = document.getElementById("calPrev");
    var next = document.getElementById("calNext");
    var todayButton = document.getElementById("calToday");
    var clock = document.getElementById("homeClock");
    var dateEl = document.getElementById("homeDate");

    var MIN_YEAR = 1900;
    var MAX_YEAR = 2100;

    var months = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];
    var days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

    var viewYear = new Date().getFullYear();
    var viewMonth = new Date().getMonth();
    var selected = null;

    function pad(n) {
        return n < 10 ? "0" + n : "" + n;
    }

    function toInputValue(date) {
        return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
    }

    function showSelected() {
        if (dateInput) {
            dateInput.value = selected ? toInputValue(selected) : "";
        }

        if (selectedInfo) {
            selectedInfo.textContent = selected
                ? "Selected: " + selected.toLocaleDateString(undefined, {
                    weekday: "long", day: "numeric", month: "long", year: "numeric"
                })
                : "";
        }
    }

    function selectDate(date) {
        selected = date;
        viewYear = date.getFullYear();
        viewMonth = date.getMonth();
        render();
    }

    function render() {
        if (!grid) {
            return;
        }

        var today = new Date();
        var firstDay = new Date(viewYear, viewMonth, 1).getDay();
        var total = new Date(viewYear, viewMonth + 1, 0).getDate();

        if (monthSelect) {
            monthSelect.value = String(viewMonth);
        }

        if (yearInput) {
            yearInput.value = String(viewYear);
        }

        grid.innerHTML = "";

        days.forEach(function (d) {
            var el = document.createElement("div");
            el.className = "dow";
            el.textContent = d;
            grid.appendChild(el);
        });

        for (var i = 0; i < firstDay; i++) {
            grid.appendChild(document.createElement("div"));
        }

        for (var day = 1; day <= total; day++) {
            var cell = document.createElement("div");
            cell.className = "day";
            cell.textContent = day;
            cell.setAttribute("data-day", day);

            if (day === today.getDate() &&
                viewMonth === today.getMonth() &&
                viewYear === today.getFullYear()) {
                cell.className += " today";
            }

            if (selected &&
                day === selected.getDate() &&
                viewMonth === selected.getMonth() &&
                viewYear === selected.getFullYear()) {
                cell.className += " selected";
            }

            grid.appendChild(cell);
        }

        showSelected();

        // Lets the Reminder script mark event days and list the chosen day's events.
        document.dispatchEvent(new CustomEvent("home-calendar-render", {
            detail: { year: viewYear, month: viewMonth, selected: selected }
        }));
    }

    function moveMonth(step) {
        var date = new Date(viewYear, viewMonth + step, 1);

        if (date.getFullYear() < MIN_YEAR || date.getFullYear() > MAX_YEAR) {
            return;
        }

        viewYear = date.getFullYear();
        viewMonth = date.getMonth();
        render();
    }

    if (monthSelect) {
        months.forEach(function (name, index) {
            var option = document.createElement("option");
            option.value = String(index);
            option.textContent = name;
            monthSelect.appendChild(option);
        });

        monthSelect.addEventListener("change", function () {
            viewMonth = parseInt(monthSelect.value, 10);
            render();
        });
    }

    if (yearInput) {
        yearInput.addEventListener("change", function () {
            var value = parseInt(yearInput.value, 10);

            if (isNaN(value) || value < MIN_YEAR || value > MAX_YEAR) {
                yearInput.value = String(viewYear);
                return;
            }

            viewYear = value;
            render();
        });
    }

    if (dateInput) {
        dateInput.addEventListener("change", function () {
            if (!dateInput.value) {
                selected = null;
                render();
                return;
            }

            var parts = dateInput.value.split("-");
            var year = parseInt(parts[0], 10);

            if (year < MIN_YEAR || year > MAX_YEAR) {
                showSelected();
                return;
            }

            selectDate(new Date(year, parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
        });
    }

    if (grid) {
        grid.addEventListener("click", function (event) {
            var cell = event.target.closest ? event.target.closest(".day") : null;

            if (!cell) {
                return;
            }

            selectDate(new Date(viewYear, viewMonth, parseInt(cell.getAttribute("data-day"), 10)));
        });
    }

    if (prev) {
        prev.addEventListener("click", function () {
            moveMonth(-1);
        });
    }

    if (next) {
        next.addEventListener("click", function () {
            moveMonth(1);
        });
    }

    if (todayButton) {
        todayButton.addEventListener("click", function () {
            selectDate(new Date());
        });
    }

    function tick() {
        var now = new Date();

        if (clock) {
            clock.textContent = pad(now.getHours()) + ":" +
                pad(now.getMinutes()) + ":" + pad(now.getSeconds());
        }

        if (dateEl) {
            dateEl.textContent = now.toLocaleDateString(undefined, {
                weekday: "long", day: "numeric", month: "long", year: "numeric"
            });
        }
    }

    render();
    tick();
    setInterval(tick, 1000);
})();