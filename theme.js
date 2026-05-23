// Standalone theme manager to prevent flash of light/dark theme
(function () {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
})();

document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    // Set initial icon based on active theme
    const updateIcon = (theme) => {
        if (theme === 'dark') {
            toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
            toggleBtn.setAttribute('title', 'تفعيل الوضع المضيء');
        } else {
            toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
            toggleBtn.setAttribute('title', 'تفعيل الوضع الداكن');
        }
    };

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    updateIcon(currentTheme);

    toggleBtn.addEventListener('click', () => {
        const theme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateIcon(newTheme);
    });
});
