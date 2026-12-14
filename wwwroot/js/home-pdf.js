// @ts-nocheck
(function () {
    "use strict";

    var LIB_URLS = [
        "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js",
        "https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js"
    ];

    function loadScript(doc, url) {
        return new Promise(function (resolve, reject) {
            var script = doc.createElement("script");
            script.src = url;
            script.onload = resolve;
            script.onerror = function () {
                script.remove();
                reject(new Error("Could not load " + url));
            };
            doc.head.appendChild(script);
        });
    }

    // Tries each address in turn until the PDF library is available in that window.
    function loadLib(win) {
        return LIB_URLS.reduce(function (chain, url) {
            return chain.catch(function () {
                return win.html2pdf ? undefined : loadScript(win.document, url);
            });
        }, Promise.reject());
    }

    // The PDF is drawn inside a blank iframe so nothing from the Home page can leak into it.
    function createSandbox(width) {
        return new Promise(function (resolve) {
            var frame = document.createElement("iframe");
            frame.setAttribute("aria-hidden", "true");
            frame.style.cssText =
                "position:fixed;left:-20000px;top:0;border:0;width:" + (width + 80) + "px;height:1400px;visibility:hidden";
            document.body.appendChild(frame);

            var doc = frame.contentDocument;
            var head = "";

            document.querySelectorAll("link[rel='stylesheet']").forEach(function (link) {
                head += "<link rel=\"stylesheet\" href=\"" + link.href + "\">";
            });

            document.querySelectorAll("style").forEach(function (style) {
                head += "<style>" + style.textContent + "</style>";
            });

            doc.open();
            doc.write("<!DOCTYPE html><html><head><meta charset=\"utf-8\">" + head +
                "<style>html,body{margin:0;background:#fff}</style></head><body></body></html>");
            doc.close();

            // give linked style sheets a moment to apply
            setTimeout(function () { resolve(frame); }, 400);
        });
    }

    // The browser draws donuts with conic-gradient, which the PDF renderer cannot draw.
    // Redraw each donut on a canvas and swap it in (only inside the copy used for the PDF).
    function replaceDonuts(root) {
        root.querySelectorAll(".donut").forEach(function (donut) {
            var style = donut.getAttribute("style") || "";
            var re = /(#[0-9a-fA-F]{3,8})\s+([\d.]+)%?\s+([\d.]+)%/g;
            var match;
            var size = 220;
            var canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext("2d");
            var c = size / 2;

            while ((match = re.exec(style)) !== null) {
                var from = parseFloat(match[2]) / 100 * Math.PI * 2 - Math.PI / 2;
                var to = parseFloat(match[3]) / 100 * Math.PI * 2 - Math.PI / 2;
                ctx.beginPath();
                ctx.moveTo(c, c);
                ctx.arc(c, c, c, from, to);
                ctx.closePath();
                ctx.fillStyle = match[1];
                ctx.fill();
            }

            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath();
            ctx.arc(c, c, c - 48, 0, Math.PI * 2);
            ctx.fill();

            var img = document.createElement("img");
            img.src = canvas.toDataURL("image/png");
            img.style.cssText = "width:110px;height:110px;flex:0 0 110px;display:block";
            donut.replaceWith(img);
        });
    }

    function stripActions(clone) {
        clone.querySelectorAll("[data-home-pdf], [data-home-action], .cc-actions, .pdf-hide")
            .forEach(function (el) { el.remove(); });
    }

    function safeName(text) {
        return (text || "content").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "content";
    }

    function buildDocument(doc, title, node, width) {
        var holder = doc.createElement("div");

        // Not added to the page: the PDF tool makes its own copy and a fixed/hidden holder renders blank.
        holder.style.cssText =
            "background:#fff;color:#111;padding:24px;" +
            "width:" + width + "px;font-family:'Segoe UI',Arial,sans-serif";

        var h = doc.createElement("h1");
        h.textContent = title;
        h.style.cssText = "font-size:22px;font-weight:800;margin:0 0 4px";

        var d = doc.createElement("p");
        d.textContent = "ASPDOTNET - " + new Date().toLocaleString();
        d.style.cssText = "color:#64748b;font-size:12px;margin:0 0 18px";

        holder.appendChild(h);
        holder.appendChild(d);
        holder.appendChild(doc.importNode(node, true));
        doc.body.appendChild(holder);

        return holder;
    }

    function savePdf(title, node, width, button) {
        var frame;

        function finish() {
            if (frame) { frame.remove(); }
            if (button) { button.disabled = false; button.style.opacity = ""; }
        }

        return createSandbox(width)
            .then(function (created) {
                frame = created;

                var win = frame.contentWindow;
                var holder = buildDocument(win.document, title, node, width);
                var name = safeName(title) + ".pdf";

                function run(removeImages) {
                    if (removeImages) {
                        holder.querySelectorAll("img").forEach(function (img) {
                            if (!img.src.startsWith("data:")) {
                                img.remove();
                            }
                        });
                    }

                    return win.html2pdf()
                        .set({
                            margin: 10,
                            filename: name,
                            image: { type: "jpeg", quality: 0.98 },
                            html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0 },
                            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
                            pagebreak: { mode: ["avoid-all", "css"] }
                        })
                        .from(holder)
                        .save();
                }

                return loadLib(win).then(function () {
                    return run(false).catch(function () { return run(true); });
                });
            })
            .then(function () {
                // keep the frame a little longer so the browser can start the download
                if (button) { button.disabled = false; button.style.opacity = ""; }
                setTimeout(function () { if (frame) { frame.remove(); } }, 5000);
            }, function (error) {
                finish();
                alert("The PDF could not be created: " + ((error && error.message) || error));
            });
    }

    document.addEventListener("click", function (event) {
        var button = event.target.closest("[data-home-pdf]");

        if (!button) {
            return;
        }

        event.stopPropagation();

        var kind = button.getAttribute("data-home-pdf");
        var title;
        var clone;
        var width;

        if (kind === "list") {
            var cards = Array.prototype.filter.call(
                document.querySelectorAll("#contentCards .content-card"),
                function (c) { return c.style.display !== "none"; });

            if (cards.length === 0) {
                alert("There is no content to download in this category.");
                return;
            }

            var pageNameEl = document.querySelector(".middle-panel .panel-head span:last-child");
            var pageName = pageNameEl ? pageNameEl.textContent.trim() : "Content";
            var chip = document.querySelector(".group-chip.active");
            var groupName = chip && chip.getAttribute("data-group") ? chip.textContent.trim() : "All categories";
            var searchBox = document.getElementById("homeSearch");
            var searchText = searchBox ? searchBox.value.trim() : "";

            var statusChip = document.querySelector(".rem-chip.active");
            var statusName = statusChip && statusChip.getAttribute("data-status") ? statusChip.textContent.trim() : "";

            title = pageName + (statusName ? " - " + statusName : "") + " - " + groupName;

            clone = document.createElement("div");

            var info = document.createElement("p");
            info.textContent = cards.length + " item(s)" + (searchText ? " matching \"" + searchText + "\"" : "");
            info.style.cssText = "margin:0 0 14px;font-weight:700";
            clone.appendChild(info);

            var grid = document.createElement("div");
            grid.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px";

            cards.forEach(function (c) {
                var copy = c.cloneNode(true);
                copy.classList.add("expanded");
                copy.style.cssText = "cursor:default;transform:none;break-inside:avoid";
                grid.appendChild(copy);
            });

            clone.appendChild(grid);
            width = 760;
        } else if (kind === "profile") {
            var profile = document.getElementById("profileView");

            if (!profile) {
                return;
            }

            title = "My Profile";
            clone = profile.cloneNode(true);
            clone.style.cssText = "box-shadow:none";
            width = 760;
        } else if (kind === "stats") {
            var stats = document.getElementById("statsView");

            if (!stats) {
                return;
            }

            title = "Statistics";
            clone = stats.cloneNode(true);
            width = 760;
        } else {
            var card = button.closest(".content-card");

            if (!card) {
                return;
            }

            title = ((card.querySelector(".cc-title") || {}).textContent || "Content").trim();
            clone = card.cloneNode(true);
            clone.classList.add("expanded");
            clone.style.cssText = "max-width:420px;cursor:default;transform:none";
            width = 520;
        }

        stripActions(clone);

        if (kind === "stats") {
            replaceDonuts(clone);
        }

        button.disabled = true;
        button.style.opacity = ".6";

        savePdf(title, clone, width, button);
    }, true);
})();