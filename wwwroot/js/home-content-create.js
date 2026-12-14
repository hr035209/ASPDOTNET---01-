
document.addEventListener("DOMContentLoaded", function () {
    const selectElement = document.getElementById("categorySelect");
    const previewElement = document.getElementById("layoutPreview");

    if (!selectElement || !previewElement) {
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

    function updatePreview() {
        const category = selectElement.value.trim().toLowerCase();

        if (!category) {
            previewElement.textContent =
                "Select a category to see where the content will appear.";
        } else if (middleCategories.includes(category)) {
            previewElement.textContent =
                "This content will automatically appear in the Middle panel.";
        } else if (rightCategories.includes(category)) {
            previewElement.textContent =
                "This category will appear once in the Right panel. Selecting it will open its content in the Middle panel.";
        } else {
            previewElement.textContent =
                "This category will appear once in the Left Navigation. Selecting it will open its content in the Middle panel.";
        }
    }

    selectElement.addEventListener("change", updatePreview);
    updatePreview();
});
