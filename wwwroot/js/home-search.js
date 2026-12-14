// @ts-nocheck
(function () {
    "use strict";

    var input = document.getElementById("homeSearch");
    var cards = document.querySelectorAll("#titleCards .title-card, #contentCards .content-card");
    var empty = document.getElementById("searchEmpty");
    var grid = document.getElementById("contentCards");
    var chips = document.querySelectorAll("#groupChips .group-chip");
    var activeGroup = "";

    function apply() {
        var query = input ? input.value.trim().toLowerCase() : "";
        var visible = 0;

        cards.forEach(function (card) {
            var matchText = card.textContent.toLowerCase().indexOf(query) !== -1;
            var matchGroup = !activeGroup || (card.getAttribute("data-group") || "") === activeGroup;
            var show = matchText && matchGroup;

            card.style.display = show ? "" : "none";

            if (show) {
                visible++;
            }
        });

        if (empty) {
            empty.classList.toggle("d-none", visible > 0 || cards.length === 0);
        }
    }

    // Category chips: show only the cards of the clicked category.
    chips.forEach(function (chip) {
        chip.addEventListener("click", function () {
            activeGroup = chip.getAttribute("data-group") || "";

            chips.forEach(function (other) {
                other.classList.toggle("active", other === chip);
            });

            apply();
        });
    });

    // Click a content card to show / hide its full description.
    if (grid) {
        grid.addEventListener("click", function (event) {
            if (event.target.closest("[data-home-action]")) {
                return;
            }

            var card = event.target.closest(".content-card");

            if (card) {
                card.classList.toggle("expanded");
            }
        });
    }

    // Hide broken card images so the coloured initial block shows instead.
    document.querySelectorAll(".cc-media img").forEach(function (img) {
        function hide() { img.style.display = "none"; }
        img.addEventListener("error", hide);
        if (img.complete && img.naturalWidth === 0) { hide(); }
    });

    if (input) {
        input.addEventListener("input", apply);
    }
})();