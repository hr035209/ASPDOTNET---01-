


(function () {
    'use strict';

    var root = document.documentElement;
    var allowedThemes = ['ocean', 'sunset', 'forest', 'berry'];

    // Load saved theme before the page is displayed.
    var savedTheme = null;

    try {
        savedTheme = localStorage.getItem('appTheme');
    } catch (e) {
        savedTheme = null;
    }

    if (savedTheme && allowedThemes.indexOf(savedTheme) !== -1) {
        root.setAttribute('data-theme', savedTheme);
    } else {
        root.setAttribute('data-theme', 'ocean');
    }

    document.addEventListener('DOMContentLoaded', function () {

        var buttons = document.querySelectorAll('[data-theme-btn]');

        var navbarElement = document.getElementById('navbarTheme');

        var navbarTheme = navbarElement instanceof HTMLSelectElement
            ? navbarElement
            : null;

        /**
         * @param {string} theme
         */
        function applyTheme(theme) {

            if (allowedThemes.indexOf(theme) === -1) {
                return;
            }

            root.setAttribute('data-theme', theme);

            try {
                localStorage.setItem('appTheme', theme);
            } catch (e) {
            }

            buttons.forEach(function (button) {

                var buttonTheme = button.getAttribute('data-theme-btn');

                var selected = buttonTheme === theme;

                button.classList.toggle('active', selected);

                button.setAttribute(
                    'aria-pressed',
                    selected ? 'true' : 'false'
                );

            });

            if (navbarTheme !== null) {
                navbarTheme.value = theme;
            }
        }

        var currentTheme = root.getAttribute('data-theme');

        if (currentTheme !== null) {
            applyTheme(currentTheme);
        }

        buttons.forEach(function (button) {

            button.addEventListener('click', function () {

                var selectedTheme = button.getAttribute('data-theme-btn');

                if (selectedTheme !== null) {
                    applyTheme(selectedTheme);
                }

            });

        });

        if (navbarTheme !== null) {

            navbarTheme.addEventListener('change', function () {

                applyTheme(navbarTheme.value);

            });

        }

    });

})();
