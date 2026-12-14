
document.addEventListener("DOMContentLoaded", function () {
    const selectElement = document.getElementById("categorySelect");
    const badgeElement = document.getElementById("layoutBadge");
    const descriptionElement = document.getElementById("layoutDescription");

    if (!selectElement || !badgeElement || !descriptionElement) {
        return;
    }

    if (selectElement.tagName.toLowerCase() !== "select") {
        return;
    }

    const middleCategories = [
        "home", "welcome", "featured", "main",
        "dashboard", "statistics", "overview"
    ];

    const rightCategories = [
        "information", "notice", "notices",
        "announcement", "announcements", "event", "events"
    ];

    function updateLayout() {
        const category = selectElement.value.trim().toLowerCase();

        badgeElement.className = "layout-label";

        let layout = "Left";
        let message = "This content will appear in the Navigation panel.";

        if (middleCategories.includes(category)) {
            layout = "Middle";
            message = "This content will appear in the Main Content panel.";
            badgeElement.classList.add("middle");
        } else if (rightCategories.includes(category)) {
            layout = "Right";
            message = "This content will appear in the Information panel.";
            badgeElement.classList.add("right");
        }

        badgeElement.textContent = layout + " Layout";
        descriptionElement.textContent = message;
    }

    selectElement.addEventListener("change", updateLayout);
    updateLayout();
});
