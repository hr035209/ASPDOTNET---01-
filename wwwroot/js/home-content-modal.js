(function () {
    "use strict";

    var modalEl = document.getElementById("contentModal");
    var deleteEl = document.getElementById("deleteModal");

    if (!modalEl || !deleteEl || typeof bootstrap === "undefined") {
        return;
    }

    var contentModal = new bootstrap.Modal(modalEl);
    var deleteModal = new bootstrap.Modal(deleteEl);

    var form = document.getElementById("contentForm");
    var errorBox = document.getElementById("cfError");
    var saveButton = document.getElementById("cfSave");
    var titleEl = document.getElementById("contentModalTitle");

    var fId = document.getElementById("cfId");
    var fCategory = document.getElementById("cfCategory");
    var fTitle = document.getElementById("cfTitle");
    var fContent = document.getElementById("cfContent");
    var fImage = document.getElementById("cfImage");
    var fOrder = document.getElementById("cfOrder");
    var fPublished = document.getElementById("cfPublished");

    var deleteError = document.getElementById("cdError");
    var deleteTitle = document.getElementById("cdTitle");
    var deleteConfirm = document.getElementById("cdConfirm");

    var mode = "add";
    var deleteId = 0;

    function showError(box, message) {
        box.textContent = message;
        box.classList.remove("d-none");
    }

    function clearError(box) {
        box.textContent = "";
        box.classList.add("d-none");
    }

    function token() {
        var input = form.querySelector("input[name='__RequestVerificationToken']");
        return input ? input.value : "";
    }

    // Success means the server redirected back to the Home page.
    function isSuccess(response) {
        return response.redirected &&
            response.url.toLowerCase().indexOf("/account/login") === -1;
    }

    var fGroup = document.getElementById("cfGroup");
    var requireGroup = false;

    var groupSelect = document.getElementById("cfGroupSelect");
    var groupLabel = document.getElementById("cfGroupLabel");
    var groupWrap = document.getElementById("cfGroupWrap");
    var otherFields = form.querySelectorAll(".modal-body .mb-3, .modal-body .row");

    // Category mode shows only the name field; content mode shows everything.
    function setCategoryMode(on) {
        otherFields.forEach(function (el) {
            if (el !== groupWrap) {
                el.classList.toggle("d-none", on);
            }
        });

        groupLabel.textContent = on
            ? "Category name"
            : "Category (choose one you created with Add category)";

        // Category mode types a new name; content mode picks an existing one.
        fGroup.classList.toggle("d-none", !on);
        groupSelect.classList.toggle("d-none", on);
    }

    // Fill the drop-down with the categories shown as buttons on this page.
    function setGroupValue(value) {
        var wanted = (value || "").trim();

        groupSelect.innerHTML = "";

        var none = document.createElement("option");
        none.value = "";
        none.textContent = "No category";
        groupSelect.appendChild(none);

        var found = false;

        document.querySelectorAll(".group-chip[data-group]").forEach(function (chip) {
            if (!chip.getAttribute("data-group")) {
                return; // the "All" button
            }

            var option = document.createElement("option");
            option.value = chip.textContent.trim();
            option.textContent = option.value;
            groupSelect.appendChild(option);

            if (option.value.toLowerCase() === wanted.toLowerCase()) {
                found = true;
                wanted = option.value;
            }
        });

        if (wanted && !found) {
            var extra = document.createElement("option");
            extra.value = wanted;
            extra.textContent = wanted;
            groupSelect.appendChild(extra);
        }

        groupSelect.value = wanted;
        fGroup.value = wanted;
    }

    groupSelect.addEventListener("change", function () {
        fGroup.value = groupSelect.value;
    });

    function activeGroupLabel() {
        var chip = document.querySelector(".group-chip.active");
        return chip && chip.getAttribute("data-group") ? chip.textContent.trim() : "";
    }

    document.addEventListener("click", function (event) {
        var button = event.target.closest("[data-home-action]");

        if (!button) {
            return;
        }

        var action = button.getAttribute("data-home-action");

        if (action === "add" || action === "add-group") {
            mode = "add";
            requireGroup = action === "add-group";
            titleEl.textContent = requireGroup ? "Add category" : "Add content";
            setCategoryMode(requireGroup);
            setGroupValue(requireGroup ? "" : activeGroupLabel());
            fId.value = "0";
            fCategory.value = button.getAttribute("data-category") || "";
            fTitle.value = "";
            fContent.value = "";
            fImage.value = "";
            fOrder.value = "0";
            fPublished.checked = true;
            clearError(errorBox);
            contentModal.show();
        } else if (action === "edit") {
            mode = "edit";
            requireGroup = false;
            setCategoryMode(false);
            setGroupValue(button.getAttribute("data-group") || "");
            titleEl.textContent = "Edit content";
            fId.value = button.getAttribute("data-id");
            fCategory.value = button.getAttribute("data-category") || "";
            fTitle.value = button.getAttribute("data-title") || "";
            fContent.value = button.getAttribute("data-content") || "";
            fImage.value = button.getAttribute("data-image") || "";
            fOrder.value = button.getAttribute("data-order") || "0";
            fPublished.checked = button.getAttribute("data-published") === "true";
            clearError(errorBox);
            contentModal.show();
        } else if (action === "delete") {
            deleteId = parseInt(button.getAttribute("data-id"), 10);
            deleteTitle.textContent = button.getAttribute("data-title") || "";
            clearError(deleteError);
            deleteModal.show();
        }
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        clearError(errorBox);

        if (requireGroup && !fGroup.value.trim()) {
            showError(errorBox, "Category name is required.");
            return;
        }

        if (requireGroup) {
            var wanted = fGroup.value.trim().toLowerCase();
            var exists = Array.prototype.some.call(
                document.querySelectorAll(".group-chip[data-group]"),
                function (chip) { return chip.getAttribute("data-group") === wanted; });

            if (exists) {
                showError(errorBox, "This category already exists.");
                return;
            }
        }

        if (!requireGroup && !fTitle.value.trim()) {
            showError(errorBox, "Title is required.");
            return;
        }

        if (!requireGroup && !fContent.value.trim()) {
            showError(errorBox, "Content is required.");
            return;
        }

        var data = new FormData(form);
        data.set("IsPublished", fPublished.checked ? "true" : "false");

        if (requireGroup) {
            // Name only: stored as a hidden marker row, not as visible content.
            data.set("Title", "[category]");
            data.set("Content", "-");
            data.set("ImageUrl", "");
            data.set("DisplayOrder", "0");
            data.set("IsPublished", "true");
        }

        var url = mode === "add"
            ? modalEl.getAttribute("data-create-url")
            : modalEl.getAttribute("data-edit-url") + "?id=" + encodeURIComponent(fId.value);

        saveButton.disabled = true;

        fetch(url, {
            method: "POST",
            body: data,
            credentials: "same-origin",
            headers: { "X-Requested-With": "XMLHttpRequest" }
        })
            .then(function (response) {
                if (isSuccess(response)) {
                    window.location.href = modalEl.getAttribute("data-return-url");
                    return;
                }

                saveButton.disabled = false;
                showError(errorBox, "Could not save. Check the fields and try again.");
            })
            .catch(function () {
                saveButton.disabled = false;
                showError(errorBox, "Network error. Try again.");
            });
    });

    deleteConfirm.addEventListener("click", function () {
        clearError(deleteError);

        var data = new FormData();
        data.set("__RequestVerificationToken", token());
        data.set("returnUrl", modalEl.getAttribute("data-return-url"));

        deleteConfirm.disabled = true;

        fetch(modalEl.getAttribute("data-delete-url") + "?id=" + encodeURIComponent(deleteId), {
            method: "POST",
            body: data,
            credentials: "same-origin",
            headers: { "X-Requested-With": "XMLHttpRequest" }
        })
            .then(function (response) {
                if (isSuccess(response)) {
                    window.location.href = modalEl.getAttribute("data-return-url");
                    return;
                }

                deleteConfirm.disabled = false;
                showError(deleteError, "Could not delete this content.");
            })
            .catch(function () {
                deleteConfirm.disabled = false;
                showError(deleteError, "Network error. Try again.");
            });
    });

    modalEl.addEventListener("shown.bs.modal", function () {
        saveButton.disabled = false;
        (requireGroup ? fGroup : fTitle).focus();
    });
})();