
document.addEventListener("DOMContentLoaded", function () {
    const panels = document.getElementById("managementPanels");
    const status = document.getElementById("saveStatus");
    const tokenInput = document.querySelector(
        '#layoutAntiForgeryForm input[name="__RequestVerificationToken"]'
    );

    if (!panels || !status || !tokenInput) {
        return;
    }

    const saveUrl = panels.getAttribute("data-save-url");
    const zones = panels.querySelectorAll(".drop-zone");

    if (!saveUrl || zones.length === 0) {
        return;
    }

    let draggedItem = null;
    let originalParent = null;
    let originalNextSibling = null;
    let isSaving = false;

    function updatePanelCounts() {
        zones.forEach(function (zone) {
            const panel = zone.closest(".management-panel");
            const count = panel
                ? panel.querySelector(".panel-count")
                : null;

            if (count) {
                count.textContent = zone.querySelectorAll(".content-item").length;
            }
        });
    }

    function updateEmptyMessages() {
        zones.forEach(function (zone) {
            const existingMessage = zone.querySelector(".empty-panel");
            const hasItems = zone.querySelector(".content-item") !== null;
            const layout = zone.getAttribute("data-layout");

            if (!hasItems && !existingMessage) {
                const message = document.createElement("div");
                message.className = "empty-panel";

                if (layout === "Left") {
                    message.textContent =
                        "Drag content here to add it to Left Navigation.";
                } else if (layout === "Middle") {
                    message.textContent =
                        "Drag content here to add it to Middle Main Content.";
                } else {
                    message.textContent =
                        "Drag content here to add it to Right Information.";
                }

                zone.appendChild(message);
            } else if (hasItems && existingMessage) {
                existingMessage.remove();
            }
        });
    }

    function getDragAfterElement(container, mouseY) {
        const items = Array.from(
            container.querySelectorAll(".content-item:not(.dragging)")
        );

        let closest = {
            offset: Number.NEGATIVE_INFINITY,
            element: null
        };

        items.forEach(function (item) {
            const rect = item.getBoundingClientRect();
            const offset = mouseY - rect.top - rect.height / 2;

            if (offset < 0 && offset > closest.offset) {
                closest = {
                    offset: offset,
                    element: item
                };
            }
        });

        return closest.element;
    }

    async function saveLayout(zone) {
        const layout = zone.getAttribute("data-layout");
        const items = Array.from(
            zone.querySelectorAll(".content-item")
        );

        const formData = new URLSearchParams();

        formData.append("layout", layout);

        items.forEach(function (item) {
            const id = item.getAttribute("data-id");

            if (id) {
                formData.append("orderedIds", id);
            }
        });

        const response = await fetch(saveUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
                "RequestVerificationToken": tokenInput.value
            },
            body: formData.toString()
        });

        if (!response.ok) {
            throw new Error("Unable to save the new content arrangement.");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "Unable to save changes.");
        }

        return result;
    }

    panels.addEventListener("dragstart", function (event) {
        const target = event.target;

        if (!(target instanceof Element)) {
            return;
        }

        if (target.closest(".item-actions")) {
            event.preventDefault();
            return;
        }

        const item = target.closest(".content-item");

        if (!item || isSaving) {
            event.preventDefault();
            return;
        }

        draggedItem = item;
        originalParent = item.parentElement;
        originalNextSibling = item.nextElementSibling;

        item.classList.add("dragging");

        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData(
                "text/plain",
                item.getAttribute("data-id") || ""
            );
        }
    });

    panels.addEventListener("dragover", function (event) {
        if (!draggedItem || isSaving) {
            return;
        }

        const target = event.target;

        if (!(target instanceof Element)) {
            return;
        }

        const zone = target.closest(".drop-zone");

        if (!zone) {
            return;
        }

        event.preventDefault();

        zones.forEach(function (item) {
            item.classList.remove("drag-over");
        });

        zone.classList.add("drag-over");

        const afterElement = getDragAfterElement(zone, event.clientY);

        if (afterElement) {
            zone.insertBefore(draggedItem, afterElement);
        } else {
            zone.appendChild(draggedItem);
        }
    });

    panels.addEventListener("drop", async function (event) {
        if (!draggedItem || isSaving) {
            return;
        }

        const target = event.target;

        if (!(target instanceof Element)) {
            return;
        }

        const targetZone = target.closest(".drop-zone");

        if (!targetZone) {
            return;
        }

        event.preventDefault();

        const movedItem = draggedItem;
        const sourceParent = originalParent;
        const sourceNext = originalNextSibling;

        movedItem.classList.remove("dragging");

        draggedItem = null;
        originalParent = null;
        originalNextSibling = null;

        zones.forEach(function (zone) {
            zone.classList.remove("drag-over");
        });

        if (!sourceParent || sourceParent === targetZone) {
            try {
                isSaving = true;
                status.textContent = "Saving content order...";

                await saveLayout(targetZone);

                status.textContent = "Content order saved successfully.";
                updatePanelCounts();
                updateEmptyMessages();
            } catch (error) {
                if (sourceParent) {
                    if (sourceNext && sourceNext.parentElement === sourceParent) {
                        sourceParent.insertBefore(movedItem, sourceNext);
                    } else {
                        sourceParent.appendChild(movedItem);
                    }
                }

                status.textContent =
                    error instanceof Error
                        ? error.message
                        : "Could not save content order.";

                updatePanelCounts();
                updateEmptyMessages();
            } finally {
                isSaving = false;
            }

            return;
        }

        try {
            isSaving = true;
            status.textContent = "Saving new panel placement...";

            await saveLayout(targetZone);

            status.textContent = "Content moved and saved successfully.";
            updatePanelCounts();
            updateEmptyMessages();
        } catch (error) {
            if (sourceNext && sourceNext.parentElement === sourceParent) {
                sourceParent.insertBefore(movedItem, sourceNext);
            } else {
                sourceParent.appendChild(movedItem);
            }

            status.textContent =
                error instanceof Error
                    ? error.message
                    : "Could not save the new panel placement.";

            updatePanelCounts();
            updateEmptyMessages();
        } finally {
            isSaving = false;
        }
    });

    panels.addEventListener("dragend", function () {
        if (draggedItem) {
            draggedItem.classList.remove("dragging");
        }

        draggedItem = null;
        originalParent = null;
        originalNextSibling = null;

        zones.forEach(function (zone) {
            zone.classList.remove("drag-over");
        });
    });

    updatePanelCounts();
    updateEmptyMessages();
});
